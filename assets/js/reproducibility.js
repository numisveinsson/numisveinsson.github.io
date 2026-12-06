// Reproducibility README builder: writes a "Reproducing the results" section and a CITATION.cff file.
// Everything runs in the browser; answers are saved in localStorage only.
(function () {
  "use strict";

  var STORE = "rg-answers-v1";
  var form = document.getElementById("rg-form");
  if (!form) return;
  var fields = Array.prototype.slice.call(form.querySelectorAll("input, select, textarea"));

  function $(id) {
    return document.getElementById(id);
  }
  function val(id) {
    var el = $(id);
    return el.type === "checkbox" ? el.checked : el.value.trim();
  }

  // ---- Helpers ---------------------------------------------------------------------------------

  function doiUrl(doi) {
    doi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "");
    return doi ? "https://doi.org/" + doi : "";
  }
  function bareDoi(doi) {
    return doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "");
  }
  function link(text, url) {
    return url ? "[" + text + "](" + url + ")" : text;
  }
  function code(cmd, lang) {
    return "```" + (lang || "bash") + "\n" + cmd + "\n```";
  }
  function sentence(s) {
    s = s.trim();
    if (!s) return "";
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return /[.!?]$/.test(s) ? s : s + ".";
  }
  function yamlString(s) {
    return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  }

  // "Ada Lovelace 0000-0002-1825-0097" -> { given, family, orcid }
  function parseAuthors(text) {
    return text
      .split(/\r?\n/)
      .map(function (line) {
        var orcid = "";
        line = line.replace(/(https?:\/\/orcid\.org\/)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i, function (_, __, id) {
          orcid = id.toUpperCase();
          return "";
        });
        var words = line.replace(/[,;]+/g, " ").trim().split(/\s+/).filter(Boolean);
        if (!words.length) return null;
        return { family: words.pop(), given: words.join(" "), orcid: orcid };
      })
      .filter(Boolean);
  }

  var INSTALL = {
    requirements: { text: "Install the pinned dependencies with pip:", cmd: "pip install -r requirements.txt" },
    conda: { text: "Create the conda environment:", cmd: "conda env create -f environment.yml" },
    pyproject: { text: "Install the package and its dependencies:", cmd: "pip install ." },
    docker: { text: "Build and run the Docker image:", cmd: "docker build -t project .\ndocker run --gpus all -it project" },
  };

  // ---- README section --------------------------------------------------------------------------

  function readme() {
    var out = ["## Reproducing the results", ""];
    var title = val("r-title");
    var doi = val("r-doi");
    if (title) out.push("This section explains how to reproduce the results in " + link("*" + title + "*", doiUrl(doi)) + ".", "");

    // Environment
    out.push("### Environment", "");
    var env = [];
    if (val("r-lang")) env.push("- Language: " + val("r-lang"));
    if (val("r-os")) env.push("- Tested on: " + val("r-os"));
    if (val("r-hw")) env.push("- Hardware: " + val("r-hw"));
    if (env.length) out.push(env.join("\n"), "");
    var deps = INSTALL[val("r-deps")];
    if (deps) out.push(deps.text, "", code(deps.cmd), "");
    else out.push("<!-- TODO: say how to install the dependencies, with pinned versions. -->", "");

    // Data
    out.push("### Data", "");
    var name = val("r-data-name") || "the dataset";
    var dataLink = link(name, val("r-data-url"));
    var access = {
      public: "The experiments use " + dataLink + ", which anyone can download.",
      register: "The experiments use " + dataLink + ", which is available to anyone who registers or signs a data use agreement.",
      request: "The experiments use " + dataLink + ", which is available on request from the authors.",
      restricted: "The experiments use " + dataLink + ", which cannot be shared.",
    }[val("r-data-access")];
    var dataText = access || (val("r-data-name") ? "The experiments use " + dataLink + "." : "<!-- TODO: name the dataset and say how to get it. -->");
    if (val("r-data-license")) dataText += " It is released under " + val("r-data-license") + ".";
    if (val("r-data-note")) dataText += " " + sentence(val("r-data-note"));
    out.push(dataText, "");
    if (val("r-splits")) {
      var path = val("r-splits-path") || "splits/";
      out.push("The case IDs of the training, validation and test sets are listed in `" + path + "`, so the same split can be reused.", "");
    }
    if (val("r-prep")) out.push("Preprocess the data with:", "", code(val("r-prep")), "");

    // Training
    out.push("### Training", "");
    if (val("r-train")) out.push(code(val("r-train")), "");
    var notes = [];
    if (val("r-seed")) notes.push("Random seeds are fixed" + (val("r-seed-val") ? " (seed " + val("r-seed-val") + ")" : "") + ".");
    if (val("r-det")) notes.push("Deterministic algorithms are switched on, so repeated runs on the same hardware give the same result.");
    else if (val("r-seed")) notes.push("Results can still differ slightly between GPUs and library versions.");
    if (val("r-time")) notes.push("Training time: " + val("r-time").replace(/\.$/, "") + ".");
    if (notes.length) out.push(notes.join(" "), "");
    if (val("r-weights")) out.push("To skip training, download the trained weights from " + val("r-weights") + ".", "");
    if (!val("r-train") && !notes.length && !val("r-weights")) out.push("<!-- TODO: give the training command. -->", "");

    // Evaluation
    out.push("### Evaluation", "");
    if (val("r-eval")) out.push(code(val("r-eval")), "");
    var ev = [];
    if (val("r-metrics")) ev.push("This reports " + val("r-metrics"));
    if (val("r-ntest")) ev.push((ev.length ? "on " : "The test set has ") + val("r-ntest") + (ev.length ? " test cases" : " cases"));
    if (ev.length) out.push(ev.join(" ") + ".", "");
    if (!val("r-eval") && !ev.length) out.push("<!-- TODO: give the command that produces the numbers in the paper. -->", "");

    // Licence and citation
    out.push("### Licence and citation", "");
    var cite = [];
    if (val("r-license")) cite.push("The code is released under the " + val("r-license") + " licence.");
    if (title) cite.push("If you use it, please cite " + link("*" + title + "*", doiUrl(doi)) + (val("r-cff") ? " (see `CITATION.cff`)." : "."));
    else if (val("r-cff")) cite.push("If you use it, please cite it as described in `CITATION.cff`.");
    if (val("r-zenodo")) cite.push("The version used in the paper is archived at " + link(bareDoi(val("r-zenodo")), doiUrl(val("r-zenodo"))) + ".");
    out.push(cite.length ? cite.join(" ") : "<!-- TODO: choose a licence and say how to cite the work. -->");
    return out.join("\n") + "\n";
  }

  // ---- CITATION.cff ----------------------------------------------------------------------------

  function cffAuthors(authors, indent) {
    if (!authors.length) return [indent + "- family-names: " + yamlString("Lastname"), indent + "  given-names: " + yamlString("Firstname")];
    var lines = [];
    authors.forEach(function (a) {
      lines.push(indent + "- family-names: " + yamlString(a.family));
      if (a.given) lines.push(indent + "  given-names: " + yamlString(a.given));
      if (a.orcid) lines.push(indent + "  orcid: " + yamlString("https://orcid.org/" + a.orcid));
    });
    return lines;
  }

  function cff() {
    var authors = parseAuthors(val("c-authors"));
    var out = ["cff-version: 1.2.0", 'message: "If you use this software, please cite it as below."'];
    out.push("title: " + yamlString(val("c-name") || val("r-title") || "Project name"));
    out.push("authors:");
    out = out.concat(cffAuthors(authors, "  "));
    if (val("c-version")) out.push("version: " + yamlString(val("c-version")));
    if (val("c-date")) out.push("date-released: " + val("c-date"));
    if (val("r-zenodo")) out.push("doi: " + bareDoi(val("r-zenodo")));
    if (val("r-code")) out.push("repository-code: " + yamlString(val("r-code")));
    if (val("r-license")) out.push("license: " + val("r-license"));
    if (val("r-title")) {
      out.push("preferred-citation:", "  type: article", "  title: " + yamlString(val("r-title")), "  authors:");
      out = out.concat(cffAuthors(authors, "    "));
      if (val("c-journal")) out.push("  journal: " + yamlString(val("c-journal")));
      if (val("c-year")) out.push("  year: " + val("c-year"));
      if (val("r-doi")) out.push("  doi: " + bareDoi(val("r-doi")));
    }
    return out.join("\n") + "\n";
  }

  // ---- Checklist -------------------------------------------------------------------------------

  var CHECKS = [
    { ok: function () { return val("r-lang") && val("r-hw"); }, miss: "Language version and hardware, so readers can explain small differences." },
    { ok: function () { return val("r-deps"); }, miss: "A dependency file with pinned versions." },
    { ok: function () { return val("r-data-access"); }, miss: "Where the data comes from and who can get it." },
    { ok: function () { return val("r-splits"); }, miss: "The case IDs of each split, so others test on the same cases." },
    { ok: function () { return val("r-seed"); }, miss: "Fixed random seeds." },
    { ok: function () { return val("r-train"); }, miss: "The training command." },
    { ok: function () { return val("r-weights"); }, miss: "Trained weights, so others can check results without retraining." },
    { ok: function () { return val("r-eval"); }, miss: "The command that produces the numbers in the paper." },
    { ok: function () { return val("r-license"); }, miss: "A licence. Without one, others may not legally reuse the code." },
    { ok: function () { return val("r-cff") && parseAuthors(val("c-authors")).length; }, miss: "A CITATION.cff file with the authors." },
    { ok: function () { return val("r-zenodo"); }, miss: "An archived copy of the code with a DOI." },
  ];

  function checklist() {
    var missing = CHECKS.filter(function (c) {
      return !c.ok();
    });
    var done = CHECKS.length - missing.length;
    $("rg-score").textContent = done + " of " + CHECKS.length + " items covered" + (missing.length ? "" : ". Nothing for a reader to guess.");
    var list = $("rg-missing");
    list.textContent = "";
    missing.forEach(function (c) {
      var li = document.createElement("li");
      li.textContent = c.miss;
      list.appendChild(li);
    });
  }

  // ---- Page ------------------------------------------------------------------------------------

  function update() {
    $("out-readme").textContent = readme();
    $("out-cff").textContent = cff();
    checklist();
  }

  function save() {
    var data = {};
    fields.forEach(function (el) {
      data[el.id] = el.type === "checkbox" ? el.checked : el.value;
    });
    try {
      localStorage.setItem(STORE, JSON.stringify(data));
    } catch (e) {}
  }

  function load(data) {
    fields.forEach(function (el) {
      if (!(el.id in data)) return;
      if (el.type === "checkbox") el.checked = !!data[el.id];
      else el.value = data[el.id];
    });
  }

  function clearForm() {
    fields.forEach(function (el) {
      if (el.type === "checkbox") el.checked = false;
      else el.value = "";
    });
  }

  var EXAMPLE = {
    "r-title": "Coronary artery segmentation with a small 3D network",
    "r-doi": "10.1000/example.2026.001",
    "c-journal": "Journal of Example Imaging",
    "c-year": "2026",
    "r-code": "https://github.com/example/coronary-seg",
    "r-lang": "Python 3.11 with PyTorch 2.4",
    "r-os": "Ubuntu 22.04",
    "r-hw": "One NVIDIA A100 (40 GB)",
    "r-deps": "requirements",
    "r-data-name": "Example Coronary CTA Dataset",
    "r-data-url": "",
    "r-data-access": "register",
    "r-data-license": "",
    "r-data-note": "",
    "r-splits": true,
    "r-splits-path": "splits/5fold.json",
    "r-prep": "python preprocess.py --data /path/to/data --out data/",
    "r-train": "python train.py --config configs/main.yaml --fold 0",
    "r-seed": true,
    "r-seed-val": "42",
    "r-det": false,
    "r-time": "about 20 hours per fold",
    "r-weights": "",
    "r-eval": "python evaluate.py --config configs/main.yaml --split test",
    "r-metrics": "Dice and HD95",
    "r-ntest": "20",
    "r-license": "MIT",
    "r-zenodo": "",
    "c-name": "coronary-seg",
    "c-version": "1.0.0",
    "c-date": "",
    "c-authors": "Ada Lovelace 0000-0002-1825-0097\nCharles Babbage",
    "r-cff": true,
  };

  // Tabs.
  var tabs = Array.prototype.slice.call(document.querySelectorAll('#rg [role="tab"]'));
  var current = "out-readme";
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on;
    });
    current = tab.getAttribute("aria-controls");
    $("rg-status").textContent = "";
  }
  tabs.forEach(function (tab, i) {
    tab.tabIndex = i === 0 ? 0 : -1;
    tab.addEventListener("click", function () {
      select(tab);
    });
    tab.addEventListener("keydown", function (event) {
      var step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      var next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  function currentFile() {
    return current === "out-cff" ? { name: "CITATION.cff", type: "text/yaml" } : { name: "README-reproducing.md", type: "text/markdown" };
  }

  $("rg-copy").addEventListener("click", function () {
    var text = $(current).textContent;
    var status = $("rg-status");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          status.textContent = "Copied " + currentFile().name + " to the clipboard.";
        },
        function () {
          status.textContent = "Could not copy. Select the text and copy it instead.";
        }
      );
    } else {
      status.textContent = "Could not copy. Select the text and copy it instead.";
    }
  });

  $("rg-download").addEventListener("click", function () {
    var file = currentFile();
    var blob = new Blob([$(current).textContent], { type: file.type });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 1000);
    $("rg-status").textContent = "Downloaded " + file.name + ".";
  });

  $("rg-example").addEventListener("click", function () {
    clearForm();
    load(EXAMPLE);
    save();
    update();
  });
  $("rg-clear").addEventListener("click", function () {
    clearForm();
    try {
      localStorage.removeItem(STORE);
    } catch (e) {}
    update();
  });

  form.addEventListener("input", function () {
    save();
    update();
  });
  form.addEventListener("change", function () {
    save();
    update();
  });

  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || "null");
    if (saved) load(saved);
  } catch (e) {}

  window.reproducibilityBuilder = { readme: readme, cff: cff, parseAuthors: parseAuthors };
  update();
})();
