// Checks that a contrast CT is fit for segmenting the aorta or the pulmonary arteries. They start
// from one point clicked in the vessel (the target) and, optionally, one in the other vessel for
// contrast timing:
// - enhancement: median HU in the lumen
// - lumen noise
// - edge contrast: lumen against the tissue just outside it, over the lumen noise
// - contrast timing: target against the other vessel
// - dense contrast or calcium near the vessel, which causes streaks
// - contrast along the aorta, followed slice by slice from the point, and whether the scan covers it
// A segmentation, such as a coarse TotalSegmentator label map, can replace either point (see
// assessScan).
// Run the general checks in scan-checks.js as well; they cover voxel size, units, empty slices,
// slice jumps (breathing) and noise.
//
// The volume format is that of scan-checks.js. Thresholds are starting points, set from the
// literature and the CT angiograms of the Vascular Model Repository.

import { STATUS_ORDER, percentile, regionStats } from "./scan-checks.js";

export const TARGETS = {
  aorta: { name: "aorta", Name: "Aorta", other: "pa" },
  pa: { name: "pulmonary artery", Name: "Pulmonary artery", other: "aorta" },
};

// 250 HU is the usual target for CT angiography of the aorta and the pulmonary arteries; below
// about 150 HU blood is hard to tell from the vessel wall, thrombus and nearby soft tissue.
export const ENHANCEMENT_HU = { good: 250, low: 150 };
export const EDGE_CNR = { good: 8, low: 4 };
export const LUMEN_NOISE_WARN_HU = 40;
export const TIMING_MARGIN_HU = 50;
export const LUMEN_RADIUS_MM = 20;
const SHELL_MM = [1.5, 5];
const TISSUE_HU = [-200, 150]; // soft tissue and fat; lung, air, bone and other vessels are left out
const DENSE_HU = 2000; // above cortical bone, which reaches about 1500 HU
const DENSE_REACH_MM = 40;
const DENSE_ML = 0.5; // smaller amounts are common: a little undiluted contrast, or calcium
const TRACK_MIN_HU = 120;
// Each slice grows within one slice spacing of the previous one (a vessel at 45° to the slices),
// and at least TRACK_MARGIN_MM.
const TRACK_MARGIN_MM = 0.5;
// Tracking stops when the area passes TRACK_GROW times the smallest area so far, as where the
// aortic root opens into the left ventricle, or falls below TRACK_SHRINK[0] times the previous slice
// or TRACK_SHRINK[1] times the median so far, as at a bifurcation or a branch off the arch.
const TRACK_GROW = 2;
const TRACK_SHRINK = [0.4, 0.25];
const TRACK_MAX_MM2 = 6000;
const TRACK_OPEN_MM = 1.5; // bridges thinner than twice this are cut
const PROFILE_SMOOTH_MM = 5;
// A coarse segmentation (such as TotalSegmentator's 3 mm model) is eroded by the first depth that
// leaves MASK_MIN_VOXELS, so its uncertain edge is left out of the lumen.
const MASK_CORE_MM = [3, 1.5, 0];
const MASK_MIN_VOXELS = 200;
const MASK_SLICE_MIN = 10;
const MASK_FILLED_RATIO = 0.5; // core voxels below this share of the core median are not lumen
const MASK_UNFILLED_WARN = 0.1;
const MASK_EDGE_MM = 5; // a coarse mask this close to the first or last slice counts as reaching it
const DENSE_MASK_REACH_MM = 20;
const DENSE_CELL_MM = 5;

const median = (values) => percentile(values, 0.5);
const fmt = (v, digits = 0) => (Number.isFinite(v) ? v.toFixed(digits).replace(/^-/, "−") : "–");
const hu = (v) => `${fmt(v)} HU`;

function reader(vol) {
  const { data } = vol;
  const slope = vol.slope || 1;
  const inter = vol.inter || 0;
  return slope === 1 && inter === 0 ? (i) => data[i] : (i) => data[i] * slope + inter;
}

const coords = (vol, i) => {
  const [nx, ny] = vol.size;
  return [i % nx, Math.floor(i / nx) % ny, Math.floor(i / (nx * ny))];
};

// The lumen around a point: connected voxels within 3 robust SDs of the seed, up to 20 mm away.
export function lumenRegion(vol, voxel) {
  try {
    return regionStats(vol, voxel, { radiusMm: LUMEN_RADIUS_MM });
  } catch (error) {
    if (/edge/.test(error.message)) throw new Error("The point is on the vessel edge. Move it into the middle of the lumen.");
    if (/too small/.test(error.message)) throw new Error("The lumen around this point is too small to measure. Move it into the middle of the vessel.");
    throw error;
  }
}

// Squared distance along one line to the nearest finite value of f, as the lower envelope of
// parabolas (Felzenszwalb and Huttenlocher 2012). Positions are in mm, step apart.
function lineDistance(f, n, step, d, v, z) {
  let k = -1;
  for (let q = 0; q < n; q++) {
    if (f[q] === Infinity) continue;
    let s = -Infinity;
    while (k >= 0) {
      const p = v[k];
      s = (f[q] + (q * step) ** 2 - f[p] - (p * step) ** 2) / (2 * step * (q - p));
      if (s > z[k]) break;
      k--;
    }
    k++;
    v[k] = q;
    z[k] = k === 0 ? -Infinity : s;
    z[k + 1] = Infinity;
  }
  if (k < 0) {
    d.fill(Infinity, 0, n);
    return;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q * step) k++;
    d[q] = ((q - v[k]) * step) ** 2 + f[v[k]];
  }
}

