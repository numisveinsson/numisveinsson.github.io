const NIIVUE_URL = "https://cdn.jsdelivr.net/npm/@niivue/niivue@0.69.0/dist/index.js";
const MM_PER_UNIT = { mm: 1, cm: 10 };
const WINDOWS = { vessels: [350, 900], soft: [40, 400], lung: [-600, 1500] };
const ICONS = { pass: "✓", warn: "!", fail: "✕", skip: "–" };
const LABELS = { lumen: 1, surround: 2, other: 3, track: 4 };
const NAMES = { aorta: "Aorta", pa: "Pulmonary artery" };
const OTHER = { aorta: "pa", pa: "aorta" };
// RAS points in the example scan's own unit (cm): the aortic root and the pulmonary trunk.
const EXAMPLE_POINTS = { aorta: [25.88, 4.88, -14.5], pa: [23.28, 6.51, -13.5] };

const root = document.getElementById("vc");
const el = (name) => document.getElementById(`vc-${name}`);
const corePromise = import(root.dataset.core);
const generalPromise = import(root.dataset.general);

let nv;
let niivue;
let SLICE_TYPE;
let scan = null;
let fileName = "";
let points = { aorta: null, pa: null }; // voxel indices
let masks = { aorta: null, pa: null }; // voxel index lists from a loaded segmentation
let segName = "";
let result = null;
let general = null;
let example = false;
let loading = 0;

function setStatus(name, message, isError = false) {
  el(name).textContent = message;
  el(name).classList.toggle("is-error", isError);
}

const target = () => document.querySelector('input[name="vc-target"]:checked').value;
const columnLength = (affine, c) => Math.hypot(affine[0][c], affine[1][c], affine[2][c]);
const unitScale = () => MM_PER_UNIT[el("unit").value];

function volumeOf(source) {
  const { hdr, img } = source;
  return {
    size: hdr.dims.slice(1, 4).map((d) => Math.max(1, d)),
    spacing: [0, 1, 2].map((c) => columnLength(hdr.affine, c) * unitScale()),
    data: img,
    slope: hdr.scl_slope || 1,
    inter: hdr.scl_slope ? hdr.scl_inter || 0 : 0,
    direction: [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => hdr.affine[r][c] / (columnLength(hdr.affine, c) || 1))),
  };
}

// The header affine maps voxel indices to RAS in the image's own unit, which NiiVue uses.
function voxelToRas(voxel) {
  const a = scan.hdr.affine;
  return [0, 1, 2].map((r) => a[r][0] * voxel[0] + a[r][1] * voxel[1] + a[r][2] * voxel[2] + a[r][3]);
}

function rasToVoxel(ras) {
  const a = scan.hdr.affine;
  const m = [0, 1, 2].map((r) => [a[r][0], a[r][1], a[r][2]]);
  const b = [0, 1, 2].map((r) => ras[r] - a[r][3]);
  const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
  const d = det(m);
  // Cramer's rule: replace each column by b in turn.
  return [0, 1, 2].map((c) => Math.round(det(m.map((row, r) => row.map((v, k) => (k === c ? b[r] : v)))) / d));
}

function moveCrosshair(ras) {
  nv.scene.crosshairPos = nv.mm2frac(ras);
  nv.drawScene();
}

function jumpTo(voxel) {
  moveCrosshair(voxelToRas(voxel));
  el("viewer").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

const crosshairVoxel = () => rasToVoxel(nv.frac2mm(nv.scene.crosshairPos));

// Index into NiiVue's drawing layer, which is in RAS voxel order.
function drawIndex(ras) {
  const dims = nv.back.dimsRAS;
  const frac = nv.mm2frac(ras);
  const v = [0, 1, 2].map((axis) => Math.round(frac[axis] * dims[axis + 1] - 0.5));
  if (v.some((value, axis) => value < 0 || value >= dims[axis + 1])) return null;
  return v[0] + v[1] * dims[1] + v[2] * dims[1] * dims[2];
}

// NiiVue only permutes and flips axes to reach RAS order, so the drawing index is linear in the
// voxel index; four lookups give the map for every voxel.
function drawMap() {
  const at = (v) => drawIndex(voxelToRas(v));
  const origin = at([0, 0, 0]);
  const steps = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v, a) => (scan.hdr.dims[a + 1] > 1 ? at(v) - origin : 0));
  return { origin, steps };
}

