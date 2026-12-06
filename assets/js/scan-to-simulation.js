// Scroll story: as each text step scrolls past, the sticky picture changes, and the
// scroll position within a step drives it (slices, the trace, the growing tree).
(function () {
  "use strict";
  const root = document.getElementById("st");
  if (!root) return;
  const $ = (id) => document.getElementById(`st-${id}`);
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  const model = $("model");
  const chart = $("chart");
  const label = $("label");
  const video = $("video");
  const sections = Array.from(root.querySelectorAll(".st-step"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const images = {};
  let story = null;
  let challenge = null;
  let active = -1;
  let progress = 0;
  let fade = 0; // for the raw -> filtered blend
  let queued = false;
  let zeroD = null; // MIROS 0D results for this patient, loaded when close
  let zeroDLoading = false;
  let beat = 0; // position in the heartbeat, 0 to 1
  let beatRunning = false;
  let beatLast = 0;
  let currentView = "";
  let currentP = 0;

  function load(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  // ---- Dots that show where you are ---------------------------------------------------
  const views = sections.map((s) => s.dataset.view);
  const dots = $("dots");
  const unique = views.filter((v, i) => views.indexOf(v) === i);
  unique.forEach(() => dots.appendChild(document.createElement("span")));

  // ---- Canvas views -------------------------------------------------------------------
  function clear() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawSlices(p) {
    const s = story.slices,
      img = images.slices;
    if (!img) return;
    const n = Math.min(s.n - 1, Math.max(0, Math.round(p * (s.n - 1))));
    const k = Math.min(canvas.width / s.w, canvas.height / s.h);
    const w = s.w * k,
      h = s.h * k,
      x0 = (canvas.width - w) / 2,
      y0 = (canvas.height - h) / 2;
    ctx.drawImage(img, (n % s.cols) * s.w, Math.floor(n / s.cols) * s.h, s.w, s.h, x0, y0, w, h);
    const ring = s.ring[n];
    if (ring) {
      ctx.strokeStyle = "#ffd23f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x0 + ring[0] * k, y0 + ring[1] * k, Math.max(s.ringR * k * 2.2, 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "600 22px system-ui, sans-serif";
      ctx.fillStyle = "#ffd23f";
      ctx.fillText("LAD", x0 + ring[0] * k + Math.max(s.ringR * k * 2.2, 14) + 6, y0 + ring[1] * k + 7);
    }
    label.textContent = `Axial slice · ${((s.k[0] - s.k[n]) * s.mmPerSlice).toFixed(0)} mm down`;
  }

  function drawFront(which, alpha = 1) {
    const img = images[which];
    if (!img) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }

  function drawTrace(p) {
    drawFront("filtered");
    if (!challenge) return;
    const steps = challenge.seqseg.steps;
    // The LAD is covered at about 11.2 s; the story stops there.
    const last = steps.findIndex((s) => s[0] > 11.2);
    const end = last < 0 ? steps.length : last;
    const upto = Math.max(1, Math.round(p * end));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#4cc9f0";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < upto; i++) {
      const s = steps[i];
      if (i === 0) ctx.moveTo(s[1], s[2]);
      ctx.lineTo(s[3], s[4]);
    }
    ctx.stroke();
    const cur = steps[upto - 1];
    const side = (5.5 * cur[5]) / challenge.mmPerPixel;
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cur[3] - side / 2, cur[4] - side / 2, side, side);
    ctx.beginPath();
    ctx.arc(challenge.seed[0], challenge.seed[1], 7, 0, Math.PI * 2);
    ctx.fillStyle = "#3ddc84";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000";
    ctx.stroke();
    label.textContent = `SeqSeg · ${cur[0].toFixed(1)} s · step ${upto}`;
  }

  function drawTree(p) {
    drawFront("filtered", 0.35);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const longest = Math.max(...story.tree.map((t) => t.length));
    const reach = p * longest * 1.05;
    // Thick to thin, so small branches stay on top.
    for (const line of story.tree) {
      const n = Math.min(line.length, Math.floor(reach));
      for (let i = 1; i < n; i++) {
        const a = line[i - 1],
          b = line[i];
        const r = Math.max(1.2, (a[2] + b[2]) / 2);
        const t = Math.min(1, r / 9);
        ctx.strokeStyle = `rgb(${Math.round(200 + 55 * t)}, ${Math.round(70 + 60 * t)}, ${Math.round(70 - 30 * t)})`;
        ctx.lineWidth = 2 * r;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
    label.textContent = "Expert centerlines · width = radius";
  }

  // ---- The 0D simulation ------------------------------------------------------------
  const P_MIN = 70,
    P_MAX = 125;
  // Blue (low) through yellow to red (high).
  const STOPS = [
    [0, [49, 54, 149]],
    [0.25, [69, 117, 180]],
    [0.45, [116, 173, 209]],
    [0.6, [254, 224, 144]],
    [0.8, [244, 109, 67]],
    [1, [165, 0, 38]],
  ];
  function color(p) {
    const t = Math.min(1, Math.max(0, (p - P_MIN) / (P_MAX - P_MIN)));
    for (let i = 1; i < STOPS.length; i++) {
      if (t <= STOPS[i][0]) {
        const [t0, a] = STOPS[i - 1],
          [t1, b] = STOPS[i],
          f = (t - t0) / (t1 - t0);
        return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
      }
    }
    return "rgb(165,0,38)";
  }

  function loadZeroD() {
    if (zeroDLoading) return;
    zeroDLoading = true;
    fetch(root.dataset.zerod)
      .then((r) => r.json())
      .then((d) => {
        zeroD = d;
        if (currentView.startsWith("simulate")) show(currentView, currentP);
      });
  }

  // Pressure at a point: between the inlet and outlet pressure of its segment, at the
  // current moment of the heartbeat.
  function pressureAt(seg, frac, ti, tf) {
    const s = zeroD.segments[seg],
      n = s[0].length;
    const j = (ti + 1) % n;
    const pin = s[0][ti] + (s[0][j] - s[0][ti]) * tf,
      pout = s[1][ti] + (s[1][j] - s[1][ti]) * tf;
    return pin + (pout - pin) * frac;
  }

  // 1D: a pressure series for every drawn point.
  function series1d(sr, ti, tf) {
    const n = sr.length,
      j = (ti + 1) % n;
    return sr[ti] + (sr[j] - sr[ti]) * tf;
  }

  function drawZeroD(oneD) {
    drawFront("filtered", 0.25);
    if (!zeroD) {
      label.textContent = "Loading the simulation...";
      return;
    }
    const n = oneD ? zeroD.oneD.t.length : zeroD.t.length;
    const x = beat * n,
      ti = Math.floor(x) % n,
      tf = x - Math.floor(x);
    // Pressure at point i of a line, in either model.
    const at = (pt, sr) => (oneD ? series1d(sr, ti, tf) : pressureAt(pt[3], pt[4], ti, tf));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const order = zeroD.branches.map((_, k) => k).sort((a, b) => zeroD.branches[b][0][2] - zeroD.branches[a][0][2]);
    for (const k of order) {
      const line = zeroD.branches[k],
        sr = zeroD.oneD.branches[k];
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1],
          b = line[i];
        ctx.strokeStyle = color(at(b, sr[i]));
        ctx.lineWidth = Math.max(2.5, a[2] + b[2]);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
    zeroD.junctions.forEach((j, k) => {
      ctx.fillStyle = color(at(j, zeroD.oneD.junctions[k]));
      ctx.beginPath();
      ctx.arc(j[0], j[1], Math.max(1.25, j[2]), 0, Math.PI * 2);
      ctx.fill();
    });
    // Inset: pressure at the aortic root over the beat, and a colour scale.
    const W = canvas.width;
    // Top right, where no vessel runs in this view.
    const bx = W - 240,
      by = 10,
      bw = 230,
      bh = 130;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(bx, by, bw, bh);
    const root = oneD ? zeroD.oneD.rootSeries : zeroD.segments[0][0];
    const X = (k) => bx + 14 + (k / (n - 1)) * (bw - 28),
      Y = (p) => by + 22 + (1 - (p - P_MIN) / (P_MAX - P_MIN)) * (bh - 62);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    root.forEach((p, k) => (k ? ctx.lineTo(X(k), Y(p)) : ctx.moveTo(X(k), Y(p))));
    ctx.stroke();
    const pNow = oneD ? series1d(root, ti, tf) : pressureAt(0, 0, ti, tf);
    ctx.fillStyle = color(pNow);
    ctx.strokeStyle = "#000";
    ctx.beginPath();
    ctx.arc(X(ti + tf), Y(pNow), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText(`Aortic root  ${pNow.toFixed(0)} mmHg`, bx + 12, by + 17);
    for (let i = 0; i <= 40; i++) {
      ctx.fillStyle = color(P_MIN + ((P_MAX - P_MIN) * i) / 40);
      ctx.fillRect(bx + 14 + ((bw - 28) * i) / 41, by + bh - 30, (bw - 28) / 41 + 1, 10);
    }
    ctx.fillStyle = "#ddd";
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(`${P_MIN}`, bx + 14, by + bh - 6);
    ctx.textAlign = "right";
    ctx.fillText(`${P_MAX} mmHg`, bx + bw - 14, by + bh - 6);
    ctx.textAlign = "left";
    label.textContent = `MIROS ${oneD ? "1D" : "0D"} simulation · t = ${beat.toFixed(2)} s of a 1 s beat`;
  }

  // The heartbeat plays at a third of real speed while the simulation is on screen.
  function runBeat() {
    if (beatRunning || reduceMotion) return;
    beatRunning = true;
    beatLast = performance.now();
    requestAnimationFrame(function frame(now) {
      if (!currentView.startsWith("simulate")) {
        beatRunning = false;
        return;
      }
      beat = (beat + (now - beatLast) / 3000) % 1;
      beatLast = now;
      clear();
      drawZeroD(currentView === "simulate1d");
      requestAnimationFrame(frame);
    });
  }

  // ---- The chart ----------------------------------------------------------------------
  let chartReady = false;
  const CH = { x0: 40, x1: 312, y0: 160, y1: 12 };
  function buildChart() {
    if (chartReady || !story) return;
    chartReady = true;
    const q = story.inflow;
    const maxQ = Math.ceil(Math.max(...q.map((d) => d[1])) / 100) * 100;
    const minQ = Math.min(0, ...q.map((d) => d[1]));
    const X = (t) => CH.x0 + (t / q[q.length - 1][0]) * (CH.x1 - CH.x0);
    const Y = (v) => CH.y0 - ((v - minQ) / (maxQ - minQ)) * (CH.y0 - CH.y1);
    CH.X = X;
    CH.Y = Y;
    const svg = "http://www.w3.org/2000/svg";
    const grid = $("chart-grid");
    for (let v = 0; v <= maxQ; v += 100) {
      const l = document.createElementNS(svg, "line");
      l.setAttribute("x1", CH.x0);
      l.setAttribute("x2", CH.x1);
      l.setAttribute("y1", Y(v));
      l.setAttribute("y2", Y(v));
      l.setAttribute("stroke", "rgba(255,255,255,0.15)");
      grid.appendChild(l);
      const t = document.createElementNS(svg, "text");
      t.setAttribute("x", CH.x0 - 6);
      t.setAttribute("y", Y(v) + 4);
      t.setAttribute("text-anchor", "end");
      t.setAttribute("fill", "#cfd5df");
      t.setAttribute("font-size", "10");
      t.textContent = v;
      grid.appendChild(t);
    }
    [
      ["mL/s", CH.x0 - 30, CH.y1 - 14, "start"],
      ["0 s", CH.x0, CH.y0 + 16, "start"],
      ["1 s", CH.x1, CH.y0 + 16, "end"],
      ["time in one heartbeat", (CH.x0 + CH.x1) / 2, CH.y0 + 16, "middle"],
    ].forEach(([txt, x, y, anchor]) => {
      const t = document.createElementNS(svg, "text");
      t.setAttribute("x", x);
      t.setAttribute("y", y);
      t.setAttribute("text-anchor", anchor);
      t.setAttribute("fill", "#cfd5df");
      t.setAttribute("font-size", "10");
      t.textContent = txt;
      grid.appendChild(t);
    });
    $("chart-line").setAttribute("d", q.map((d, i) => `${i ? "L" : "M"}${X(d[0]).toFixed(1)},${Y(d[1]).toFixed(1)}`).join(""));
  }

  function moveChartDot(p) {
    if (!chartReady) return;
    const q = story.inflow;
    const i = Math.min(q.length - 1, Math.round(p * (q.length - 1)));
    $("chart-dot").setAttribute("cx", CH.X(q[i][0]));
    $("chart-dot").setAttribute("cy", CH.Y(q[i][1]));
    label.textContent = "";
  }

  // ---- The 3D model, loaded when it is close ----------------------------------------
  let modelLoading = false;
  function loadModel() {
    if (modelLoading) return;
    modelLoading = true;
    const go = () => model.setAttribute("src", model.dataset.src);
    if (window.customElements && customElements.get("model-viewer")) return go();
    const script = document.createElement("script");
    script.type = "module";
    script.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.3.1/dist/model-viewer.min.js";
    script.onload = go;
    document.head.appendChild(script);
  }

  // ---- The VTK movie of the 1D result, loaded when it is close ------------------------
  function loadVideo() {
    if (video.getAttribute("src")) return;
    video.setAttribute("src", video.dataset.src);
    video.preload = "auto";
    // With reduced motion the movie does not play by itself; it gets controls instead.
    if (reduceMotion) video.controls = true;
  }
  function showVideo(on) {
    video.classList.toggle("st-off", !on);
    if (on) {
      loadVideo();
      // The label would cover the controls that reduced motion adds.
      label.textContent = reduceMotion ? "" : "MIROS 1D simulation · rendered with VTK · slowed down 4×";
      if (!reduceMotion && video.paused) video.play().catch(() => {});
    } else if (!video.paused) video.pause();
  }

  // ---- Showing a view -----------------------------------------------------------------
  function show(view, p) {
    currentView = view;
    currentP = p;
    const onCanvas = ["slices", "raw", "filtered", "trace", "tree", "simulate", "simulate1d"].includes(view);
    canvas.classList.toggle("st-off", !onCanvas);
    model.classList.toggle("st-off", !(view === "model" || view === "physics"));
    chart.classList.toggle("st-off", view !== "physics");
    showVideo(view === "analysis");
    if (view === "model" || view === "physics") label.textContent = view === "model" ? "Drag to turn" : "";
    if (!story) return;
    if (onCanvas) {
      clear();
      if (view === "slices") drawSlices(p);
      else if (view === "raw") {
        drawFront("raw");
        label.textContent = "Brightest value, seen from the front";
      } else if (view === "filtered") {
        // Blend from the raw view to the filtered one over the first half of the step.
        const a = reduceMotion ? 1 : Math.min(1, Math.max(0, (p - 0.1) / 0.45));
        drawFront("raw");
        drawFront("filtered", a);
        label.textContent = "After the filter";
      } else if (view === "trace") drawTrace(p);
      else if (view === "tree") drawTree(reduceMotion ? 1 : Math.min(1, p * 1.4));
      else if (view.startsWith("simulate")) {
        // With reduced motion, scrolling moves through the beat instead of it playing.
        if (reduceMotion) beat = Math.min(0.99, p);
        drawZeroD(view === "simulate1d");
        runBeat();
      }
    }
    if (view === "physics") {
      buildChart();
      moveChartDot(p);
    }
  }

  // Which step is in the middle of the screen, and how far through it we are.
  function measure() {
    queued = false;
    const mid = window.innerHeight * (window.innerWidth < 768 ? 0.7 : 0.55);
    let idx = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= mid) idx = i;
    });
    const r = sections[idx].getBoundingClientRect();
    progress = Math.min(1, Math.max(0, (mid - r.top) / Math.max(r.height, 1)));
    // Steps that share a view continue it: the opening and the first step share the slices.
    const view = views[idx];
    let p = progress;
    if (view === "slices") p = idx === 0 ? progress * 0.15 : 0.15 + progress * 0.85;
    if (idx !== active) {
      active = idx;
      sections.forEach((s, i) => s.classList.toggle("is-on", i === idx));
      Array.from(dots.children).forEach((d, i) => d.classList.toggle("is-on", unique[i] === view));
    }
    if (["model", "physics", "tree"].includes(view)) loadModel();
    if (["physics", "simulate", "simulate1d", "model"].includes(view)) loadZeroD();
    if (view === "simulate1d") loadVideo();
    show(view, p);
  }

  function onScroll() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(measure);
    }
  }

  Promise.all([
    fetch(root.dataset.story).then((r) => r.json()),
    fetch(root.dataset.challenge).then((r) => r.json()),
    load(root.dataset.slices),
    load(root.dataset.raw),
    load(root.dataset.filtered),
  ]).then(([s, c, slices, raw, filtered]) => {
    story = s;
    challenge = c;
    Object.assign(images, { slices, raw, filtered });
    measure();
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  measure();
})();