// The bounding box of some voxels, grown by padMm and clipped to the volume.
function boxAround(vol, voxels, padMm) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const i of voxels) {
    const c = coords(vol, i);
    for (let a = 0; a < 3; a++) {
      if (c[a] < lo[a]) lo[a] = c[a];
      if (c[a] > hi[a]) hi[a] = c[a];
    }
  }
  for (let a = 0; a < 3; a++) {
    const pad = Math.ceil(padMm / vol.spacing[a]) + 1;
    lo[a] = Math.max(0, lo[a] - pad);
    hi[a] = Math.min(vol.size[a] - 1, hi[a] + pad);
  }
  const dims = [0, 1, 2].map((a) => hi[a] - lo[a] + 1);
  const [nx, ny] = vol.size;
  const toGlobal = (j) => {
    const x = j % dims[0];
    const y = Math.floor(j / dims[0]) % dims[1];
    const z = Math.floor(j / (dims[0] * dims[1]));
    return lo[0] + x + nx * (lo[1] + y + ny * (lo[2] + z));
  };
  const toLocal = (i) => {
    const [x, y, z] = coords(vol, i);
    return x - lo[0] + dims[0] * (y - lo[1] + dims[1] * (z - lo[2]));
  };
  return { lo, dims, toGlobal, toLocal };
}

// Squared distance in mm, within a box, to the nearest voxel where dist starts at 0 (all others
// Infinity), by an exact separable distance transform. dist is updated in place.
function distanceTransform(vol, box, dist) {
  const { dims } = box;
  const sp = vol.spacing;
  const longest = Math.max(...dims);
  const f = new Float64Array(longest);
  const d = new Float64Array(longest);
  const v = new Int32Array(longest);
  const zs = new Float64Array(longest + 1);
  const strides = [1, dims[0], dims[0] * dims[1]];
  for (let axis = 0; axis < 3; axis++) {
    const n = dims[axis];
    const stride = strides[axis];
    const others = [0, 1, 2].filter((a) => a !== axis);
    for (let j = 0; j < dims[others[1]]; j++) {
      for (let i = 0; i < dims[others[0]]; i++) {
        const base = i * strides[others[0]] + j * strides[others[1]];
        for (let q = 0; q < n; q++) f[q] = dist[base + q * stride];
        lineDistance(f, n, sp[axis], d, v, zs);
        for (let q = 0; q < n; q++) dist[base + q * stride] = d[q];
      }
    }
  }
  return dist;
}

// Voxels between SHELL_MM[0] and SHELL_MM[1] from the region.
export function shellAround(vol, voxels, [inner, outer] = SHELL_MM) {
  const box = boxAround(vol, voxels, outer);
  const dist = new Float32Array(box.dims[0] * box.dims[1] * box.dims[2]).fill(Infinity);
  for (const i of voxels) dist[box.toLocal(i)] = 0;
  distanceTransform(vol, box, dist);
  const out = [];
  const [inner2, outer2] = [inner * inner, outer * outer];
  for (let j = 0; j < dist.length; j++) if (dist[j] >= inner2 && dist[j] <= outer2) out.push(box.toGlobal(j));
  return out;
}

// Soft tissue and fat in a shell just outside the lumen. Brighter voxels are the lumen itself
// beyond the 20 mm cap, partial volume at its edge, other vessels or bone, so they are left out
// with lung and air.
export function surroundStats(vol, lumen, around = lumen.voxels) {
  const at = reader(vol);
  const shell = shellAround(vol, around);
  const values = [];
  const voxels = [];
  for (const i of shell) {
    const v = at(i);
    if (v >= TISSUE_HU[0] && v <= TISSUE_HU[1] && v < lumen.band[0]) {
      values.push(v);
      voxels.push(i);
    }
  }
  return { median: values.length ? median(values) : NaN, count: values.length, shell_count: shell.length, voxels };
}

function denseNear(vol, voxel) {
  const [nx, ny, nz] = vol.size;
  const sp = vol.spacing;
  const at = reader(vol);
  const reach = sp.map((s) => Math.ceil(DENSE_REACH_MM / s));
  let count = 0;
  let max = -Infinity;
  let maxAt = null;
  for (let z = Math.max(0, voxel[2] - reach[2]); z <= Math.min(nz - 1, voxel[2] + reach[2]); z++)
    for (let y = Math.max(0, voxel[1] - reach[1]); y <= Math.min(ny - 1, voxel[1] + reach[1]); y++)
      for (let x = Math.max(0, voxel[0] - reach[0]); x <= Math.min(nx - 1, voxel[0] + reach[0]); x++) {
        if (((x - voxel[0]) * sp[0]) ** 2 + ((y - voxel[1]) * sp[1]) ** 2 + ((z - voxel[2]) * sp[2]) ** 2 > DENSE_REACH_MM ** 2) continue;
        const v = at(x + nx * (y + ny * z));
        if (v > DENSE_HU) count++;
        if (v > max) {
          max = v;
          maxAt = [x, y, z];
        }
      }
  return { ml: (count * sp[0] * sp[1] * sp[2]) / 1000, max_hu: max, at: maxAt };
}