function redraw() {
  const bitmap = nv.drawBitmap;
  if (!bitmap) return;
  bitmap.fill(0);
  const [nx, ny] = scan.hdr.dims.slice(1, 3);
  const { origin, steps } = drawMap();
  const paint = (indices, label) => {
    for (const i of indices) {
      const x = i % nx;
      const y = Math.floor(i / nx) % ny;
      const z = Math.floor(i / (nx * ny));
      bitmap[origin + x * steps[0] + y * steps[1] + z * steps[2]] = label;
    }
  };
  if (result) {
    if (result.track) {
      for (const slice of result.track.slices) if (slice.pixels) paint(slice.pixels.map((p) => p + slice.z * nx * ny), LABELS.track);
    }
    paint(result.surround.voxels, LABELS.surround);
    if (result.other) paint(result.other.mask || result.other.voxels, LABELS.other);
    paint(result.lumen.mask || result.lumen.voxels, LABELS.lumen);
  }
  nv.refreshDrawing(true);
}

function applyWindow() {
  if (!scan) return;
  const [level, width] = WINDOWS[el("window").value];
  scan.cal_min = level - width / 2;
  scan.cal_max = level + width / 2;
  nv.updateGLVolume();
}

function checkItem(check) {
  const item = document.createElement("li");
  item.className = "sc-check";
  item.dataset.status = check.status;
  const icon = document.createElement("span");
  icon.className = "sc-icon";
  icon.textContent = ICONS[check.status];
  icon.setAttribute("aria-label", check.status === "skip" ? "not checked" : check.status);
  const name = document.createElement("span");
  name.className = "sc-name";
  name.textContent = check.name;
  const value = document.createElement("span");
  value.className = "sc-value";
  value.textContent = check.value;
  const detail = document.createElement("p");
  detail.className = "sc-detail";
  detail.textContent = check.detail;
  if (check.at) {
    const show = document.createElement("button");
    show.type = "button";
    show.textContent = "Show";
    show.addEventListener("click", () => jumpTo(check.at));
    detail.append(show);
  }
  item.append(icon, name, value, detail);
  return item;
}

const show = (v, digits = 0) => (Number.isFinite(v) ? v.toFixed(digits).replace("-", "−") : "–");

function updateLabels() {
  const t = target();
  const o = OTHER[t];
  el("target-name").textContent = NAMES[t];
  el("other-name").textContent = NAMES[o];
  el("set-target").textContent = `Set ${NAMES[t].toLowerCase()}`;
  el("set-other").textContent = `Set ${NAMES[o].toLowerCase()}`;
  el("chip-target").textContent = masks[t] ? "from the segmentation" : points[t] ? "set" : "not set";
  el("chip-other").textContent = masks[o] ? "from the segmentation" : points[o] ? "set" : "optional, for timing";
  el("set-target").disabled = Boolean(masks[t]);
  el("set-other").disabled = Boolean(masks[o]);
}

function showChips() {
  updateLabels();
  if (!result) return;
  const lumen = result.lumen;
  el("chip-target").textContent = `${show(lumen.median)} HU ± ${show(lumen.noise_sd, 1)}, ${show(lumen.volume_ml, 1)} mL`;
  if (result.other) el("chip-other").textContent = `${show(result.other.median)} HU ± ${show(result.other.noise_sd, 1)}`;
}

function showResult() {
  const { verdict, checks } = result;
  el("verdict").dataset.level = verdict.level;
  el("verdict-label").textContent = verdict.label;
  el("verdict-kind").textContent = `${NAMES[result.target]} segmentation, ${result.source === "segmentation" ? "measured from the loaded segmentation" : "measured from the point"}`;
  el("verdict-summary").textContent = verdict.summary;
  el("checks").replaceChildren(...checks.map(checkItem));
  el("result").hidden = false;
  el("legend").hidden = false;
}

async function assess() {
  const t = target();
  updateLabels();
  if (!scan || (!points[t] && !masks[t])) {
    result = null;
    el("result").hidden = true;
    el("legend").hidden = true;
    if (scan) redraw();
    return;
  }
  const core = await corePromise;
  setStatus("step-status", "Checking...");
  await new Promise((resolve) => setTimeout(resolve, 0));
  try {
    result = core.assessScan(volumeOf(scan), t, { points, masks });
    setStatus("step-status", "");
  } catch (error) {
    console.error(error);
    result = null;
    el("result").hidden = true;
    el("legend").hidden = true;
    setStatus("step-status", error.message || "The vessel could not be measured here.", true);
    redraw();
    return;
  }
  showChips();
  showResult();
  redraw();
}

