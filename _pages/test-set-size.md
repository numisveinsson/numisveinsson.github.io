---
layout: page
title: Test set size calculator
permalink: /tools/test-set-size/
description: Work out how many test cases a segmentation study needs, how precise a mean Dice score will be, and how many cases it takes to show that one method beats another.
nav: false
_styles: |
  .tss { display: grid; gap: 1.5rem; }
  .tss-notice { border-left: 3px solid var(--global-theme-color); padding: 0.5rem 0 0.5rem 1rem; color: var(--global-text-color-light); font-size: 0.95rem; }
  .tss-notice p { margin: 0; }
  .tss-tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .tss-tabs button { font: inherit; font-size: 0.95rem; padding: 0.4rem 0.9rem; border-radius: 999px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; }
  .tss-tabs button[aria-selected="true"] { border-color: var(--global-theme-color); background: var(--global-theme-color); color: var(--global-hover-text-color); }
  .tss-panel { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 1.25rem; background: var(--global-card-bg-color); display: grid; gap: 1rem; }
  .tss-panel h2 { font-size: 1.15rem; margin: 0; }
  .tss-panel > p { margin: 0; color: var(--global-text-color-light); }
  .tss-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 0.25rem 1.25rem; }
  .tss-fields label { display: grid; grid-row: span 3; grid-template-rows: subgrid; align-items: end; gap: 0.25rem; margin: 0; font-size: 0.9rem; font-weight: 600; }
  .tss-fields small { align-self: start; margin-bottom: 0.6rem; }
  .tss-fields input, .tss-fields select { height: 2.3rem; }
  .tss-fields small { font-weight: normal; color: var(--global-text-color-light); }
  .tss input, .tss select, .tss textarea { font: inherit; font-weight: normal; padding: 0.35rem 0.5rem; border: 1px solid var(--global-divider-color); border-radius: 6px; background: var(--global-bg-color); color: var(--global-text-color); width: 100%; }
  .tss textarea { min-height: 7rem; font-family: var(--global-code-font, monospace); font-size: 0.85rem; }
  .tss-answer { border-left: 3px solid var(--global-theme-color); padding: 0.25rem 0 0.25rem 1rem; }
  .tss-answer strong { font-size: 1.6rem; font-variant-numeric: tabular-nums; display: block; }
  .tss-answer p { margin: 0.25rem 0 0; }
  .tss-report { font-size: 0.9rem; color: var(--global-text-color-light); }
  .tss-error { color: var(--global-danger-block-title); }
  .tss [hidden] { display: none !important; }
---

<p class="tools-back"><a href="{{ '/tools/' | relative_url }}">← All tools</a></p>

