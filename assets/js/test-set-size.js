// Test set size calculator: confidence interval width, test set size, and paired comparison power.
// Everything runs in the browser; nothing is sent anywhere.
(function () {
  "use strict";

  // ---- Statistics ------------------------------------------------------------------------------

  // Log gamma (Lanczos approximation, g = 7).
  var LANCZOS = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  function logGamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
    x -= 1;
    var a = LANCZOS[0];
    var t = x + 7.5;
    for (var i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }

  // Continued fraction for the regularized incomplete beta function (Numerical Recipes, betacf).
  function betaContinuedFraction(a, b, x) {
    var tiny = 1e-300;
    var qab = a + b;
    var qap = a + 1;
    var qam = a - 1;
    var c = 1;
    var d = 1 - (qab * x) / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    var h = d;
    for (var m = 1; m <= 300; m++) {
      var m2 = 2 * m;
      var aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c;
      if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c;
      if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      var del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  }

  function incompleteBeta(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return (front * betaContinuedFraction(a, b, x)) / a;
    return 1 - (front * betaContinuedFraction(b, a, 1 - x)) / b;
  }

  // Student t cumulative distribution function.
  function tCdf(t, df) {
    var tail = 0.5 * incompleteBeta(df / 2, 0.5, df / (df + t * t));
    return t >= 0 ? 1 - tail : tail;
  }

  // Student t quantile by bisection (p between 0.5 and 1).
  function tQuantile(p, df) {
    var lo = 0;
    var hi = 1;
    while (tCdf(hi, df) < p) hi *= 2;
    for (var i = 0; i < 100; i++) {
      var mid = (lo + hi) / 2;
      if (tCdf(mid, df) < p) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  function halfWidth(n, sd, conf) {
    return (tQuantile(1 - (1 - conf) / 2, n - 1) * sd) / Math.sqrt(n);
  }

  function casesForMargin(sd, margin, conf) {
    for (var n = 2; n <= 100000; n++) {
      if (halfWidth(n, sd, conf) <= margin) return n;
    }
    return null;
  }

  function casesForComparison(delta, sd, alpha, power) {
    for (var n = 2; n <= 100000; n++) {
      var df = n - 1;
      var needed = Math.pow(((tQuantile(1 - alpha / 2, df) + tQuantile(power, df)) * sd) / delta, 2);
      if (n >= needed) return n;
    }
    return null;
  }

  // ---- Page ------------------------------------------------------------------------------------

  function $(id) {
    return document.getElementById(id);
  }
  function num(id) {
    return parseFloat($(id).value);
  }
  function fmt(x, digits) {
    return x.toFixed(digits === undefined ? 3 : digits);
  }
  function pct(x) {
    return Math.round(x * 100) + "%";
  }
  function setError(outId, reportId, message) {
    $(outId).textContent = "";
    $(reportId).textContent = message;
    $(reportId).classList.add("tss-error");
  }
  function setResult(outId, reportId, big, sentence) {
    $(outId).textContent = big;
    $(reportId).textContent = sentence;
    $(reportId).classList.remove("tss-error");
  }

  function updatePrecision() {
    var n = Math.round(num("p-n"));
    var sd = num("p-sd");
    var conf = num("p-conf");
    if (!(n >= 2) || !(sd >= 0)) return setError("p-out", "p-report", "Enter at least 2 cases and a standard deviation of 0 or more.");
    var h = halfWidth(n, sd, conf);
    setResult(
      "p-out",
      "p-report",
      "± " + fmt(h),
      "With " + n + " test cases and a standard deviation of " + sd + ", the " + pct(conf) + " confidence interval for the mean is the mean ± " + fmt(h) + "."
    );
  }

  function updateSize() {
    var sd = num("s-sd");
    var margin = num("s-h");
    var conf = num("s-conf");
    if (!(sd > 0) || !(margin > 0)) return setError("s-out", "s-report", "Enter a standard deviation and a margin above 0.");
    var n = casesForMargin(sd, margin, conf);
    if (n === null) return setError("s-out", "s-report", "More than 100,000 cases. Try a larger margin.");
    setResult(
      "s-out",
      "s-report",
      n + " cases",
      "A test set of " + n + " cases, with a standard deviation of " + sd + ", gives a " + pct(conf) + " confidence interval of the mean ± " + fmt(halfWidth(n, sd, conf)) + " or narrower."
    );
  }

  function updateCompare() {
    var delta = num("c-delta");
    var sd = num("c-sd");
    var alpha = num("c-alpha");
    var power = num("c-power");
    if (!(delta > 0) || !(sd > 0)) return setError("c-out", "c-report", "Enter an improvement and a standard deviation above 0.");
    var n = casesForComparison(delta, sd, alpha, power);
    if (n === null) return setError("c-out", "c-report", "More than 100,000 cases. The improvement is too small to detect.");
    setResult(
      "c-out",
      "c-report",
      n + " cases",
      "With " + n + " cases scored by both methods, a paired t-test at significance level " + alpha + " detects an improvement of " + delta + " with " + pct(power) + " power, if the per-case difference has a standard deviation of " + sd + "."
    );
  }

  // Parse pasted scores: one case per line, one or two numeric columns.
  var estimate = null;
  function updateEstimate() {
    estimate = null;
    $("e-use").disabled = true;
    var rows = $("e-data")
      .value.split(/\r?\n/)
      .map(function (line) {
        return line
          .trim()
          .split(/[\s,;]+/)
          .filter(Boolean)
          .map(Number);
      })
      .filter(function (row) {
        return row.length > 0 && row.every(isFinite);
      });
    var out = $("e-out");
    if (rows.length < 3) {
      out.textContent = "Paste at least three cases.";
      return;
    }
    var paired = rows.every(function (row) {
      return row.length >= 2;
    });
    function stats(values) {
      var n = values.length;
      var mean = values.reduce(function (s, v) {
        return s + v;
      }, 0) / n;
      var variance =
        values.reduce(function (s, v) {
          return s + (v - mean) * (v - mean);
        }, 0) /
        (n - 1);
      return { n: n, mean: mean, sd: Math.sqrt(variance) };
    }
    var first = stats(
      rows.map(function (row) {
        return row[0];
      })
    );
    estimate = { sd: first.sd, n: first.n };
    var text = first.n + " cases. Mean " + fmt(first.mean) + ", standard deviation " + fmt(first.sd) + ".";
    if (paired) {
      var diff = stats(
        rows.map(function (row) {
          return row[0] - row[1];
        })
      );
      estimate.sdDiff = diff.sd;
      estimate.meanDiff = diff.mean;
      text +=
        " Per-case difference (first column minus second): mean " + fmt(diff.mean) + ", standard deviation " + fmt(diff.sd) + ".";
    }
    var low = rows.filter(function (row) {
      return row[0] < 0.5;
    }).length;
    if (low > 0) text += " " + low + " case" + (low > 1 ? "s score" : " scores") + " below 0.5, so check for failures before trusting the mean.";
    out.textContent = text;
    $("e-use").disabled = false;
  }

  function useEstimate() {
    if (!estimate) return;
    var sd = fmt(estimate.sd);
    $("p-sd").value = sd;
    $("s-sd").value = sd;
    $("p-n").value = estimate.n;
    if (estimate.sdDiff !== undefined) $("c-sd").value = fmt(estimate.sdDiff);
    updateAll();
  }

  function updateAll() {
    updatePrecision();
    updateSize();
    updateCompare();
  }

  // Tabs.
  var tabs = Array.prototype.slice.call(document.querySelectorAll('#tss [role="tab"]'));
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (tab, i) {
    tab.tabIndex = i === 0 ? 0 : -1;
    tab.addEventListener("click", function () {
      select(tab);
    });
    tab.addEventListener("keydown", function (event) {
      var step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      var next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  ["p-n", "p-sd", "p-conf"].forEach(function (id) {
    $(id).addEventListener("input", updatePrecision);
  });
  ["s-sd", "s-h", "s-conf"].forEach(function (id) {
    $(id).addEventListener("input", updateSize);
  });
  ["c-delta", "c-sd", "c-alpha", "c-power"].forEach(function (id) {
    $(id).addEventListener("input", updateCompare);
  });
  $("e-data").addEventListener("input", updateEstimate);
  $("e-use").addEventListener("click", useEstimate);

  // Expose the statistics for testing from the console.
  window.testSetSize = { tCdf: tCdf, tQuantile: tQuantile, halfWidth: halfWidth, casesForMargin: casesForMargin, casesForComparison: casesForComparison };

  updateAll();
})();