// Whether increasing slice index points to the head, from the direction cosines, or null.
function slicesTowardHead(vol) {
  if (!vol.direction) return null;
  const [, , c, , , f, , , i] = vol.direction;
  const z = i / (Math.hypot(c, f, i) || 1);
  return Math.abs(z) > 0.7 ? z > 0 : null;
}

// The 2D connected component (4-connected) above the threshold on slice z that holds the start
// pixel, kept within the allowed pixels.
function sliceComponent(vol, z, start, threshold, allowed, seen) {
  const [nx, ny] = vol.size;
  const at = reader(vol);
  const base = z * nx * ny;
  const pixels = [];
  if (seen[start] || !allowed[start] || !(at(base + start) >= threshold)) return pixels;
  seen[start] = 1;
  const stack = [start];
  while (stack.length) {
    const p = stack.pop();
    pixels.push(p);
    const x = p % nx;
    const y = Math.floor(p / nx);
    const next = [x > 0 ? p - 1 : -1, x < nx - 1 ? p + 1 : -1, y > 0 ? p - nx : -1, y < ny - 1 ? p + nx : -1];
    for (const q of next) {
      if (q < 0 || seen[q] || !allowed[q]) continue;
      if (at(base + q) >= threshold) {
        seen[q] = 1;
        stack.push(q);
      }
    }
  }
  return pixels;
}

function diskOffsets(vol, radiusMm) {
  const [sx, sy] = vol.spacing;
  const rx = Math.floor(radiusMm / sx);
  const ry = Math.floor(radiusMm / sy);
  const offsets = [];
  for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) if ((dx * sx) ** 2 + (dy * sy) ** 2 <= radiusMm ** 2) offsets.push([dx, dy]);
  return offsets;
}

// Morphological opening of a component in one slice, keeping the part that overlaps the previous
// slice most: it cuts bridges thinner than 2 × radiusMm through which a lumen touches another
// structure. A component too thin to survive erosion is returned unchanged.
function openComponent(vol, pixels, prevSet, radiusMm) {
  const [nx, ny] = vol.size;
  const offsets = diskOffsets(vol, radiusMm);
  if (offsets.length <= 1) return pixels;
  const inside = new Uint8Array(nx * ny);
  for (const p of pixels) inside[p] = 1;
  const core = new Uint8Array(nx * ny);
  const corePixels = [];
  for (const p of pixels) {
    const x = p % nx;
    const y = Math.floor(p / nx);
    let keep = true;
    for (const [dx, dy] of offsets) {
      const a = x + dx;
      const b = y + dy;
      if (a < 0 || b < 0 || a >= nx || b >= ny || !inside[a + nx * b]) {
        keep = false;
        break;
      }
    }
    if (keep) {
      core[p] = 1;
      corePixels.push(p);
    }
  }
  if (!corePixels.length) return pixels;
  // The core's 4-connected piece that overlaps the previous slice most.
  const seen = new Uint8Array(nx * ny);
  let best = null;
  let bestScore = -1;
  for (const start of corePixels) {
    if (seen[start]) continue;
    seen[start] = 1;
    const piece = [start];
    for (let i = 0; i < piece.length; i++) {
      const p = piece[i];
      const x = p % nx;
      for (const q of [x > 0 ? p - 1 : -1, x < nx - 1 ? p + 1 : -1, p - nx, p + nx]) {
        if (q >= 0 && q < nx * ny && core[q] && !seen[q]) {
          seen[q] = 1;
          piece.push(q);
        }
      }
    }
    let score = 0;
    for (const p of piece) score += prevSet ? prevSet[p] : 1;
    if (score > bestScore) {
      bestScore = score;
      best = piece;
    }
  }
  // Dilate the piece back, within the component.
  const out = new Uint8Array(nx * ny);
  const result = [];
  for (const p of best) {
    const x = p % nx;
    const y = Math.floor(p / nx);
    for (const [dx, dy] of offsets) {
      const q = x + dx + nx * (y + dy);
      if (inside[q] && !out[q]) {
        out[q] = 1;
        result.push(q);
      }
    }
  }
  return result;
}

// The pixels within marginMm of a set of pixels in one slice.
function dilate(vol, pixels, marginMm) {
  const [nx, ny] = vol.size;
  const inside = new Uint8Array(nx * ny);
  for (const p of pixels) inside[p] = 1;
  const out = inside.slice();
  const offsets = diskOffsets(vol, marginMm);
  for (const p of pixels) {
    const x = p % nx;
    const y = Math.floor(p / nx);
    const edge = x === 0 || x === nx - 1 || y === 0 || y === ny - 1 || !inside[p - 1] || !inside[p + 1] || !inside[p - nx] || !inside[p + nx];
    if (!edge) continue;
    for (const [dx, dy] of offsets) {
      const a = x + dx;
      const b = y + dy;
      if (a >= 0 && b >= 0 && a < nx && b < ny) out[a + nx * b] = 1;
    }
  }
  return out;
}