<div class="tss" id="tss">
  <div class="tss-notice">
    <p>Nothing is uploaded: every number stays in your browser. The results are planning estimates, not a substitute for a statistician on a study that matters.</p>
  </div>

  <p>Most segmentation papers report a mean Dice score on a test set, but few say how many cases that test set needs. This calculator answers three questions before you collect data: how precise your mean will be, how many cases you need for a given precision, and how many you need to show that your method beats another one.</p>

  <div class="tss-tabs" role="tablist" aria-label="Question">
    <button type="button" role="tab" id="tab-precision" aria-controls="panel-precision" aria-selected="true">How precise is my mean?</button>
    <button type="button" role="tab" id="tab-size" aria-controls="panel-size" aria-selected="false">How many cases do I need?</button>
    <button type="button" role="tab" id="tab-compare" aria-controls="panel-compare" aria-selected="false">Can I show my method is better?</button>
  </div>

  <section class="tss-panel" role="tabpanel" id="panel-precision" aria-labelledby="tab-precision">
    <h2>How precise will the mean score be?</h2>
    <p>The confidence interval around a mean shrinks with the square root of the number of cases.</p>
    <div class="tss-fields">
      <label>Number of test cases <input type="number" id="p-n" min="2" step="1" value="30"></label>
      <label>Standard deviation of the score across cases <input type="number" id="p-sd" min="0" step="0.005" value="0.05"><small>Dice of a good model is often 0.03 to 0.10. Estimate it below.</small></label>
      <label>Confidence level <select id="p-conf"><option value="0.90">90%</option><option value="0.95" selected>95%</option><option value="0.99">99%</option></select></label>
    </div>
    <div class="tss-answer" role="status" aria-live="polite">
      <strong id="p-out"></strong>
      <p class="tss-report" id="p-report"></p>
    </div>
  </section>

  <section class="tss-panel" role="tabpanel" id="panel-size" aria-labelledby="tab-size" hidden>
    <h2>How many test cases do I need?</h2>
    <p>Pick how close the reported mean should be to the true mean, and get the smallest test set that achieves it.</p>
    <div class="tss-fields">
      <label>Standard deviation of the score across cases <input type="number" id="s-sd" min="0" step="0.005" value="0.05"></label>
      <label>Margin of error (half-width of the interval) <input type="number" id="s-h" min="0" step="0.005" value="0.02"><small>For example 0.02 to report Dice as 0.85 ± 0.02.</small></label>
      <label>Confidence level <select id="s-conf"><option value="0.90">90%</option><option value="0.95" selected>95%</option><option value="0.99">99%</option></select></label>
    </div>
    <div class="tss-answer" role="status" aria-live="polite">
      <strong id="s-out"></strong>
      <p class="tss-report" id="s-report"></p>
    </div>
  </section>

  <section class="tss-panel" role="tabpanel" id="panel-compare" aria-labelledby="tab-compare" hidden>
    <h2>How many cases to show one method beats another?</h2>
    <p>When both methods run on the same cases, what matters is the spread of the per-case difference, which is usually much smaller than the spread of either score. This uses a two-sided paired t-test.</p>
    <div class="tss-fields">
      <label>Smallest improvement worth detecting <input type="number" id="c-delta" min="0" step="0.005" value="0.01"><small>For example 0.01 Dice.</small></label>
      <label>Standard deviation of the per-case difference <input type="number" id="c-sd" min="0" step="0.005" value="0.03"><small>Paste two columns below to estimate it.</small></label>
      <label>Significance level <select id="c-alpha"><option value="0.01">0.01</option><option value="0.05" selected>0.05</option><option value="0.10">0.10</option></select></label>
      <label>Power <select id="c-power"><option value="0.8" selected>80%</option><option value="0.9">90%</option><option value="0.95">95%</option></select></label>
    </div>
    <div class="tss-answer" role="status" aria-live="polite">
      <strong id="c-out"></strong>
      <p class="tss-report" id="c-report"></p>
    </div>
  </section>

  <section class="tss-panel" aria-labelledby="est-title">
    <h2 id="est-title">Estimate the standard deviation from your own scores</h2>
    <p>Paste per-case scores from a validation set or a pilot run, one case per line. With two columns (your method, then the baseline) you also get the spread of the difference. Commas, tabs and spaces all work.</p>
    <textarea id="e-data" aria-label="Per-case scores" placeholder="0.91, 0.89&#10;0.87, 0.86&#10;0.93, 0.90"></textarea>
    <div class="tss-answer" role="status" aria-live="polite">
      <p id="e-out">Paste at least three cases.</p>
    </div>
    <p><button type="button" id="e-use" disabled>Use these numbers above</button></p>
  </section>

  <details>
    <summary>How it works, and when to be careful</summary>
    <p><strong>Precision.</strong> The interval is the mean ± t × SD / √n, where t is the Student t quantile with n − 1 degrees of freedom. <strong>Test set size</strong> is the smallest n whose interval is no wider than the margin you ask for. <strong>Comparing methods</strong> uses the standard approximation for a paired t-test, n ≥ ((t<sub>1−α/2</sub> + t<sub>power</sub>) × SD<sub>diff</sub> / δ)², solved with the t quantiles at n − 1 degrees of freedom.</p>
    <p><strong>Count patients, not images.</strong> Scans or slices from the same patient are not independent, so n is the number of patients. <strong>Failures skew the mean.</strong> Dice is bounded at 1, and a few failed cases near 0 make the distribution lopsided. If your pilot scores include failures, also report the median and the number of failures, and check the interval with a bootstrap. <strong>The SD is an estimate.</strong> With a small pilot set, the SD itself is uncertain; rounding it up gives a safer test set size. <strong>Several comparisons</strong> (many baselines or many structures) need a stricter significance level, for example Bonferroni.</p>
  </details>
</div>

<script src="{{ '/assets/js/test-set-size.js' | relative_url }}?v=1"></script>
