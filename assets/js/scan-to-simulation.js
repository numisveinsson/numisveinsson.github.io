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
  const sim = $("sim");
  const label = $("label");
  const sections = Array.from(root.querySelectorAll(".st-step"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const images = {};
  let story = null;
  let challenge = null;
  let active = -1;
  let progress = 0;
  let fade = 0; // for the raw -> filtered blend
  let queued = false;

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

  // ---- Showing a view -----------------------------------------------------------------
  function show(view, p) {
    const onCanvas = ["slices", "raw", "filtered", "trace", "tree"].includes(view);
    canvas.classList.toggle("st-off", !onCanvas);
    model.classList.toggle("st-off", !(view === "model" || view === "physics"));
    chart.classList.toggle("st-off", view !== "physics");
    sim.classList.toggle("st-off", view !== "simulate");
    if (view === "model" || view === "physics") label.textContent = view === "model" ? "Drag to turn" : "";
    if (view === "simulate") label.textContent = "Another patient · from my digital twin work";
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
