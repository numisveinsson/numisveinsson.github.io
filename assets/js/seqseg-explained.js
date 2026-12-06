// Runs SeqSeg live on a crop of the example coronary CT and replays each step slowly:
// the box it cuts, what the network predicts in it, where the vessel leaves the box, and
// where SeqSeg steps next.
(function () {
  "use strict";
  const ORT_BASE = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
  // The example scan (364 x 274 voxels across and down in the front view) and the front
  // view image, which has 2 pixels per voxel across and the same scale down.
  const FULL = { nx: 364, nz: 274, scale: 2, aspect: 0.5 / 0.386719 };
  // Proximal LAD of case 0066_H_CORO_H, in LPS mm, as on the Try SeqSeg page.
  const SEED = { start: [-221.179, -44.681, -133.285], direction: [-218.028, -48.759, -133.774], radius: 1.8 };
  const MAX_STEPS = 75;
  const PHASES = 4;
  const COLORS = { path: "#4cc9f0", cap: "#ff9f1c", branch: "#f72585", seed: "#3ddc84", box: "#ffd23f" };
  const REASONS = {
    "fewer than 2 caps": "the vessel touches only one side of the box, so there is no way forward",
    "no caps": "nothing in the box reaches its sides",
    "no next point": "no way forward turns by less than 135 degrees",
    "empty prediction": "the network found no vessel in the box",
    "radius below limit": "the vessel is narrower than 0.4 mm",
    "branch step limit": "this branch has reached its step limit",
    "reached image border": "the vessel reaches the edge of the scan",
    "box outside image": "the box falls outside the scan",
    "invalid point or radius": "the step has no valid position",
  };

  const root = document.getElementById("sx");
  const $ = (id) => document.getElementById(`sx-${id}`);
  const meta = JSON.parse(root.dataset.meta);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const over = $("overview");
  const octx = over.getContext("2d");
  const patch = $("patch");
  const pctx = patch.getContext("2d");
  const overview = new Image();

  let entries = []; // { kind: "step" | "stop", ev }
  let cur = -1;
  let phase = PHASES - 1;
  let playing = false;
  let follow = true;
  let speed = 1;
  let last = 0;
  let acc = 0;
  let running = false;
  let finished = false;
  let backend = "";
  let started = 0;
  // The overview follows the current box, zoomed in, unless the whole scan is asked for.
  let zoomed = true;
  const cam = { x: 455, y: 230, size: 420, ready: false };
  let ks = 1;

  // ---- Coordinates -------------------------------------------------------------------
  // Crop index -> pixel in the front view image.
  function toOverview(p) {
    const i = p[0] + meta.offset[0],
      k = p[2] + meta.offset[2];
    return [(FULL.nx - 1 - i + 0.5) * FULL.scale, (FULL.nz - 1 - k + 0.5) * FULL.aspect * FULL.scale];
  }
  // Crop index -> position in the box view, before scaling (column, row).
  function toBox(p, box) {
    const [nx, , nz] = box.size;
    return [nx - 1 - (p[0] - box.index[0]) + 0.5, nz - 1 - (p[2] - box.index[2]) + 0.5];
  }

  // ---- Drawing -----------------------------------------------------------------------
  function dot(ctx, [x, y], r, fill, stroke = "rgba(0,0,0,0.8)", lw = 1.5) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  function arrow(ctx, a, b, color, width) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]),
      h = 4 + width * 2;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0] - Math.cos(ang) * h * 0.6, b[1] - Math.sin(ang) * h * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - h * Math.cos(ang - 0.45), b[1] - h * Math.sin(ang - 0.45));
    ctx.lineTo(b[0] - h * Math.cos(ang + 0.45), b[1] - h * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();
  }

  function steps(upto) {
    const out = [];
    for (let n = 0; n <= upto && n < entries.length; n++) if (entries[n].kind === "step") out.push(entries[n].ev);
    return out;
  }

  function camTarget() {
    const e = entries[cur];
    if (!zoomed || !e) return { x: over.width / 2, y: over.height / 2, size: over.width };
    const p = e.kind === "step" ? e.ev.detail.point : e.at;
    if (!p) return { x: cam.x, y: cam.y, size: cam.size };
    const [x, y] = toOverview(p);
    return { x, y, size: 420 };
  }

  // Moves the camera part of the way to its target; returns whether it is still moving.
  function moveCam(snap) {
    const t = camTarget();
    const f = snap || reduceMotion || !cam.ready ? 1 : 0.12;
    cam.x += (t.x - cam.x) * f;
    cam.y += (t.y - cam.y) * f;
    cam.size += (t.size - cam.size) * f;
    cam.ready = true;
    return Math.abs(t.x - cam.x) + Math.abs(t.y - cam.y) + Math.abs(t.size - cam.size) > 0.5;
  }

  function drawOverview() {
    const w = over.width,
      h = over.height;
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.fillStyle = "#000";
    octx.fillRect(0, 0, w, h);
    // Source window, kept inside the image.
    const sw = Math.min(cam.size, w),
      sh = (sw * h) / w;
    const x0 = Math.max(0, Math.min(w - sw, cam.x - sw / 2)),
      y0 = Math.max(0, Math.min(h - sh, cam.y - sh / 2));
    ks = w / sw;
    octx.setTransform(ks, 0, 0, ks, -x0 * ks, -y0 * ks);
    if (overview.complete && overview.naturalWidth) octx.drawImage(overview, 0, 0, w, h);
    const seedIdx = entries.length ? entries.find((e) => e.kind === "step")?.ev.detail.old : null;
    const done = steps(cur);
    const e = entries[cur];
    // Earlier boxes, faint.
    octx.lineWidth = 1 / ks;
    octx.strokeStyle = "rgba(255, 210, 63, 0.3)";
    for (const ev of done) {
      if (e && ev === e.ev) continue;
      const b = ev.detail.box,
        a = toOverview(b.index),
        c = toOverview([b.index[0] + b.size[0], 0, b.index[2] + b.size[2]]);
      octx.strokeRect(Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1]));
    }
    // The path so far, from each step's start to the point it chose.
    octx.lineCap = "round";
    octx.lineJoin = "round";
    octx.strokeStyle = COLORS.path;
    octx.lineWidth = 3 / ks;
    for (const ev of done) {
      const d = ev.detail;
      const showNext = ev !== e?.ev || phase >= 3;
      const a = toOverview(d.old),
        b = toOverview(d.point);
      octx.beginPath();
      octx.moveTo(a[0], a[1]);
      octx.lineTo(b[0], b[1]);
      if (showNext && d.next.length) {
        const c = toOverview(d.next[0].point);
        octx.lineTo(c[0], c[1]);
      }
      octx.stroke();
    }
    if (seedIdx) dot(octx, toOverview(seedIdx), 6 / ks, COLORS.seed, undefined, 1.5 / ks);
    // The current box, bright.
    if (e && e.kind === "step") {
      const b = e.ev.detail.box,
        a = toOverview(b.index),
        c = toOverview([b.index[0] + b.size[0], 0, b.index[2] + b.size[2]]);
      octx.lineWidth = 2.5 / ks;
      octx.strokeStyle = COLORS.box;
      octx.strokeRect(Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1]));
      dot(octx, toOverview(e.ev.detail.point), 4 / ks, "#fff", undefined, 1.5 / ks);
    } else if (e && e.kind === "stop" && e.at) {
      dot(octx, toOverview(e.at), 7 / ks, "#ff5a5f", "#fff", 1.5 / ks);
    }
    octx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // Keeps the overview's camera gliding between steps.
  let gliding = false;
  function glide() {
    if (gliding) return;
    gliding = true;
    requestAnimationFrame(function frame() {
      const moving = moveCam(false);
      drawOverview();
      if (moving) requestAnimationFrame(frame);
      else gliding = false;
    });
  }

  function drawPatch() {
    const W = patch.width,
      H = patch.height;
    pctx.fillStyle = "#000";
    pctx.fillRect(0, 0, W, H);
    const e = entries[cur];
    if (!e || e.kind !== "step") {
      if (e && e.kind === "stop") {
        pctx.fillStyle = "#ff8a8d";
        pctx.font = "600 20px system-ui, sans-serif";
        pctx.textAlign = "center";
        pctx.fillText("This attempt failed", W / 2, H / 2 - 6);
        pctx.fillStyle = "#ddd";
        pctx.font = "16px system-ui, sans-serif";
        pctx.fillText(e.ev.stopped.includes("retry") ? "SeqSeg moves on and tries again" : "SeqSeg ends this branch", W / 2, H / 2 + 22);
      }
      return;
    }
    const d = e.ev.detail,
      v = d.view,
      [nx, nz] = v.size;
    // Fit the box into the canvas, keeping real proportions.
    const cw = meta.spacing[0],
      ch = meta.spacing[2];
    const k = Math.min((W - 20) / (nx * cw), (H - 20) / (nz * ch));
    const sx = k * cw,
      sy = k * ch,
      ox = (W - nx * sx) / 2,
      oy = (H - nz * sy) / 2;
    const img = new ImageData(nx, nz);
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        const src = x + nx * z,
          dst = (nx - 1 - x + nx * (nz - 1 - z)) * 4;
        const g = Math.max(0, Math.min(255, ((v.image[src] + 100) / 900) * 255));
        let r = g,
          gg = g,
          b = g;
        if (phase >= 1) {
          const p = v.prob[src],
            a = Math.min(1, p) * (phase >= 2 ? 0.3 : 0.5);
          r = r * (1 - a) + 255 * a;
          gg = gg * (1 - a) + 200 * a;
          b = b * (1 - a) + 40 * a;
        }
        img.data[dst] = r;
        img.data[dst + 1] = gg;
        img.data[dst + 2] = b;
        img.data[dst + 3] = 255;
      }
    const tmp = drawPatch.tmp || (drawPatch.tmp = document.createElement("canvas"));
    tmp.width = nx;
    tmp.height = nz;
    tmp.getContext("2d").putImageData(img, 0, 0);
    pctx.imageSmoothingEnabled = false;
    pctx.drawImage(tmp, ox, oy, nx * sx, nz * sy);
    const at = (p) => {
      const [c, r] = toBox(p, d.box);
      return [ox + c * sx, oy + r * sy];
    };
    // Outline of the vessel piece SeqSeg keeps (the one through the box centre).
    if (phase >= 2) {
      pctx.strokeStyle = "rgba(255,255,255,0.9)";
      pctx.lineWidth = 1.5;
      pctx.beginPath();
      const m = (x, z) => (x >= 0 && z >= 0 && x < nx && z < nz ? v.mask[x + nx * z] : 0);
      for (let z = 0; z < nz; z++)
        for (let x = 0; x < nx; x++) {
          if (!m(x, z)) continue;
          const X = ox + (nx - 1 - x) * sx,
            Y = oy + (nz - 1 - z) * sy;
          if (!m(x + 1, z)) {
            pctx.moveTo(X, Y);
            pctx.lineTo(X, Y + sy);
          }
          if (!m(x - 1, z)) {
            pctx.moveTo(X + sx, Y);
            pctx.lineTo(X + sx, Y + sy);
          }
          if (!m(x, z + 1)) {
            pctx.moveTo(X, Y);
            pctx.lineTo(X + sx, Y);
          }
          if (!m(x, z - 1)) {
            pctx.moveTo(X, Y + sy);
            pctx.lineTo(X + sx, Y + sy);
          }
        }
      pctx.stroke();
      for (const c of d.caps) dot(pctx, at(c), 7, COLORS.cap);
    }
    // Where it came from, and where it goes next.
    dot(pctx, at(d.point), 5, "#fff");
    if (phase >= 3) {
      d.next.slice(1).forEach((n) => dot(pctx, at(n.point), 6, COLORS.branch));
      if (d.next.length) arrow(pctx, at(d.point), at(d.next[0].point), COLORS.path, 4);
    }
    pctx.strokeStyle = COLORS.box;
    pctx.lineWidth = 3;
    pctx.strokeRect(ox - 1.5, oy - 1.5, nx * sx + 3, nz * sy + 3);
  }

  function caption() {
    const e = entries[cur];
    const nSteps = steps(cur).length;
    $("counter").textContent = e ? `Step ${nSteps}${e.kind === "stop" ? " (failed attempt)" : ""}` : "";
    document.querySelectorAll(".sx-loop li").forEach((li, n) => {
      li.classList.toggle("is-on", Boolean(e && e.kind === "step" && n === phase));
    });
    if (!e) return;
    if (e.kind === "stop") {
      const raw = e.ev.stopped.replace(/; retry \d+$/, "");
      const why = REASONS[raw] || raw;
      $("caption").innerHTML = e.ev.stopped.includes("retry")
        ? `This step failed: ${why}. SeqSeg does not give up at once. It moves a little further along the vessel and tries again, up to three times.`
        : `This branch ends here: ${why}. SeqSeg now picks the widest branch it saved earlier, or stops if there are none.`;
      return;
    }
    const ev = e.ev,
      d = ev.detail;
    const side = (d.box.size[0] * meta.spacing[0]).toFixed(1);
    const pct = Math.round(ev.perc * 100);
    const others = d.next.length - 1;
    const text = [
      `<strong>Cut a box.</strong> The box is centred on the current point and is about ${side} mm wide, 5.5 times the vessel's estimated radius of ${ev.radius.toFixed(2)} mm, so it grows and shrinks with the vessel.`,
      `<strong>Segment it.</strong> The neural network gives every voxel in the box a probability of being vessel (in yellow). It marked ${pct}% of the box as vessel${ev.perc > 0.33 ? ", which is a lot, so SeqSeg tried a larger box" : ""}.`,
      `<strong>Find the exits.</strong> SeqSeg keeps only the vessel piece through the centre of the box (outlined) and finds where it leaves the box (orange). There ${ev.caps === 1 ? "is 1 exit" : `are ${ev.caps} exits`}. One is where it came in.`,
      d.next.length
        ? `<strong>Step forward.</strong> It follows the centerline toward the other ${ev.caps - 1 === 1 ? "exit" : "exits"} and stops four fifths of the way, which becomes the next point (blue arrow).${others > 0 ? ` ${others === 1 ? "A side branch is" : `${others} side branches are`} saved for later (pink).` : ""} This step took ${Math.round(ev.ms)} ms.`
        : `<strong>Step forward.</strong> There is no way forward from here.`,
    ];
    $("caption").innerHTML = text[phase];
  }

  function updateControls() {
    const n = entries.length;
    $("scrub").max = String(Math.max(n - 1, 0));
    $("scrub").value = String(Math.max(cur, 0));
    $("scrub").disabled = n < 2;
    $("prev").disabled = cur <= 0 && phase === 0;
    $("next").disabled = cur >= n - 1 && phase === PHASES - 1;
    $("play").textContent = playing ? "Pause" : "Play";
    $("play").disabled = !n;
    $("live").hidden = !(running && follow && cur >= n - 1);
  }

  function render() {
    glide();
    drawPatch();
    caption();
    updateControls();
  }

  // ---- Playback ----------------------------------------------------------------------
  function phasesOf(e) {
    return e && e.kind === "step" ? PHASES : 1;
  }

  function advance() {
    const e = entries[cur];
    if (cur >= 0 && phase < phasesOf(e) - 1) {
      phase += 1;
      return true;
    }
    if (cur + 1 < entries.length) {
      cur += 1;
      phase = reduceMotion ? phasesOf(entries[cur]) - 1 : 0;
      return true;
    }
    return false;
  }

  function back() {
    if (phase > 0) {
      phase -= 1;
      return;
    }
    if (cur > 0) {
      cur -= 1;
      phase = phasesOf(entries[cur]) - 1;
    }
  }

  function tick(now) {
    if (!playing) return;
    const dt = now - last;
    last = now;
    acc += dt;
    const e = entries[cur];
    const dur = (reduceMotion ? 1600 : e && e.kind === "stop" ? 2200 : 900) / speed;
    if (acc >= dur || cur < 0) {
      acc = 0;
      if (advance()) render();
      else if (!running) {
        playing = false;
        render();
        return;
      }
    }
    requestAnimationFrame(tick);
  }

  function play() {
    if (playing) return;
    if (!running && cur >= entries.length - 1 && phase === phasesOf(entries[cur]) - 1) {
      cur = 0;
      phase = 0;
    }
    playing = true;
    follow = true;
    last = performance.now();
    acc = 0;
    render();
    requestAnimationFrame(tick);
  }

  function pause() {
    playing = false;
    render();
  }

  // ---- Running SeqSeg ----------------------------------------------------------------
  function setStatus(text, isError) {
    $("status").textContent = text;
    $("status").classList.toggle("is-error", Boolean(isError));
  }

  async function loadVolume() {
    const res = await fetch(root.dataset.scan);
    if (!res.ok) throw new Error("The scan could not be downloaded.");
    let buf;
    // GitHub Pages may already have unzipped it in transit.
    const raw = new Uint8Array(await res.clone().arrayBuffer());
    if (raw[0] === 0x1f && raw[1] === 0x8b) buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    else buf = raw.buffer;
    const i16 = new Int16Array(buf);
    const data = new Float32Array(i16.length);
    for (let n = 0; n < i16.length; n++) data[n] = i16[n];
    return { size: meta.size, spacing: meta.spacing, origin: meta.origin, direction: meta.direction, data };
  }

  async function run() {
    if (running) return;
    running = true;
    finished = false;
    entries = [];
    cur = -1;
    phase = PHASES - 1;
    $("run").disabled = true;
    $("stage").hidden = false;
    $("controls").hidden = false;
    render();
    try {
      setStatus("Downloading a crop of the scan (1.6 MB)...");
      const volume = await loadVolume();
      setStatus("Loading the neural network...");
      const worker = new Worker(root.dataset.worker, { type: "module" });
      const absolute = (url) => new URL(url, location.href).href;
      await new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => {
          if (data.type === "backend") {
            backend = data.backend;
            started = performance.now();
            setStatus(`SeqSeg is running in your browser (${backend === "WebGPU" ? "on the graphics card" : "on the processor"}).`);
            play();
          } else if (data.type === "step") {
            const ev = data.event;
            const prev = entries.length ? entries[entries.length - 1] : null;
            const at = prev && prev.kind === "step" ? prev.ev.detail.next[0]?.point || prev.ev.detail.point : prev?.at;
            entries.push(ev.stopped ? { kind: "stop", ev, at } : { kind: "step", ev });
            if (!playing && follow && cur < 0) play();
            updateControls();
          } else if (data.type === "done") {
            worker.terminate();
            resolve();
          } else if (data.type === "error") {
            worker.terminate();
            reject(new Error(data.message));
          }
        };
        worker.onerror = () => {
          worker.terminate();
          reject(new Error("SeqSeg could not start in this browser."));
        };
        worker.postMessage(
          {
            volume,
            seed: SEED,
            steps: MAX_STEPS,
            useGpu: Boolean(navigator.gpu),
            ortBase: ORT_BASE,
            modelUrl: absolute(root.dataset.model),
            tracerUrl: absolute(root.dataset.tracer),
            explain: true,
          },
          [volume.data.buffer]
        );
      });
      const secs = ((performance.now() - started) / 1000).toFixed(1);
      const n = entries.filter((e) => e.kind === "step").length;
      setStatus(`SeqSeg finished ${n} steps in ${secs} seconds. The replay runs slower so you can follow it.`);
      finished = true;
    } catch (error) {
      setStatus(error.message || "SeqSeg stopped with an error.", true);
    } finally {
      running = false;
      $("run").disabled = false;
      $("run").textContent = "Run it again";
      updateControls();
    }
  }

  // ---- Wiring ------------------------------------------------------------------------
  overview.onload = () => {
    moveCam(true);
    drawOverview();
  };
  overview.src = root.dataset.image;
  $("run").addEventListener("click", run);
  $("play").addEventListener("click", () => (playing ? pause() : play()));
  $("next").addEventListener("click", () => {
    pause();
    follow = false;
    advance();
    render();
  });
  $("prev").addEventListener("click", () => {
    pause();
    follow = false;
    back();
    render();
  });
  $("scrub").addEventListener("input", (event) => {
    // Read the value first: pausing redraws the controls, which resets the slider.
    const to = Number(event.target.value);
    playing = false;
    follow = false;
    cur = to;
    phase = phasesOf(entries[cur]) - 1;
    render();
  });
  $("zoom").addEventListener("click", () => {
    zoomed = !zoomed;
    $("zoom").textContent = zoomed ? "Show the whole scan" : "Follow the box";
    glide();
  });
  $("speed").addEventListener("click", () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? 0.5 : 1;
    $("speed").textContent = `Speed: ${speed}×`;
  });
  document.addEventListener("keydown", (event) => {
    if ($("stage").hidden || event.target.closest("input, textarea, select")) return;
    if (event.key === "ArrowRight") $("next").click();
    else if (event.key === "ArrowLeft") $("prev").click();
  });
  drawOverview();
})();
