---
layout: page
title: Trace faster than SeqSeg
permalink: /tools/seqseg-challenge/
description: Race SeqSeg along a coronary artery. Click along the left anterior descending artery in a real coronary CT, get scored against an expert reference, and watch how the neural network traced the same vessel.
nav: false
og_image: assets/data/seqseg-challenge/challenge.jpg
og_image_alt: "Coronary arteries in a filtered projection of a coronary CT"
_styles: |
  .ch { display: grid; gap: 1.25rem; }
  .ch-notice { border-left: 3px solid var(--global-theme-color); padding: 0.5rem 0 0.5rem 1rem; color: var(--global-text-color-light); font-size: 0.95rem; }
  .ch-notice p { margin: 0; }
  .ch-stage { position: relative; background: #000; border-radius: 10px; overflow: hidden; max-width: 760px; width: 100%; margin: 0 auto; touch-action: manipulation; }
  .ch-stage canvas { display: block; width: 100%; height: auto; cursor: crosshair; }
  .ch-stage.is-idle canvas, .ch-stage.is-done canvas { cursor: default; }
  .ch-hud { position: absolute; top: 0.6rem; left: 0.6rem; right: 0.6rem; display: flex; justify-content: space-between; gap: 0.5rem; pointer-events: none; font-variant-numeric: tabular-nums; }
  .ch-hud span { background: rgba(0, 0, 0, 0.65); color: #fff; border-radius: 6px; padding: 0.2rem 0.55rem; font-size: 0.9rem; }
  .ch-clock { font-size: 1.15rem !important; font-weight: 700; }
  .ch-overlay { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(0, 0, 0, 0.78); color: #fff; text-align: center; padding: 1rem; }
  .ch-overlay p { margin: 0 0 1rem; max-width: 28rem; color: #fff !important; }
  .ch-overlay strong { display: block; font-size: 1.4rem; margin-bottom: 0.5rem; color: #fff !important; }
  .ch-bar { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.5rem; }
  .ch button { font: inherit; font-size: 0.95rem; padding: 0.4rem 0.9rem; border-radius: 6px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; }
  .ch button:hover:not(:disabled) { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .ch button:disabled { opacity: 0.5; cursor: not-allowed; }
  .ch button.ch-go { background: var(--global-theme-color); border-color: var(--global-theme-color); color: #fff; font-weight: 600; font-size: 1.05rem; padding: 0.55rem 1.4rem; }
  .ch button.ch-go:hover { color: #fff; filter: brightness(1.08); }
  .ch-results { display: grid; gap: 1rem; }
  .ch-scores { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.75rem; }
  .ch-score { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 0.9rem 1.1rem; background: var(--global-card-bg-color); }
  .ch-score h3 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 0.35rem; display: flex; align-items: center; gap: 0.4rem; }
  .ch-score h3::before { content: ""; width: 0.8rem; height: 0.25rem; border-radius: 2px; background: var(--swatch); }
  .ch-score .ch-big { font-size: 1.7rem; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.2; }
  .ch-score p { margin: 0.2rem 0 0; font-size: 0.9rem; color: var(--global-text-color-light); }
  .ch-verdict { font-size: 1.1rem; margin: 0; }
  .ch-legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; font-size: 0.85rem; color: var(--global-text-color-light); justify-content: center; }
  .ch-legend span::before { content: ""; display: inline-block; width: 0.9rem; height: 0.25rem; border-radius: 2px; margin-right: 0.35rem; vertical-align: 0.15rem; background: var(--swatch); }
  .ch-explain { font-size: 0.95rem; color: var(--global-text-color-light); min-height: 3em; text-align: center; margin: 0; }
  .ch-status { font-size: 0.85rem; color: var(--global-text-color-light); text-align: center; margin: 0; min-height: 1.2em; }
  .ch details summary { cursor: pointer; color: var(--global-theme-color); }
  .ch details p { font-size: 0.95rem; }
  .ch [hidden] { display: none !important; }
---

<p class="tools-back"><a href="{{ '/tools/' | relative_url }}">← All tools</a></p>

<div class="ch" id="ch" data-src="{{ '/assets/data/seqseg-challenge/challenge.json' | relative_url }}" data-image="{{ '/assets/data/seqseg-challenge/challenge.jpg' | relative_url }}">
  <p>This is a real coronary CT, seen from the front, with the heart chambers filtered out so the arteries stand out. Start at the green dot and click along the <strong>left anterior descending artery (LAD)</strong> down to where it ends, near the tip of the heart. Your trace is scored against an expert's reference, and timed against <a href="{{ '/tools/seqseg/' | relative_url }}">SeqSeg</a>, the neural network that traced the same artery.</p>

  <div class="ch-stage is-idle" id="ch-stage">
    <canvas id="ch-canvas" width="728" height="709" aria-label="Coronary CT projection. Click along the artery to trace it."></canvas>
    <div class="ch-hud" aria-hidden="true"><span class="ch-clock" id="ch-clock">0.0 s</span><span id="ch-points">0 points</span></div>
    <div class="ch-overlay" id="ch-intro">
      <div>
        <strong>Ready?</strong>
        <p>The clock starts when you press Start.</p>
        <button type="button" class="ch-go" id="ch-start" disabled>Loading…</button>
      </div>
    </div>
  </div>

  <div class="ch-bar" id="ch-controls" hidden>
    <button type="button" id="ch-undo" disabled>Undo last point</button>
    <button type="button" class="ch-go" id="ch-done" disabled>Done</button>
  </div>
  <p class="ch-status" id="ch-status" aria-live="polite"></p>

  <div class="ch-results" id="ch-results" hidden>
    <h2 class="tools-section-title">How you did</h2>
    <p class="ch-verdict" id="ch-verdict" role="status" aria-live="polite" tabindex="-1"></p>
    <div class="ch-scores">
      <div class="ch-score" style="--swatch: #ffd23f">
        <h3>You</h3>
        <div class="ch-big" id="ch-you-score"></div>
        <p id="ch-you-detail"></p>
      </div>
      <div class="ch-score" style="--swatch: #4cc9f0">
        <h3>SeqSeg</h3>
        <div class="ch-big" id="ch-seqseg-score"></div>
        <p id="ch-seqseg-detail"></p>
      </div>
    </div>
    <div class="ch-legend" aria-hidden="true">
      <span style="--swatch: rgba(61, 220, 132, 0.6)">Expert reference (LAD)</span>
      <span style="--swatch: #ffd23f">Your trace</span>
      <span style="--swatch: #4cc9f0">SeqSeg</span>
      <span style="--swatch: rgba(255,255,255,0.6)">Rest of the reference tree</span>
    </div>
    <p class="ch-explain" id="ch-explain" aria-live="polite"></p>
    <div class="ch-bar">
      <button type="button" id="ch-replay">Replay the race</button>
      <button type="button" id="ch-speed" aria-label="Replay speed">Speed: 2×</button>
      <button type="button" id="ch-tree" aria-pressed="false">Show the whole tree</button>
      <button type="button" id="ch-again">Try again</button>
      <button type="button" id="ch-share">Copy my result</button>
    </div>
  </div>

  <details>
    <summary>How the scoring and the race work</summary>
    <p><strong>The image.</strong> The scan is case 0066_H_CORO_H from the <a href="https://www.vascularmodel.com">Vascular Model Repository</a>, the same example scan as on the <a href="{{ '/tools/seqseg/' | relative_url }}">Try SeqSeg</a> page. Large bright structures such as the heart chambers were removed with a morphological top-hat filter, and the result was projected from the front (a maximum intensity projection). The artery is really curved in 3D, so in this view it can cross other vessels.</p>
    <p><strong>Your score.</strong> The reference is the expert centerline of the LAD from the repository, from the green dot to its end (about 15 cm long). <em>Coverage</em> is the share of the reference that lies within 2 mm of your trace in this view, and <em>accuracy</em> is the share of your trace that lies within 2 mm of the reference. The score combines the two (their harmonic mean), so tracing too little and tracing the wrong vessel both cost points.</p>
    <p><strong>Playing.</strong> The game needs a mouse, trackpad or touch screen. Enter finishes a trace, and Backspace removes the last point.</p>
    <p><strong>SeqSeg.</strong> SeqSeg's run was recorded in this site's browser version on a Mac with WebGPU, from the same seed point, and is replayed with its real timing. It works in 3D: at each step it cuts a box around the vessel, segments it with a neural network, and picks the next point along the centerline. Its path is projected into this view and scored the same way. On another computer it may run faster or slower.</p>
  </details>
</div>

<p class="ch-status" style="text-align:left">Scan and reference centerline: case 0066_H_CORO_H of the <a href="https://www.vascularmodel.com">Vascular Model Repository</a> (Wilson, Ortiz and Johnson, J. Med. Devices 7(4), 2013), provided for research and development use. See its <a href="{{ '/assets/data/seqseg_example_LICENSE.txt' | relative_url }}">license</a>. The data was provided in whole or in part with Federal funds from the National Library of Medicine under Grant No. R01LM013120, and the National Heart, Lung, and Blood Institute, National Institutes of Health, Department of Health and Human Services, under Contract No. HHSN268201100035C.</p>

<script src="{{ '/assets/js/seqseg-challenge.js' | relative_url }}?v=4"></script>