// Follows the bright lumen from the point through the slices in both directions. The first slice
// is the 3D lumen region's cross-section; each next slice keeps the component above the threshold
// that overlaps the previous one most, grown only within a margin of it and opened to cut thin
// bridges, so the lumen does not leak into structures it touches. Tracking stops where the lumen
// ends, widens (into the heart or an aneurysm) or narrows sharply (a bifurcation or a branch).
export function trackLumen(vol, lumen, threshold) {
  const [nx, ny, nz] = vol.size;
  const at = reader(vol);
  const pixelMm2 = vol.spacing[0] * vol.spacing[1];
  const margin = Math.max(TRACK_MARGIN_MM, vol.spacing[2]);
  const z0 = lumen.voxel[2];
  const perSlice = nx * ny;
  const cross = lumen.voxels.filter((i) => Math.floor(i / perSlice) === z0).map((i) => i - z0 * perSlice);
  const crossSet = new Uint8Array(perSlice);
  for (const p of cross) crossSet[p] = 1;
  const grown = sliceComponent(vol, z0, lumen.voxel[0] + nx * lumen.voxel[1], threshold, dilate(vol, cross, margin), new Uint8Array(perSlice));
  const first = openComponent(vol, grown, crossSet, TRACK_OPEN_MM);
  const record = (z, pixels) => {
    const values = pixels.map((p) => at(z * perSlice + p));
    let cx = 0;
    let cy = 0;
    for (const p of pixels) {
      cx += p % nx;
      cy += Math.floor(p / nx);
    }
    return { z, area_mm2: pixels.length * pixelMm2, median_hu: median(values), centroid: [cx / pixels.length, cy / pixels.length], pixels };
  };
  if (first.length < 4) return { slices: [], start: z0, ends: { low: "ends", high: "ends" } };
  const ends = {};
  const runs = { low: [], high: [] };
  for (const [key, step] of [["low", -1], ["high", 1]]) {
    let prev = first;
    const areas = [first.length];
    ends[key] = "edge";
    for (let z = z0 + step; z >= 0 && z < nz; z += step) {
      const smallest = Math.min(...areas);
      const typical = median(areas);
      const allowed = dilate(vol, prev, margin);
      const prevSet = new Uint8Array(perSlice);
      for (const p of prev) prevSet[p] = 1;
      const seen = new Uint8Array(perSlice);
      let best = null;
      let bestOverlap = 0;
      for (const p of prev) {
        const comp = sliceComponent(vol, z, p, threshold, allowed, seen);
        let overlap = 0;
        for (const q of comp) overlap += prevSet[q];
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          best = comp;
        }
      }
      if (!best) {
        ends[key] = "ends";
        break;
      }
      best = openComponent(vol, best, prevSet, TRACK_OPEN_MM);
      if (best.length > TRACK_GROW * smallest || best.length * pixelMm2 > TRACK_MAX_MM2) {
        ends[key] = "widens";
        break;
      }
      if (best.length < TRACK_SHRINK[0] * prev.length || best.length < TRACK_SHRINK[1] * typical) {
        ends[key] = "narrows";
        break;
      }
      runs[key].push(record(z, best));
      areas.push(best.length);
      prev = best;
    }
  }
  const slices = [...runs.low.reverse(), record(z0, first), ...runs.high];
  return { slices, start: z0, ends };
}

function smoothProfile(slices, sliceMm) {
  const half = Math.max(0, Math.round(PROFILE_SMOOTH_MM / 2 / sliceMm));
  return slices.map((_, i) => median(slices.slice(Math.max(0, i - half), i + half + 1).map((s) => s.median_hu)));
}

function enhancementCheck(target, lumen) {
  const name = "Contrast in the lumen";
  const v = lumen.median;
  const numbers = { lumen_hu: v, lumen_ml: lumen.volume_ml };
  const what = `The ${target.name} measures ${hu(v)} (median of ${lumen.where || `${fmt(lumen.volume_ml, 1)} mL of lumen around the point`}).`;
  if (v >= ENHANCEMENT_HU.good) return { id: "enhancement", name, status: "pass", value: hu(v), detail: `${what} That meets the usual ${ENHANCEMENT_HU.good} HU target for CT angiography.`, numbers };
  if (v >= ENHANCEMENT_HU.low) {
    return { id: "enhancement", name, status: "warn", value: hu(v), detail: `${what} That is below the usual ${ENHANCEMENT_HU.good} HU target, so a threshold-based segmentation may lose the edges and small branches.`, numbers };
  }
  const none = v < 100 ? " It looks like a scan without contrast, or the point is not in the vessel." : "";
  return { id: "enhancement", name, status: "fail", value: hu(v), detail: `${what} Below ${ENHANCEMENT_HU.low} HU the blood is hard to tell from the vessel wall, clot and nearby tissue.${none}`, numbers };
}

function noiseCheck(lumen) {
  const name = "Noise in the lumen";
  const sd = lumen.noise_sd;
  const numbers = { lumen_noise_sd: sd, lumen_snr: sd > 0 ? lumen.median / sd : NaN };
  const what = `The robust standard deviation in the lumen is ${hu(sd)}.`;
  if (sd <= LUMEN_NOISE_WARN_HU) return { id: "lumen_noise", name, status: "pass", value: hu(sd), detail: what, numbers };
  return { id: "lumen_noise", name, status: "warn", value: hu(sd), detail: `${what} Above ${LUMEN_NOISE_WARN_HU} HU the vessel edge becomes ragged. A smoother reconstruction kernel or thicker slices would help.`, numbers };
}

