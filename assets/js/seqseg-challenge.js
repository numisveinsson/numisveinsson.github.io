// Trace faster than SeqSeg: the visitor clicks along the LAD in a coronary CT projection,
// is scored against the expert reference, and races a recorded SeqSeg run.
(function () {
  "use strict";

  var root = document.getElementById("ch");
  if (!root) return;

  var TOL_MM = 2;
  var BEST_KEY = "ch-best-v1";
  var COLORS = { ref: "#3ddc84", refHalo: "rgba(61, 220, 132, 0.5)", you: "#ffd23f", seqseg: "#4cc9f0", tree: "rgba(255,255,255,0.45)", seed: "#3ddc84" };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var canvas = document.getElementById("ch-canvas");
  var ctx = canvas.getContext("2d");
  var stage = document.getElementById("ch-stage");
  var $ = function (id) {
    return document.getElementById("ch-" + id);
  };

  var data = null;
  var img = new Image();
  var tol = 0;
  var state = "loading"; // loading, idle, tracing, done
  var clicks = []; // {x, y, t}
  var t0 = 0;
  var tick = null;
  var replay = { running: false, t: 0, speed: 2, raf: 0, last: 0 };
  var showTree = false;
  var result = null;

  // ---- Geometry --------------------------------------------------------------------------------

  function distSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax,
      dy = by - ay,
      len = dx * dx + dy * dy,
      t = len ? ((px - ax) * dx + (py - ay) * dy) / len : 0;
    t = Math.max(0, Math.min(1, t));
    var x = ax + t * dx - px,
      y = ay + t * dy - py;
    return Math.sqrt(x * x + y * y);
  }

  function distToSegments(px, py, segs) {
    var best = Infinity;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      var d = distSeg(px, py, s[0], s[1], s[2], s[3]);
      if (d < best) best = d;
    }
    return best;
  }

  function polySegments(points) {
    var segs = [];
    for (var i = 1; i < points.length; i++) segs.push([points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]]);
    return segs;
  }

  // Each reference point carries half of the length of its two neighbouring segments.
  function refWeights(ref) {
    var w = ref.map(function () {
      return 0;
    });
    for (var i = 1; i < ref.length; i++) {
      var l = Math.hypot(ref[i][0] - ref[i - 1][0], ref[i][1] - ref[i - 1][1]) / 2;
      w[i - 1] += l;
      w[i] += l;
    }
    var total = w.reduce(function (a, b) {
      return a + b;
    }, 0);
    return w.map(function (v) {
      return v / total;
    });
  }

  function coverage(segs) {
    if (!segs.length) return 0;
    var c = 0;
    data.lad.forEach(function (p, i) {
      if (distToSegments(p[0], p[1], segs) <= tol) c += data.ladWeights[i];
    });
    return c;
  }

  function accuracy(points) {
    var inside = 0,
      total = 0;
    for (var i = 1; i < points.length; i++) {
      var a = points[i - 1],
        b = points[i],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.ceil(len / 2));
      for (var k = 0; k < n; k++) {
        var f = (k + 0.5) / n,
          x = a[0] + f * (b[0] - a[0]),
          y = a[1] + f * (b[1] - a[1]),
          piece = len / n;
        total += piece;
        if (distToSegments(x, y, data.ladSegs) <= tol) inside += piece;
      }
    }
    return total ? inside / total : 0;
  }

  function f1(p, c) {
    return p + c ? (2 * p * c) / (p + c) : 0;
  }

  // ---- SeqSeg: coverage after each step --------------------------------------------------------

  function prepareSeqSeg() {
    var steps = data.seqseg.steps; // [t, ax, ay, bx, by, radiusMm]
    var covered = data.lad.map(function () {
      return false;
    });
    var cov = 0;
    data.seqseg.coverage = steps.map(function (s) {
      data.lad.forEach(function (p, i) {
        if (!covered[i] && distSeg(p[0], p[1], s[1], s[2], s[3], s[4]) <= tol) {
          covered[i] = true;
          cov += data.ladWeights[i];
        }
      });
      return cov;
    });
    var final = data.seqseg.coverage[steps.length - 1];
    // The step after which SeqSeg has covered all of the LAD that it ever covers.
    var doneIndex = data.seqseg.coverage.findIndex(function (c) {
      return c >= final - 1e-9;
    });
    // The first step that ends well away from the reference tree, after the LAD is done.
    var leaves = -1;
    for (var i = doneIndex + 1; i < steps.length; i++) {
      if (distToSegments(steps[i][3], steps[i][4], data.ladSegs) > 3 * tol) {
        leaves = i;
        break;
      }
    }
    var back = -1;
    for (var j = Math.max(leaves, 0) + 1; leaves >= 0 && j < steps.length; j++) {
      if (Math.hypot(steps[j][1] - steps[j - 1][3], steps[j][2] - steps[j - 1][4]) > 10) {
        back = j;
        break;
      }
    }
    data.seqseg.final = final;
    data.seqseg.doneIndex = doneIndex;
    data.seqseg.leaves = leaves;
    data.seqseg.back = back;
  }

  function seqsegTimeFor(cov) {
    var c = data.seqseg.coverage;
    for (var i = 0; i < c.length; i++) if (c[i] >= cov) return data.seqseg.steps[i][0];
    return null;
  }

  // ---- Drawing ---------------------------------------------------------------------------------

  function px() {
    return canvas.width / Math.max(canvas.clientWidth, 1);
  }

  function line(points, color, width, dash) {
    if (points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
    ctx.restore();
  }

  function dot(x, y, r, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2 * px();
      ctx.stroke();
    }
  }

  function userPath(upTo) {
    var pts = [data.seed.slice()];
    for (var i = 0; i < clicks.length; i++) {
      var c = clicks[i];
      if (upTo !== undefined && c.t > upTo) {
        // Interpolate the segment being drawn at this moment of the replay.
        var prev = i ? clicks[i - 1] : { x: data.seed[0], y: data.seed[1], t: 0 };
        var f = (upTo - prev.t) / Math.max(c.t - prev.t, 1e-6);
        pts.push([prev.x + f * (c.x - prev.x), prev.y + f * (c.y - prev.y)]);
        break;
      }
      pts.push([c.x, c.y]);
    }
    return pts;
  }

  function draw(opts) {
    opts = opts || {};
    var k = px();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (opts.tree) data.tree.forEach((t) => line(t, COLORS.tree, 1.5 * k));
    if (opts.ref) line(data.lad, COLORS.refHalo, 9 * k);
    if (opts.seqsegUpTo !== undefined) {
      var steps = data.seqseg.steps;
      var current = -1;
      ctx.save();
      ctx.strokeStyle = COLORS.seqseg;
      ctx.lineWidth = 3 * k;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (var i = 0; i < steps.length && steps[i][0] <= opts.seqsegUpTo; i++) {
        ctx.moveTo(steps[i][1], steps[i][2]);
        ctx.lineTo(steps[i][3], steps[i][4]);
        current = i;
      }
      ctx.stroke();
      ctx.restore();
      if (opts.box && current >= 0 && current < steps.length - 1) {
        var s = steps[Math.min(current + 1, steps.length - 1)];
        var half = (data.seqseg.boxRatio * s[5]) / data.mmPerPixel / 2;
        ctx.save();
        ctx.strokeStyle = COLORS.seqseg;
        ctx.lineWidth = 1.5 * k;
        ctx.setLineDash([5 * k, 4 * k]);
        ctx.strokeRect(s[1] - half, s[2] - half, 2 * half, 2 * half);
        ctx.restore();
      }
      opts.seqsegStep = current;
    }
    var path = userPath(opts.userUpTo);
    line(path, COLORS.you, 3 * k);
    if (state === "tracing") path.slice(1).forEach((p) => dot(p[0], p[1], 3.5 * k, COLORS.you));
    dot(data.seed[0], data.seed[1], 6 * k, null, COLORS.seed);
    dot(data.seed[0], data.seed[1], 2.5 * k, COLORS.seed);
    return opts;
  }

  // ---- Game ------------------------------------------------------------------------------------

  function now() {
    return (performance.now() - t0) / 1000;
  }

  function setClock(seconds) {
    $("clock").textContent = seconds.toFixed(1) + " s";
  }

  function setPoints() {
    $("points").textContent = clicks.length + (clicks.length === 1 ? " point" : " points");
    $("undo").disabled = state !== "tracing" || !clicks.length;
    $("done").disabled = state !== "tracing" || !clicks.length;
  }

  function startGame() {
    stopReplay();
    clicks = [];
    result = null;
    state = "tracing";
    stage.className = "ch-stage is-tracing";
    $("intro").hidden = true;
    $("controls").hidden = false;
    $("results").hidden = true;
    $("status").textContent = "Click along the artery from the green dot. Add more points on the bends, and press Done at the end.";
    t0 = performance.now();
    clearInterval(tick);
    tick = setInterval(function () {
      setClock(now());
    }, 100);
    setPoints();
    draw();
  }

  function addPoint(event) {
    if (state !== "tracing") return;
    var rect = canvas.getBoundingClientRect();
    var x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    var y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    clicks.push({ x: x, y: y, t: now() });
    setPoints();
    draw();
  }

  function finish() {
    if (state !== "tracing" || !clicks.length) return;
    var time = now();
    clearInterval(tick);
    setClock(time);
    state = "done";
    stage.className = "ch-stage is-done";
    $("controls").hidden = true;
    $("status").textContent = "";

    var path = userPath();
    var cov = coverage(polySegments(path));
    var acc = accuracy(path);
    var score = Math.round(100 * f1(acc, cov));
    result = { time: time, cov: cov, acc: acc, score: score };

    var best = null;
    try {
      best = JSON.parse(localStorage.getItem(BEST_KEY) || "null");
    } catch (e) {}
    var isBest = !best || score > best.score || (score === best.score && time < best.time);
    if (isBest) {
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify({ score: score, time: time }));
      } catch (e) {}
    }

    var ss = data.seqseg;
    var ssDone = ss.steps[ss.doneIndex][0];
    var ssMatch = cov > 0.05 ? seqsegTimeFor(cov) : null;

    $("you-score").textContent = score + " / 100";
    $("you-detail").textContent =
      pct(cov) + " of the LAD covered, " + pct(acc) + " of your trace on it, in " + time.toFixed(1) + " s." + (isBest ? " Your best so far." : best ? " Your best: " + best.score + "." : "");
    $("seqseg-score").textContent = pct(ss.final) + " in " + ssDone.toFixed(1) + " s";
    $("seqseg-detail").textContent =
      "SeqSeg followed the LAD to its end in " + (ss.doneIndex + 1) + " steps." + (ssMatch !== null ? " It matched your coverage after " + ssMatch.toFixed(1) + " s." : "");

    var verdict;
    if (score < 40) verdict = "Tricky, isn't it? In a projection the artery crosses other vessels. Watch the replay to see where it goes, then try again.";
    else if (ssMatch !== null && time < ssMatch) verdict = "You beat SeqSeg! You reached " + pct(cov) + " coverage in " + time.toFixed(1) + " s; SeqSeg needed " + ssMatch.toFixed(1) + " s.";
    else if (ssMatch !== null) verdict = "SeqSeg matched your " + pct(cov) + " coverage in " + ssMatch.toFixed(1) + " s, " + (time / ssMatch).toFixed(1) + " times faster than you. But it works in 3D, and you only had to trace a 2D picture.";
    else verdict = "Your trace barely touched the LAD. Watch the replay to see where it runs.";
    $("verdict").textContent = verdict;
    $("results").hidden = false;
    $("verdict").focus({ preventScroll: true });
    stage.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    startReplay();
  }

  function pct(x) {
    return Math.round(x * 100) + "%";
  }

  // ---- Replay ----------------------------------------------------------------------------------

  function replayEnd() {
    var ss = data.seqseg.steps;
    return Math.max(result ? result.time : 0, ss[ss.length - 1][0]) + 0.5;
  }

  function explain(step) {
    var ss = data.seqseg;
    if (step < 0) return "SeqSeg starts from the same seed point, with a guess of the vessel radius.";
    if (step <= ss.doneIndex)
      return "Step " + (step + 1) + ": SeqSeg cuts out a box around the vessel (dashed), segments it with a neural network, and moves to the next point along the centerline. The box grows and shrinks with the vessel.";
    if (ss.leaves >= 0 && step >= ss.leaves && (ss.back < 0 || step < ss.back))
      return "Past the end of the LAD, SeqSeg keeps going along a vessel that is not in the reference model. Without a stopping rule for this case, it traces whatever looks like a vessel.";
    if (ss.back >= 0 && step >= ss.back) return "SeqSeg returns to a junction it found near the start and traces the LAD a second time, because it does not check whether a vessel is already done.";
    return "SeqSeg reaches the end of the LAD.";
  }

  function frame(time) {
    if (!replay.running) return;
    var dt = (time - replay.last) / 1000;
    replay.last = time;
    replay.t += dt * replay.speed;
    var end = replayEnd();
    if (replay.t >= end) {
      replay.t = end;
      replay.running = false;
    }
    var o = draw({ ref: true, tree: showTree, seqsegUpTo: replay.t, userUpTo: replay.t, box: replay.running });
    setClock(Math.min(replay.t, end));
    var text = replay.running ? explain(o.seqsegStep) : "Green is the expert reference. Replay to watch again, or show the whole reference tree.";
    if ($("explain").textContent !== text) $("explain").textContent = text;
    $("replay").textContent = replay.running ? "Pause" : "Replay the race";
    if (replay.running) replay.raf = requestAnimationFrame(frame);
  }

  function startReplay() {
    if (reduceMotion) {
      replay.t = replayEnd();
      replay.running = false;
      draw({ ref: true, tree: showTree, seqsegUpTo: replay.t, userUpTo: replay.t });
      $("explain").textContent = "Green is the expert reference, yellow your trace, and blue SeqSeg's. Press Replay the race to watch it in time.";
      return;
    }
    replay.t = 0;
    replay.running = true;
    replay.last = performance.now();
    cancelAnimationFrame(replay.raf);
    replay.raf = requestAnimationFrame(frame);
  }

  function stopReplay() {
    replay.running = false;
    cancelAnimationFrame(replay.raf);
  }

  function toggleReplay() {
    if (replay.running) {
      stopReplay();
      $("replay").textContent = "Replay the race";
      return;
    }
    if (replay.t >= replayEnd() || reduceMotion) replay.t = 0;
    replay.running = true;
    replay.last = performance.now();
    replay.raf = requestAnimationFrame(frame);
  }

  // ---- Wiring ----------------------------------------------------------------------------------

  canvas.addEventListener("pointerdown", function (event) {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    addPoint(event);
  });

  $("start").addEventListener("click", startGame);
  $("again").addEventListener("click", function () {
    $("results").hidden = true;
    startGame();
  });
  $("undo").addEventListener("click", function () {
    clicks.pop();
    setPoints();
    draw();
  });
  $("done").addEventListener("click", finish);
  document.addEventListener("keydown", function (event) {
    if (state !== "tracing") return;
    if (event.key === "Enter") finish();
    else if ((event.key === "z" && (event.metaKey || event.ctrlKey)) || event.key === "Backspace") {
      event.preventDefault();
      clicks.pop();
      setPoints();
      draw();
    }
  });
  $("replay").addEventListener("click", toggleReplay);
  $("speed").addEventListener("click", function () {
    replay.speed = replay.speed === 2 ? 1 : replay.speed === 1 ? 4 : 2;
    this.textContent = "Speed: " + replay.speed + "×";
  });
  $("tree").addEventListener("click", function () {
    showTree = !showTree;
    this.setAttribute("aria-pressed", String(showTree));
    this.textContent = showTree ? "Hide the whole tree" : "Show the whole tree";
    if (!replay.running) draw({ ref: true, tree: showTree, seqsegUpTo: replay.t, userUpTo: replay.t });
  });
  $("share").addEventListener("click", function () {
    if (!result) return;
    var ss = data.seqseg;
    var text =
      "I traced a coronary artery in a real CT scan: score " +
      result.score +
      "/100 in " +
      result.time.toFixed(1) +
      " s. SeqSeg traced it in " +
      ss.steps[ss.doneIndex][0].toFixed(1) +
      " s. Can you beat it? " +
      location.origin +
      location.pathname;
    var done = function (ok) {
      $("explain").textContent = ok ? "Result copied. Paste it anywhere." : text;
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(
      function () {
        done(true);
      },
      function () {
        done(false);
      }
    );
    else done(false);
  });

  window.addEventListener("resize", function () {
    if (!data || replay.running) return;
    if (state === "done") draw({ ref: true, tree: showTree, seqsegUpTo: replay.t, userUpTo: replay.t });
    else draw();
  });

  // ---- Load ------------------------------------------------------------------------------------

  Promise.all([
    fetch(root.dataset.src).then(function (r) {
      if (!r.ok) throw new Error("data");
      return r.json();
    }),
    new Promise(function (resolve, reject) {
      img.onload = resolve;
      img.onerror = reject;
      img.src = root.dataset.image;
    }),
  ])
    .then(function (results) {
      data = results[0];
      canvas.width = data.width;
      canvas.height = data.height;
      tol = TOL_MM / data.mmPerPixel;
      data.ladSegs = polySegments(data.lad);
      data.ladWeights = refWeights(data.lad);
      prepareSeqSeg();
      state = "idle";
      draw();
      $("start").disabled = false;
      $("start").textContent = "Start";
      var best = null;
      try {
        best = JSON.parse(localStorage.getItem(BEST_KEY) || "null");
      } catch (e) {}
      if (best) $("status").textContent = "Your best so far: " + best.score + " / 100 in " + best.time.toFixed(1) + " s.";
      window.seqsegChallenge = { data: data, coverage: coverage, accuracy: accuracy, polySegments: polySegments };
    })
    .catch(function () {
      $("start").textContent = "Could not load the scan";
    });
})();
