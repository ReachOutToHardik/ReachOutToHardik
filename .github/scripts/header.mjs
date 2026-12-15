// draws the animated header: a city at night, houses whose windows light up,
// a fort on the hill, a kite, and the name typing itself out.
//   node .github/scripts/header.mjs   ->  assets/header.svg

import { writeFileSync, mkdirSync } from "node:fs";
import { fontFaces, SERIF, SANS, MONO } from "./lib.mjs";

const W = 1200, H = 340;
// widths measured from the embedded fonts, so the wipes and caret land exactly
const HEY_W = 116;   // "hey, i'm" in inter 600 at 30px
const NAME_W = 278;  // "hardik" in instrument serif italic at 110px
const SUB = "computer applications · building things that ";

// seeded random so the skyline is the same every time the script runs
let seed = 14;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const r = (a, b) => a + rnd() * (b - a);
const f = (n) => Math.round(n * 10) / 10;

// stars
let stars = "";
for (let i = 0; i < 80; i++) {
  const x = f(r(10, W - 10)), y = f(r(10, 200)), rad = f(r(0.6, 1.8));
  stars += `<circle cx="${x}" cy="${y}" r="${rad}" class="star" style="animation-duration:${f(r(2, 5))}s;animation-delay:-${f(r(0, 5))}s"/>`;
}

// fort on the hill (right side)
const hill = `<path d="M640,${H} L660,250 Q720,212 800,200 L1200,192 L1200,${H} Z" fill="#0c2036"/>`;
let fort = `<rect x="790" y="150" width="380" height="52" fill="#10294a"/>`;
for (let x = 790; x < 1170; x += 16) fort += `<rect x="${x}" y="143" width="9" height="8" fill="#10294a"/>`;
for (const [x, w, top] of [[790, 44, 118], [900, 38, 128], [1010, 52, 108], [1130, 40, 122]]) {
  fort += `<rect x="${x}" y="${top}" width="${w}" height="${202 - top}" fill="#122f55"/>`;
  for (let cx = x; cx < x + w - 4; cx += 11) fort += `<rect x="${cx}" y="${top - 7}" width="7" height="8" fill="#122f55"/>`;
}
let fortLights = "";
for (const [x, y, d] of [[812, 135, 1.2], [1030, 125, 2.1], [1048, 125, 3.4], [918, 160, 2.8], [1145, 140, 4.2], [960, 172, 3.1], [1090, 170, 1.7]]) {
  fortLights += `<rect x="${x}" y="${y}" width="5" height="8" rx="2.5" class="win" style="animation-delay:${d}s"/>`;
}

