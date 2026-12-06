---
layout: page
title: Tools
permalink: /tools/
description: Research tools for medical images and study planning that run in your browser. Your data stays on your computer and is never uploaded.
nav: true
nav_order: 3.5
og_image: assets/img/home/work-seqseg.jpg
og_image_alt: "Vascular models produced by SeqSeg"
---

{% for group in site.data.tools.groups %}
  <h2 class="software-heading">{{ group.name }}</h2>
  <div class="tool-grid">
    {% for tool in group.tools %}
      <article class="tool-card tool-card--plain">
        <div class="tool-card__body">
          <h2><a href="{{ tool.url | relative_url }}">{{ tool.name }}</a></h2>
          <p>{{ tool.text }}</p>
          <p class="tool-card__needs"><strong>You need:</strong> {{ tool.needs }}</p>
          <div class="work-item__links">
            <a href="{{ tool.url | relative_url }}">Open tool</a>
            {% unless tool.no_example %}<a href="{{ tool.url | relative_url }}?example">Try the example scan</a>{% endunless %}
          </div>
        </div>
      </article>
    {% endfor %}
  </div>
{% endfor %}

<p class="tools-note">These are research tools. They are not for clinical use and have not been validated for diagnosis or treatment.</p>
