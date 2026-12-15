// draws the animated header: "software developer" types out, the name appears, and a
// line under it keeps swapping what i build. behind it a grainy violet / blue / teal
// gradient drifts around and the film grain flickers.
//   node .github/scripts/header.mjs   ->  assets/header.svg

import { writeFileSync, mkdirSync } from "node:fs";
import { fontFaces, SERIF, SANS, MONO, esc, textWidth } from "./lib.mjs";

const W = 1200, H = 340;
const TAG = "software developer";
const NAME = "hardik";
const LEAD = "i build ";
const ROLL = ["full-stack web apps", "apis that scale", "backends that hold up", "things people actually use"];
const STACK = "typescript · node · react · postgres · java";

// sizes and positions; widths come from the embedded fonts so wipes and carets land exactly
const X = 62;
const TAG_X = X + 22, TAG_Y = 98, TAG_SIZE = 28, TAG_W = textWidth(TAG, "sans-600", TAG_SIZE);
const NAME_Y = 206, NAME_SIZE = 110, NAME_W = textWidth(NAME, "serif-italic", NAME_SIZE);
const ROLL_Y = 270, LEAD_SIZE = 21, ROLL_SIZE = 28, LEAD_W = textWidth(LEAD, "sans-600", LEAD_SIZE);
const STEP = 2.6, FIRST = 2.6; // seconds each phrase stays, and when the first one arrives

// colour blobs: soft radial gradients, stretched and tilted into diagonal bands.
// [colour, cx, cy, rx, ry, drift x, drift y, turn deg, seconds]
const BLOBS = [
  ["#1b6f6c", 230, 40, 360, 170, 160, 50, 10, 11],
  ["#b56ee3", 640, 110, 440, 150, -190, 60, -12, 9],
  ["#4e63bf", 380, 230, 380, 130, 170, -60, 14, 13],
  ["#4b5fc0", 1010, 250, 400, 140, -160, -70, -10, 10],
  ["#1f7a78", 1130, 70, 320, 170, -140, 80, 12, 12],
  ["#b06ae0", 90, 320, 320, 120, 200, -50, -14, 8],
  ["#c27ce8", 900, 10, 260, 90, 150, 70, 16, 14],
];

let grads = "", blobs = "";
BLOBS.forEach(([color, cx, cy, rx, ry, dx, dy, turn, secs], i) => {
  grads += `<radialGradient id="b${i}"><stop offset="0" stop-color="${color}" stop-opacity="0.95"/><stop offset="0.55" stop-color="${color}" stop-opacity="0.5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  blobs += `<g class="drift" style="--dx:${dx}px;--dy:${dy}px;--turn:${turn}deg;animation-duration:${secs}s;animation-delay:-${(i * 2.3).toFixed(1)}s"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#b${i})" transform="rotate(-28 ${cx} ${cy})"/></g>`;
});

