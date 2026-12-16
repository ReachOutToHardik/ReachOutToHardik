// draws the wyori spotlight card: what it is on the left, and a little browser on the
// right that loops through three tools (trim audio, merge pdfs, shrink a photo), all
// "processed on your device".
//   node .github/scripts/wyori.mjs   ->  assets/wyori.svg

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { C, fontFaces, SERIF, SANS, MONO, esc } from "./lib.mjs";

const W = 1200, H = 320;
const ORANGE = "#ff5a1f", CREAM = "#ede6db";
const png = (f) => `data:image/png;base64,${readFileSync(new URL(`images/${f}`, import.meta.url)).toString("base64")}`;

const HEADLINE = "every file tool you need, right in your browser.";
const FACTS = "60+ tools · audio · pdf · image · calculators";
const LINE = "free, no ads, no signup.";
const PRIVATE = "your files never leave your device.";

// ---------- the little browser ----------
const BX = 668, BY = 34, BW = 496, BH = 252;
const SCENE = 4, SCENES = 3, CYCLE = SCENE * SCENES;
const showP = (0.4 / CYCLE) * 100, holdP = ((SCENE - 0.4) / CYCLE) * 100, endP = (SCENE / CYCLE) * 100;
const scene = (i, body) => `<g class="scene" style="animation-delay:${i * SCENE}s">${body}</g>`;
const cx = BX + BW / 2, top = BY + 64; // content area starts below the url bar

// 1. audio trimmer: waveform, a selection sliding in, the outside dims
let bars = "";
for (let i = 0; i < 46; i++) {
  const h = 8 + Math.abs(Math.sin(i * 0.55) * 34 + Math.sin(i * 1.7) * 14);
  bars += `<rect x="${BX + 40 + i * 9.4}" y="${(top + 62 - h / 2).toFixed(1)}" width="5" height="${h.toFixed(1)}" rx="2.5" class="bar" style="animation-delay:${(i * 0.03).toFixed(2)}s"/>`;
}
const audio = scene(0, `${bars}
  <rect x="${BX + 150}" y="${top + 12}" width="180" height="100" rx="6" fill="${ORANGE}" fill-opacity="0.14" stroke="${ORANGE}" stroke-width="2" class="sel"/>
  <text x="${cx}" y="${top + 150}" text-anchor="middle" class="cap">trim.mp3 · 0:42 → 0:58 · fade in</text>`);

// 2. merge pdf: two pages slide together into one
const page = (x, label, cls) => `<g class="${cls}"><rect x="${x}" y="${top + 6}" width="84" height="110" rx="6" fill="#121a24" stroke="${C.border}" stroke-width="1.4"/>
    <rect x="${x + 12}" y="${top + 20}" width="40" height="6" rx="3" fill="${ORANGE}" opacity="0.85"/>
    ${[36, 48, 60, 72, 84].map((y, k) => `<rect x="${x + 12}" y="${top + y}" width="${[60, 52, 58, 40, 48][k]}" height="4" rx="2" fill="${C.muted}" opacity="0.45"/>`).join("")}
    <text x="${x + 42}" y="${top + 108}" text-anchor="middle" class="tiny">${label}</text></g>`;
const merge = scene(1, `${page(cx - 140, "notes.pdf", "pl")}${page(cx + 56, "slides.pdf", "pr")}
  <path d="M${cx - 14},${top + 61} h28 m-8,-8 l8,8 l-8,8" stroke="${ORANGE}" stroke-width="2" fill="none" stroke-linecap="round" class="arrow"/>
  <text x="${cx}" y="${top + 150}" text-anchor="middle" class="cap">merge pdf · 2 files → 1</text>`);

// 3. image compressor: a photo, a size bar shrinking, 2.4 mb becomes 19.8 kb
const photo = `<rect x="${cx - 150}" y="${top + 6}" width="120" height="100" rx="8" fill="#16304a"/>
  <circle cx="${cx - 66}" cy="${top + 32}" r="11" fill="${CREAM}" opacity="0.85"/>
  <path d="M${cx - 150},${top + 96} l38,-38 l26,24 l18,-16 l38,34 v2 a8,8 0 0 1 -8,8 h-104 a8,8 0 0 1 -8,-8 z" fill="#2b6cb0"/>`;
const compress = scene(2, `${photo}
  <rect x="${cx}" y="${top + 34}" width="150" height="10" rx="5" fill="${C.line}"/>
  <rect x="${cx}" y="${top + 34}" width="150" height="10" rx="5" fill="${ORANGE}" class="shrink"/>
  <text x="${cx}" y="${top + 74}" class="big before">2.4 MB</text>
  <text x="${cx}" y="${top + 74}" class="big after">19.8 KB</text>
  <text x="${cx}" y="${top + 96}" class="tiny">target: under 20 kb</text>
  <text x="${cx}" y="${top + 150}" text-anchor="middle" class="cap">compress image · passport / exam forms</text>`);

const urls = ["wyori.app/tools/audio-trimmer", "wyori.app/tools/merge-pdf", "wyori.app/tools/compress-image-to-20kb"]
  .map((u, i) => scene(i, `<text x="${BX + 112}" y="${BY + 30}" class="url">${u}</text>`)).join("");

