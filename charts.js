/* Lightweight SVG chart kit + aurora hero for the dashboard.
   No dependencies, so it works as-is on GitHub Pages. */

const C = {
  violet: "#9a63f2",
  magenta: "#e83d97",
  orange: "#e0741a",
  lime: "#7fae28",
  surface: "#12211d",
  grid: "#24382f",
  text: "#eef3f0",
  muted: "#a3b5ae"
};

const TIER_COLOR = { Low: C.violet, Medium: C.orange, High: C.magenta };
const TYPE_COLOR = { Upgrade: C.lime, Renewal: C.violet, Stewardship: C.orange, Recovery: C.magenta };
const PRIORITY_COLOR = { A: C.lime, B: C.violet, C: C.magenta };

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const compact = v => v >= 1000 ? `$${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K` : `$${v}`;

function linear(d0, d1, r0, r1) {
  const f = v => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
  return f;
}

function logScale(d0, d1, r0, r1) {
  const l0 = Math.log10(d0), l1 = Math.log10(d1);
  return v => r0 + ((Math.log10(v) - l0) / (l1 - l0)) * (r1 - r0);
}

/* Bar path: square at the baseline, 4px rounded at the data end. */
function hBarPath(x, y, w, h, r = 4, roundEnd = true) {
  if (w <= 0) return "";
  if (!roundEnd) return `M${x},${y}h${w}v${h}h${-w}Z`;
  r = Math.min(r, w, h / 2);
  return `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}Z`;
}

function vBarPath(x, y, w, h, r = 4) {
  if (h <= 0) return "";
  r = Math.min(r, h, w / 2);
  return `M${x},${y + h}v${-(h - r)}a${r},${r} 0 0 1 ${r},${-r}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - r}Z`;
}

