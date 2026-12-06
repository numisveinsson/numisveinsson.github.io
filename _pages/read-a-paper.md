---
layout: page
title: Read a paper in three passes
permalink: /tools/read-a-paper/
description: A guided, timed companion for reading a research paper in three passes, with prompts for each pass, a checklist for medical imaging and machine learning papers, and notes you can download as Markdown.
nav: false
_styles: |
  .rp { display: grid; gap: 1.5rem; }
  .rp-notice { border-left: 3px solid var(--global-theme-color); padding: 0.5rem 0 0.5rem 1rem; color: var(--global-text-color-light); font-size: 0.95rem; }
  .rp-notice p { margin: 0; }
  .rp label { display: grid; gap: 0.25rem; margin: 0; font-size: 0.9rem; font-weight: 600; }
  .rp label small { font-weight: normal; color: var(--global-text-color-light); font-size: 0.85rem; }
  .rp label.rp-check { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: normal; font-size: 0.95rem; }
  .rp label.rp-check input { width: auto; margin-top: 0.35rem; flex: none; }
  .rp input, .rp select, .rp textarea { font: inherit; font-weight: normal; padding: 0.35rem 0.5rem; border: 1px solid var(--global-divider-color); border-radius: 6px; background: var(--global-bg-color); color: var(--global-text-color); width: 100%; }
  .rp textarea { min-height: 4rem; resize: vertical; }
  .rp-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.75rem; }
  .rp-steps { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .rp button { font: inherit; font-size: 0.95rem; padding: 0.4rem 0.9rem; border-radius: 6px; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color); color: var(--global-text-color); cursor: pointer; }
  .rp button:hover { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .rp-steps button { border-radius: 999px; }
  .rp-steps button[aria-selected="true"] { border-color: var(--global-theme-color); background: var(--global-theme-color); color: var(--global-hover-text-color); }
  .rp-steps button small { opacity: 0.8; margin-left: 0.25rem; }
  .rp-panel { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 1.25rem; background: var(--global-card-bg-color); display: grid; gap: 1rem; }
  .rp-panel h2 { font-size: 1.15rem; margin: 0; }
  .rp-panel > p { margin: 0; color: var(--global-text-color-light); }
  .rp-panel h3 { font-size: 0.95rem; margin: 0; text-transform: uppercase; letter-spacing: 0.05em; color: var(--global-text-color-light); }
  .rp-look { display: grid; gap: 0.35rem; }
  .rp-timer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; }
  .rp-clock { font-size: 1.6rem; font-variant-numeric: tabular-nums; font-weight: 600; min-width: 5ch; }
  .rp-clock.is-over { color: var(--global-danger-block-title); }
  .rp-budget { font-size: 0.9rem; color: var(--global-text-color-light); }
  .rp-bar { height: 4px; border-radius: 2px; background: var(--global-divider-color); overflow: hidden; flex: 1 1 8rem; }
  .rp-bar span { display: block; height: 100%; width: 0; background: var(--global-theme-color); transition: width 0.5s linear; }
  .rp-bar.is-over span { background: var(--global-danger-block-title); }
  .rp-decide { border-left: 3px solid var(--global-theme-color); padding: 0.25rem 0 0.25rem 1rem; display: grid; gap: 0.5rem; }
  .rp-decide p { margin: 0; }
  .rp-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
  .rp-status { font-size: 0.85rem; color: var(--global-text-color-light); margin: 0; }
  .rp details summary { cursor: pointer; color: var(--global-theme-color); }
  .rp [hidden] { display: none !important; }
  @media (prefers-reduced-motion: reduce) { .rp-bar span { transition: none; } }
---

<p class="tools-back"><a href="{{ '/tools/' | relative_url }}">← All tools</a></p>

