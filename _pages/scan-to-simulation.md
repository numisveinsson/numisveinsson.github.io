---
layout: page
title: From scan to simulation
permalink: /research/scan-to-simulation/
description: Scroll through how a coronary CT scan becomes a 3D model ready for a blood flow simulation, step by step, using one real patient scan.
nav: false
og_image: assets/data/seqseg-challenge/challenge.jpg
og_image_alt: "Coronary arteries in a filtered projection of a coronary CT"
_styles: |
  .st { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: 2rem; align-items: start; }
  .st-visual { position: sticky; top: 4.5rem; order: 2; }
  .st-frame { position: relative; aspect-ratio: 728 / 709; background: #000; border-radius: 12px; overflow: hidden; }
  .st-frame > * { position: absolute; inset: 0; width: 100%; height: 100%; transition: opacity 0.5s ease; }
  .st-frame canvas { display: block; object-fit: contain; background: #000; }
  .st-frame video { object-fit: contain; background: #0b0d12; }
  .st-frame model-viewer { --poster-color: transparent; background: radial-gradient(circle at 50% 40%, #2a2f3a, #0b0d12 70%); }
  .st-chart { display: grid; align-content: center; padding: 1.25rem; background: rgba(8, 10, 14, 0.82); color: #fff; }
  .st-chart svg { width: 100%; height: auto; overflow: visible; }
  .st-chart p { margin: 0.5rem 0 0; font-size: 0.85rem; color: #cfd5df; }
  .st-off { opacity: 0; pointer-events: none; }
  .st-label { position: absolute; left: 0.6rem; bottom: 0.6rem; right: auto; top: auto; width: auto; height: auto; inset: auto auto 0.6rem 0.6rem; background: rgba(0,0,0,0.65); color: #fff; font-size: 0.8rem; border-radius: 6px; padding: 0.15rem 0.55rem; font-variant-numeric: tabular-nums; pointer-events: none; }
  .st-label:empty { display: none; }
  .st-dots { display: flex; justify-content: center; gap: 0.4rem; margin-top: 0.6rem; }
  .st-dots span { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--global-divider-color); transition: background-color 0.3s ease, transform 0.3s ease; }
  .st-dots span.is-on { background: var(--global-theme-color); transform: scale(1.3); }
  .st-steps { order: 1; }
  .st-step { min-height: 85vh; display: flex; align-items: center; }
  .st-step:first-child { min-height: 60vh; align-items: flex-start; }
  .st-step:last-child { min-height: 60vh; }
  .st-card { border-left: 3px solid var(--global-divider-color); padding: 0.25rem 0 0.25rem 1.25rem; transition: border-color 0.3s ease; }
  .st-step.is-on .st-card { border-color: var(--global-theme-color); }
  .st-card h2 { font-size: 1.35rem; margin: 0 0 0.5rem; }
  .st-card p { margin: 0 0 0.75rem; }
  .st-card ul { margin: 0 0 0.75rem; padding-left: 1.1rem; }
  .st-card li { margin-bottom: 0.4rem; }
  .st-card .st-num { display: block; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--global-theme-color); margin-bottom: 0.25rem; }
  .st-links { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .st-links a { display: inline-block; padding: 0.35rem 0.8rem; border: 1px solid var(--global-divider-color); border-radius: 999px; font-size: 0.9rem; text-decoration: none; }
  .st-links a:hover { border-color: var(--global-theme-color); }
  .st-credit { font-size: 0.85rem; color: var(--global-text-color-light); }
  @media (max-width: 767.98px) {
    .st { grid-template-columns: 1fr; gap: 0; }
    .st-visual { order: 0; top: 3.6rem; z-index: 4; padding: 0.4rem 0; background: var(--global-bg-color); }
    .st-frame { aspect-ratio: auto; height: 42vh; }
    .st-dots { margin-top: 0.4rem; }
    .st-step { min-height: 70vh; align-items: flex-start; padding-top: 1rem; }
    .st-step:first-child { min-height: 50vh; }
    .st-card { background: var(--global-bg-color); }
  }
  @media (prefers-reduced-motion: reduce) { .st-frame > *, .st-dots span, .st-card { transition: none; } }
---

<div class="st" id="st"
  data-story="{{ '/assets/data/scan-to-simulation/story.json' | relative_url }}"
  data-challenge="{{ '/assets/data/seqseg-challenge/challenge.json' | relative_url }}"
  data-slices="{{ '/assets/data/scan-to-simulation/slices.jpg' | relative_url }}"
  data-raw="{{ '/assets/data/scan-to-simulation/front_raw.jpg' | relative_url }}"
  data-filtered="{{ '/assets/data/seqseg-challenge/challenge.jpg' | relative_url }}"
  data-zerod="{{ '/assets/data/scan-to-simulation/miros_results.json' | relative_url }}">

  <div class="st-visual" aria-hidden="true">
    <div class="st-frame">
      <canvas id="st-canvas" width="728" height="709"></canvas>
      <model-viewer id="st-model" class="st-off" data-src="{{ '/assets/data/scan-to-simulation/coronary.glb' | relative_url }}" camera-controls disable-zoom auto-rotate auto-rotate-delay="0" rotation-per-second="18deg" interaction-prompt="none" shadow-intensity="0" exposure="1.1" camera-orbit="0deg 85deg auto" alt="3D model of the aortic root and coronary arteries"></model-viewer>
      <div class="st-chart st-off" id="st-chart">
        <svg viewBox="0 0 320 190" role="img" aria-label="Inflow to the aorta over one heartbeat">
          <g id="st-chart-grid"></g>
          <path id="st-chart-line" fill="none" stroke="#4cc9f0" stroke-width="2.5" stroke-linejoin="round"></path>
          <circle id="st-chart-dot" r="5" fill="#ffd23f" stroke="#000" stroke-width="1.5"></circle>
        </svg>
        <p>Blood flow into the aorta over one heartbeat, the inflow used for this model.</p>
      </div>
      <video id="st-video" class="st-off" muted loop playsinline preload="none" poster="{{ '/assets/data/scan-to-simulation/flow_poster.jpg' | relative_url }}" data-src="{{ '/assets/data/scan-to-simulation/flow.mp4' | relative_url }}"></video>
      <span class="st-label" id="st-label"></span>
    </div>
    <div class="st-dots" id="st-dots"></div>
  </div>

  <div class="st-steps">
    <section class="st-step" data-view="slices">
      <div class="st-card">
        <p>Patient-specific blood flow simulations can show how a narrowing affects blood flow, or how a surgery would change it, without touching the patient. Every one of them starts from a medical image. This page follows one real coronary CT scan all the way to a model ready for simulation. Scroll to begin.</p>
      </div>
    </section>

    <section class="st-step" data-view="slices">
      <div class="st-card">
        <span class="st-num">1 · The scan</span>
        <h2>A stack of slices</h2>
        <p>A CT scan is a stack of grey images, each a thin slice through the chest. This one has 274 slices, half a millimetre apart. As you scroll, you move down through the heart.</p>
        <p>The yellow ring follows the <strong>left anterior descending artery</strong> (LAD), one of the three main arteries that feed the heart muscle. In each slice it is only a few pixels across.</p>
      </div>
    </section>

    <section class="st-step" data-view="raw">
      <div class="st-card">
        <span class="st-num">2 · A view from the front</span>
        <h2>The heart outshines its arteries</h2>
        <p>Look through all the slices from the front, keeping the brightest value along each line of sight. A contrast agent makes the blood bright, so the heart's chambers and the aorta dominate, and the small arteries on the surface of the heart are hard to see.</p>
      </div>
    </section>

    <section class="st-step" data-view="filtered">
      <div class="st-card">
        <span class="st-num">3 · Filtering</span>
        <h2>Removing what is too big to be an artery</h2>
        <p>A morphological filter removes bright structures much wider than a coronary artery. What is left is the coronary tree, wrapped around the heart.</p>
      </div>
    </section>

    <section class="st-step" data-view="trace">
      <div class="st-card">
        <span class="st-num">4 · Segmentation</span>
        <h2>Tracing a vessel, one box at a time</h2>
        <p>To build a model, the vessels have to be outlined in 3D. <a href="{{ '/tools/seqseg/' | relative_url }}">SeqSeg</a>, the method I developed, does this like a person would: it looks at a small box around the vessel, segments it with a neural network, finds where the vessel leaves the box, and steps forward.</p>
        <p>This is its real path along the LAD, recorded in a web browser. It reaches the end of the artery in about 11 seconds.</p>
        <div class="st-links">
          <a href="{{ '/tools/seqseg/how-it-works/' | relative_url }}">See each step</a>
          <a href="{{ '/tools/seqseg-challenge/' | relative_url }}">Race it</a>
        </div>
      </div>
    </section>

    <section class="st-step" data-view="tree">
      <div class="st-card">
        <span class="st-num">5 · Centerlines</span>
        <h2>A tree, with a width at every point</h2>
        <p>Tracing every branch gives a tree of centerlines, each point with a radius. This is the expert tree for this scan, 25 paths from the aorta to the ends of the arteries that the scan can resolve. Line width shows the radius; a narrowing would show up as a dip.</p>
      </div>
    </section>

    <section class="st-step" data-view="model">
      <div class="st-card">
        <span class="st-num">6 · The model</span>
        <h2>A surface in 3D</h2>
        <p>The outlines are joined into a closed 3D surface of the aortic root and the coronary arteries. This is the model of this patient from the Vascular Model Repository. Drag to turn it.</p>
      </div>
    </section>

    <section class="st-step" data-view="physics">
      <div class="st-card">
        <span class="st-num">7 · Set-up</span>
        <h2>From a 3D model to a 0D model</h2>
        <p>A full 3D simulation of this model would fill it with a mesh of 3.8 million tetrahedra and take hours on a cluster. For pressure and flow along the vessels, a reduced-order <strong>0D model</strong> is often enough: <a href="https://github.com/BryannGan/MIROS">MIROS</a> cuts the centerlines into 180 short segments and turns each into a resistor, a capacitor and an inductor, like an electrical circuit.</p>
        <p>Blood enters the aortic root in pulses, about 5 litres a minute with one beat a second. Each of the 25 outlets gets a three-element model of the vessels beyond it, which MIROS tunes until the aortic root pressure is about 120/80 mmHg and the coronary arteries receive 4% of the flow, shared by their size.</p>
      </div>
    </section>

    <section class="st-step" data-view="simulate">
      <div class="st-card">
        <span class="st-num">8 · Simulation</span>
        <h2>Pressure through a heartbeat</h2>
        <p>This is the result for this patient. Colour shows blood pressure along every vessel as the heart beats, here slowed down three times. Pressure rises in all vessels as the heart pumps, and drops a little along each artery toward its end.</p>
        <p>The whole pipeline, from surface to tuned results, took 45 seconds on a laptop; the simulation itself took under a second. One limit to keep in mind: these outlet models leave out the squeeze of the beating heart muscle on its arteries, so in this simulation coronary flow peaks during the beat, while in a real heart it peaks between beats.</p>
      </div>
    </section>

    <section class="st-step" data-view="simulate1d">
      <div class="st-card">
        <span class="st-num">9 · One dimension more</span>
        <h2>The same patient in 1D</h2>
        <p>A <strong>1D model</strong> keeps the length of every vessel and lets its walls stretch, so the pressure wave from each heartbeat travels down the arteries instead of arriving everywhere at once. MIROS builds it from the same centerlines and outlet models.</p>
        <p>The two agree closely. The 1D model gives 117/75 mmHg at the aortic root against 121/76 in 0D, and its pressure drops a few mmHg more along the small coronary branches. It took about six and a half minutes to run, against under a second for 0D: more detail costs more time, and 3D costs far more still.</p>
        <div class="st-links">
          <a href="https://doi.org/10.1007/s13239-026-00868-4">The MIROS paper</a>
          <a href="https://github.com/BryannGan/MIROS">MIROS code</a>
        </div>
      </div>
    </section>

    <section class="st-step" data-view="analysis">
      <div class="st-card">
        <span class="st-num">10 · Reading the result</span>
        <h2>Where the blood goes, and how hard it is pushed</h2>
        <p>Here are both results of the 1D simulation at once, rendered with VTK. Colour on the vessel wall shows pressure; each white streak is a particle of blood moving at the speed the simulation gives at its place and moment, slowed down four times. In each beat the blood surges, then nearly stops.</p>
        <p>What the numbers say for this patient:</p>
        <ul>
          <li><strong>Flow split.</strong> Of the 3.3 mL/s that enters the coronary arteries, the left coronary artery takes two thirds and the right one third, as is typical.</li>
          <li><strong>Speed.</strong> Blood reaches about 45 cm/s in the main coronary arteries at the peak of the beat, faster than in the aortic root (about 37 cm/s), because the arteries are so narrow.</li>
          <li><strong>A travelling wave.</strong> The pressure rise reaches the far end of the LAD about 50 ms after it leaves the aortic root, 15.6 cm upstream: a wave speed of about 3 m/s.</li>
          <li><strong>No flow-limiting narrowing.</strong> Doctors judge a narrowing by the ratio of the pressure beyond it to the aortic pressure (FFR); 0.80 or less usually means treatment. Here the ratio is 0.95 at the end of the LAD and no lower than 0.93 anywhere. This simulation is at rest, while FFR is measured at maximal flow, where the ratio would be lower.</li>
        </ul>
      </div>
    </section>

    <section class="st-step" data-view="analysis">
      <div class="st-card">
        <span class="st-num">Why it matters</span>
        <h2>Automating the slow part</h2>
        <p>Building a model like this by hand takes hours of expert work for one patient, which is why simulations are still rare in the clinic. My research automates segmentation and model building, so that simulations can be run for many patients.</p>
        <div class="st-links">
          <a href="{{ '/research/' | relative_url }}">Research</a>
          <a href="{{ '/tools/seqseg/' | relative_url }}">Try SeqSeg on a scan</a>
          <a href="{{ '/publications/' | relative_url }}">Publications</a>
        </div>
        <p class="st-credit">Scan, centerlines and model: case 0066_H_CORO_H of the <a href="https://www.vascularmodel.com">Vascular Model Repository</a> (Wilson, Ortiz and Johnson, J. Med. Devices 7(4), 2013), provided for research and development use; see its <a href="{{ '/assets/data/seqseg_example_LICENSE.txt' | relative_url }}">license</a>. The data was provided in whole or in part with Federal funds from the National Library of Medicine under Grant No. R01LM013120, and the National Heart, Lung, and Blood Institute, National Institutes of Health, Department of Health and Human Services, under Contract No. HHSN268201100035C. The 3D model shown is a simplified version of the repository's surface. The 0D and 1D simulations were run with <a href="https://github.com/BryannGan/MIROS">MIROS</a> on the repository's surface with its caps opened, the repository's inflow for this case, outlet models tuned to 120/80 mmHg at the aortic root, and 4% of the inflow to the coronary arteries, split between the outlets in proportion to radius cubed (Murray's law). These targets are typical values, not this patient's measurements. The movie was rendered with VTK from the 1D results; the streaks move with the simulated mean speed, spread across each vessel with a blunt profile.</p>
      </div>
    </section>
  </div>
</div>

<script src="{{ '/assets/js/scan-to-simulation.js' | relative_url }}?v=6"></script>
