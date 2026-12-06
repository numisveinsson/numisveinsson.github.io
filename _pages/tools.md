---
layout: page
title: Tools and software
nav_title: Tools
permalink: /tools/
description: Research tools that run in your browser, and the open-source software behind my work in computational medicine.
nav: true
nav_order: 3
og_image: assets/img/home/work-seqseg.jpg
og_image_alt: "Vascular models produced by SeqSeg"
---

<nav class="tools-jump" aria-label="On this page">
  <a href="#browser">Run in your browser</a>
  <a href="#software">Install and code</a>
  <a href="{{ '/projects/' | relative_url }}">Projects and coursework</a>
  <a href="{{ '/guides/' | relative_url }}">Research workflow</a>
</nav>

<section id="browser" aria-labelledby="browser-title">
  <h2 class="tools-section-title" id="browser-title">Run in your browser</h2>
  <p class="tools-section-lead">Nothing to install. These tools run on your own computer, and nothing you load is uploaded.</p>

  {% for group in site.data.tools.groups %}
    <h3 class="software-heading">{{ group.name }}</h3>
    <div class="tool-grid">
      {% for tool in group.tools %}
        <article class="tool-card tool-card--plain">
          <div class="tool-card__body">
            <h4><a href="{{ tool.url | relative_url }}">{{ tool.name }}</a></h4>
            <p>{{ tool.text }}</p>
            <p class="tool-card__needs"><strong>You need:</strong> {{ tool.needs }}</p>
            <div class="work-item__links">
              <a href="{{ tool.url | relative_url }}">{{ tool.cta | default: "Open tool" }}</a>
              {% unless tool.no_example %}<a href="{{ tool.url | relative_url }}?example">Try the example scan</a>{% endunless %}
            </div>
          </div>
        </article>
      {% endfor %}
    </div>
  {% endfor %}

  <p class="tools-note">These are research tools. They are not for clinical use and have not been validated for diagnosis or treatment.</p>
</section>

<section id="software" aria-labelledby="software-title">
  <h2 class="tools-section-title" id="software-title">Install and code</h2>
  <p class="tools-section-lead">Open-source software for building and simulating patient-specific models, with papers, code and guides.</p>

  <div class="tool-grid">
    {% for tool in site.data.software.tools %}
      <article class="tool-card">
        <div class="plate">
          <img src="{{ tool.image | relative_url }}" alt="{{ tool.alt }}" loading="lazy">
        </div>
        <div class="tool-card__body">
          {% if tool.logo %}
            <h3 class="tool-card__logo">
              <img class="brand-logo brand-logo--light" src="{{ tool.logo | relative_url }}" alt="{{ tool.name }}" width="160">
              <img class="brand-logo brand-logo--dark" src="{{ tool.logo_dark | relative_url }}" alt="{{ tool.name }}" width="160">
            </h3>
          {% else %}
            <h3>{{ tool.name }}</h3>
          {% endif %}
          <p>{{ tool.text }}</p>
          <div class="work-item__links">
            {% for link in tool.links %}
              <a href="{{ link.url | relative_url }}">{{ link.label }}</a>
            {% endfor %}
          </div>
        </div>
      </article>
    {% endfor %}
  </div>

  <h3 class="software-heading">Extensions and utilities</h3>
  <ul class="extension-list">
    {% for item in site.data.software.extensions %}
      <li>
        <a href="{{ item.url }}">{{ item.name }}</a>
        <span>{{ item.text }}</span>
      </li>
    {% endfor %}
  </ul>

  <p class="tools-more"><a href="{{ '/projects/' | relative_url }}">Research projects, collaborations and coursework &rarr;</a></p>
</section>
