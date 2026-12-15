// runs once a day in the snake workflow and draws the two live cards:
//   dist/activity.svg  the last 31 days as a line that draws itself in
//   dist/stats.svg     contributions + streaks as rolling odometer numbers, and top languages
//
//   node .github/scripts/daily.mjs <user> <out-dir>
// uses GITHUB_TOKEN if set (needed in actions for the language lookups).
// DATA=file.json reuses saved { days, langs } so you can redesign without hitting the api.

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { C, fontFaces, SERIF, SANS, MONO, MONO_ADVANCE, esc, fmt, dayLabel, fetchAllDays, fetchLanguages, streaks, LANG_COLORS } from "./lib.mjs";

const [user = "ReachOutToHardik", outDir = "dist"] = process.argv.slice(2);
const REDUCED = `@media (prefers-reduced-motion: reduce) { * { animation: none !important; } .hide { opacity: 1 !important; } .line { stroke-dashoffset: 0 !important; } .odo, .grow { transform: none !important; } }`;

// ---------- activity graph ----------

// monotone cubic curve through the points, so the line never dips below zero between days
function smoothPath(pts) {
  const n = pts.length, dx = [], slope = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1].x - pts[i].x; slope[i] = (pts[i + 1].y - pts[i].y) / dx[i]; }
  const m = [slope[0]];
  for (let i = 1; i < n - 1; i++) m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  m[n - 1] = slope[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / slope[i], b = m[i + 1] / slope[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * slope[i]; m[i + 1] = t * b * slope[i]; }
  }
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(pts[i].x + h).toFixed(1)},${(pts[i].y + m[i] * h).toFixed(1)} ${(pts[i + 1].x - h).toFixed(1)},${(pts[i + 1].y - m[i + 1] * h).toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

// top of the y axis: the smallest round number above the peak that splits into 4 even gridlines
function niceMax(v) {
  if (v <= 4) return 4;
  const unit = Math.pow(10, Math.floor(Math.log10(v / 4)));
  return Math.ceil(v / (4 * unit)) * 4 * unit;
}

function activity(all) {
  const days = all.slice(-31);
  const W = 1200, H = 380, pad = { top: 92, right: 40, bottom: 52, left: 64 };
  const cw = W - pad.left - pad.right, ch = H - pad.top - pad.bottom;
  const total = days.reduce((s, d) => s + d.count, 0);
  const max = niceMax(Math.max(...days.map((d) => d.count)));
  const x = (i) => pad.left + (i / (days.length - 1)) * cw;
  const y = (v) => pad.top + ch - (v / max) * ch;
  const pts = days.map((d, i) => ({ x: x(i), y: y(d.count) }));
  const line = smoothPath(pts);
  const base = (pad.top + ch).toFixed(1);
  const area = `${line} L${x(days.length - 1).toFixed(1)},${base} L${pad.left},${base} Z`;
  const peak = days.reduce((a, d, i) => (d.count > days[a].count ? i : a), 0);

  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = max * f, yy = y(v).toFixed(1);
    return `<line x1="${pad.left}" x2="${W - pad.right}" y1="${yy}" y2="${yy}" stroke="${C.line}" ${f ? 'stroke-dasharray="2 6"' : ""}/>
    <text x="${pad.left - 16}" y="${yy}" dy="4" text-anchor="end" class="axis">${Number.isInteger(v) ? v : v.toFixed(1)}</text>`;
  }).join("\n    ");
  const xticks = days.map((d, i) => (i % 5 === 0 || i === days.length - 1)
    ? `<text x="${x(i).toFixed(1)}" y="${H - pad.bottom + 30}" text-anchor="middle" class="axis">${dayLabel(d.date)}</text>` : "").join("");
  const dots = days.map((d, i) => `<circle cx="${pts[i].x.toFixed(1)}" cy="${pts[i].y.toFixed(1)}" r="${d.count ? 3.5 : 2.5}" fill="${d.count ? C.text : C.border}" class="dot hide" style="animation-delay:${(0.1 + (i / (days.length - 1)) * 2).toFixed(2)}s"><title>${d.date}: ${d.count}</title></circle>`).join("");
  const last = pts[pts.length - 1], p = pts[peak];
  const tag = `best day · ${days[peak].count}`;
  const tagW = tag.length * 12 * MONO_ADVANCE + 20;
  const tagLeft = p.x - tagW - 14 > pad.left;
  const tagX = tagLeft ? p.x - tagW - 14 : p.x + 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "mono-400")}
    .title { font-family: ${SERIF}; font-style: italic; fill: ${C.text}; font-size: 34px; }
    .sub { font-family: ${MONO}; fill: ${C.muted}; font-size: 13px; }
    .axis { font-family: ${MONO}; fill: #6e7681; font-size: 11px; }
    .tag { font-family: ${MONO}; fill: ${C.sky}; font-size: 12px; }
    .hide { opacity: 0; }
    .line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 2s linear 0.2s forwards; }
    .area { animation: show 1.2s ease 1.2s forwards; }
    .dot { transform-box: fill-box; transform-origin: center; animation: pop 0.4s ease-out forwards; }
    .peak { animation: show 0.6s ease 2.3s forwards; }
    .ring { transform-box: fill-box; transform-origin: center; animation: ring 1.8s ease-out 2.2s infinite; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes show { to { opacity: 1; } }
    @keyframes pop { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }
    @keyframes ring { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(4); } }
    ${REDUCED}
  </style>
  <defs>
    <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.blue}" stop-opacity="0.38"/>
      <stop offset="1" stop-color="${C.blue}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${C.bg}" stroke="${C.line}"/>
  <text x="${pad.left - 4}" y="52" class="title">what my last month looked like</text>
  <text x="${W - pad.right}" y="50" text-anchor="end" class="sub">${fmt(total)} contributions · ${dayLabel(days[0].date)} – ${dayLabel(days.at(-1).date)}</text>
  <g>
    ${grid}
  </g>
  <path d="${area}" fill="url(#fill)" class="area hide"/>
  <path d="${line}" pathLength="1" class="line" fill="none" stroke="${C.blue}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
  ${dots}
  <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4" fill="none" stroke="${C.blue}" stroke-width="1.5" class="ring hide"/>
  <g class="peak hide">
    <rect x="${tagX.toFixed(1)}" y="${(p.y - 12).toFixed(1)}" width="${tagW.toFixed(1)}" height="24" rx="12" fill="#0f2238" stroke="#1f4a75"/>
    <text x="${(tagX + tagW / 2).toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" class="tag">${tag}</text>
  </g>
  ${xticks}