function edgeCheck(target, lumen, surround) {
  const name = "Contrast at the vessel edge";
  const cnr = lumen.noise_sd > 0 ? (lumen.median - surround.median) / lumen.noise_sd : NaN;
  const numbers = { surround_hu: surround.median, edge_cnr: cnr, surround_voxels: surround.count };
  if (surround.count < 20) {
    return { id: "edge", name, status: "skip", value: "–", detail: `There is too little soft tissue or fat next to the lumen to measure, so the ${target.name} is probably surrounded by lung or other vessels here.`, numbers };
  }
  const what = `Tissue ${SHELL_MM[0]} to ${SHELL_MM[1]} mm outside the lumen measures ${hu(surround.median)}, so the edge contrast is ${fmt(cnr, 1)} times the lumen noise.`;
  if (cnr >= EDGE_CNR.good) return { id: "edge", name, status: "pass", value: fmt(cnr, 1), detail: `${what} The vessel edge should be easy to find.`, numbers };
  if (cnr >= EDGE_CNR.low) return { id: "edge", name, status: "warn", value: fmt(cnr, 1), detail: `${what} The edge will be uncertain in places, especially next to the vessel wall and thrombus.`, numbers };
  return { id: "edge", name, status: "fail", value: fmt(cnr, 1), detail: `${what} The lumen barely stands out from its surroundings, so a segmentation will be unreliable.`, numbers };
}

function timingCheck(targetKey, lumen, other) {
  const name = "Contrast timing";
  const target = TARGETS[targetKey];
  const otherName = TARGETS[target.other].name;
  if (!other) {
    return { id: "timing", name, status: "skip", value: "–", detail: `Mark a point in the ${otherName} as well to check when the scan was taken in the contrast passage.`, numbers: {} };
  }
  const t = lumen.median;
  const o = other.median;
  const numbers = { target_hu: t, other_hu: o, difference_hu: t - o };
  const both = `The ${target.name} measures ${hu(t)} and the ${otherName} ${hu(o)}.`;
  const value = `${fmt(t)} vs ${fmt(o)} HU`;
  if (t < ENHANCEMENT_HU.low && o < ENHANCEMENT_HU.low) {
    return { id: "timing", name, status: "fail", value, detail: `${both} Neither is well filled with contrast, so this is a scan without contrast or one taken long after the injection.`, numbers };
  }
  if (t >= ENHANCEMENT_HU.good) {
    const note = o > t + TIMING_MARGIN_HU ? ` The ${otherName} is brighter, which is expected in this phase.` : "";
    return { id: "timing", name, status: "pass", value, detail: `${both} The contrast is in the ${target.name}.${note}`, numbers };
  }
  if (o > t + TIMING_MARGIN_HU) {
    const why =
      targetKey === "pa"
        ? `the bolus has already passed the pulmonary arteries, or a deep breath drew unenhanced blood from the inferior vena cava into the heart (transient interruption of contrast)`
        : `the scan started before the contrast reached the aorta`;
    return { id: "timing", name, status: "warn", value, detail: `${both} The contrast is mostly in the ${otherName}: ${why}.`, numbers };
  }
  return { id: "timing", name, status: "warn", value, detail: `${both} The two are similar, as in a late (venous) phase. A scan timed for the ${target.name} would be brighter there.`, numbers };
}

function denseCheck(dense, around) {
  const name = "Dense material near the vessel";
  const numbers = { dense_ml: dense.ml, max_hu: dense.max_hu };
  if (dense.ml < DENSE_ML) return { id: "dense", name, status: "pass", value: "none", detail: `Less than ${DENSE_ML} mL within ${around} is above ${DENSE_HU} HU.`, numbers };
  return {
    id: "dense",
    name,
    status: "warn",
    value: `${fmt(dense.ml, 2)} mL`,
    detail: `${fmt(dense.ml, 2)} mL within ${around} is above ${DENSE_HU} HU (up to ${hu(dense.max_hu)}): undiluted contrast in a nearby vein, dense calcium or metal. Each can cause streaks or blooming across the vessel. Check the slices around it.`,
    at: dense.at,
    numbers,
  };
}

const END_TEXT = {
  edge: "continues past the {side} of the scan",
  ends: "ends",
  widens: "widens, as at the heart, the arch or an aneurysm",
  narrows: "narrows sharply, as at a bifurcation or a branch",
};

const skipProfile = (name, detail, track = null) => ({ checks: [{ id: "profile", name, status: "skip", value: "–", detail, numbers: {} }], track });