async function setPoint(kind) {
  if (!scan) return;
  const voxel = crosshairVoxel();
  if (voxel.some((v, a) => v < 0 || v >= scan.hdr.dims[a + 1])) {
    setStatus("step-status", "The crosshair is outside the scan.", true);
    return;
  }
  const previous = points[kind];
  points[kind] = voxel;
  await assess();
  // Keep a working point if the new one could not be measured.
  if (!result && previous) {
    const message = el("step-status").textContent;
    points[kind] = previous;
    await assess();
    setStatus("step-status", message, true);
  }
}

async function runGeneral() {
  const run = loading;
  const core = await generalPromise;
  general = await core.runChecks(volumeOf(scan), { modality: "ct" });
  if (run !== loading) return;
  el("general-label").textContent = general.verdict.label.toLowerCase();
  el("general-summary").textContent = general.verdict.summary;
  el("general-checks").replaceChildren(...general.checks.map(checkItem));
  el("general-box").hidden = false;
}

async function loadScan(file, name = file.name) {
  const run = ++loading;
  try {
    setStatus("load-status", "Loading the scan...");
    el("viewer").hidden = false;
    if (!nv) {
      niivue = await import(NIIVUE_URL);
      SLICE_TYPE = niivue.SLICE_TYPE;
      nv = new niivue.Niivue({ backColor: [0, 0, 0, 1], crosshairColor: [1, 0.85, 0.2, 1], crosshairWidth: 1, isResizeCanvas: true });
      await nv.attachToCanvas(el("canvas"));
      nv.opts.multiplanarShowRender = 0;
    }
    scan = null;
    result = null;
    general = null;
    example = false;
    points = { aorta: null, pa: null };
    masks = { aorta: null, pa: null };
    segName = "";
    el("seg-file").value = "";
    el("chip-seg").textContent = "optional, replaces the points";
    for (const box of ["result", "steps", "general-box", "legend"]) el(box).hidden = true;
    setStatus("step-status", "");
    nv.closeDrawing();
    await nv.loadVolumes([]);
    await nv.loadFromFile(file);
    if (run !== loading) return;
    scan = nv.volumes[0];
    if (scan.hdr.dims[0] > 3 && scan.hdr.dims[4] > 1) {
      throw Object.assign(new Error("Please use a single 3D volume, not a time series."), { isScanError: true });
    }
    nv.setSliceType(SLICE_TYPE.MULTIPLANAR);
    nv.createEmptyDrawing();
    nv.setDrawColormap({
      R: [0, 230, 40, 60, 250],
      G: [0, 60, 170, 200, 210],
      B: [0, 60, 255, 90, 40],
      A: [0, 255, 255, 255, 255],
      labels: ["", "Lumen", "Tissue", "Other vessel", "Aorta"],
    });
    nv.setDrawOpacity(0.45);
    const spacing = Math.min(columnLength(scan.hdr.affine, 0), columnLength(scan.hdr.affine, 1));
    el("unit").value = spacing < 0.15 ? "cm" : "mm";
    el("window").value = "vessels";
    applyWindow();
    fileName = name;
    el("file-name").textContent = name;
    el("bar").hidden = false;
    el("steps").hidden = false;
    updateLabels();
    setStatus("load-status", "Running the general checks...");
    await runGeneral();
    if (run === loading) setStatus("load-status", "");
  } catch (error) {
    if (run !== loading) return;
    console.error(error);
    scan = null;
    for (const box of ["viewer", "bar", "result", "steps", "general-box"]) el(box).hidden = true;
    setStatus("load-status", error.isScanError ? error.message : "This file could not be opened. Please use a NIfTI, MHA or NRRD scan.", true);
  }
}

async function loadExample() {
  el("example").disabled = true;
  setStatus("load-status", "Downloading the example scan (19 MB)...");
  try {
    const response = await fetch(root.dataset.example);
    if (!response.ok) throw new Error("Download failed.");
    await loadScan(new File([await response.blob()], "example.nii.gz"), "Example: coronary CT angiogram, cropped around the heart");
    if (!scan) return;
    example = true;
    moveCrosshair(EXAMPLE_POINTS[target()]);
    setStatus("step-status", `The crosshair is in the ${target() === "aorta" ? "aortic root" : "pulmonary trunk"}. Press ${el("set-target").textContent}.`);
  } catch {
    setStatus("load-status", "The example scan could not be loaded. Please try again.", true);
  } finally {
    el("example").disabled = false;
  }
}

