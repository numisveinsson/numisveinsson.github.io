// Three-pass reading companion: timers, prompts and Markdown notes. Notes stay in localStorage.
(function () {
  "use strict";

  var root = document.getElementById("rp");
  if (!root) return;
  var STORE = "rp-notes-v1";
  var fields = Array.prototype.slice.call(root.querySelectorAll("input[id], select[id], textarea[id]"));
  var panels = Array.prototype.slice.call(root.querySelectorAll(".rp-panel"));
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
  var state = { elapsed: [0, 0, 0], pass: 0 };
  var running = -1;
  var startedAt = 0;
  var tick = null;

  function $(id) {
    return document.getElementById(id);
  }
  function val(id) {
    var el = $(id);
    return el.type === "checkbox" ? el.checked : el.value.trim();
  }

  // ---- Persistence -----------------------------------------------------------------------------

  function save() {
    var data = { fields: {}, elapsed: currentElapsed(), pass: state.pass };
    fields.forEach(function (el) {
      data.fields[el.id] = el.type === "checkbox" ? el.checked : el.value;
    });
    try {
      localStorage.setItem(STORE, JSON.stringify(data));
    } catch (e) {}
  }

  function load() {
    var data;
    try {
      data = JSON.parse(localStorage.getItem(STORE) || "null");
    } catch (e) {}
    if (!data) return;
    fields.forEach(function (el) {
      if (!data.fields || !(el.id in data.fields)) return;
      if (el.type === "checkbox") el.checked = !!data.fields[el.id];
      else el.value = data.fields[el.id];
    });
    if (Array.isArray(data.elapsed)) state.elapsed = data.elapsed.slice(0, 3);
    if (data.pass >= 0 && data.pass < 3) state.pass = data.pass;
  }

  // ---- Timers ----------------------------------------------------------------------------------

  function currentElapsed() {
    var e = state.elapsed.slice();
    if (running >= 0) e[running] += (Date.now() - startedAt) / 1000;
    return e;
  }

  function clock(seconds) {
    seconds = Math.floor(seconds);
    var h = Math.floor(seconds / 3600);
    var m = Math.floor((seconds % 3600) / 60);
    var s = seconds % 60;
    var mm = h ? (m < 10 ? "0" : "") + m : String(m);
    return (h ? h + ":" : "") + mm + ":" + (s < 10 ? "0" : "") + s;
  }

  function drawTimers() {
    var e = currentElapsed();
    panels.forEach(function (panel, i) {
      var budget = Number(panel.dataset.budget) * 60;
      var over = e[i] > budget;
      var c = panel.querySelector(".rp-clock");
      c.textContent = clock(e[i]);
      c.classList.toggle("is-over", over);
      var bar = panel.querySelector(".rp-bar");
      bar.classList.toggle("is-over", over);
      bar.firstElementChild.style.width = Math.min(100, (100 * e[i]) / budget) + "%";
      var btn = panel.querySelector(".rp-start");
      btn.textContent = running === i ? "Pause" : e[i] > 0 ? "Resume" : "Start timer";
    });
  }

  function stop() {
    if (running < 0) return;
    state.elapsed[running] += (Date.now() - startedAt) / 1000;
    running = -1;
    clearInterval(tick);
    tick = null;
    save();
    drawTimers();
  }

  function start(i) {
    stop();
    running = i;
    startedAt = Date.now();
    tick = setInterval(drawTimers, 1000);
    drawTimers();
  }

  panels.forEach(function (panel, i) {
    panel.querySelector(".rp-start").addEventListener("click", function () {
      if (running === i) stop();
      else start(i);
    });
  });

  // ---- Tabs ------------------------------------------------------------------------------------

  function select(i, focus) {
    if (running >= 0 && running !== i) stop();
    state.pass = i;
    tabs.forEach(function (t, j) {
      var on = j === i;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      panels[j].hidden = !on;
    });
    if (focus) tabs[i].focus();
    save();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () {
      select(i);
    });
    tab.addEventListener("keydown", function (event) {
      var step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (step) select((i + step + tabs.length) % tabs.length, true);
    });
  });

  // Going on to the second pass from the decision menu moves there.
  $("q1-decision").addEventListener("change", function () {
    if (this.value === "Go on to the second pass") select(1);
  });

  // ---- Markdown notes --------------------------------------------------------------------------

  function labelText(id) {
    var el = $(id);
    var label = el.closest("label");
    if (!label) return id;
    var clone = label.cloneNode(true);
    Array.prototype.forEach.call(clone.querySelectorAll("small, input, select, textarea"), function (n) {
      n.remove();
    });
    return clone.textContent.replace(/\s+/g, " ").trim();
  }

  function section(title, ids, minutes) {
    var lines = [];
    ids.forEach(function (id) {
      var v = val(id);
      if (v) lines.push("**" + labelText(id) + "**", "", v, "");
    });
    if (!lines.length && !minutes) return [];
    var head = "## " + title + (minutes ? " (" + minutes + ")" : "");
    return [head, ""].concat(lines.length ? lines : ["_No notes._", ""]);
  }

  function checklist() {
    var ids = ["m-split", "m-test", "m-base", "m-ci", "m-stats", "m-fail", "m-ext", "m-code"];
    var any = ids.some(function (id) {
      return val(id);
    });
    if (!any) return [];
    var out = ["**Imaging and machine learning checks**", ""];
    ids.forEach(function (id) {
      out.push("- [" + (val(id) ? "x" : " ") + "] " + labelText(id));
    });
    return out.concat([""]);
  }

  function minutes(seconds) {
    if (seconds < 30) return "";
    var m = Math.round(seconds / 60);
    return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min";
  }

  function notes() {
    var e = currentElapsed();
    var out = ["# " + (val("n-title") || "Reading notes"), ""];
    var meta = [];
    if (val("n-link")) {
      var link = val("n-link");
      if (/^10\.\d{4,}\//.test(link)) link = "https://doi.org/" + link;
      meta.push("- Link: " + link);
    }
    if (val("n-why")) meta.push("- Why I read it: " + val("n-why"));
    var d = new Date();
    meta.push("- Date: " + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"));
    out = out.concat(meta, [""]);
    out = out.concat(section("First pass", ["q1-category", "q1-context", "q1-correctness", "q1-contributions", "q1-clarity", "q1-decision"], minutes(e[0])));
    var second = section("Second pass", ["q2-summary", "q2-figures", "q2-refs", "q2-questions"], minutes(e[1]));
    var checks = checklist();
    if (checks.length && !second.length) second = ["## Second pass", ""];
    out = out.concat(second, checks);
    out = out.concat(section("Third pass", ["q3-mine", "q3-assumptions", "q3-weak", "q3-missing", "q3-ideas"], minutes(e[2])));
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  function fileName() {
    var slug = (val("n-title") || "reading-notes")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
    return (slug || "reading-notes") + ".md";
  }

  $("rp-copy").addEventListener("click", function () {
    var status = $("rp-status");
    if (!navigator.clipboard) {
      status.textContent = "Could not copy in this browser. Use Download instead.";
      return;
    }
    navigator.clipboard.writeText(notes()).then(
      function () {
        status.textContent = "Notes copied as Markdown.";
      },
      function () {
        status.textContent = "Could not copy. Use Download instead.";
      }
    );
  });

  $("rp-download").addEventListener("click", function () {
    var blob = new Blob([notes()], { type: "text/markdown" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 1000);
    $("rp-status").textContent = "Downloaded " + a.download + ".";
  });

  $("rp-new").addEventListener("click", function () {
    var hasNotes = fields.some(function (el) {
      return el.type === "checkbox" ? el.checked : el.value.trim();
    });
    if (hasNotes && !window.confirm("Clear the notes for this paper? Download them first if you want to keep them.")) return;
    stop();
    fields.forEach(function (el) {
      if (el.type === "checkbox") el.checked = false;
      else el.value = "";
    });
    state.elapsed = [0, 0, 0];
    try {
      localStorage.removeItem(STORE);
    } catch (e) {}
    select(0);
    drawTimers();
    $("rp-status").textContent = "";
    $("n-title").focus();
  });

  root.addEventListener("input", save);
  root.addEventListener("change", save);
  window.addEventListener("pagehide", save);

  load();
  select(state.pass);
  drawTimers();
  window.readAPaper = { notes: notes };
})();