// The profile and coverage checks from a run of slices, each { z, median_hu, centroid }, and how
// the vessel ends at each side ("edge" means at the scan edge). howText(order, text) describes how
// the slices were found.
function reportProfile(vol, target, track, howText) {
  const head = slicesTowardHead(vol);
  const sliceMm = vol.spacing[2];
  const smooth = smoothProfile(track.slices, sliceMm);
  const lengthMm = track.length_mm ?? (track.slices.at(-1).z - track.slices[0].z) * sliceMm;
  let minAt = 0;
  for (let i = 1; i < smooth.length; i++) if (smooth[i] < smooth[minAt]) minAt = i;
  const lowest = smooth[minAt];
  const highest = Math.max(...smooth);
  const up = (key) => head === null || (key === "high") === head;
  const side = (key) => (head === null ? (key === "high" ? "last slice" : "first slice") : up(key) ? "top" : "bottom");
  const endText = (key) => END_TEXT[track.ends[key]].replace("{side}", side(key));
  const towards = (key) => (head === null ? `towards the ${side(key)}` : up(key) ? "upwards" : "downwards");
  const order = head === false ? ["low", "high"] : ["high", "low"];
  const ends = order.map((k) => `${towards(k)[0].toUpperCase()}${towards(k).slice(1)} it ${endText(k)}`).join(". ");
  const where = track.slices[minAt];
  const plural = target === TARGETS.pa ? "pulmonary arteries" : "aorta";
  const ok = lowest >= ENHANCEMENT_HU.good;
  const profile = {
    id: "profile",
    name: `Contrast along the ${plural}`,
    status: ok ? "pass" : "warn",
    value: `${fmt(lowest)}–${fmt(highest)} HU`,
    detail: `Over ${fmt(lengthMm)} mm of slices the contrast in the ${plural} ranges from ${hu(lowest)} to ${hu(highest)} (median over ${PROFILE_SMOOTH_MM} mm).${ok ? "" : ` Part of it is below the ${ENHANCEMENT_HU.good} HU target, often because the bolus was short or timed for another part of the vessel.`}`,
    at: ok ? undefined : [Math.round(where.centroid[0]), Math.round(where.centroid[1]), where.z],
    numbers: { length_mm: lengthMm, lowest_hu: lowest, highest_hu: highest },
  };
  if (target !== TARGETS.aorta) return [profile];
  const cut = order.filter((k) => track.ends[k] === "edge").map(side);
  const coverage = {
    id: "coverage",
    name: "Coverage of the aorta",
    status: cut.length ? "warn" : "pass",
    value: cut.length ? `cut at the ${cut.join(" and ")}` : "ends inside",
    detail: `${howText(lengthMm)} ${ends}.${cut.length ? " A segmentation will stop where the scan does, which is fine if you only need this part." : ""}`,
    numbers: { cut_at: cut, ends: track.ends },
  };
  return [profile, coverage];
}

// Contrast along the aorta and whether the scan covers it, from following it slice by slice.
function profileChecks(vol, target, lumen, surround) {
  const name = "Contrast along the aorta";
  if (target !== TARGETS.aorta) return skipProfile("Contrast along the vessel", "Followed only for the aorta, which runs through the slices. The pulmonary arteries branch too soon to follow this way.");
  if (slicesTowardHead(vol) === null && vol.direction) return skipProfile(name, "The slices are not axial, so the aorta cannot be followed through them.");
  if (lumen.median < ENHANCEMENT_HU.low) return skipProfile(name, "The lumen is too faint to follow.");
  const tissue = Number.isFinite(surround.median) ? surround.median : 0;
  const threshold = Math.max(TRACK_MIN_HU, (lumen.median + tissue) / 2);
  const track = trackLumen(vol, lumen, threshold);
  if (track.slices.length < 3) return skipProfile(name, "The aorta could not be followed from this point.", track);
  const checks = reportProfile(vol, target, track, (mm) => `From the point it was followed for ${fmt(mm)} mm, using voxels above ${hu(threshold)}.`);
  checks[0].numbers.threshold_hu = threshold;
  return { checks, track };
}

function list(names) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function vesselVerdict(target, checks) {
  const worst = checks.reduce((a, c) => (STATUS_ORDER[c.status] > STATUS_ORDER[a] ? c.status : a), "skip");
  const flagged = checks.filter((c) => c.status === worst && (worst === "warn" || worst === "fail")).map((c) => c.name[0].toLowerCase() + c.name.slice(1));
  if (worst === "fail") return { level: "fail", label: "Poor for segmentation", summary: `Check ${list(flagged)}.` };
  if (worst === "warn") return { level: "warn", label: "Usable, with concerns", summary: `Look at ${list(flagged)}.` };
  return { level: "pass", label: "Good for segmentation", summary: `The ${target.name} is well enhanced and stands out from its surroundings. These checks do not see motion or pulsation artifacts; look for doubled or blurred vessel edges.` };
}

// ---- From a segmentation ----------------------------------------------------------------------
// A label map on the same grid as the scan, such as TotalSegmentator's coarse (--fast) output,
// replaces the clicks: the lumen is the core of each vessel's mask, timing uses both vessels, and
// the profile and coverage come from the mask's slices.

// Indices of voxels whose label is one of the given values.
export function maskVoxels(labels, values) {
  const wanted = new Set([].concat(values));
  const out = [];
  for (let i = 0; i < labels.length; i++) if (wanted.has(labels[i])) out.push(i);
  return out;
}