function tipHTML(title, rows, color) {
  return `<b>${color ? `<i style="background:${color}"></i>` : ""}${esc(title)}</b>` +
    rows.map(([k, v]) => `<div class="row"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join("");
}

/* ---------- tooltip (one per page, event-delegated) ---------- */
(function initTooltip() {
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(tip));

  function place(e) {
    const pad = 14;
    const { innerWidth: W, innerHeight: H } = window;
    const r = tip.getBoundingClientRect();
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + r.width > W - 8) x = e.clientX - r.width - pad;
    if (y + r.height > H - 8) y = e.clientY - r.height - pad;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }

  document.addEventListener("pointerover", e => {
    const t = e.target.closest("[data-tip]");
    if (!t) return;
    tip.innerHTML = decodeURIComponent(t.dataset.tip);
    tip.classList.add("show");
    const chart = t.closest(".chart");
    const key = t.dataset.key;
    if (chart && key) {
      chart.classList.add("dim");
      chart.querySelectorAll(`[data-key="${key}"]`).forEach(m => m.classList.add("on"));
    }
    place(e);
  });
  document.addEventListener("pointermove", e => { if (tip.classList.contains("show")) place(e); });
  document.addEventListener("pointerout", e => {
    const t = e.target.closest("[data-tip]");
    if (!t) return;
    tip.classList.remove("show");
    const chart = t.closest(".chart");
    if (chart) {
      chart.classList.remove("dim");
      chart.querySelectorAll(".on").forEach(m => m.classList.remove("on"));
    }
  });
})();

const tipAttr = html => `data-tip="${encodeURIComponent(html)}"`;

/* ---------- aurora ribbons (decorative hero background) ----------
   Stacked, rippling arches with a symmetric violet→magenta→orange→lime
   gradient, layered with additive blending to mimic light painting. */
function drawAurora(host) {
  const W = 1200, H = 320, n = 26, cx = W * 0.74;
  let fills = "", lines = "";
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const crest = 18 + t * 190;
    const spread = 150 + t * 330;
    const wob = 6 + 10 * t;
    const pts = [];
    for (let x = -60; x <= W + 60; x += 24) {
      const d = (x - cx) / spread;
      const arch = Math.exp(-d * d * 1.4);
      const ripple = Math.sin(x / 26 + i * 1.1) * wob * arch;
      pts.push([x, H + 40 - (H + 40 - crest) * arch + ripple]);
    }
    let d = `M${pts[0][0]},${pts[0][1].toFixed(1)}`;
    for (let k = 1; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
      d += ` Q${x0},${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)},${((y0 + y1) / 2).toFixed(1)}`;
    }
    const dur = (8 + (i % 6) * 1.9).toFixed(1);
    const anim = `style="animation: drift ${dur}s ease-in-out ${(-i * 0.6).toFixed(1)}s infinite alternate"`;
    fills += `<path d="${d} L${W + 60},${H + 60} L-60,${H + 60}Z" fill="url(#auroraFill)" opacity="${(0.05 + 0.05 * (1 - t)).toFixed(3)}" ${anim}/>`;
    lines += `<path d="${d}" stroke="url(#auroraStroke)" stroke-width="${(1 + 2.4 * (1 - t)).toFixed(2)}" fill="none" opacity="${(0.35 + 0.6 * (1 - t)).toFixed(2)}" ${anim}/>`;
  }
  const stops = `
        <stop offset="0" stop-color="#c08cff" stop-opacity="0"/>
        <stop offset=".40" stop-color="#c08cff"/>
        <stop offset=".54" stop-color="#ff5fc8"/>
        <stop offset=".64" stop-color="#ff9b45"/>
        <stop offset=".74" stop-color="#d4ff7a"/>
        <stop offset=".84" stop-color="#ff9b45"/>
        <stop offset=".92" stop-color="#ff5fc8"/>
        <stop offset="1" stop-color="#c08cff"/>`;
  host.innerHTML = `
  <svg class="aurora" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="auroraStroke" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0">${stops}</linearGradient>
      <linearGradient id="auroraFill" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0">${stops}</linearGradient>
      <filter id="auroraGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
      <style>
        .aurora g { mix-blend-mode: screen; }
        @keyframes drift { from { transform: translate(-12px, 5px); } to { transform: translate(12px, -7px); } }
      </style>
    </defs>
    <g>${fills}</g>
    <g filter="url(#auroraGlow)" opacity=".9">${lines}</g>
    <g>${lines}</g>
  </svg>`;
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-aurora]").forEach(drawAurora);
});

/* ---------- shared pieces ---------- */
function legendHTML(items, shape = "") {
  return `<div class="legend">${items.map(([label, color]) =>
    `<span><i class="${shape}" style="background:${color}"></i>${esc(label)}</span>`).join("")}</div>`;
}

function meterHTML(value, max, color) {
  return `<div class="meter"><b>${value}</b><div class="track"><div class="fill" style="width:${(value / max) * 100}%;background:${color}"></div></div></div>`;
}

/* Horizontal stacked bars. rows: [{label, parts:[{key, value, color}]}] */
function niceStep(max, count = 5) {
  const raw = max / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

function stackedBars(host, rows, { format = compact, title = "", width, valueLabel = "Exposure", tipFormat = currency } = {}) {
  const W = width || Math.max(480, Math.round(host.clientWidth || 640)), rowH = 44, bar = 22, left = 110, right = 70, top = 8;
  const H = top + rows.length * rowH + 26;
  const max = Math.max(...rows.map(r => r.parts.reduce((s, p) => s + p.value, 0)));
  const step = niceStep(max);
  const niceMax = Math.ceil(max / step) * step;
  const x = linear(0, niceMax, left, W - right);
  let g = "";

  for (let v = 0; v <= niceMax; v += step) {
    g += `<line class="gridline" x1="${x(v)}" x2="${x(v)}" y1="${top - 4}" y2="${H - 22}"/>`;
    g += `<text x="${x(v)}" y="${H - 6}" text-anchor="middle">${format(v)}</text>`;
  }

  rows.forEach((r, i) => {
    const y = top + i * rowH + (rowH - bar) / 2;
    const total = r.parts.reduce((s, p) => s + p.value, 0);
    g += `<text class="label" x="${left - 12}" y="${y + bar / 2 + 4}" text-anchor="end">${esc(r.label)}</text>`;
    let cx = left;
    const nonZero = r.parts.filter(p => p.value > 0);
    nonZero.forEach((p, j) => {
      const w = x(p.value) - left;
      const last = j === nonZero.length - 1;
      const gap = last ? 0 : 2;
      g += `<path class="mark" data-key="${p.key}" d="${hBarPath(cx, y, Math.max(w - gap, 1), bar, 4, last)}" fill="${p.color}"
        ${tipAttr(tipHTML(`${r.label} · ${p.key}`, [[valueLabel, tipFormat(p.value)], ["Share", Math.round(p.value / total * 100) + "%"]], p.color))}/>`;
      cx += w;
    });
    g += `<text class="strong" x="${cx + 8}" y="${y + bar / 2 + 4}">${format(total)}</text>`;
  });

  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${g}</svg>`;
}

/* Simple horizontal bars, one value per row. rows: [{label, value, color, tip}] */
function hBars(host, rows, { max, format = v => v, title = "", rowH = 34, bar = 18, left = 110, right = 60, refs = [] } = {}) {
  const W = Math.max(360, Math.round(host.clientWidth || 480));
  const top = refs.length ? 20 : 4;
  const H = top + rows.length * rowH + 4;
  const m = max || Math.max(...rows.map(r => r.value));
  const x = linear(0, m, left, W - right);
  let g = "";
  refs.forEach(([v, label]) => {
    g += `<line class="gridline" x1="${x(v)}" x2="${x(v)}" y1="${top - 4}" y2="${H}" style="stroke:#3d5a4f"/>`;
    g += `<text x="${x(v)}" y="${top - 8}" text-anchor="middle">${esc(label)}</text>`;
  });
  rows.forEach((r, i) => {
    const y = top + i * rowH + (rowH - bar) / 2;
    g += `<text class="label" x="${left - 12}" y="${y + bar / 2 + 4}" text-anchor="end">${esc(r.label)}</text>`;
    g += `<path class="mark" data-key="${esc(r.key || r.label)}" d="${hBarPath(left, y, Math.max(x(r.value) - left, 2), bar)}" fill="${r.color}" ${r.tip ? tipAttr(r.tip) : ""}/>`;
    g += `<text class="strong" x="${Math.max(x(r.value), left + 2) + 8}" y="${y + bar / 2 + 4}">${format(r.value)}</text>`;
  });
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${g}</svg>`;
}
