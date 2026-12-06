---
layout: page
title: How SeqSeg traces a vessel
permalink: /tools/seqseg/how-it-works/
description: Watch SeqSeg trace a coronary artery step by step, live in your browser. See the box it cuts at each step, what its neural network predicts, where the vessel leaves the box, and how it picks the next point.
nav: false
og_image: assets/data/seqseg-challenge/challenge.jpg
og_image_alt: "Coronary arteries in a filtered projection of a coronary CT"
_styles: |
  .sx { display: grid; gap: 1.25rem; }
  .sx-loop { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.5rem; counter-reset: loop; }
  .sx-loop li { counter-increment: loop; border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 0.6rem 0.75rem; background: var(--global-card-bg-color); font-size: 0.88rem; line-height: 1.35; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
  .sx-loop li::before { content: counter(loop); display: inline-grid; place-items: center; width: 1.4rem; height: 1.4rem; border-radius: 50%; background: var(--global-divider-color); color: var(--global-text-color); font-weight: 700; font-size: 0.75rem; margin-right: 0.4rem; transition: background-color 0.2s ease; }
  .sx-loop li strong { display: inline; }
  .sx-loop li span { display: block; color: var(--global-text-color-light); margin-top: 0.25rem; }
  .sx-loop li.is-on { border-color: var(--global-theme-color); box-shadow: 0 0 0 1px var(--global-theme-color); }
  .sx-loop li.is-on::before { background: var(--global-theme-color); color: var(--global-hover-text-color); }
  @media (max-width: 767.98px) { .sx-loop { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .sx-start { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
  .sx button { font: inherit; font-size: 0.95rem; padding: 0.4rem 0.9rem; border-radius: 6px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; }
  .sx button:hover:not(:disabled) { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .sx button:disabled { opacity: 0.5; cursor: not-allowed; }
  .sx button.sx-go { background: var(--global-theme-color); border-color: var(--global-theme-color); color: #fff; font-weight: 600; padding: 0.5rem 1.2rem; }
  .sx button.sx-go:hover:not(:disabled) { color: #fff; filter: brightness(1.08); }
  .sx-status { margin: 0; font-size: 0.9rem; color: var(--global-text-color-light); }
  .sx-status.is-error { color: #c0392b; }
  .sx-stage { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  @media (max-width: 767.98px) { .sx-stage { grid-template-columns: 1fr; } }
  .sx-panel { margin: 0; background: #000; border-radius: 10px; overflow: hidden; position: relative; }
  .sx-panel canvas { display: block; width: 100%; height: auto; }
  .sx-panel figcaption { position: absolute; top: 0.5rem; left: 0.5rem; background: rgba(0,0,0,0.65); color: #fff; font-size: 0.8rem; border-radius: 6px; padding: 0.15rem 0.5rem; }
  .sx-counter { position: absolute; top: 0.5rem; right: 0.5rem; background: rgba(0,0,0,0.65); color: #fff; font-size: 0.8rem; border-radius: 6px; padding: 0.15rem 0.5rem; font-variant-numeric: tabular-nums; }
  .sx-live { position: absolute; bottom: 0.5rem; right: 0.5rem; background: #c0392b; color: #fff; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; border-radius: 4px; padding: 0.1rem 0.4rem; }
  .sx-caption { min-height: 4.5em; margin: 0; font-size: 1rem; }
  .sx-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .sx-controls input[type="range"] { flex: 1 1 12rem; accent-color: var(--global-theme-color); }
  .sx-legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; font-size: 0.85rem; color: var(--global-text-color-light); }
  .sx-legend span::before { content: ""; display: inline-block; width: 0.75rem; height: 0.75rem; border-radius: 50%; margin-right: 0.35rem; vertical-align: -0.1rem; background: var(--swatch); }
  .sx-legend span.sx-sq::before { border-radius: 2px; }
  .sx details summary { cursor: pointer; color: var(--global-theme-color); }
  .sx details p { font-size: 0.95rem; }
  .sx [hidden] { display: none !important; }
  @media (prefers-reduced-motion: reduce) { .sx-loop li, .sx-loop li::before { transition: none; } }
---

<p class="tools-back"><a href="{{ '/tools/seqseg/' | relative_url }}">← Try SeqSeg</a></p>

<div class="sx" id="sx"
  data-meta='{"size":[159,220,230],"offset":[55,79,0],"spacing":[0.386719,0.386719,0.5],"origin":[-174.4201225,-30.2944772,-233.4749985],"direction":[-1,0,0,0,-1,0,0,0,1]}'
  data-scan="{{ '/assets/data/seqseg-explained/lad_crop.i16.gz' | relative_url }}"
  data-image="{{ '/assets/data/seqseg-challenge/challenge.jpg' | relative_url }}"
  data-model="{{ '/assets/models/seqseg_coronary.onnx' | relative_url }}"
  data-worker="{{ '/assets/js/seqseg-worker.js' | relative_url }}?v=5"
  data-tracer="{{ '/assets/js/seqseg-tracer.js' | relative_url }}?v=3">

  <p>Most segmentation networks look at a whole scan at once. <a href="{{ '/tools/seqseg/' | relative_url }}">SeqSeg</a> works like a person tracing a vessel: it looks at a small box around the vessel, decides where the vessel goes, and moves on. Repeating four simple steps lets a small network follow vessels through a large scan, and pick up branches along the way.</p>

  <ol class="sx-loop" aria-label="The four steps SeqSeg repeats">
    <li><strong>Cut a box</strong><span>around the current point, scaled to the vessel's size</span></li>
    <li><strong>Segment it</strong><span>with a neural network that marks vessel voxels</span></li>
    <li><strong>Find the exits</strong><span>where the vessel leaves the box</span></li>
    <li><strong>Step forward</strong><span>along the centerline, and save branches for later</span></li>
  </ol>

  <div class="sx-start">
    <button type="button" class="sx-go" id="sx-run">Run SeqSeg live</button>
    <p class="sx-status" id="sx-status" aria-live="polite">Downloads about 3 MB and runs entirely in your browser. Nothing is uploaded.</p>
  </div>

  <div class="sx-stage" id="sx-stage" hidden>
    <figure class="sx-panel">
      <canvas id="sx-overview" width="728" height="709" aria-label="Front view of the coronary CT with SeqSeg's path and boxes"></canvas>
      <figcaption>The whole scan, from the front</figcaption>
    </figure>
    <figure class="sx-panel">
      <canvas id="sx-patch" width="709" height="709" aria-label="The current box: image, network prediction, exits and next point"></canvas>
      <figcaption>Inside the current box</figcaption>
      <span class="sx-counter" id="sx-counter"></span>
      <span class="sx-live" id="sx-live" hidden>LIVE</span>
    </figure>
  </div>

  <div id="sx-controls" class="sx" hidden>
    <p class="sx-caption" id="sx-caption"></p>
    <div class="sx-controls">
      <button type="button" id="sx-prev" aria-label="Back one stage">←</button>
      <button type="button" id="sx-play">Play</button>
      <button type="button" id="sx-next" aria-label="Forward one stage">→</button>
      <input type="range" id="sx-scrub" min="0" max="0" value="0" aria-label="Step">
      <button type="button" id="sx-speed">Speed: 1×</button>
      <button type="button" id="sx-zoom">Show the whole scan</button>
    </div>
    <div class="sx-legend" aria-hidden="true">
      <span style="--swatch: #3ddc84">Seed</span>
      <span class="sx-sq" style="--swatch: #ffd23f">Box</span>
      <span class="sx-sq" style="--swatch: #ffc828">Network prediction</span>
      <span style="--swatch: #ff9f1c">Exits</span>
      <span style="--swatch: #4cc9f0">Next point and path</span>
      <span style="--swatch: #f72585">Branch saved for later</span>
    </div>
  </div>

  <details>
    <summary>What you are looking at</summary>
    <p><strong>The scan.</strong> Case 0066_H_CORO_H from the <a href="https://www.vascularmodel.com">Vascular Model Repository</a>, the same coronary CT as on the <a href="{{ '/tools/seqseg/' | relative_url }}">Try SeqSeg</a> page, cut down to the region around the left anterior descending artery so that it downloads quickly. SeqSeg starts from the same seed point.</p>
    <p><strong>The views.</strong> SeqSeg works in 3D. Both panels are seen from the front and show the brightest voxel along each line of sight (a maximum intensity projection), so a vessel that runs toward you looks shorter than it is. In the left panel, large bright structures such as the heart chambers have been filtered out. In the right panel, the image is what the network sees, the yellow is its prediction, and the outline is the vessel piece that SeqSeg keeps.</p>
    <p><strong>The run.</strong> It is real: the network runs on your computer, on the graphics card when your browser supports WebGPU. It is stopped after 75 steps, around where it reaches the end of the artery. The replay is slowed down; SeqSeg itself takes a fraction of a second per step.</p>
    <p><strong>Read more.</strong> Sveinsson Cepero and Shadden, <a href="https://doi.org/10.1007/s10439-024-03611-z">SeqSeg: learning local segments for automatic vascular model construction</a>, Annals of Biomedical Engineering, 2025. To race it yourself, try <a href="{{ '/tools/seqseg-challenge/' | relative_url }}">Trace faster than SeqSeg</a>.</p>
  </details>
</div>

<p class="sx-status">Scan: case 0066_H_CORO_H of the <a href="https://www.vascularmodel.com">Vascular Model Repository</a> (Wilson, Ortiz and Johnson, J. Med. Devices 7(4), 2013), provided for research and development use. See its <a href="{{ '/assets/data/seqseg_example_LICENSE.txt' | relative_url }}">license</a>. The data was provided in whole or in part with Federal funds from the National Library of Medicine under Grant No. R01LM013120, and the National Heart, Lung, and Blood Institute, National Institutes of Health, Department of Health and Human Services, under Contract No. HHSN268201100035C.</p>

<script src="{{ '/assets/js/seqseg-explained.js' | relative_url }}?v=2"></script>