</svg>
`;
}

// ---------- stats card ----------

// a number whose digits roll up like an odometer and settle on the real value
let odoId = 0;
function odometer(value, x, baseline, size, delay) {
  const str = fmt(value), cell = size * MONO_ADVANCE, lh = Math.round(size * 1.15);
  const id = `o${odoId++}`;
  let out = `<clipPath id="${id}"><rect x="${x - 4}" y="${baseline - size}" width="${str.length * cell + 8}" height="${Math.round(size * 1.2)}"/></clipPath><g clip-path="url(#${id})">`;
  let keyframes = "";
  [...str].forEach((ch, k) => {
    const cx = (x + k * cell).toFixed(1);
    if (!/\d/.test(ch)) { out += `<text x="${cx}" y="${baseline}" class="num">${ch}</text>`; return; }
    const target = 10 + Number(ch), name = `${id}d${k}`;
    keyframes += `@keyframes ${name} { to { transform: translateY(-${target * lh}px); } }\n    `;
    out += `<g class="odo" style="animation: ${name} ${(1.4 + k * 0.15).toFixed(2)}s cubic-bezier(.2,.8,.2,1) ${delay}s forwards">`;
    for (let i = 0; i <= target; i++) out += `<text x="${cx}" y="${baseline + i * lh}" class="num">${i % 10}</text>`;
    out += "</g>";
  });
  return { svg: out + "</g>", keyframes };
}

const shortDate = (iso) => { const [y, m] = iso.split("-"); return `${["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"][Number(m) - 1]} ${y}`; };

function stats(days, langs) {
  const W = 1200, H = 260;
  const total = days.reduce((s, d) => s + d.count, 0);
  const { current, best } = streaks(days);
  const first = days.find((d) => d.count)?.date ?? days[0].date;

  // date ranges for the two streaks
  let bestEnd = 0, run = 0, top = 0;
  days.forEach((d, i) => { run = d.count ? run + 1 : 0; if (run > top) { top = run; bestEnd = i; } });
  const bestRange = best ? `${dayLabel(days[bestEnd - best + 1].date)} – ${dayLabel(days[bestEnd].date)}` : "–";
  let end = days.length - 1;
  if (!days[end].count) end--;
  const curRange = current ? `since ${dayLabel(days[end - current + 1].date)}` : "starts today";

  const blocks = [
    { value: total, label: "contributions", note: `since ${shortDate(first)}` },
    { value: current, label: "day streak", note: curRange, flame: true },
    { value: best, label: "longest streak", note: bestRange },
  ];
  let left = "", keyframes = "";
  blocks.forEach((b, i) => {
    const x = 60 + i * 196;
    const o = odometer(b.value, x, 128, 50, 0.2 + i * 0.15);
    left += o.svg;
    keyframes += o.keyframes;
    if (b.flame) {
      const fx = x + fmt(b.value).length * 50 * MONO_ADVANCE + 12;
      left += `<g transform="translate(${fx.toFixed(1)}, 84)"><g class="flame"><path d="M10,0 C12,8 20,12 20,24 C20,32 15,38 10,38 C5,38 0,33 0,25 C0,18 5,15 6,9 C8,13 9,15 11,16 C12,11 11,5 10,0 Z" fill="${C.blue}"/><path d="M10,18 C12,23 15,25 15,30 C15,34 13,36 10,36 C7,36 5,34 5,31 C5,27 8,25 10,18 Z" fill="${C.sky}"/></g></g>`;
    }
    left += `<text x="${x}" y="168" class="label">${b.label}</text><text x="${x}" y="194" class="note">${esc(b.note)}</text>`;
  });

  // languages: top five, the rest folded into "other"
  const sum = langs.reduce((s, [, b]) => s + b, 0) || 1;
  const shown = langs.slice(0, 5).map(([name, b]) => ({ name, pct: (100 * b) / sum, color: LANG_COLORS[name] ?? "#6e7681" }));
  const rest = 100 - shown.reduce((s, l) => s + l.pct, 0);
  if (rest > 0.05) shown.push({ name: "other", pct: rest, color: "#3d444d" });
  const bx = 690, bw = 466, by = 104;
  let bar = "", bxCur = bx;
  shown.forEach((l, i) => {
    const w = (bw * l.pct) / 100;
    bar += `<rect x="${bxCur.toFixed(1)}" y="${by}" width="${Math.max(w - 2, 1).toFixed(1)}" height="12" fill="${l.color}" class="grow" style="animation-delay:${(0.5 + i * 0.12).toFixed(2)}s"/>`;
    bxCur += w;
  });
  const legend = shown.map((l, i) => {
    const lx = bx + (i % 3) * 160, ly = 158 + Math.floor(i / 3) * 34;
    return `<g class="hide fade" style="animation-delay:${(0.9 + i * 0.1).toFixed(2)}s"><circle cx="${lx + 5}" cy="${ly - 5}" r="5" fill="${l.color}"/><text x="${lx + 18}" y="${ly}" class="lang">${esc(l.name.toLowerCase())}</text><text x="${lx + 146}" y="${ly}" text-anchor="end" class="pct">${l.pct.toFixed(1)}%</text></g>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "sans-400", "mono-400", "mono-500")}
    .num { font-family: ${MONO}; font-weight: 500; font-size: 50px; fill: ${C.text}; }
    .label { font-family: ${SANS}; font-size: 15px; fill: ${C.soft}; }
    .note { font-family: ${MONO}; font-size: 12px; fill: #6e7681; }
    .title { font-family: ${SERIF}; font-style: italic; font-size: 34px; fill: ${C.text}; }
    .lang { font-family: ${SANS}; font-size: 14px; fill: ${C.soft}; }
    .pct { font-family: ${MONO}; font-size: 12px; fill: ${C.muted}; }
    .hide { opacity: 0; }
    .fade { animation: show 0.5s ease forwards; }
    .grow { transform-box: fill-box; transform-origin: 0 50%; transform: scaleX(0); animation: grow 0.7s cubic-bezier(.3,.9,.3,1) forwards; }
    .flame { animation: flicker 1.6s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 100%; }
    @keyframes show { to { opacity: 1; } }
    @keyframes grow { to { transform: scaleX(1); } }
    @keyframes flicker { 0% { transform: translate(0, 0) scale(1, 1); } 50% { transform: translate(0, 0) scale(0.92, 1.06); } 100% { transform: translate(0, 0) scale(1.04, 0.95); } }
    ${keyframes}${REDUCED}
  </style>
  <defs><clipPath id="barclip"><rect x="${bx}" y="${by}" width="${bw}" height="12" rx="6"/></clipPath></defs>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${C.bg}" stroke="${C.line}"/>
  ${left}
  <line x1="640" x2="640" y1="48" y2="${H - 48}" stroke="${C.line}"/>
  <text x="${bx - 2}" y="76" class="title">what i write the most</text>
  <g clip-path="url(#barclip)"><rect x="${bx}" y="${by}" width="${bw}" height="12" fill="${C.line}"/>${bar}</g>
  ${legend}
</svg>
`;
}

// ---------- run ----------

let days, langs;
if (process.env.DATA) ({ days, langs } = JSON.parse(readFileSync(process.env.DATA, "utf8")));
else {
  days = await fetchAllDays(user);
  try { langs = await fetchLanguages(user); } catch (err) { console.log(`languages failed: ${err.message}`); langs = []; }
}
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/activity.svg`, activity(days));
writeFileSync(`${outDir}/stats.svg`, stats(days, langs));
console.log(`wrote ${outDir}/activity.svg and ${outDir}/stats.svg (${days.length} days, ${langs.length} languages)`);
