---
layout: page
title: Spot the flaw
permalink: /tools/spot-the-flaw/
description: A short made-up segmentation paper with eight planted problems, from data leakage to tuning on the test set. Click the sentences you would question in peer review, then check your answers.
nav: false
_styles: |
  .stf { display: grid; gap: 1.5rem; }
  .stf-notice { border-left: 3px solid var(--global-theme-color); padding: 0.5rem 0 0.5rem 1rem; color: var(--global-text-color-light); font-size: 0.95rem; }
  .stf-notice p { margin: 0; }
  .stf-paper { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 1.5rem 1.75rem; background: var(--global-card-bg-color); font-family: var(--global-serif-font, Georgia, serif); line-height: 1.75; }
  .stf-paper h2 { font-size: 1.25rem; margin: 0 0 0.25rem; }
  .stf-paper h3 { font-size: 1rem; text-transform: uppercase; letter-spacing: 0.06em; margin: 1.25rem 0 0.25rem; color: var(--global-text-color-light); }
  .stf-paper p { margin: 0; }
  .stf-byline { font-size: 0.9rem; color: var(--global-text-color-light); }
  .stf-s { cursor: pointer; border-radius: 3px; padding: 0.05em 0.1em; box-decoration-break: clone; -webkit-box-decoration-break: clone; transition: background-color 0.15s ease; }
  .stf-s:hover { background: color-mix(in srgb, var(--global-theme-color) 10%, transparent); }
  .stf-s:focus-visible { outline: 2px solid var(--global-theme-color); outline-offset: 1px; }
  .stf-s[aria-pressed="true"] { background: color-mix(in srgb, var(--global-theme-color) 22%, transparent); text-decoration: underline; text-decoration-color: var(--global-theme-color); text-decoration-thickness: 2px; text-underline-offset: 3px; }
  .stf.is-checked .stf-s { cursor: default; }
  .stf.is-checked .stf-s:hover { background: none; }
  .stf-s.is-found { background: color-mix(in srgb, #2e9e5b 22%, transparent) !important; text-decoration: none; }
  .stf-s.is-missed { background: color-mix(in srgb, #d9a400 25%, transparent) !important; text-decoration: none; }
  .stf-s.is-false { background: none !important; text-decoration: line-through; text-decoration-color: var(--global-text-color-light); }
  .stf-s sup { font-family: var(--global-font, sans-serif); font-weight: 700; font-size: 0.7em; margin-left: 0.15em; color: var(--global-theme-color); }
  .stf-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; }
  .stf button.stf-btn { font: inherit; font-size: 0.95rem; padding: 0.4rem 0.9rem; border-radius: 6px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; }
  .stf button.stf-btn:hover:not(:disabled) { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .stf button.stf-btn--primary { background: var(--global-theme-color); border-color: var(--global-theme-color); color: var(--global-hover-text-color); }
  .stf button.stf-btn--primary:hover:not(:disabled) { color: var(--global-hover-text-color); filter: brightness(1.08); }
  .stf button.stf-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .stf-count { font-size: 0.9rem; color: var(--global-text-color-light); font-variant-numeric: tabular-nums; }
  .stf-result { border-left: 3px solid var(--global-theme-color); padding: 0.25rem 0 0.25rem 1rem; }
  .stf-result strong.stf-big { font-size: 1.5rem; display: block; font-variant-numeric: tabular-nums; }
  .stf-result p { margin: 0.25rem 0 0; }
  .stf-legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; font-size: 0.85rem; color: var(--global-text-color-light); margin-top: 0.5rem; }
  .stf-legend span::before { content: ""; display: inline-block; width: 0.8em; height: 0.8em; border-radius: 2px; margin-right: 0.35em; vertical-align: -0.05em; }
  .stf-legend .l-found::before { background: color-mix(in srgb, #2e9e5b 45%, transparent); }
  .stf-legend .l-missed::before { background: color-mix(in srgb, #d9a400 50%, transparent); }
  .stf-legend .l-false::before { border: 1px solid var(--global-text-color-light); }
  .stf-answers { display: grid; gap: 0.75rem; padding: 0; margin: 0; list-style: none; counter-reset: flaw; }
  .stf-answers li { border: 1px solid var(--global-divider-color); border-radius: 8px; padding: 0.75rem 1rem; background: var(--global-card-bg-color); }
  .stf-answers h3 { font-size: 1rem; margin: 0 0 0.25rem; }
  .stf-answers h3 .stf-tag { font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; margin-left: 0.5rem; padding: 0.1rem 0.4rem; border-radius: 4px; vertical-align: 0.1em; }
  .stf-tag--found { background: color-mix(in srgb, #2e9e5b 22%, transparent); }
  .stf-tag--missed { background: color-mix(in srgb, #d9a400 25%, transparent); }
  .stf-answers p { margin: 0.25rem 0 0; font-size: 0.95rem; }
  .stf-answers .stf-fix { color: var(--global-text-color-light); }
  .stf-false { font-size: 0.95rem; }
  .stf-false ul { margin: 0.25rem 0 0; padding-left: 1.1rem; }
  .stf [hidden] { display: none !important; }
  @media (prefers-reduced-motion: reduce) { .stf-s { transition: none; } }
---

<p class="tools-back"><a href="{{ '/tools/' | relative_url }}">← All tools</a></p>

<div class="stf" id="stf">
  <div class="stf-notice">
    <p>The paper below is made up, but every problem in it turns up in real submissions. It takes about five minutes.</p>
  </div>

  <p>You are reviewing this short paper. It has <strong>eight problems</strong> that would change how much you trust the results, and a few sentences that are fine. Click or tap each sentence you would question, then check your answers.</p>

  <article class="stf-paper" aria-label="Made-up paper to review">
    <h2>A deep network for automatic aorta segmentation in CT</h2>
    <p class="stf-byline">Methods and results, abridged</p>

    <h3>Data</h3>
    <p>
      <span class="stf-s" data-id="single">We collected 40 contrast-enhanced abdominal CT scans from patients treated at one hospital between 2019 and 2022.</span>
      <span class="stf-s" data-id="labels">A radiologist outlined the aorta in the first 10 scans; to save time, labels for the other 30 were made by correcting the output of an early version of our network.</span>
      <span class="stf-s" data-id="clip">Intensities were clipped to −200 to 400 HU and scaled to the range 0 to 1.</span>
      <span class="stf-s" data-id="split">We then cut every scan into 2D axial slices and split the 9,600 slices at random into training (70%), validation (10%) and test (20%) sets.</span>
    </p>

    <h3>Training</h3>
    <p>
      <span class="stf-s" data-id="optim">The network was trained with the Adam optimiser and a Dice plus cross-entropy loss for 200 epochs.</span>
      <span class="stf-s" data-id="tune">We tried 24 combinations of learning rate and network depth and report the one with the highest Dice on the test set.</span>
      <span class="stf-s" data-id="baseline">For comparison, we trained a standard U-Net once, with its default settings.</span>
    </p>

    <h3>Results</h3>
    <p>
      <span class="stf-s" data-id="exclude">Slices from two patients, in which our method lost the aorta below the kidneys, were left out of the evaluation as outliers.</span>
      <span class="stf-s" data-id="mean">Our method reached a mean Dice of 0.947, against 0.931 for the U-Net.</span>
      <span class="stf-s" data-id="test">The improvement is statistically significant (p = 0.03, two-sample t-test over all test slices).</span>
      <span class="stf-s" data-id="speed">Segmenting one scan takes 0.8 seconds on a single GPU.</span>
      <span class="stf-s" data-id="code">The code and trained weights are available online.</span>
      <span class="stf-s" data-id="claim">These results show that the method is ready for clinical use in any hospital.</span>
    </p>
  </article>

  <div class="stf-bar">
    <button type="button" class="stf-btn stf-btn--primary" id="stf-check" disabled>Check my answers</button>
    <button type="button" class="stf-btn" id="stf-reset" hidden>Try again</button>
    <button type="button" class="stf-btn" id="stf-reveal">Show the answers</button>
    <span class="stf-count" id="stf-count" aria-live="polite">0 sentences marked</span>
  </div>

  <div id="stf-results" hidden>
    <div class="stf-result" role="status" aria-live="polite" tabindex="-1" id="stf-summary">
      <strong class="stf-big" id="stf-score"></strong>
      <p id="stf-verdict"></p>
      <div class="stf-legend" aria-hidden="true"><span class="l-found">Found</span><span class="l-missed">Missed</span><span class="l-false">Marked, but fine</span></div>
    </div>
    <h2 class="tools-section-title">The eight problems</h2>
    <ol class="stf-answers" id="stf-answers"></ol>
    <div class="stf-false" id="stf-false" hidden></div>
    <p>Two tools on this site help with the fixes: the <a href="{{ '/tools/test-set-size/' | relative_url }}">test set size calculator</a> for intervals and paired comparisons, and the <a href="{{ '/tools/reproducibility/' | relative_url }}">reproducibility README builder</a> for sharing splits, code and weights.</p>
  </div>
</div>

<script src="{{ '/assets/js/spot-the-flaw.js' | relative_url }}?v=2"></script>