<div class="rp" id="rp">
  <div class="rp-notice">
    <p>Your notes stay in this browser, so you can close the page and come back. Download them as Markdown when you are done.</p>
  </div>

  <p>Reading every paper from start to finish is slow, and most papers do not deserve it. S. Keshav's <a href="https://doi.org/10.1145/1273445.1273458">three-pass method</a> reads in layers instead: a few minutes to decide whether a paper matters, an hour to understand it, and a deep pass only for the papers you will build on or review. This companion times each pass, tells you where to look, and turns your answers into notes.</p>

  <div class="rp-row">
    <label>Paper title <input type="text" id="n-title"></label>
    <label>Link or DOI <input type="text" id="n-link"></label>
    <label>Why are you reading it?
      <select id="n-why">
        <option value="">Choose</option>
        <option>To decide whether it is relevant</option>
        <option>To build on it in my own work</option>
        <option>To review it for a journal or conference</option>
        <option>For a journal club or reading group</option>
      </select>
    </label>
  </div>

  <div class="rp-steps" role="tablist" aria-label="Pass">
    <button type="button" role="tab" id="t1" aria-controls="p1" aria-selected="true">1. Survey <small>5–10 min</small></button>
    <button type="button" role="tab" id="t2" aria-controls="p2" aria-selected="false">2. Understand <small>up to 1 h</small></button>
    <button type="button" role="tab" id="t3" aria-controls="p3" aria-selected="false">3. Rebuild <small>1–5 h</small></button>
  </div>

  <section class="rp-panel" role="tabpanel" id="p1" aria-labelledby="t1" data-budget="10">
    <h2>First pass: what is this paper?</h2>
    <p>Read only the parts below, and skip everything else. The goal is to know what kind of paper it is and whether to keep going.</p>
    <div class="rp-timer"><span class="rp-clock">0:00</span><span class="rp-budget">of 10 min</span><div class="rp-bar"><span></span></div><button type="button" class="rp-start">Start timer</button></div>
    <h3>Read</h3>
    <div class="rp-look">
      <label class="rp-check"><input type="checkbox" id="l1-a"> The title, abstract and introduction</label>
      <label class="rp-check"><input type="checkbox" id="l1-b"> The section and subsection headings, but nothing under them</label>
      <label class="rp-check"><input type="checkbox" id="l1-c"> The conclusions</label>
      <label class="rp-check"><input type="checkbox" id="l1-d"> The references, ticking off the ones you already know</label>
    </div>
    <h3>Answer the five Cs</h3>
    <label>Category <small>What kind of paper is it: a new method, a dataset, a validation study, a review, a tool?</small><textarea id="q1-category"></textarea></label>
    <label>Context <small>Which papers or ideas does it build on? Which earlier work does it compare with?</small><textarea id="q1-context"></textarea></label>
    <label>Correctness <small>From what you have read, do the assumptions look reasonable?</small><textarea id="q1-correctness"></textarea></label>
    <label>Contributions <small>What does it claim to add, in one or two sentences?</small><textarea id="q1-contributions"></textarea></label>
    <label>Clarity <small>Is it well written and easy to follow so far?</small><textarea id="q1-clarity"></textarea></label>
    <div class="rp-decide">
      <p><strong>Keep reading?</strong> Many papers stop here: they are outside your area, they rest on assumptions you doubt, or the first pass told you all you need.</p>
      <label>Decision
        <select id="q1-decision">
          <option value="">Not decided</option>
          <option>Stop here: I know what I need</option>
          <option>Stop here: not relevant</option>
          <option>Go on to the second pass</option>
          <option>Come back later, after reading the background</option>
        </select>
      </label>
    </div>
  </section>

  <section class="rp-panel" role="tabpanel" id="p2" aria-labelledby="t2" data-budget="60" hidden>
    <h2>Second pass: what does it show?</h2>
    <p>Read with more care, but skip proofs and derivations. Spend most of the time on the figures, because they show what the text only claims.</p>
    <div class="rp-timer"><span class="rp-clock">0:00</span><span class="rp-budget">of 60 min</span><div class="rp-bar"><span></span></div><button type="button" class="rp-start">Start timer</button></div>
    <h3>Read</h3>
    <div class="rp-look">
      <label class="rp-check"><input type="checkbox" id="l2-a"> Every figure and table: axes, units, error bars, number of cases</label>
      <label class="rp-check"><input type="checkbox" id="l2-b"> The methods and results text, noting terms you do not know</label>
      <label class="rp-check"><input type="checkbox" id="l2-c"> The references you marked as unfamiliar, to decide which to read</label>
    </div>
    <h3>Write down</h3>
    <label>The main point, with its evidence <small>Explain it in a few sentences to a colleague who has not read it.</small><textarea id="q2-summary"></textarea></label>
    <label>What the key figures actually show <small>Is there a spread or confidence interval? Is the effect bigger than the noise?</small><textarea id="q2-figures"></textarea></label>
    <label>References to follow up <textarea id="q2-refs"></textarea></label>
    <label>What I did not understand <small>If this list is long, read the background first and come back.</small><textarea id="q2-questions"></textarea></label>
    <details>
      <summary>Extra checks for a medical imaging or machine learning paper</summary>
      <div class="rp-look" style="margin-top: 0.75rem">
        <label class="rp-check"><input type="checkbox" id="m-split"> The data were split by patient, not by image or slice</label>
        <label class="rp-check"><input type="checkbox" id="m-test"> Settings were chosen without looking at the test set</label>
        <label class="rp-check"><input type="checkbox" id="m-base"> Baselines got the same tuning effort as the new method</label>
        <label class="rp-check"><input type="checkbox" id="m-ci"> Results come with a spread or confidence interval, and the number of patients</label>
        <label class="rp-check"><input type="checkbox" id="m-stats"> Paired comparisons use a paired test on per-patient results</label>
        <label class="rp-check"><input type="checkbox" id="m-fail"> Failures are reported, not dropped</label>
        <label class="rp-check"><input type="checkbox" id="m-ext"> There is a test on data from another site or scanner</label>
        <label class="rp-check"><input type="checkbox" id="m-code"> Code, weights and the case IDs of the splits are shared</label>
      </div>
      <p class="rp-budget" style="margin: 0.5rem 0 0">Practise these on a made-up paper in <a href="{{ '/tools/spot-the-flaw/' | relative_url }}">Spot the flaw</a>.</p>
    </details>
  </section>

  <section class="rp-panel" role="tabpanel" id="p3" aria-labelledby="t3" data-budget="180" hidden>
    <h2>Third pass: could you have written it?</h2>
    <p>Rebuild the work in your head: take the same problem and the same assumptions, and work out how you would solve it. Comparing your version with the paper shows its hidden assumptions and its weak spots. This takes one to five hours, less with experience, and is worth it for papers you review or build on.</p>
    <div class="rp-timer"><span class="rp-clock">0:00</span><span class="rp-budget">of about 3 h</span><div class="rp-bar"><span></span></div><button type="button" class="rp-start">Start timer</button></div>
    <h3>Write down</h3>
    <label>How I would have done it <textarea id="q3-mine"></textarea></label>
    <label>Assumptions the paper makes without saying so <textarea id="q3-assumptions"></textarea></label>
    <label>Weaknesses in the method, experiments or analysis <textarea id="q3-weak"></textarea></label>
    <label>Related work it misses <textarea id="q3-missing"></textarea></label>
    <label>Ideas it gives me for my own work <textarea id="q3-ideas"></textarea></label>
  </section>

  <div class="rp-actions">
    <button type="button" id="rp-copy">Copy notes</button>
    <button type="button" id="rp-download">Download notes (.md)</button>
    <button type="button" id="rp-new">Start a new paper</button>
    <p class="rp-status" id="rp-status" aria-live="polite"></p>
  </div>

  <p class="rp-budget">Based on S. Keshav, "How to read a paper", <em>ACM SIGCOMM Computer Communication Review</em> 37(3), 2007. The five Cs come from the same paper; the imaging and machine learning checks are mine.</p>
</div>

<script src="{{ '/assets/js/read-a-paper.js' | relative_url }}?v=1"></script>
