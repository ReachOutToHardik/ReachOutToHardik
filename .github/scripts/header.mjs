// draws the animated header: the name typing itself out next to a little live system.
// requests leave three clients, pass a rate limiter (whose tokens drain and refill; some
// requests get a 429 and bounce back), reach auth / api, and land in a database that
// briefly locks when two writes arrive together.
//   node .github/scripts/header.mjs   ->  assets/header.svg

import { writeFileSync, mkdirSync } from "node:fs";
import { C, fontFaces, SERIF, SANS, MONO } from "./lib.mjs";

const W = 1200, H = 340;
// widths measured from the embedded fonts, so the wipes and caret land exactly
const HEY_W = 116;   // "hey, i'm" in inter 600 at 30px
const NAME_W = 278;  // "hardik" in instrument serif italic at 110px
const SUB = "computer applications · building things that ";
const DY = 24;       // nudges the text block down to sit in the middle

// ---------- the system ----------

const RED = "#f85149";
const clients = [["web", 92], ["app", 170], ["cli", 248]];
const GW = { x: 820, y: 170 };
const services = [["auth", 108], ["api", 232]];
const DB = { x: 1112, y: 170 };

const toGateway = (cy) => `M697,${cy} C752,${cy} 752,${GW.y} ${GW.x - 32},${GW.y}`;
const route = (cy, sy) => `${toGateway(cy)} L${GW.x + 32},${GW.y} C892,${GW.y} 892,${sy} 932,${sy} L1008,${sy} C1048,${sy} 1048,${DB.y} ${DB.x - 30},${DB.y}`;

let wires = "";
for (const [, cy] of clients) wires += `<path d="${toGateway(cy)}" class="wire"/>`;
for (const [, sy] of services) wires += `<path d="M${GW.x + 32},${GW.y} C892,${GW.y} 892,${sy} 932,${sy}" class="wire"/><path d="M1008,${sy} C1048,${sy} 1048,${DB.y} ${DB.x - 30},${DB.y}" class="wire"/>`;

let nodes = "";
for (const [label, cy] of clients) nodes += `<rect x="627" y="${cy - 16}" width="70" height="32" rx="9" class="node"/><text x="662" y="${cy + 4}" text-anchor="middle" class="lbl">${label}</text>`;
for (const [label, sy] of services) nodes += `<rect x="932" y="${sy - 17}" width="76" height="34" rx="9" class="node"/><text x="970" y="${sy + 4}" text-anchor="middle" class="lbl">${label}</text>`;

// rate limiter: a ring of tokens that get spent and refill
let tokens = "";
for (let i = 0; i < 8; i++) {
  const a = (-90 + i * 45) * Math.PI / 180;
  tokens += `<circle cx="${(GW.x + Math.cos(a) * 44).toFixed(1)}" cy="${(GW.y + Math.sin(a) * 44).toFixed(1)}" r="3.2" class="tok" style="animation-delay:${(i * 0.45).toFixed(2)}s"/>`;
}
const gateway = `<circle cx="${GW.x}" cy="${GW.y}" r="56" fill="url(#gwglow)"/>
    <circle cx="${GW.x}" cy="${GW.y}" r="32" fill="${C.panel}" stroke="${C.blue}" stroke-width="1.6"/>
    <circle cx="${GW.x}" cy="${GW.y}" r="32" fill="none" stroke="${RED}" stroke-width="2" class="deny"/>
    ${tokens}
    <text x="${GW.x}" y="${GW.y - 2}" text-anchor="middle" class="lbl hi">rate</text>
    <text x="${GW.x}" y="${GW.y + 12}" text-anchor="middle" class="lbl hi">limit</text>
    <text x="${GW.x}" y="${GW.y - 66}" text-anchor="middle" class="code" fill="${RED}">429</text>`;