// the rolling phrase: each one slides up in, waits, slides up out
const CYCLE = STEP * ROLL.length;
const inP = (0.35 / CYCLE) * 100, holdP = ((STEP - 0.35) / CYCLE) * 100, outP = (STEP / CYCLE) * 100;
const roll = ROLL.map((w, i) => `<text x="${(X + LEAD_W).toFixed(1)}" y="${ROLL_Y}" class="roll" style="animation-delay:${(FIRST + i * STEP).toFixed(2)}s">${esc(w)}</text>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "sans-600", "mono-400")}
    .tag { font-family: ${SANS}; font-weight: 600; font-size: ${TAG_SIZE}px; fill: #ffffff; }
    .live { fill: #3fb950; transform-box: fill-box; transform-origin: center; animation: beat 1.6s ease-in-out infinite; }
    @keyframes beat { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.5); opacity: 0.55; } }
    .name { font-family: ${SERIF}; font-style: italic; fill: #ffffff; font-size: ${NAME_SIZE}px; }
    .lead { font-family: ${SANS}; font-weight: 600; font-size: ${LEAD_SIZE}px; fill: #ffffff; fill-opacity: 0.8; opacity: 0; animation: fade 0.6s ease 2.2s forwards; }
    .roll { font-family: ${SERIF}; font-style: italic; font-size: ${ROLL_SIZE}px; fill: #ffffff; opacity: 0; animation: roll ${CYCLE}s cubic-bezier(.2,.8,.2,1) infinite; }
    .stack { font-family: ${MONO}; font-size: 13px; fill: #ffffff; fill-opacity: 0.6; opacity: 0; animation: fade 1s ease 3s forwards; }
    .swoosh { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 0.9s ease-out 1.8s forwards; }
    .wipe { transform-box: fill-box; transform-origin: 0 0; transform: scaleX(0); }
    .wipe-tag { animation: wipe 0.9s steps(${TAG.length}) 0.3s forwards; }
    .wipe-name { animation: wipe 0.8s cubic-bezier(.4,0,.2,1) 1.25s forwards; }
    .caret-tag { animation: caretTag 0.9s steps(${TAG.length}) 0.3s forwards, gone 0s linear 1.25s forwards; }
    .caret-name { opacity: 0; animation: blink 1.05s steps(1) 2.05s infinite; }
    .drift { transform-box: fill-box; transform-origin: center; animation: drift ease-in-out infinite alternate; }
    .grain { mix-blend-mode: overlay; animation: jitter 0.5s steps(1) infinite; }

    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes wipe { to { transform: scaleX(1); } }
    @keyframes caretTag { to { transform: translateX(${(TAG_W + 4).toFixed(1)}px); } }
    @keyframes gone { to { opacity: 0; } }
    @keyframes blink { 0% { opacity: 1; } 50% { opacity: 0; } }
    @keyframes fade { to { opacity: 1; } }
    @keyframes roll { 0% { opacity: 0; transform: translateY(22px); } ${inP.toFixed(2)}% { opacity: 1; transform: none; } ${holdP.toFixed(2)}% { opacity: 1; transform: none; } ${outP.toFixed(2)}%, 100% { opacity: 0; transform: translateY(-22px); } }
    @keyframes drift { from { transform: translate(0, 0) rotate(0deg); } to { transform: translate(var(--dx), var(--dy)) rotate(var(--turn)); } }
    @keyframes jitter { 0% { transform: translate(0, 0); } 20% { transform: translate(-23px, 11px); } 40% { transform: translate(17px, -19px); } 60% { transform: translate(-9px, -27px); } 80% { transform: translate(29px, 7px); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .lead, .stack, .caret-name { opacity: 1; } .roll { opacity: 0; } .roll:nth-of-type(1) { opacity: 1; } .swoosh { stroke-dashoffset: 0; } .wipe { transform: none; } .caret-tag { opacity: 0; } }
  </style>
  <defs>
    ${grads}
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.45"/>
    </radialGradient>
    <linearGradient id="readable" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#06201d" stop-opacity="0.6"/>
      <stop offset="0.5" stop-color="#06201d" stop-opacity="0"/>
    </linearGradient>
    <filter id="grainf" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="12"/></clipPath>
    <clipPath id="typeTag"><rect x="${TAG_X - 2}" y="${TAG_Y - 26}" width="${(TAG_W + 4).toFixed(1)}" height="36" class="wipe wipe-tag"/></clipPath>
    <clipPath id="typeName"><rect x="${X - 22}" y="${NAME_Y - 92}" width="${(NAME_W + 40).toFixed(1)}" height="120" class="wipe wipe-name"/></clipPath>
    <clipPath id="rollbox"><rect x="${X}" y="${ROLL_Y - 32}" width="700" height="44"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="#0f3d37"/>
    ${blobs}
    <rect width="${W}" height="${H}" fill="url(#readable)"/>
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>
    <rect x="-40" y="-40" width="${W + 80}" height="${H + 80}" filter="url(#grainf)" opacity="0.55" class="grain"/>

    <circle cx="${X + 6}" cy="${TAG_Y - 9}" r="5.5" class="live"/>
    <text x="${TAG_X}" y="${TAG_Y}" class="tag" clip-path="url(#typeTag)">${esc(TAG)}</text>
    <rect x="${TAG_X}" y="${TAG_Y - 24}" width="3" height="30" rx="1.5" fill="#ffffff" class="caret-tag"/>
    <text x="${X - 8}" y="${NAME_Y}" class="name" clip-path="url(#typeName)">${NAME}</text>
    <rect x="${(X - 8 + NAME_W + 14).toFixed(1)}" y="${NAME_Y - 78}" width="4" height="84" rx="2" fill="#ffffff" class="caret-name"/>
    <path d="M${X + 8},${NAME_Y + 22} C${X + 88},${NAME_Y + 10} ${X + 188},${NAME_Y + 8} ${(X + NAME_W).toFixed(0)},${NAME_Y + 16}" pathLength="1" class="swoosh" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="3.5" stroke-linecap="round"/>
    <text x="${X}" y="${ROLL_Y}" class="lead">${esc(LEAD.trim())}</text>
    <g clip-path="url(#rollbox)">${roll}</g>
    <text x="${W - 40}" y="${H - 30}" text-anchor="end" class="stack">${esc(STACK)}</text>
  </g>
</svg>
`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/header.svg", svg);
console.log(`wrote assets/header.svg (${(svg.length / 1024).toFixed(1)} kb)`);
