---
layout: page
title: Research workflow
permalink: /guides/
description: A map of a research project, from the first question to shared code and data, with what to do at each stage and the tools and guides on this site that help.
nav: false
og_image: assets/img/home/work-seqseg.jpg
og_image_alt: "Vascular models produced by SeqSeg"
_styles: |
  .wf { --wf-rail: 2.25rem; display: grid; gap: 2rem; }
  .wf-map { position: sticky; top: 3.75rem; z-index: 5; background: var(--global-bg-color); padding: 0.6rem 0; border-bottom: 1px solid var(--global-divider-color); }
  .wf-map ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); }
  .wf-track { position: relative; }
  .wf-track::before { content: ""; position: absolute; left: 6.25%; right: 6.25%; top: 0.7rem; height: 2px; background: var(--global-divider-color); }
  .wf-map .wf-progress { position: absolute; left: 6.25%; top: 0.7rem; height: 2px; width: 0; background: var(--global-theme-color); transition: width 0.3s ease; }
  .wf-map li { position: relative; text-align: center; }
  .wf-map a { display: grid; justify-items: center; gap: 0.3rem; text-decoration: none; color: var(--global-text-color-light); font-size: 0.75rem; line-height: 1.2; padding: 0 0.15rem; }
  .wf-map a:hover, .wf-map a:focus-visible { color: var(--global-theme-color); }
  .wf-dot { width: 1.4rem; height: 1.4rem; border-radius: 50%; display: grid; place-items: center; font-size: 0.7rem; font-weight: 700; border: 2px solid var(--global-divider-color); background: var(--global-bg-color); color: var(--global-text-color-light); position: relative; transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease; }
  .wf-map li.is-done .wf-dot { border-color: var(--global-theme-color); color: var(--global-theme-color); }
  .wf-map li.is-current .wf-dot { background: var(--global-theme-color); border-color: var(--global-theme-color); color: var(--global-hover-text-color); }
  .wf-map li.is-current a { color: var(--global-text-color); font-weight: 600; }
  @media (max-width: 767.98px) { .wf-map a span:last-child { display: none; } .wf-map { top: 3.5rem; } }
  .wf-stages { list-style: none; margin: 0; padding: 0; display: grid; gap: 1.25rem; counter-reset: stage; }
  .wf-stage { position: relative; padding-left: var(--wf-rail); scroll-margin-top: 9rem; }
  .wf-stage::before { counter-increment: stage; content: counter(stage); position: absolute; left: 0; top: 1.1rem; width: 1.6rem; height: 1.6rem; border-radius: 50%; background: var(--global-theme-color); color: var(--global-hover-text-color); font-size: 0.8rem; font-weight: 700; display: grid; place-items: center; }
  .wf-stage::after { content: ""; position: absolute; left: 0.8rem; top: 2.9rem; bottom: -1.25rem; width: 2px; background: var(--global-divider-color); transform: translateX(-1px); }
  .wf-stage:last-child::after { display: none; }
  .wf-card { border: 1px solid var(--global-divider-color); border-radius: 10px; padding: 1rem 1.25rem 1.1rem; background: var(--global-card-bg-color); display: grid; gap: 0.6rem; }
  .wf-card h2 { font-size: 1.2rem; margin: 0; }
  .wf-goal { margin: 0; color: var(--global-text-color-light); }
  .wf-card ul.wf-do { margin: 0; padding-left: 1.1rem; }
  .wf-card ul.wf-do li { margin: 0.15rem 0; }
  .wf-res { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0.5rem; margin: 0.25rem 0 0; padding: 0; list-style: none; }
  .wf-res a { display: grid; gap: 0.1rem; height: 100%; padding: 0.55rem 0.75rem; border: 1px solid var(--global-divider-color); border-radius: 8px; text-decoration: none; color: var(--global-text-color); transition: border-color 0.15s ease, transform 0.15s ease; }
  .wf-res a:hover, .wf-res a:focus-visible { border-color: var(--global-theme-color); transform: translateY(-1px); }
  .wf-res a, .wf-res a:hover, .wf-res a * { text-decoration: none !important; }
  .wf-res strong { font-size: 0.92rem; color: var(--global-theme-color); }
  .wf-res small { color: var(--global-text-color-light); font-size: 0.82rem; }
  .wf-kind { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--global-text-color-light); }
  .wf-outro { color: var(--global-text-color-light); }
  @media (prefers-reduced-motion: reduce) { .wf-map .wf-progress, .wf-dot, .wf-res a { transition: none; } .wf-res a:hover { transform: none; } }
