---
layout: page
title: Aorta and pulmonary CT check
permalink: /tools/vessel-check/
description: Check whether a contrast CT is good enough to segment the aorta or the pulmonary arteries, from one click in the vessel, right in your browser.
nav: false
_styles: |
  .seqseg { display: grid; gap: 1.25rem; }
  .seqseg-notice { border-left: 3px solid var(--global-theme-color); padding: 0.5rem 0 0.5rem 1rem; color: var(--global-text-color-light); font-size: 0.95rem; }
  .seqseg-notice p { margin: 0; }
  .seqseg-drop { display: block; border: 1.5px dashed var(--global-divider-color); border-radius: 10px; padding: 1.5rem; text-align: center; cursor: pointer; }
  .seqseg-drop:hover, .seqseg-drop.is-over, .seqseg-drop:focus-within { border-color: var(--global-theme-color); }
  .seqseg-drop input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .seqseg-drop small { display: block; color: var(--global-text-color-light); }
  .seqseg-viewer { position: relative; background: #000; border-radius: 10px; overflow: hidden; aspect-ratio: 4 / 3; max-height: 75vh; width: 100%; }
  .seqseg-viewer canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .seqseg button { font: inherit; font-size: 0.95rem; padding: 0.35rem 0.75rem; border-radius: 6px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; }
  .seqseg button:hover:not(:disabled) { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .seqseg button:disabled { opacity: 0.5; cursor: not-allowed; }
  .seqseg-status { margin: 0; }
  .seqseg-status:empty { display: none; }
  .seqseg-status.is-error { color: var(--global-danger-block-title); }
  .seqseg [hidden] { display: none !important; }
  .seqseg-example { margin: -0.5rem 0 0; text-align: center; color: var(--global-text-color-light); }
  .seqseg-credit { margin: 0.5rem 0 0; font-size: 0.85rem; color: var(--global-text-color-light); }
  .seqseg + .seqseg-credit { margin-top: 1.5rem; }
  .sc-how summary { cursor: pointer; color: var(--global-theme-color); }
  .sc-how[open] summary { margin-bottom: 0.5rem; }
  .sc-how p { font-size: 0.95rem; }
  .sc-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; font-size: 0.9rem; color: var(--global-text-color-light); font-variant-numeric: tabular-nums; }
  .sc-bar label { display: flex; align-items: center; gap: 0.35rem; margin: 0; }
  .sc-bar select { padding: 0.15rem 0.35rem; border: 1px solid var(--global-divider-color); border-radius: 6px; background: var(--global-card-bg-color); color: var(--global-text-color); font: inherit; }
  .sc-bar .sc-file { color: var(--global-text-color); font-weight: 600; overflow-wrap: anywhere; }
  .sc-result { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 0.9rem 1.1rem; display: grid; gap: 0.75rem; }
  .sc-verdict { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.75rem; }
  .sc-verdict strong { font-size: 1.25rem; }
  .sc-verdict[data-level="pass"] strong { color: var(--global-theme-color); }
  .sc-verdict[data-level="warn"] strong { color: var(--global-warning-block-title); }
  .sc-verdict[data-level="fail"] strong { color: var(--global-danger-block-title); }
  .sc-verdict p { margin: 0; flex-basis: 100%; }
  .sc-checks { list-style: none; margin: 0; padding: 0; }
  .sc-check { display: grid; grid-template-columns: 1.4rem 1fr auto; gap: 0.15rem 0.6rem; padding: 0.55rem 0; border-top: 1px solid var(--global-divider-color); align-items: baseline; }
  .sc-icon { font-weight: 700; text-align: center; }
  .sc-check[data-status="pass"] .sc-icon { color: var(--global-theme-color); }
  .sc-check[data-status="warn"] .sc-icon { color: var(--global-warning-block-title); }
  .sc-check[data-status="fail"] .sc-icon { color: var(--global-danger-block-title); }
  .sc-check[data-status="skip"] .sc-icon, .sc-check[data-status="skip"] .sc-name { color: var(--global-text-color-light); }
  .sc-name { font-weight: 600; }
  .sc-value { font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
  .sc-detail { grid-column: 2 / -1; margin: 0; font-size: 0.9rem; color: var(--global-text-color-light); }
  .sc-detail button { font-size: 0.85rem; padding: 0.1rem 0.5rem; margin-left: 0.4rem; }
  .sc-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .sc-exams { display: grid; gap: 0.4rem; }
  .sc-exams h2 { font-size: 1.05rem; margin: 0; }
  .sc-exams p { margin: 0; font-size: 0.95rem; }
  .sc-exams ul { margin: 0; padding-left: 1.2rem; font-size: 0.95rem; }
  .sc-exams .sc-soon { color: var(--global-text-color-light); }
  .sc-roi { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 0.9rem 1.1rem; display: grid; gap: 0.6rem; }
  .sc-roi h2 { font-size: 1.05rem; margin: 0; }
  .sc-roi p { margin: 0; font-size: 0.9rem; color: var(--global-text-color-light); }
  .sc-step { display: grid; grid-template-columns: 7rem auto 1fr; align-items: center; gap: 0.5rem 0.75rem; }
  .sc-step-name { font-weight: 600; }
  .sc-step-name .sc-swatch { display: inline-block; width: 0.7rem; height: 0.7rem; border-radius: 2px; margin-right: 0.4rem; vertical-align: baseline; }
  .sc-chip { font-size: 0.85rem; color: var(--global-text-color-light); font-variant-numeric: tabular-nums; }
  .sc-roi-options { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; font-size: 0.9rem; color: var(--global-text-color-light); }
  .sc-roi-options label { display: flex; align-items: center; gap: 0.35rem; margin: 0; }
  .sc-roi-options select { padding: 0.15rem 0.35rem; border: 1px solid var(--global-divider-color); border-radius: 6px; background: var(--global-card-bg-color); color: var(--global-text-color); font: inherit; }
  .seqseg .sc-table { display: table; width: 100%; border-collapse: collapse; font-size: 0.95rem; font-variant-numeric: tabular-nums; }
  .sc-table th, .sc-table td { text-align: left; padding: 0.3rem 0.5rem 0.3rem 0; border-bottom: 1px solid var(--global-divider-color); }
  .sc-table th { font-weight: 600; }
  .sc-table td { text-align: right; white-space: nowrap; }
  .sc-table .sc-ref { display: block; font-weight: normal; color: var(--global-text-color-light); font-size: 0.85rem; }
  .vc-target { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; font-size: 0.95rem; }
  .vc-target label { display: flex; align-items: center; gap: 0.35rem; margin: 0; cursor: pointer; }
  .vc-seg-button { display: inline-block; font-size: 0.95rem; padding: 0.35rem 0.75rem; border-radius: 6px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; margin: 0; }
  .vc-seg-button:hover, .vc-seg-button:focus-within { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .vc-seg-button input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .vc-general summary { cursor: pointer; font-weight: 600; }
  .vc-general[open] summary { margin-bottom: 0.5rem; }
  .vc-legend { display: flex; flex-wrap: wrap; gap: 0.35rem 1rem; font-size: 0.85rem; color: var(--global-text-color-light); }
  .vc-legend span { display: inline-flex; align-items: center; gap: 0.35rem; }
  @media (max-width: 560px) {
    .sc-step { grid-template-columns: 1fr auto; }
    .sc-step .sc-chip { grid-column: 1 / -1; }
    .sc-check { grid-template-columns: 1.4rem 1fr; }
    .sc-value { grid-column: 2; text-align: left; white-space: normal; }
  }
---

<p class="tools-back"><a href="{{ '/tools/' | relative_url }}">← All tools</a></p>

<div class="seqseg" id="vc" data-example="{{ '/assets/data/seqseg_example.nii.gz' | relative_url }}" data-core="{{ '/assets/js/vessel-checks.js' | relative_url }}?v=3" data-general="{{ '/assets/js/scan-checks.js' | relative_url }}?v=4">
  <div class="seqseg-notice">
    <p>This research tool is not for clinical use and has not been validated for diagnosis or treatment.</p>
  </div>

  <p>Load a contrast CT of the chest or abdomen and click once in the aorta or the pulmonary artery, or load a TotalSegmentator segmentation of the vessels. The tool checks whether the scan is good enough to segment that vessel: how bright the contrast is, how noisy the lumen is, how well the vessel stands out from the tissue around it, whether nearby dense contrast or calcium may cause streaks and, for the aorta, how the contrast holds up along the vessel and whether the scan covers it. Click the other vessel as well to check the contrast timing. The scan stays on your computer.</p>

  <details class="sc-how">
    <summary>How it works</summary>
    <p><strong>Lumen.</strong> Around the point, the tool takes the voxels within 1.5 mm, then grows a region through connected voxels within 3 robust standard deviations of their median, up to 20 mm from the point, so it stays inside the contrast-filled lumen. <strong>Contrast in the lumen</strong> is the median of that region. 250 HU or more passes, the usual target for CT angiography of the aorta and of the pulmonary arteries; 150 to 250 HU gets a warning, and below 150 HU, where blood is hard to tell from the vessel wall, clot and nearby tissue, it fails. <strong>Noise in the lumen</strong> is the robust standard deviation (1.4826 × the median absolute deviation) of the region; above 40 HU the vessel edge becomes ragged.</p>
    <p><strong>Contrast at the vessel edge</strong> compares the lumen with soft tissue and fat (−200 to 150 HU) 1.5 to 5 mm outside it, from an exact distance transform. Lung, air, bone and other vessels are left out. It is the lumen minus the tissue, over the lumen noise: 8 or more passes, 4 to 8 gets a warning, and below 4 fails.</p>
    <p><strong>Contrast timing</strong> needs a point in the other vessel. When the target is below 250 HU and the other vessel is more than 50 HU brighter, the scan was taken too early (aorta) or too late (pulmonary arteries); a pulmonary angiogram can also show this when a deep breath draws unenhanced blood from the inferior vena cava into the heart. When both are similar and below 250 HU, it looks like a late, venous phase, and when both are below 150 HU, there is no useful contrast.</p>
    <p><strong>Dense material near the vessel</strong> warns when 0.5 mL or more within 40 mm of the point is above 2000 HU, which is above cortical bone: undiluted contrast in a nearby vein, dense calcium or metal, all of which cause streaks.</p>
    <p><strong>Contrast along the aorta</strong> follows the lumen slice by slice up and down from the point, using voxels above the midpoint between lumen and tissue. Each slice keeps the part that overlaps the previous one, grown at most one slice spacing beyond it and opened to cut bridges thinner than 3 mm, so it does not leak into structures the aorta touches. It stops where the lumen ends, widens to twice its smallest area so far (the heart, the top of the arch, an aneurysm), or narrows sharply (a bifurcation or a branch). From the ascending aorta it may run a short way into the left ventricle, which has the same contrast. The check warns when the contrast, as a median over 5 mm, drops below 250 HU anywhere along it. <strong>Coverage of the aorta</strong> warns when it runs off the top or bottom of the scan. The slices must be axial.</p>
    <p><strong>With a segmentation</strong>, the lumen is the vessel's mask shrunk by 3 mm (or 1.5 mm, if too little is left), so the coarse mask's uncertain edge is left out. Contrast is its median, noise is the median of the robust standard deviation in each slice (so a change in contrast along the aorta does not count as noise), the tissue shell is measured outside the mask, dense material is counted within about 20 mm of the whole aorta, and the profile and coverage come from the mask's slices; a mask within 5 mm of the first or last slice counts as cut off. The same applies to the pulmonary artery. The vessels are found by their labels: the aorta is 52 in TotalSegmentator's total task; the aorta and pulmonary artery are 6 and 7 in its heartchambers_highres task, or 1 and 2 in a map with only those two. A <strong>segmentation match</strong> check gives the share of the mask's core that is not filled with contrast (thrombus, wall, or a segmentation that missed the vessel) and warns above 10%.</p>
    <p>The tool also runs the general checks from the <a href="{{ '/tools/scan-check/' | relative_url }}">scan check</a> page: voxel size, Hounsfield units, empty and duplicate slices, sudden jumps between slices (often breathing), anatomy at the image edge, noise and metal. None of the checks see cardiac pulsation or motion blur; look for doubled or blurred vessel edges yourself.</p>
    <p>The thresholds are starting points, not validated limits. They were set from the literature and checked on CT angiograms from the <a href="https://www.vascularmodel.com">Vascular Model Repository</a>, mostly of the aorta.</p>
  </details>

  <label class="seqseg-drop" id="vc-drop">
    <input type="file" id="vc-file" accept=".nii,.gz,.mha,.nrrd">
    <strong>Choose a contrast CT</strong>
    <small>Or drop it here. NIfTI, MHA or NRRD. DICOM folders are not supported yet.</small>
  </label>

  <p class="seqseg-example">No scan? <button type="button" id="vc-example">Try an example scan</button></p>

  <p class="seqseg-status" id="vc-load-status" role="status"></p>

  <div class="sc-bar" id="vc-bar" hidden>
    <span class="sc-file" id="vc-file-name"></span>
    <label>Image units
      <select id="vc-unit">
        <option value="mm">mm</option>
        <option value="cm">cm</option>
      </select>
    </label>
    <label>Window
      <select id="vc-window">
        <option value="vessels">Vessels</option>
        <option value="soft">Soft tissue</option>
        <option value="lung">Lung</option>
      </select>
    </label>
  </div>

  <div class="seqseg-viewer" id="vc-viewer" hidden>
    <canvas id="vc-canvas" aria-label="Scan viewer. Click a slice to move the crosshair."></canvas>
  </div>

  <div class="sc-roi" id="vc-steps" hidden>
    <h2>Vessel to segment</h2>
    <div class="vc-target" role="radiogroup" aria-label="Vessel to segment">
      <label><input type="radio" name="vc-target" value="aorta" checked> Aorta</label>
      <label><input type="radio" name="vc-target" value="pa"> Pulmonary artery</label>
    </div>
    <p>Click a slice to move the crosshair into the middle of the vessel, away from its wall, then press the button. A wide part, such as the descending aorta or the pulmonary trunk, works best.</p>
    <div class="sc-step">
      <span class="sc-step-name"><span class="sc-swatch" style="background: rgb(230, 60, 60)"></span><span id="vc-target-name">Aorta</span></span>
      <button type="button" id="vc-set-target">Set aorta</button>
      <span class="sc-chip" id="vc-chip-target">not set</span>
    </div>
    <div class="sc-step">
      <span class="sc-step-name"><span class="sc-swatch" style="background: rgb(60, 200, 90)"></span><span id="vc-other-name">Pulmonary artery</span></span>
      <button type="button" id="vc-set-other">Set pulmonary artery</button>
      <span class="sc-chip" id="vc-chip-other">optional, for timing</span>
    </div>
    <div class="sc-step">
      <span class="sc-step-name">Segmentation</span>
      <label class="vc-seg-button"><input type="file" id="vc-seg-file" accept=".nii,.gz,.mha,.nrrd"><span>Load segmentation</span></label>
      <span class="sc-chip" id="vc-chip-seg">optional, replaces the points</span>
    </div>
    <p>Instead of clicking, you can load a <a href="https://github.com/wasserth/TotalSegmentator">TotalSegmentator</a> segmentation of the same scan. <code>TotalSegmentator -i scan.nii.gz -o seg.nii.gz --ml --fast</code> gives the aorta, measured along its whole length. The pulmonary artery is only in the <code>heartchambers_highres</code> task (<code>--ml -ta heartchambers_highres</code>), which needs a TotalSegmentator license, free for non-commercial use; without it, click the pulmonary artery.</p>
    <div class="vc-legend" id="vc-legend" hidden>
      <span><span class="sc-swatch" style="background: rgb(230, 60, 60)"></span>Lumen</span>
      <span><span class="sc-swatch" style="background: rgb(40, 170, 255)"></span>Tissue around it</span>
      <span><span class="sc-swatch" style="background: rgb(60, 200, 90)"></span>Other vessel</span>
      <span><span class="sc-swatch" style="background: rgb(250, 210, 40)"></span>Aorta followed through the slices</span>
    </div>
    <p class="seqseg-status" id="vc-step-status" role="status"></p>
  </div>

  <div class="sc-result" id="vc-result" hidden>
    <div class="sc-verdict" id="vc-verdict">
      <strong id="vc-verdict-label"></strong>
      <span id="vc-verdict-kind" class="seqseg-credit"></span>
      <p id="vc-verdict-summary"></p>
    </div>
    <ul class="sc-checks" id="vc-checks"></ul>
    <div class="sc-actions">
      <button type="button" id="vc-copy">Copy as JSON</button>
    </div>
    <p class="seqseg-status" id="vc-status" role="status"></p>
  </div>

  <div class="sc-result" id="vc-general-box" hidden>
    <details class="vc-general" id="vc-general">
      <summary>General scan checks: <span id="vc-general-label"></span></summary>
      <p class="seqseg-credit" id="vc-general-summary"></p>
      <ul class="sc-checks" id="vc-general-checks"></ul>
    </details>
  </div>
</div>

<p class="seqseg-credit">The checks run on your computer, and this tool does not upload your scan. The page does load code from outside services, and the site uses Google Analytics, so please do not use it with identifiable patient data.</p>
<p class="seqseg-credit">Example scan: cropped from case 0066_H_CORO_H of the <a href="https://www.vascularmodel.com">Vascular Model Repository</a> (Wilson, Ortiz and Johnson, J. Med. Devices 7(4), 2013), provided for research and development use. See its <a href="{{ '/assets/data/seqseg_example_LICENSE.txt' | relative_url }}">license</a>. The data was provided in whole or in part with Federal funds from the National Library of Medicine under Grant No. R01LM013120, and the National Heart, Lung, and Blood Institute, National Institutes of Health, Department of Health and Human Services, under Contract No. HHSN268201100035C. Viewer: <a href="https://github.com/niivue/niivue">NiiVue</a>.</p>

<script type="module" src="{{ '/assets/js/vessel-check.js' | relative_url }}?v=3"></script>
{% include example-autoload.liquid button="vc-example" %}