// database cylinder with a lock that snaps shut when two writes collide
const db = `<path d="M${DB.x - 30},${DB.y - 26} v52 a30,9 0 0 0 60,0 v-52" fill="${C.panel}" stroke="${C.border}" stroke-width="1.4"/>
    <ellipse cx="${DB.x}" cy="${DB.y - 26}" rx="30" ry="9" fill="#16202c" stroke="${C.border}" stroke-width="1.4"/>
    <path d="M${DB.x - 30},${DB.y - 6} a30,9 0 0 0 60,0 M${DB.x - 30},${DB.y + 12} a30,9 0 0 0 60,0" fill="none" stroke="${C.border}" stroke-width="1"/>
    <text x="${DB.x}" y="${DB.y + 54}" text-anchor="middle" class="lbl">db</text>
    <g class="lock" transform="translate(${DB.x - 9}, ${DB.y - 72})">
      <path d="M3,10 v-4 a6,6 0 0 1 12,0 v4" fill="none" stroke="${C.warm}" stroke-width="2" class="shackle"/>
      <rect x="0" y="10" width="18" height="14" rx="3" fill="${C.warm}"/>
    </g>
    <text x="${DB.x}" y="${DB.y - 82}" text-anchor="middle" class="code lockt" fill="${C.warm}">row locked</text>`;