---

<div class="wf" id="wf">
  <p>Most of what makes research go well is never written in a paper: how to pick a question, how to read, how to set up a study so its results can be trusted, and how to share it so others can build on it. This map follows a project from start to finish. Each stage lists what to do and links the tools and guides on this site that help. Real projects loop back, so treat it as a checklist, not a straight line.</p>

  <nav class="wf-map" aria-label="Stages">
    <div class="wf-track">
    <span class="wf-progress" aria-hidden="true"></span>
    <ol>
      {% for stage in site.data.workflow.stages %}
        <li data-stage="{{ stage.id }}"><a href="#{{ stage.id }}"><span class="wf-dot">{{ forloop.index }}</span><span>{{ stage.name }}</span></a></li>
      {% endfor %}
    </ol>
    </div>
  </nav>

  <ol class="wf-stages">
    {% for stage in site.data.workflow.stages %}
      <li class="wf-stage" id="{{ stage.id }}">
        <div class="wf-card">
          <h2>{{ stage.name }}</h2>
          <p class="wf-goal">{{ stage.goal }}</p>
          <ul class="wf-do">
            {% for item in stage.do %}<li>{{ item }}</li>{% endfor %}
          </ul>
          <ul class="wf-res">
            {% for r in stage.resources %}
              {% if r.post %}
                {% assign p = site.posts | where: "slug", r.post | first %}
                {% if p %}
                  <li><a href="{{ p.url | relative_url }}"><span class="wf-kind">Guide</span><strong>{{ p.title }}</strong><small>{{ r.note }}</small></a></li>
                {% endif %}
              {% else %}
                <li><a href="{{ r.tool | relative_url }}"><span class="wf-kind">Tool</span><strong>{{ r.name }}</strong><small>{{ r.note }}</small></a></li>
              {% endif %}
            {% endfor %}
          </ul>
        </div>
      </li>
    {% endfor %}
  </ol>

  <p class="wf-outro">Something missing, or a stage you would like a guide for? <a href="{{ '/contact/' | relative_url }}">Let me know</a>. All the tools run in your browser; see <a href="{{ '/tools/' | relative_url }}">Tools and software</a> for the full list.</p>
</div>

<script>
  (function () {
    var items = Array.prototype.slice.call(document.querySelectorAll(".wf-map li"));
    var bar = document.querySelector(".wf-map .wf-progress");
    var stages = items.map(function (li) {
      return document.getElementById(li.dataset.stage);
    });
    if (!items.length || !("IntersectionObserver" in window)) return;
    function mark(index) {
      items.forEach(function (li, i) {
        li.classList.toggle("is-done", i < index);
        li.classList.toggle("is-current", i === index);
        var a = li.querySelector("a");
        if (i === index) a.setAttribute("aria-current", "step");
        else a.removeAttribute("aria-current");
      });
      bar.style.width = (87.5 * index) / (items.length - 1) + "%";
    }
    var visible = new Set();
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) visible.add(e.target);
          else visible.delete(e.target);
        });
        var first = stages.findIndex(function (s) {
          return visible.has(s);
        });
        if (first >= 0) mark(first);
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    stages.forEach(function (s) {
      observer.observe(s);
    });
    mark(0);
  })();
</script>