const browser = `<rect x="${BX}" y="${BY}" width="${BW}" height="${BH}" rx="14" fill="#0b1016" stroke="${C.border}" stroke-width="1.4"/>
    <path d="M${BX},${BY + 46} h${BW}" stroke="${C.line}"/>
    ${[0, 1, 2].map((k) => `<circle cx="${BX + 22 + k * 16}" cy="${BY + 24}" r="5" fill="${["#ff5f57", "#febc2e", "#28c840"][k]}" opacity="0.8"/>`).join("")}
    <rect x="${BX + 100}" y="${BY + 12}" width="${BW - 120}" height="24" rx="12" fill="${C.panel}" stroke="${C.line}"/>
    ${urls}
    ${audio}${merge}${compress}
    <g transform="translate(${BX + 22}, ${BY + BH - 30})">
      <rect x="0" y="4" width="11" height="9" rx="2" fill="${C.green}"/><path d="M2.5,4 v-2.5 a3,3 0 0 1 6,0 v2.5" fill="none" stroke="${C.green}" stroke-width="1.6"/>
      <text x="20" y="12" class="tiny" fill="${C.green}">processed on your device · 0 bytes uploaded</text>
    </g>`;

// ---------- left side ----------
const lines = HEADLINE.split(/(?<=,) /); // break after the comma
const headline = lines.map((l, i) => `<text x="48" y="${138 + i * 44}" class="head">${esc(l)}</text>`).join("");
const afterHead = 138 + (lines.length - 1) * 44;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "sans-400", "mono-400")}
    .head { font-family: ${SERIF}; font-style: italic; font-size: 40px; fill: ${C.text}; }
    .facts { font-family: ${MONO}; font-size: 13px; fill: ${C.muted}; }
    .line { font-family: ${SANS}; font-size: 16px; fill: ${C.soft}; }
    .live { font-family: ${MONO}; font-size: 12px; fill: ${C.green}; }
    .url { font-family: ${MONO}; font-size: 12px; fill: ${C.soft}; }
    .cap { font-family: ${MONO}; font-size: 12px; fill: ${C.muted}; }
    .tiny { font-family: ${MONO}; font-size: 11px; fill: ${C.muted}; }
    .big { font-family: ${MONO}; font-size: 26px; fill: ${C.text}; }
    .card { opacity: 0; animation: rise 0.8s cubic-bezier(.2,.8,.2,1) forwards; }
    .dot { transform-box: fill-box; transform-origin: center; animation: beat 1.6s ease-in-out infinite; }
    .scene { opacity: 0; animation: scene ${CYCLE}s ease infinite; }
    .bar { fill: ${C.muted}; transform-box: fill-box; transform-origin: center; animation: wave 0.9s ease-in-out infinite alternate; }
    .sel { transform-box: fill-box; transform-origin: 0 50%; animation: sel ${CYCLE}s cubic-bezier(.4,0,.2,1) infinite; }
    .pl { animation: pl ${CYCLE}s cubic-bezier(.4,0,.2,1) 4s infinite; }
    .pr { animation: pr ${CYCLE}s cubic-bezier(.4,0,.2,1) 4s infinite; }
    .arrow { animation: fadeout ${CYCLE}s ease 4s infinite; }
    .shrink { transform-box: fill-box; transform-origin: 0 50%; animation: shrink ${CYCLE}s cubic-bezier(.4,0,.2,1) 8s infinite; }
    .before { animation: before ${CYCLE}s ease 8s infinite; }
    .after { opacity: 0; fill: ${ORANGE}; animation: after ${CYCLE}s ease 8s infinite; }

    @keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
    @keyframes beat { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.6); opacity: 0.5; } }
    @keyframes scene { 0% { opacity: 0; } ${showP.toFixed(2)}% { opacity: 1; } ${holdP.toFixed(2)}% { opacity: 1; } ${endP.toFixed(2)}%, 100% { opacity: 0; } }
    @keyframes wave { from { transform: scaleY(0.55); } to { transform: scaleY(1); } }
    @keyframes sel { 0%, 4% { transform: scaleX(0); } 14%, 100% { transform: scaleX(1); } }
    @keyframes pl { 0%, 8% { transform: none; } 18%, 100% { transform: translateX(98px); } }
    @keyframes pr { 0%, 8% { transform: none; } 18%, 100% { transform: translateX(-98px); } }
    @keyframes fadeout { 0%, 6% { opacity: 1; } 10%, 100% { opacity: 0; } }
    @keyframes shrink { 0%, 6% { transform: scaleX(1); } 20%, 100% { transform: scaleX(0.06); } }
    @keyframes before { 0%, 14% { opacity: 1; } 18%, 100% { opacity: 0; } }
    @keyframes after { 0%, 16% { opacity: 0; } 20%, 100% { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .card { opacity: 1; } .scene { opacity: 0; } .scene:first-of-type { opacity: 1; } }
  </style>
  <defs>
    <radialGradient id="ember" cx="0.08" cy="0.15" r="0.5">
      <stop offset="0" stop-color="${ORANGE}" stop-opacity="0.16"/>
      <stop offset="1" stop-color="${ORANGE}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g class="card">
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16" fill="url(#ember)"/>

    <image x="48" y="34" width="44" height="44" href="${png("wyori-icon.png")}"/>
    <image x="104" y="38" width="96" height="36" href="${png("wyori-wordmark.png")}"/>
    <g transform="translate(220, 42)">
      <rect width="98" height="26" rx="13" fill="#0f2a1a" stroke="#1f5a33"/>
      <circle cx="16" cy="13" r="4" fill="${C.green}" class="dot"/>
      <text x="28" y="17.5" class="live">live now</text>
    </g>

    ${headline}
    <text x="48" y="${afterHead + 42}" class="line">${esc(LINE)} <tspan fill="${ORANGE}">${esc(PRIVATE)}</tspan></text>
    <text x="48" y="${afterHead + 76}" class="facts">${esc(FACTS)}</text>

    ${browser}
  </g>
</svg>
`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/wyori.svg", svg);
console.log(`wrote assets/wyori.svg (${(svg.length / 1024).toFixed(1)} kb, headline ${lines.length} lines)`);