// packets: allowed ones run the whole route, denied ones bounce off the limiter
const LOOP = 4.8;
let packets = "";
const allowed = [[0, 0, 0], [1, 1, 0.8], [2, 0, 1.6], [1, 0, 2.4], [0, 1, 3.2], [2, 1, 4.0]];
allowed.forEach(([c, s, delay]) => {
  packets += `<circle r="4" class="pkt" style="offset-path: path('${route(clients[c][1], services[s][1])}'); animation-delay: ${delay}s"/>`;
});
[[0, 1.2], [2, 3.6]].forEach(([c, delay]) => {
  packets += `<circle r="4" class="pkt bounce" style="offset-path: path('${toGateway(clients[c][1])}'); animation-delay: ${delay}s"/>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "sans-600", "mono-400")}
    .hey { font-family: ${SANS}; fill: ${C.muted}; font-size: 30px; font-weight: 600; }
    .name { font-family: ${SERIF}; font-style: italic; fill: ${C.text}; font-size: 110px; }
    .sub { font-family: ${MONO}; fill: ${C.muted}; font-size: 15px; opacity: 0; animation: fade 1s ease 2.4s forwards; }
    .swoosh { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 0.9s ease-out 1.7s forwards; }
    .wipe { transform-box: fill-box; transform-origin: 0 0; transform: scaleX(0); }
    .wipe-hey { animation: wipe 0.6s linear 0.3s forwards; }
    .wipe-name { animation: wipe 0.8s cubic-bezier(.4,0,.2,1) 0.95s forwards; }
    .caret-hey { animation: caretHey 0.6s linear 0.3s forwards, gone 0s linear 0.95s forwards; }
    .caret-name { opacity: 0; animation: blink 1.05s steps(1) 1.75s infinite; }

    .sys { opacity: 0; animation: fade 1s ease 0.6s forwards; }
    .wire { fill: none; stroke: #263241; stroke-width: 1.6; }
    .node { fill: ${C.panel}; stroke: ${C.border}; stroke-width: 1.4; }
    .lbl { font-family: ${MONO}; font-size: 12px; fill: ${C.muted}; }
    .hi { fill: ${C.sky}; font-size: 11px; }
    .code { font-family: ${MONO}; font-size: 12px; opacity: 0; }
    .pkt { fill: ${C.sky}; offset-rotate: 0deg; offset-distance: 0%; opacity: 0; filter: url(#soft); animation: travel ${LOOP}s linear infinite; }
    .bounce { animation-name: bounce; }
    .tok { fill: ${C.blue}; animation: spend 3.6s ease-in-out infinite; }
    .deny { opacity: 0; animation: denyflash ${LOOP / 2}s ease-out 1.2s infinite; }
    svg .code[fill="${RED}"] { animation: say ${LOOP / 2}s ease-out 1.2s infinite; }
    .lock, .lockt { opacity: 0; animation: lock ${LOOP}s ease 2.4s infinite; }
    .shackle { animation: shut ${LOOP}s ease 2.4s infinite; }

    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes wipe { to { transform: scaleX(1); } }
    @keyframes caretHey { to { transform: translateX(${HEY_W + 6}px); } }
    @keyframes gone { to { opacity: 0; } }
    @keyframes blink { 0% { opacity: 1; } 50% { opacity: 0; } }
    @keyframes fade { to { opacity: 1; } }
    @keyframes travel { 0% { offset-distance: 0%; opacity: 0; } 4% { opacity: 1; } 92% { opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
    @keyframes bounce { 0% { offset-distance: 0%; opacity: 0; fill: ${C.sky}; } 5% { opacity: 1; } 40% { offset-distance: 100%; fill: ${C.sky}; } 44% { offset-distance: 100%; fill: ${RED}; } 80% { opacity: 1; } 90%, 100% { offset-distance: 0%; opacity: 0; fill: ${RED}; } }
    @keyframes spend { 0%, 100% { opacity: 1; } 40%, 60% { opacity: 0.15; } }
    @keyframes denyflash { 0%, 74% { opacity: 0; } 80% { opacity: 1; } 100% { opacity: 0; } }
    @keyframes say { 0%, 72% { opacity: 0; transform: none; } 82% { opacity: 1; } 100% { opacity: 0; transform: translateY(-10px); } }
    @keyframes lock { 0%, 8% { opacity: 0; } 14%, 40% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes shut { 0%, 12% { transform: translateY(-3px); } 16%, 100% { transform: none; } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .sub, .caret-name, .sys { opacity: 1; } .swoosh { stroke-dashoffset: 0; } .wipe { transform: none; } .caret-hey, .pkt { opacity: 0; } }
  </style>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a0f16"/>
      <stop offset="1" stop-color="#0d1420"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.72" cy="0.5" r="0.45">
      <stop offset="0" stop-color="${C.blue}" stop-opacity="0.16"/>
      <stop offset="1" stop-color="${C.blue}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gwglow">
      <stop offset="0.5" stop-color="${C.blue}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${C.blue}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#1a2330"/></pattern>
    <filter id="soft" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="12"/></clipPath>
    <clipPath id="typeHey"><rect x="58" y="${50 + DY}" width="${HEY_W + 8}" height="44" class="wipe wipe-hey"/></clipPath>
    <clipPath id="typeName"><rect x="40" y="${90 + DY}" width="${NAME_W + 40}" height="120" class="wipe wipe-name"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <rect width="${W}" height="${H}" fill="url(#dots)"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <g class="sys">
      ${wires}
      ${packets}
      ${nodes}
      ${gateway}
      ${db}
    </g>
    <text x="62" y="${80 + DY}" class="hey" clip-path="url(#typeHey)">hey, i&#39;m</text>
    <text x="54" y="${182 + DY}" class="name" clip-path="url(#typeName)">hardik</text>
    <path d="M70,${204 + DY} C150,${192 + DY} 250,${190 + DY} 352,${198 + DY}" pathLength="1" class="swoosh" fill="none" stroke="${C.blue}" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="62" y="${56 + DY}" width="3" height="30" rx="1.5" fill="${C.blue}" class="caret-hey"/>
    <rect x="${54 + NAME_W + 14}" y="${104 + DY}" width="4" height="84" rx="2" fill="${C.blue}" class="caret-name"/>
    <text x="64" y="${236 + DY}" class="sub">${SUB}<tspan fill="${C.sky}">hold up</tspan></text>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="none" stroke="${C.line}"/>
</svg>
`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/header.svg", svg);
console.log(`wrote assets/header.svg (${(svg.length / 1024).toFixed(1)} kb)`);