export function maskLumen(vol, mask) {
  const [nx, ny, nz] = vol.size;
  const at = reader(vol);
  const box = boxAround(vol, mask, 0);
  const n = box.dims[0] * box.dims[1] * box.dims[2];
  const inside = new Uint8Array(n);
  for (const i of mask) inside[box.toLocal(i)] = 1;
  const dist = new Float32Array(n).fill(Infinity);
  for (let j = 0; j < n; j++) if (!inside[j]) dist[j] = 0;
  distanceTransform(vol, box, dist);
  let depth = 0;
  let core = mask;
  for (const r of MASK_CORE_MM) {
    const r2 = r * r;
    core = mask.filter((i) => dist[box.toLocal(i)] >= r2);
    depth = r;
    if (core.length >= MASK_MIN_VOXELS) break;
  }
  if (core.length < 20) throw new Error("The segmented vessel is too small to measure.");
  // Leave out voxels in the core that are not filled with contrast: thrombus or wall inside a
  // segmentation of the whole vessel, or a segmentation that missed the vessel.
  const coreValues = core.map(at);
  const coreMedian = median(coreValues);
  const floor = coreMedian >= ENHANCEMENT_HU.low ? Math.max(TRACK_MIN_HU, MASK_FILLED_RATIO * coreMedian) : -Infinity;
  const filled = core.filter((_, k) => coreValues[k] >= floor);
  const unfilledShare = 1 - filled.length / core.length;
  if (filled.length >= 20) core = filled;
  let deepest = core[0];
  for (const i of core) if (dist[box.toLocal(i)] > dist[box.toLocal(deepest)]) deepest = i;
  // Per slice, so a change in contrast along the vessel does not count as noise.
  const perSlice = new Map();
  for (const i of core) {
    const z = Math.floor(i / (nx * ny));
    if (!perSlice.has(z)) perSlice.set(z, []);
    perSlice.get(z).push(i);
  }
  const slices = [];
  const sds = [];
  for (const z of [...perSlice.keys()].sort((a, b) => a - b)) {
    const indices = perSlice.get(z);
    if (indices.length < MASK_SLICE_MIN) continue;
    const values = indices.map(at);
    const m = median(values);
    sds.push(1.4826 * median(values.map((v) => Math.abs(v - m))));
    let cx = 0;
    let cy = 0;
    for (const i of indices) {
      cx += i % nx;
      cy += Math.floor(i / nx) % ny;
    }
    slices.push({ z, median_hu: m, centroid: [cx / indices.length, cy / indices.length], count: indices.length });
  }
  const values = core.map(at);
  const m = median(values);
  const noise = sds.length ? median(sds) : 1.4826 * median(values.map((v) => Math.abs(v - m)));
  let lowZ = Infinity;
  let highZ = -Infinity;
  for (const i of mask) {
    const z = Math.floor(i / (nx * ny));
    if (z < lowZ) lowZ = z;
    if (z > highZ) highZ = z;
  }
  const voxelMl = (vol.spacing[0] * vol.spacing[1] * vol.spacing[2]) / 1000;
  return {
    voxel: coords(vol, deepest),
    median: m,
    noise_sd: noise,
    voxels: core,
    mask,
    count: core.length,
    volume_ml: mask.length * voxelMl,
    core_mm: depth,
    unfilled_share: unfilledShare,
    filled_floor_hu: floor,
    band: [m - 3 * noise, m + 3 * noise],
    where: `${fmt(core.length * voxelMl, 1)} mL of segmentation, at least ${fmt(depth, 1)} mm inside its edge`,
    track: { slices, length_mm: (highZ - lowZ) * vol.spacing[2], ends: { low: lowZ * vol.spacing[2] <= MASK_EDGE_MM ? "edge" : "ends", high: (nz - 1 - highZ) * vol.spacing[2] <= MASK_EDGE_MM ? "edge" : "ends" } },
  };
}

function maskFitCheck(target, lumen) {
  const name = "Segmentation match";
  const share = lumen.unfilled_share;
  const numbers = { unfilled_share: share, mask_ml: lumen.volume_ml, core_mm: lumen.core_mm };
  if (!Number.isFinite(lumen.filled_floor_hu)) {
    return { id: "mask_fit", name, status: "skip", value: "–", detail: `The segmented ${target.name} is not filled with contrast, so its fit to the lumen cannot be judged.`, numbers };
  }
  const what = `${fmt(100 * share)}% of the segmentation's core (at least ${fmt(lumen.core_mm, 1)} mm inside its edge) is below ${hu(lumen.filled_floor_hu)}, half the lumen's median, and was left out of the measurements.`;
  if (share <= MASK_UNFILLED_WARN) return { id: "mask_fit", name, status: "pass", value: `${fmt(100 * share)}% unfilled`, detail: `${what} The segmentation sits on the contrast-filled lumen.`, numbers };
  return {
    id: "mask_fit",
    name,
    status: "warn",
    value: `${fmt(100 * share)}% unfilled`,
    detail: `${what} This is thrombus or vessel wall inside the segmentation, or a segmentation that missed the vessel, which happens when the scan's orientation in the header does not match the anatomy. Check the overlay.`,
    numbers,
  };
}

// Dense voxels within about DENSE_MASK_REACH_MM of a mask, on a coarse grid of cells.
function denseNearMask(vol, mask) {
  const [nx, ny, nz] = vol.size;
  const sp = vol.spacing;
  const at = reader(vol);
  const cell = sp.map((s) => Math.max(1, Math.round(DENSE_CELL_MM / s)));
  const cells = [0, 1, 2].map((a) => Math.ceil(vol.size[a] / cell[a]));
  const near = new Uint8Array(cells[0] * cells[1] * cells[2]);
  const reach = Math.ceil(DENSE_MASK_REACH_MM / DENSE_CELL_MM);
  const marked = new Set();
  for (const i of mask) {
    const c = coords(vol, i).map((v, a) => Math.floor(v / cell[a]));
    marked.add(c[0] + cells[0] * (c[1] + cells[1] * c[2]));
  }
  for (const k of marked) {
    const c = [k % cells[0], Math.floor(k / cells[0]) % cells[1], Math.floor(k / (cells[0] * cells[1]))];
    for (let dz = -reach; dz <= reach; dz++)
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++) {
          if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
          const [a, b, d] = [c[0] + dx, c[1] + dy, c[2] + dz];
          if (a < 0 || b < 0 || d < 0 || a >= cells[0] || b >= cells[1] || d >= cells[2]) continue;
          near[a + cells[0] * (b + cells[1] * d)] = 1;
        }
  }
  const box = boxAround(vol, mask, DENSE_MASK_REACH_MM + DENSE_CELL_MM);
  let count = 0;
  let max = -Infinity;
  let maxAt = null;
  for (let z = box.lo[2]; z < box.lo[2] + box.dims[2]; z++)
    for (let y = box.lo[1]; y < box.lo[1] + box.dims[1]; y++)
      for (let x = box.lo[0]; x < box.lo[0] + box.dims[0]; x++) {
        if (!near[Math.floor(x / cell[0]) + cells[0] * (Math.floor(y / cell[1]) + cells[1] * Math.floor(z / cell[2]))]) continue;
        const v = at(x + nx * (y + ny * z));
        if (v > DENSE_HU) count++;
        if (v > max) {
          max = v;
          maxAt = [x, y, z];
        }
      }
  return { ml: (count * sp[0] * sp[1] * sp[2]) / 1000, max_hu: max, at: maxAt };
}