// blue houses along the bottom
const blues = ["#1c4b78", "#215a8e", "#2866a0", "#1a4470", "#2d70ae", "#235d93"];
let houses = "", windows = "";
let x = -10;
while (x < W) {
  const w = Math.round(r(36, 74));
  const overFort = x > 640;
  const h = Math.round(overFort ? r(36, 70) : x < 520 ? r(44, 86) : r(48, 104));
  const top = H - h;
  const c = blues[Math.floor(r(0, blues.length))];
  houses += `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${c}"/>`;
  houses += `<rect x="${x + w - 6}" y="${top}" width="6" height="${h}" fill="#000" opacity="0.18"/>`;
  houses += `<rect x="${x - 2}" y="${top - 4}" width="${w + 4}" height="5" fill="${c}" opacity="0.85"/>`;
  if (rnd() < 0.3) houses += `<rect x="${x + f(w * 0.2)}" y="${top - 14}" width="${f(w * 0.35)}" height="11" fill="${c}"/>`;
  for (let wy = top + 12; wy < H - 14; wy += 22) {
    for (let wx = x + 9; wx < x + w - 16; wx += 17) {
      if (rnd() < 0.35) continue;
      windows += `<rect x="${wx}" y="${wy}" width="8" height="10" rx="1.5" fill="#0b1a2c"/>`;
      if (rnd() < 0.55) {
        const flick = rnd() < 0.12 ? " flick" : "";
        windows += `<rect x="${wx}" y="${wy}" width="8" height="10" rx="1.5" class="win${flick}" style="animation-delay:${f(r(0.4, 7))}s"/>`;
      }
    }
  }
  x += w + Math.round(r(-4, 3));
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "sans-600", "mono-400")}
    .hey { font-family: ${SANS}; fill: #8b949e; font-size: 30px; font-weight: 600; }
    .name { font-family: ${SERIF}; font-style: italic; fill: #e6edf3; font-size: 110px; }
    .sub { font-family: ${MONO}; fill: #8b949e; font-size: 15px; opacity: 0; animation: fade 1s ease 2.4s forwards; }
    .swoosh { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 0.9s ease-out 1.7s forwards; }
    .wipe { transform-box: fill-box; transform-origin: 0 0; transform: scaleX(0); }
    .wipe-hey { animation: wipe 0.6s linear 0.3s forwards; }
    .wipe-name { animation: wipe 0.8s cubic-bezier(.4,0,.2,1) 0.95s forwards; }
    .caret-hey { animation: caretHey 0.6s linear 0.3s forwards, gone 0s linear 0.95s forwards; }
    .caret-name { opacity: 0; animation: blink 1.05s steps(1) 1.75s infinite; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes wipe { to { transform: scaleX(1); } }
    @keyframes caretHey { to { transform: translateX(${HEY_W + 6}px); } }
    @keyframes gone { to { opacity: 0; } }
    @keyframes blink { 0% { opacity: 1; } 50% { opacity: 0; } }
    .star { fill: #e6edf3; animation: twinkle ease-in-out infinite alternate; }
    .win { fill: #ffc86b; opacity: 0; animation: on 0.5s ease forwards; }
    .flick { animation: on 0.5s ease forwards, flick 3.2s steps(1) 7s infinite; }
    .kite { transform-box: fill-box; transform-origin: 50% 100%; animation: sway 4.5s ease-in-out infinite alternate; }
    .shoot { opacity: 0; animation: shoot 9s ease-in 3s infinite; }
    @keyframes twinkle { from { opacity: 0.15; } to { opacity: 0.95; } }
    @keyframes on { to { opacity: 1; } }
    @keyframes flick { 0% { opacity: 1; } 8% { opacity: 0.2; } 12% { opacity: 1; } 15% { opacity: 0.3; } 18% { opacity: 1; } }
    @keyframes fade { to { opacity: 1; } }
    @keyframes sway { from { transform: translate(-6px, 4px) rotate(-5deg); } to { transform: translate(8px, -6px) rotate(6deg); } }
    @keyframes shoot { 0% { opacity: 0; transform: translate(0, 0); } 2% { opacity: 1; } 9% { opacity: 0; transform: translate(-260px, 110px); } 100% { opacity: 0; transform: translate(-260px, 110px); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .win, .sub, .caret-name { opacity: 1; } .swoosh { stroke-dashoffset: 0; } .wipe { transform: none; } .caret-hey { opacity: 0; } }
  </style>
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#04080f"/>
      <stop offset="1" stop-color="#0d2238"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="1" r="0.6">
      <stop offset="0" stop-color="#3b82c4" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#3b82c4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="moonglow">
      <stop offset="0.35" stop-color="#e6edf3" stop-opacity="0.25"/>
      <stop offset="1" stop-color="#e6edf3" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="trail" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="12"/></clipPath>
    <clipPath id="typeHey"><rect x="58" y="50" width="${HEY_W + 8}" height="44" class="wipe wipe-hey"/></clipPath>
    <clipPath id="typeName"><rect x="40" y="90" width="${NAME_W + 40}" height="120" class="wipe wipe-name"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    ${stars}
    <g class="shoot"><line x1="980" y1="40" x2="1060" y2="6" stroke="url(#trail)" stroke-width="2" stroke-linecap="round"/></g>
    <circle cx="1080" cy="66" r="70" fill="url(#moonglow)"/>
    <circle cx="1080" cy="66" r="24" fill="#e6edf3"/>
    <circle cx="1091" cy="60" r="21" fill="#0a1626" opacity="0.92"/>
    <ellipse cx="600" cy="${H}" rx="760" ry="150" fill="url(#glow)"/>
    ${hill}
    ${fort}
    ${fortLights}
    <g class="kite">
      <path d="M612,92 C596,170 548,215 470,262" fill="none" stroke="#c9d1d9" stroke-opacity="0.35" stroke-width="1"/>
      <path d="M612,58 L630,80 L612,104 L594,80 Z" fill="#f2994a"/>
      <path d="M612,58 L612,104 M594,80 L630,80" stroke="#7a3a10" stroke-width="1" opacity="0.6"/>
      <path d="M612,104 q-6,8 0,14 q6,7 0,14" fill="none" stroke="#f2994a" stroke-width="1.5"/>
    </g>
    ${houses}
    ${windows}
    <text x="62" y="80" class="hey" clip-path="url(#typeHey)">hey, i&#39;m</text>
    <text x="54" y="182" class="name" clip-path="url(#typeName)">hardik</text>
    <path d="M70,204 C150,192 250,190 352,198" pathLength="1" class="swoosh" fill="none" stroke="#3b82c4" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="62" y="56" width="3" height="30" rx="1.5" fill="#3b82c4" class="caret-hey"/>
    <rect x="${54 + NAME_W + 14}" y="104" width="4" height="84" rx="2" fill="#3b82c4" class="caret-name"/>
    <text x="64" y="236" class="sub">${SUB}<tspan fill="#79b8ff">hold up</tspan></text>
  </g>
</svg>
`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/header.svg", svg);
console.log(`wrote assets/header.svg (${(svg.length / 1024).toFixed(1)} kb)`);
