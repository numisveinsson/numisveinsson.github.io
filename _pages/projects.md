---
layout: page
title: Projects
permalink: /projects/
description: Research projects, collaborations and coursework, from my Ph.D. at UC Berkeley and before.
nav: false
og_image: assets/img/cardiac_combo.png
og_image_alt: "A combined heart and vessel model built by MeshGrow"
---

<p class="tools-back"><a href="{{ '/tools/' | relative_url }}">← Tools and software</a></p>

{% assign groups = 'lead:Research projects,collaboration:Collaborations,coursework:Coursework archive' | split: ',' %}
{% for group in groups %}
  {% assign parts = group | split: ':' %}
  {% assign projects_in_group = site.projects | where: 'category', parts[0] | sort: 'importance' %}
  <h2 class="software-heading">{{ parts[1] }}</h2>
  <div class="projects">
    <div class="row row-cols-1 row-cols-md-3">
      {% for project in projects_in_group %}
        {% include projects.liquid %}
      {% endfor %}
    </div>
  </div>
{% endfor %}