// Finds the vessels in a label map from TotalSegmentator: the "total" task (aorta = 52, no
// pulmonary artery), the licensed "heartchambers_highres" task (labels 1 to 7, aorta = 6,
// pulmonary artery = 7), or the map written by scripts/totalseg_vessels.py (aorta = 1,
// pulmonary artery = 2).
export const TOTALSEG_LABELS = {
  total: { aorta: 52, pa: null },
  heartchambers_highres: { aorta: 6, pa: 7 },
  vessel_checks: { aorta: 1, pa: 2 },
};

export function segmentationMasks(labels) {
  const present = new Set();
  let last = 0;
  for (let i = 0; i < labels.length; i++) {
    const v = labels[i];
    if (v !== last) {
      present.add(v);
      last = v;
    }
  }
  present.delete(0);
  const max = present.size ? Math.max(...present) : 0;
  let scheme = null;
  if (present.has(TOTALSEG_LABELS.total.aorta)) scheme = "total";
  else if (max <= 7 && (present.has(6) || present.has(7)) && max > 2) scheme = "heartchambers_highres";
  else if (max <= 2 && max > 0) scheme = "vessel_checks";
  if (!scheme) return { aorta: null, pa: null, scheme: null, labels: null };
  const ids = TOTALSEG_LABELS[scheme];
  const pick = (id) => (id !== null && present.has(id) ? maskVoxels(labels, id) : null);
  return { aorta: pick(ids.aorta), pa: pick(ids.pa), scheme, labels: ids };
}

// Assesses the target vessel from a mask if there is one, otherwise from a clicked point, and the
// other vessel the same way for timing. points and masks are { aorta, pa }: [x, y, z] voxel
// indices, and lists of voxel indices (see maskVoxels), each optional.
export function assessScan(vol, targetKey, { points = {}, masks = {} } = {}) {
  const target = TARGETS[targetKey];
  if (!target) throw new Error(`Unknown target ${targetKey}`);
  const hasMask = (key) => Boolean(masks[key] && masks[key].length);
  if (!hasMask(targetKey) && !points[targetKey]) throw new Error(`Mark the ${target.name}, or load a segmentation that has it.`);
  const lumen = hasMask(targetKey) ? maskLumen(vol, masks[targetKey]) : lumenRegion(vol, points[targetKey]);
  const surround = surroundStats(vol, lumen, lumen.mask || lumen.voxels);
  const otherKey = target.other;
  let other = null;
  if (hasMask(otherKey)) {
    other = maskLumen(vol, masks[otherKey]);
  } else if (points[otherKey]) {
    try {
      other = lumenRegion(vol, points[otherKey]);
    } catch (error) {
      throw new Error(`The ${TARGETS[otherKey].name} point: ${error.message[0].toLowerCase()}${error.message.slice(1)}`);
    }
  }
  let profile;
  let track;
  if (!lumen.mask) {
    ({ checks: profile, track } = profileChecks(vol, target, lumen, surround));
  } else {
    track = lumen.track;
    const name = `Contrast along the ${target === TARGETS.pa ? "pulmonary arteries" : "aorta"}`;
    if (slicesTowardHead(vol) === null && vol.direction) profile = skipProfile(name, "The slices are not axial.").checks;
    else if (track.slices.length < 3) profile = skipProfile(name, "The segmentation covers too few slices.").checks;
    else profile = reportProfile(vol, target, track, (mm) => `The segmented ${target.name} spans ${fmt(mm)} mm of slices.`);
  }
  const dense = lumen.mask
    ? denseCheck(denseNearMask(vol, lumen.mask), `about ${DENSE_MASK_REACH_MM} mm of the ${target.name}`)
    : denseCheck(denseNear(vol, lumen.voxel), `${DENSE_REACH_MM} mm of the point`);
  const checks = [enhancementCheck(target, lumen), noiseCheck(lumen), edgeCheck(target, lumen, surround), timingCheck(targetKey, lumen, other), dense, ...profile];
  if (lumen.mask) checks.push(maskFitCheck(target, lumen));
  return { target: targetKey, source: lumen.mask ? "segmentation" : "point", verdict: vesselVerdict(target, checks), checks, lumen, surround, other, track };
}

// targetVoxel and otherVoxel are [x, y, z] voxel indices; otherVoxel may be null.
export function assessVessel(vol, targetKey, targetVoxel, otherVoxel = null) {
  const otherKey = TARGETS[targetKey]?.other;
  return assessScan(vol, targetKey, { points: { [targetKey]: targetVoxel, [otherKey]: otherVoxel } });
}

export const assessSegmentation = (vol, targetKey, masks) => assessScan(vol, targetKey, { masks });
