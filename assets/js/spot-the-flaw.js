// Spot the flaw: click the sentences of a made-up paper that a reviewer should question.
(function () {
  "use strict";

  var root = document.getElementById("stf");
  if (!root) return;

  var FLAWS = {
    labels: {
      title: "The reference labels were made with the method being tested",
      why: "Labels made by correcting the network's own output inherit its style and its mistakes, so they favour this network over the baseline. Small errors a hurried reader leaves in place count as correct.",
      fix: "Label the test set independently of any model, ideally by two readers, and report how well they agree.",
    },
    split: {
      title: "Slices from the same patient are in both training and test",
      why: "Neighbouring slices of one scan look almost the same, so a random split by slice lets the network see the test patients during training. This data leakage can inflate Dice by several points.",
      fix: "Split by patient, before cutting scans into slices or patches, and publish the case IDs of each set.",
    },
    tune: {
      title: "The settings were chosen on the test set",
      why: "Picking the best of 24 runs by test Dice turns the test set into a validation set. The reported number is the luckiest of 24 draws, not an estimate of performance on new patients.",
      fix: "Choose settings on the validation set (or with cross-validation on the training data) and touch the test set once, at the end.",
    },
    baseline: {
      title: "The baseline got one run, the new method got 24",
      why: "The comparison mixes the method with the tuning effort. A well-tuned U-Net is a famously strong baseline, and some of the gap may disappear with the same care.",
      fix: "Give the baseline the same tuning budget, or use a self-configuring baseline such as nnU-Net.",
    },
    exclude: {
      title: "The failures were removed after seeing the results",
      why: "Leaving out the cases where the method failed, because it failed, hides exactly what a reader most needs to know. It also makes the comparison unfair if the baseline kept its hard cases.",
      fix: "Set exclusion rules before evaluation. Report every case, and list failures separately with the reason.",
    },
    mean: {
      title: "A mean with no spread or interval",
      why: "Dice varies a lot from patient to patient, and the 1,900 or so test slices come from at most 40 patients (38 after the exclusions). Without a spread or interval, nobody can tell whether a gap of 0.016 is more than noise, and three decimals suggest a precision the study does not have.",
      fix: "Report the standard deviation and a confidence interval per patient, and say how many patients they are based on.",
    },
    test: {
      title: "The wrong test, on the wrong unit",
      why: "Both methods were run on the same slices, so the data are paired and need a paired test. Slices from one patient are not independent either, so treating hundreds of slices as separate samples makes p far too small.",
      fix: "Average per patient, then use a paired test (paired t-test or Wilcoxon signed-rank) on the per-patient differences.",
    },
    claim: {
      title: "The conclusion goes far beyond the evidence",
      why: "One hospital, one scanner population and 40 patients say nothing about other hospitals, scanners or patients, and nothing about clinical benefit.",
      fix: "Say what was tested and where. Name external validation on data from other centres as the next step.",
    },
  };

  var FINE = {
    single: "One hospital limits how far the results generalise, and the paper should say so, but collecting data this way is not an error in itself.",
    clip: "Clipping to a fixed HU window is standard for contrast CT and uses no information from the test set.",
    optim: "A standard, clearly described training setup.",
    speed: "A useful practical detail.",
    code: "Sharing code and weights is good practice. A reviewer might ask for a permanent link, such as a DOI.",
  };

  var ORDER = ["labels", "split", "tune", "baseline", "exclude", "mean", "test", "claim"];
  var sentences = Array.prototype.slice.call(root.querySelectorAll(".stf-s"));
  var checkBtn = document.getElementById("stf-check");
  var resetBtn = document.getElementById("stf-reset");
  var revealBtn = document.getElementById("stf-reveal");
  var count = document.getElementById("stf-count");
  var checked = false;

  function marked() {
    return sentences.filter(function (s) {
      return s.getAttribute("aria-pressed") === "true";
    });
  }

  function updateCount() {
    var n = marked().length;
    count.textContent = n + (n === 1 ? " sentence" : " sentences") + " marked";
    checkBtn.disabled = n === 0;
  }

  function toggle(s) {
    if (checked) return;
    s.setAttribute("aria-pressed", s.getAttribute("aria-pressed") === "true" ? "false" : "true");
    updateCount();
  }

  sentences.forEach(function (s) {
    s.setAttribute("role", "button");
    s.setAttribute("tabindex", "0");
    s.setAttribute("aria-pressed", "false");
    s.addEventListener("click", function () {
      toggle(s);
    });
    s.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggle(s);
      }
    });
  });

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function check(revealOnly) {
    checked = true;
    root.classList.add("is-checked");
    var found = 0;
    var falseAlarms = [];
    var number = {};
    ORDER.forEach(function (id, i) {
      number[id] = i + 1;
    });

    sentences.forEach(function (s) {
      var id = s.dataset.id;
      var on = s.getAttribute("aria-pressed") === "true";
      s.removeAttribute("role");
      s.removeAttribute("tabindex");
      s.removeAttribute("aria-pressed");
      if (FLAWS[id]) {
        if (on) found++;
        s.classList.add(on ? "is-found" : "is-missed");
        var sup = el("sup", "", String(number[id]));
        s.appendChild(sup);
      } else if (on) {
        s.classList.add("is-false");
        falseAlarms.push(id);
      }
    });

    var list = document.getElementById("stf-answers");
    list.textContent = "";
    ORDER.forEach(function (id) {
      var f = FLAWS[id];
      var li = el("li");
      var h = el("h3", "", number[id] + ". " + f.title);
      var wasFound = !revealOnly && sentences.some(function (s) {
        return s.dataset.id === id && s.classList.contains("is-found");
      });
      if (!revealOnly) {
        var tag = el("span", "stf-tag " + (wasFound ? "stf-tag--found" : "stf-tag--missed"), wasFound ? "Found" : "Missed");
        h.appendChild(tag);
      }
      li.appendChild(h);
      li.appendChild(el("p", "", f.why));
      var fix = el("p", "stf-fix");
      fix.appendChild(el("strong", "", "Instead: "));
      fix.appendChild(document.createTextNode(f.fix));
      li.appendChild(fix);
      list.appendChild(li);
    });

    var falseBox = document.getElementById("stf-false");
    falseBox.textContent = "";
    falseBox.hidden = falseAlarms.length === 0;
    if (falseAlarms.length) {
      falseBox.appendChild(el("h2", "tools-section-title", "Sentences you marked that are fine"));
      var ul = el("ul");
      falseAlarms.forEach(function (id) {
        var s = root.querySelector('.stf-s[data-id="' + id + '"]');
        var li = el("li");
        li.appendChild(el("em", "", s.textContent.trim()));
        li.appendChild(document.createTextNode(" " + FINE[id]));
        ul.appendChild(li);
      });
      falseBox.appendChild(ul);
    }

    var score = document.getElementById("stf-score");
    var verdict = document.getElementById("stf-verdict");
    if (revealOnly) {
      score.textContent = "The eight problems are highlighted";
      verdict.textContent = "Each one is numbered in the paper and explained below.";
    } else {
      score.textContent = "You found " + found + " of 8";
      var extra = falseAlarms.length ? " You also marked " + falseAlarms.length + (falseAlarms.length === 1 ? " sentence that is fine." : " sentences that are fine.") : "";
      var msg =
        found === 8
          ? "Every one. You would be a tough reviewer."
          : found >= 6
          ? "A careful review. The ones you missed are highlighted in yellow."
          : found >= 3
          ? "A good start. Data leakage and test-set tuning are the ones that most often slip through."
          : "These are easy to miss on a first read, which is why they keep getting published.";
      verdict.textContent = msg + extra;
    }

    root.querySelector(".stf-legend").hidden = !!revealOnly;
    document.getElementById("stf-results").hidden = false;
    checkBtn.hidden = true;
    revealBtn.hidden = true;
    count.hidden = true;
    resetBtn.hidden = false;
    var summary = document.getElementById("stf-summary");
    summary.focus({ preventScroll: true });
    summary.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }

  function reset() {
    checked = false;
    root.classList.remove("is-checked");
    sentences.forEach(function (s) {
      s.classList.remove("is-found", "is-missed", "is-false");
      var sup = s.querySelector("sup");
      if (sup) sup.remove();
      s.setAttribute("role", "button");
      s.setAttribute("tabindex", "0");
      s.setAttribute("aria-pressed", "false");
    });
    document.getElementById("stf-results").hidden = true;
    checkBtn.hidden = false;
    revealBtn.hidden = false;
    count.hidden = false;
    resetBtn.hidden = true;
    updateCount();
    root.querySelector(".stf-paper").scrollIntoView({ block: "start" });
    sentences[0].focus({ preventScroll: true });
  }

  checkBtn.addEventListener("click", function () {
    check(false);
  });
  revealBtn.addEventListener("click", function () {
    sentences.forEach(function (s) {
      s.setAttribute("aria-pressed", "false");
    });
    check(true);
  });
  resetBtn.addEventListener("click", reset);
  updateCount();
})();
