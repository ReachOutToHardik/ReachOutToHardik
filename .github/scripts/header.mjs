// draws the animated header: the name typing itself out over a soft, grainy gradient
// (violet, blue, deep teal) whose colour blobs drift slowly, with film grain on top.
//   node .github/scripts/header.mjs   ->  assets/header.svg

import { writeFileSync, mkdirSync } from "node:fs";
import { fontFaces, SERIF, SANS, MONO } from "./lib.mjs";

const W = 1200, H = 340;
// widths measured from the embedded fonts, so the wipes and caret land exactly
const HEY_W = 116;   // "hey, i'm" in inter 600 at 30px
const NAME_W = 278;  // "hardik" in instrument serif italic at 110px
const SUB = "computer applications · building things that ";
const DY = 24;       // nudges the text block down to sit in the middle

// colour blobs: soft radial gradients, stretched and tilted into diagonal bands.
// [colour, cx, cy, rx, ry, drift x, drift y, seconds]
const BLOBS = [
  ["#1b6f6c", 230, 40, 360, 170, 50, 20, 26],
  ["#b56ee3", 640, 110, 440, 150, -70, 30, 22],
  ["#4e63bf", 380, 230, 380, 130, 60, -25, 30],
  ["#4b5fc0", 1010, 250, 400, 140, -50, -30, 24],
  ["#1f7a78", 1130, 70, 320, 170, -40, 35, 28],
  ["#b06ae0", 90, 320, 320, 120, 70, -20, 20],
  ["#c27ce8", 900, 10, 260, 90, 40, 25, 34],
];

let grads = "", blobs = "";
BLOBS.forEach(([color, cx, cy, rx, ry, dx, dy, secs], i) => {
  grads += `<radialGradient id="b${i}"><stop offset="0" stop-color="${color}" stop-opacity="0.95"/><stop offset="0.55" stop-color="${color}" stop-opacity="0.5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  blobs += `<g class="drift" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${secs}s;animation-delay:-${(i * 3.7).toFixed(1)}s"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#b${i})" transform="rotate(-28 ${cx} ${cy})"/></g>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "sans-600", "mono-400")}
    .hey { font-family: ${SANS}; fill: #ffffff; fill-opacity: 0.78; font-size: 30px; font-weight: 600; }
    .name { font-family: ${SERIF}; font-style: italic; fill: #ffffff; font-size: 110px; }
    .sub { font-family: ${MONO}; fill: #ffffff; fill-opacity: 0.8; font-size: 15px; opacity: 0; animation: fade 1s ease 2.4s forwards; }
    .swoosh { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 0.9s ease-out 1.7s forwards; }
    .wipe { transform-box: fill-box; transform-origin: 0 0; transform: scaleX(0); }
    .wipe-hey { animation: wipe 0.6s linear 0.3s forwards; }
    .wipe-name { animation: wipe 0.8s cubic-bezier(.4,0,.2,1) 0.95s forwards; }
    .caret-hey { animation: caretHey 0.6s linear 0.3s forwards, gone 0s linear 0.95s forwards; }
    .caret-name { opacity: 0; animation: blink 1.05s steps(1) 1.75s infinite; }
    .drift { animation: drift ease-in-out infinite alternate; }
    .grain { mix-blend-mode: overlay; }

    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes wipe { to { transform: scaleX(1); } }
    @keyframes caretHey { to { transform: translateX(${HEY_W + 6}px); } }
    @keyframes gone { to { opacity: 0; } }
    @keyframes blink { 0% { opacity: 1; } 50% { opacity: 0; } }
    @keyframes fade { to { opacity: 1; } }
    @keyframes drift { from { transform: translate(0, 0); } to { transform: translate(var(--dx), var(--dy)); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .sub, .caret-name { opacity: 1; } .swoosh { stroke-dashoffset: 0; } .wipe { transform: none; } .caret-hey { opacity: 0; } }
  </style>
  <defs>
    ${grads}
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.45"/>
    </radialGradient>
    <linearGradient id="readable" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#06201d" stop-opacity="0.55"/>
      <stop offset="0.45" stop-color="#06201d" stop-opacity="0"/>
    </linearGradient>
    <filter id="grainf" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="12"/></clipPath>
    <clipPath id="typeHey"><rect x="58" y="${50 + DY}" width="${HEY_W + 8}" height="44" class="wipe wipe-hey"/></clipPath>
    <clipPath id="typeName"><rect x="40" y="${90 + DY}" width="${NAME_W + 40}" height="120" class="wipe wipe-name"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="#0f3d37"/>
    ${blobs}
    <rect width="${W}" height="${H}" fill="url(#readable)"/>
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>
    <rect width="${W}" height="${H}" filter="url(#grainf)" opacity="0.55" class="grain"/>
    <text x="62" y="${80 + DY}" class="hey" clip-path="url(#typeHey)">hey, i&#39;m</text>
    <text x="54" y="${182 + DY}" class="name" clip-path="url(#typeName)">hardik</text>
    <path d="M70,${204 + DY} C150,${192 + DY} 250,${190 + DY} 352,${198 + DY}" pathLength="1" class="swoosh" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="62" y="${56 + DY}" width="3" height="30" rx="1.5" fill="#ffffff" class="caret-hey"/>
    <rect x="${54 + NAME_W + 14}" y="${104 + DY}" width="4" height="84" rx="2" fill="#ffffff" class="caret-name"/>
    <text x="64" y="${236 + DY}" class="sub">${SUB}<tspan font-weight="700" fill-opacity="1">hold up</tspan></text>
  </g>
</svg>
`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/header.svg", svg);
console.log(`wrote assets/header.svg (${(svg.length / 1024).toFixed(1)} kb)`);
