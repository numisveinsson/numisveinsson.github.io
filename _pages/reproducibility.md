---
layout: page
title: Reproducibility README builder
permalink: /tools/reproducibility/
description: Answer a few questions about your code, data and experiments, and get a "Reproducing the results" README section and a CITATION.cff file, with a checklist of what is still missing.
nav: false
_styles: |
  .rg { display: grid; gap: 1.5rem; }
  .rg-notice { border-left: 3px solid var(--global-theme-color); padding: 0.5rem 0 0.5rem 1rem; color: var(--global-text-color-light); font-size: 0.95rem; }
  .rg-notice p { margin: 0; }
  .rg-layout { display: grid; gap: 1.5rem; }
  @media (min-width: 992px) { .rg-layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; } .rg-output { position: sticky; top: 5rem; } }
  .rg-form { display: grid; gap: 1rem; }
  .rg fieldset { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 1rem 1.25rem 1.25rem; background: var(--global-card-bg-color); display: grid; gap: 0.75rem; margin: 0; min-width: 0; }
  .rg legend { font-size: 1.05rem; font-weight: 600; padding: 0 0.35rem; width: auto; margin: 0; }
  .rg label { display: grid; gap: 0.25rem; margin: 0; font-size: 0.9rem; font-weight: 600; }
  .rg label small, .rg-hint { font-weight: normal; color: var(--global-text-color-light); font-size: 0.85rem; }
  .rg label.rg-check { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: normal; }
  .rg label.rg-check input { width: auto; margin-top: 0.3rem; }
  .rg-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 0.75rem; }
  .rg input, .rg select, .rg textarea { font: inherit; font-weight: normal; padding: 0.35rem 0.5rem; border: 1px solid var(--global-divider-color); border-radius: 6px; background: var(--global-bg-color); color: var(--global-text-color); width: 100%; }
  .rg input[type="checkbox"] { width: auto; }
  .rg textarea { min-height: 4.5rem; }
  .rg code, .rg .rg-mono { font-family: var(--global-code-font, monospace); font-size: 0.85rem; }
  .rg button { font: inherit; font-size: 0.95rem; padding: 0.35rem 0.75rem; border-radius: 6px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; }
  .rg button:hover { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .rg-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .rg-output { display: grid; gap: 1rem; min-width: 0; }
  .rg-score { border-left: 3px solid var(--global-theme-color); padding: 0.25rem 0 0.25rem 1rem; }
  .rg-score strong { font-size: 1.4rem; font-variant-numeric: tabular-nums; }
  .rg-score ul { margin: 0.5rem 0 0; padding-left: 1.1rem; font-size: 0.9rem; }
  .rg-score li { margin: 0.15rem 0; }
  .rg-tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .rg-tabs button[aria-selected="true"] { border-color: var(--global-theme-color); background: var(--global-theme-color); color: var(--global-hover-text-color); }
  .rg pre { margin: 0; max-height: 60vh; overflow: auto; white-space: pre-wrap; word-break: break-word; padding: 1rem; border-radius: 8px; border: 1px solid var(--global-divider-color); background: var(--global-code-bg-color, var(--global-bg-color)); font-size: 0.82rem; }
  .rg-status { font-size: 0.85rem; color: var(--global-text-color-light); min-height: 1.2em; margin: 0; }
  .rg [hidden] { display: none !important; }
---

<p class="tools-back"><a href="{{ '/tools/' | relative_url }}">← All tools</a></p>

<div class="rg" id="rg">
  <div class="rg-notice">
    <p>Nothing is uploaded. Your answers are kept in this browser only, so you can come back and finish later.</p>
  </div>

  <p>Most code that comes with a paper does not say which versions it ran on, which cases were in the test set, or where the weights are. Fill in what you know, and the builder writes the "Reproducing the results" section of your README and a <code>CITATION.cff</code> file, so GitHub shows a "Cite this repository" button. The checklist shows what a reader would still have to guess.</p>

  <div class="rg-actions">
    <button type="button" id="rg-example">Fill in an example</button>
    <button type="button" id="rg-clear">Clear the form</button>
  </div>

  <div class="rg-layout">
    <form class="rg-form" id="rg-form" autocomplete="off" onsubmit="return false">
      <fieldset>
        <legend>Paper and code</legend>
        <label>Paper title <input type="text" id="r-title"></label>
        <div class="rg-row">
          <label>Paper DOI <input type="text" id="r-doi" placeholder="10.1000/xyz123"></label>
          <label>Journal or venue <input type="text" id="c-journal"></label>
          <label>Year <input type="number" id="c-year" min="1900" max="2100"></label>
        </div>
        <label>Code repository URL <input type="url" id="r-code" placeholder="https://github.com/you/project"></label>
      </fieldset>

      <fieldset>
        <legend>Environment</legend>
        <div class="rg-row">
          <label>Language and version <input type="text" id="r-lang" placeholder="Python 3.11"></label>
          <label>Operating system <input type="text" id="r-os" placeholder="Ubuntu 22.04"></label>
        </div>
        <label>Hardware <input type="text" id="r-hw" placeholder="One NVIDIA A100 (40 GB)"></label>
        <label>How to install the dependencies
          <select id="r-deps">
            <option value="">Not decided yet</option>
            <option value="requirements">requirements.txt (pip)</option>
            <option value="conda">environment.yml (conda)</option>
            <option value="pyproject">pyproject.toml (pip install .)</option>
            <option value="docker">Dockerfile</option>
          </select>
          <small>Pin exact versions, for example with <code>pip freeze</code> or <code>conda env export</code>.</small>
        </label>
      </fieldset>

      <fieldset>
        <legend>Data</legend>
        <div class="rg-row">
          <label>Dataset name <input type="text" id="r-data-name"></label>
          <label>Link <input type="url" id="r-data-url"></label>
        </div>
        <div class="rg-row">
          <label>Who can get it
            <select id="r-data-access">
              <option value="">Not decided yet</option>
              <option value="public">Anyone (public download)</option>
              <option value="register">Anyone who registers or signs an agreement</option>
              <option value="request">On request from the authors</option>
              <option value="restricted">Cannot be shared</option>
            </select>
          </label>
          <label>Data licence <input type="text" id="r-data-license" placeholder="CC BY 4.0"></label>
        </div>
        <label>Note on access <small>For example who to contact, or why the data cannot be shared.</small><input type="text" id="r-data-note"></label>
        <label class="rg-check"><input type="checkbox" id="r-splits"> <span>The case IDs of the training, validation and test sets are in the repository</span></label>
        <label>Folder or file with the splits <input type="text" id="r-splits-path" class="rg-mono" placeholder="splits/"></label>
        <label>Preprocessing command <input type="text" id="r-prep" class="rg-mono" placeholder="python preprocess.py --data /path/to/data"></label>
      </fieldset>

      <fieldset>
        <legend>Training</legend>
        <label>Training command <input type="text" id="r-train" class="rg-mono" placeholder="python train.py --config configs/main.yaml"></label>
        <div class="rg-row">
          <label class="rg-check"><input type="checkbox" id="r-seed"> <span>Random seeds are fixed</span></label>
          <label>Seed <input type="text" id="r-seed-val" placeholder="42"></label>
        </div>
        <label class="rg-check"><input type="checkbox" id="r-det"> <span>Deterministic algorithms are switched on (for example <code>torch.use_deterministic_algorithms</code>)</span></label>
        <label>Training time <input type="text" id="r-time" placeholder="About 20 hours on the hardware above"></label>
        <label>Trained weights URL <small>Zenodo or Hugging Face keep files for the long term; a cloud drive link does not.</small><input type="url" id="r-weights"></label>
      </fieldset>

      <fieldset>
        <legend>Evaluation</legend>
        <label>Evaluation command <input type="text" id="r-eval" class="rg-mono" placeholder="python evaluate.py --split test"></label>
        <div class="rg-row">
          <label>Metrics reported <input type="text" id="r-metrics" placeholder="Dice, HD95"></label>
          <label>Test cases <input type="number" id="r-ntest" min="1"></label>
        </div>
        <p class="rg-hint">Not sure the test set is big enough? Try the <a href="{{ '/tools/test-set-size/' | relative_url }}">test set size calculator</a>.</p>
      </fieldset>

      <fieldset>
        <legend>Licence and citation</legend>
        <div class="rg-row">
          <label>Code licence
            <select id="r-license">
              <option value="">Not decided yet</option>
              <option>MIT</option>
              <option>Apache-2.0</option>
              <option>BSD-3-Clause</option>
              <option>GPL-3.0</option>
            </select>
          </label>
          <label>Archived code DOI <small>From Zenodo or similar</small><input type="text" id="r-zenodo" placeholder="10.5281/zenodo.1234567"></label>
        </div>
        <div class="rg-row">
          <label>Software name <input type="text" id="c-name"></label>
          <label>Version <input type="text" id="c-version" placeholder="1.0.0"></label>
          <label>Release date <input type="date" id="c-date"></label>
        </div>
        <label>Authors <small>One per line: name, then an ORCID if there is one. The last word of the name is taken as the family name.</small>
          <textarea id="c-authors" placeholder="Ada Lovelace 0000-0002-1825-0097&#10;Charles Babbage"></textarea>
        </label>
        <label class="rg-check"><input type="checkbox" id="r-cff"> <span>I will add the <code>CITATION.cff</code> file below to the repository</span></label>
      </fieldset>
    </form>

    <div class="rg-output">
      <div class="rg-score" role="status" aria-live="polite">
        <strong id="rg-score"></strong>
        <ul id="rg-missing"></ul>
      </div>

      <div class="rg-tabs" role="tablist" aria-label="File">
        <button type="button" role="tab" id="tab-readme" aria-controls="out-readme" aria-selected="true">README section</button>
        <button type="button" role="tab" id="tab-cff" aria-controls="out-cff" aria-selected="false">CITATION.cff</button>
      </div>
      <pre id="out-readme" role="tabpanel" aria-labelledby="tab-readme" tabindex="0"></pre>
      <pre id="out-cff" role="tabpanel" aria-labelledby="tab-cff" tabindex="0" hidden></pre>
      <div class="rg-actions">
        <button type="button" id="rg-copy">Copy</button>
        <button type="button" id="rg-download">Download</button>
      </div>
      <p class="rg-status" id="rg-status" aria-live="polite"></p>
    </div>
  </div>

  <details>
    <summary>Why these items</summary>
    <p>Each item answers a question that readers who try to rerun published code commonly get stuck on. <strong>Versions and hardware</strong> explain small differences in results. <strong>Split files</strong> matter most in medical imaging, where a different test set can change a Dice score more than the method does, and where scans from one patient must not end up in both training and test. <strong>Fixed seeds</strong> make a run repeatable on the same machine; bit-identical results across GPUs also need deterministic algorithms. <strong>Archived weights and code</strong> with a DOI outlive a lab website or a moved repository. A <strong>CITATION.cff</strong> file lets GitHub, Zenodo and reference managers cite the software correctly; see the <a href="https://citation-file-format.github.io/">Citation File Format</a> and the <a href="https://book.the-turing-way.org/communication/citable/citable-cff/">Turing Way guide</a>. To get a DOI, connect the repository to <a href="https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content">Zenodo</a> and make a release.</p>
  </details>
</div>

<script src="{{ '/assets/js/reproducibility.js' | relative_url }}?v=2"></script>