el("file").addEventListener("change", (event) => {
  if (event.target.files[0]) loadScan(event.target.files[0]);
});
const drop = el("drop");
["dragenter", "dragover"].forEach((name) =>
  drop.addEventListener(name, (event) => {
    event.preventDefault();
    drop.classList.add("is-over");
  })
);
["dragleave", "drop"].forEach((name) =>
  drop.addEventListener(name, (event) => {
    event.preventDefault();
    drop.classList.remove("is-over");
  })
);
drop.addEventListener("drop", (event) => {
  if (event.dataTransfer.files[0]) loadScan(event.dataTransfer.files[0]);
});
el("example").addEventListener("click", loadExample);
el("unit").addEventListener("change", async () => {
  if (!scan) return;
  await runGeneral();
  await assess();
});
el("window").addEventListener("change", applyWindow);
document.querySelectorAll('input[name="vc-target"]').forEach((input) =>
  input.addEventListener("change", async () => {
    await assess();
    if (example && !points[target()]) {
      moveCrosshair(EXAMPLE_POINTS[target()]);
      setStatus("step-status", `The crosshair is in the ${target() === "aorta" ? "aortic root" : "pulmonary trunk"}. Press ${el("set-target").textContent}.`);
    }
  })
);
el("set-target").addEventListener("click", async () => {
  await setPoint(target());
  const other = OTHER[target()];
  if (example && result && !points[other]) {
    moveCrosshair(EXAMPLE_POINTS[other]);
    setStatus("step-status", `For timing, the crosshair is now in the ${other === "aorta" ? "aortic root" : "pulmonary trunk"}. Press ${el("set-other").textContent}.`);
  }
});
el("set-other").addEventListener("click", () => setPoint(OTHER[target()]));
el("copy").addEventListener("click", async () => {
  if (!result) return;
  const region = (r) => r && { voxel: r.voxel, median_hu: r.median, noise_sd_hu: r.noise_sd, volume_ml: r.volume_ml };
  const out = {
    file: fileName,
    segmentation: segName || null,
    source: result.source,
    target: result.target,
    points,
    verdict: result.verdict,
    checks: result.checks.map(({ id, name, status, value, detail, numbers }) => ({ id, name, status, value, detail, ...numbers })),
    lumen: region(result.lumen),
    surround_median_hu: result.surround.median,
    other: region(result.other),
    general: general && { verdict: general.verdict, checks: general.checks.map(({ id, name, status, value, numbers }) => ({ id, name, status, value, ...numbers })) },
  };
  try {
    await navigator.clipboard.writeText(JSON.stringify(out, null, 2));
    setStatus("status", "Copied.");
  } catch {
    setStatus("status", "The browser did not allow copying.", true);
  }
});

async function loadSegmentation(file) {
  if (!scan) return;
  el("chip-seg").textContent = "loading...";
  try {
    const seg = await niivue.NVImage.loadFromFile({ file, name: file.name });
    const dims = seg.hdr.dims.slice(1, 4);
    const own = scan.hdr.dims.slice(1, 4);
    if (dims.some((d, a) => d !== own[a])) throw new Error(`The segmentation is ${dims.join(" × ")} voxels and the scan ${own.join(" × ")}. Use one made from this scan, at its resolution (not --save_lowres).`);
    const core = await corePromise;
    const found = core.segmentationMasks(seg.img);
    if (!found.aorta && !found.pa) throw new Error("No aorta or pulmonary artery found. Use TotalSegmentator's total or heartchambers_highres output, or a map with the aorta as 1 and the pulmonary artery as 2.");
    masks = { aorta: found.aorta, pa: found.pa };
    segName = file.name;
    const voxelMl = volumeOf(scan).spacing.reduce((a, b) => a * b, 1) / 1000;
    const parts = ["aorta", "pa"].filter((k) => found[k]).map((k) => `${NAMES[k].toLowerCase()} ${(found[k].length * voxelMl).toFixed(0)} mL`);
    el("chip-seg").textContent = `${file.name}: ${parts.join(", ")}`;
    // Measure a vessel the map has, if the chosen one is not in it and has no point.
    const t = target();
    if (!masks[t] && !points[t]) document.querySelector(`input[name="vc-target"][value="${OTHER[t]}"]`).checked = true;
    setStatus("step-status", "");
    await assess();
  } catch (error) {
    console.error(error);
    masks = { aorta: null, pa: null };
    el("chip-seg").textContent = "not loaded";
    setStatus("step-status", error.message || "The segmentation could not be read.", true);
    await assess();
  }
}

el("seg-file").addEventListener("change", (event) => {
  if (event.target.files[0]) loadSegmentation(event.target.files[0]);
});
