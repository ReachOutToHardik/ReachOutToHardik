// draws the static pieces of the readme: section headings, the four project cards
// (each with a small looping drawing of what the project does) and the "lately" strip.
//   node .github/scripts/cards.mjs   ->  assets/heading-*.svg, assets/project-*.svg, assets/lately.svg

import { writeFileSync, mkdirSync } from "node:fs";
import { C, fontFaces, SERIF, SANS, MONO, esc, textWidth, wrap } from "./lib.mjs";

mkdirSync("assets", { recursive: true });
const save = (file, svg) => { writeFileSync(`assets/${file}`, svg); console.log(`wrote assets/${file} (${(svg.length / 1024).toFixed(1)} kb)`); };
const REDUCED = `@media (prefers-reduced-motion: reduce) { * { animation: none !important; } .hide { opacity: 1 !important; } .draw { stroke-dashoffset: 0 !important; } }`;

// ---------- section headings ----------

const headings = [
  ["building", "01", "now building"],
  ["made", "02", "things i've made"],
  ["stack", "03", "what i write with"],
  ["lately", "04", "lately"],
  ["hi", "05", "say hi"],
];
for (const [file, num, title] of headings) {
  const W = 1200, H = 72;
  const tx = 46, lineX = tx + textWidth(title, "serif-italic", 40) + 22;
  save(`heading-${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "mono-400")}
    .num { font-family: ${MONO}; font-size: 14px; fill: ${C.sky}; }
    .title { font-family: ${SERIF}; font-style: italic; font-size: 40px; fill: ${C.text}; }
    .hide { opacity: 0; }
    .rise { animation: rise 0.7s cubic-bezier(.2,.8,.2,1) forwards; }
    .draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 1.4s cubic-bezier(.6,0,.2,1) 0.35s forwards; }
    .tip { animation: show 0.3s ease 1.6s forwards, blink 2.4s ease-in-out 1.9s infinite; }
    @keyframes rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes show { to { opacity: 1; } }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
    @media (prefers-color-scheme: light) { .title { fill: #1f2328; } .num { fill: #0969da; } line { stroke: #d0d7de; } }
    ${REDUCED}
  </style>
  <g class="hide rise">
    <text x="4" y="46" class="num">${num}</text>
    <text x="${tx}" y="50" class="title">${esc(title)}</text>
  </g>
  <line x1="${lineX.toFixed(1)}" x2="${W - 10}" y1="40" y2="40" stroke="${C.line}" stroke-width="1.5" pathLength="1" class="draw"/>
  <circle cx="${W - 10}" cy="40" r="3.5" fill="${C.blue}" class="hide tip"/>
</svg>
`);
}

// ---------- project cards ----------

// each drawing lives in a 150 x 130 box at (410, 36) and loops every 6 seconds
const LOOP = 6;
const drawings = {
  // a json blob unfolding into a tree
  tree() {
    const nodes = [[485, 52, 0], [438, 100, 1], [485, 100, 1], [532, 100, 1], [418, 148, 2], [458, 148, 2], [532, 148, 2]];
    const edges = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [3, 6]];
    let s = edges.map(([a, b], i) => `<line x1="${nodes[a][0]}" y1="${nodes[a][1]}" x2="${nodes[b][0]}" y2="${nodes[b][1]}" stroke="${C.blue}" stroke-width="1.6" pathLength="1" class="edge" style="animation-delay:${(0.3 + nodes[b][2] * 0.5 + i * 0.05).toFixed(2)}s"/>`).join("");
    s += nodes.map(([x, y, depth], i) => `<g class="node" style="animation-delay:${(depth * 0.5 + (depth ? 0.35 : 0) + i * 0.04).toFixed(2)}s"><rect x="${x - 13}" y="${y - 9}" width="26" height="18" rx="5" fill="${depth ? C.panel : C.blue}" stroke="${C.blue}" stroke-width="1.4"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="glyph" fill="${depth ? C.sky : C.bg}">${depth === 2 ? '""' : "{}"}</text></g>`).join("");
    return {
      svg: s,
      css: `.edge { stroke-dasharray: 1; stroke-dashoffset: 1; animation: edge ${LOOP}s ease-out infinite; }
    .node { opacity: 0; transform-box: fill-box; transform-origin: center; animation: node ${LOOP}s ease-out infinite; }
    .glyph { font-family: ${MONO}; font-size: 10px; }
    @keyframes edge { 0% { stroke-dashoffset: 1; opacity: 1; } 8% { stroke-dashoffset: 0; } 82% { stroke-dashoffset: 0; opacity: 1; } 92%, 100% { stroke-dashoffset: 0; opacity: 0; } }
    @keyframes node { 0% { opacity: 0; transform: scale(0.3); } 6% { opacity: 1; transform: scale(1.12); } 9% { transform: scale(1); } 82% { opacity: 1; } 92%, 100% { opacity: 0; } }`,
    };
  },
  // tokens dripping into a bucket, one at a time, then a request takes one out
  bucket() {
    let s = `<path d="M430,82 L540,82 L526,160 Q525,166 519,166 L451,166 Q445,166 444,160 Z" fill="${C.panel}" stroke="${C.blue}" stroke-width="1.6"/>
      <line x1="424" y1="82" x2="546" y2="82" stroke="${C.blue}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M478,30 h14 v10 h-14 z" fill="${C.border}"/><text x="500" y="39" class="tiny">+1 / tick</text>`;
    const spots = [[466, 154], [485, 154], [504, 154], [475, 138], [494, 138]];
    spots.forEach(([x, y], i) => {
      s += `<g class="drop" style="animation-delay:${(i * 0.9).toFixed(1)}s; --y:${y - 48}px"><circle cx="${x}" cy="48" r="7.5" fill="${C.warm}"/><circle cx="${x}" cy="48" r="4" fill="none" stroke="#b7862f" stroke-width="1.2"/></g>`;
    });
    s += `<g class="take"><text x="548" y="132" class="tiny" fill="${C.sky}">req</text><path d="M545,140 l14,0 m-5,-5 l5,5 l-5,5" stroke="${C.sky}" stroke-width="1.5" fill="none" stroke-linecap="round"/></g>`;
    return {
      svg: s,
      css: `.drop { opacity: 0; animation: drop ${LOOP}s cubic-bezier(.5,0,.75,0) infinite; }
    .tiny { font-family: ${MONO}; font-size: 10px; fill: ${C.muted}; }
    .take { opacity: 0; animation: take ${LOOP}s ease infinite; }
    @keyframes drop { 0% { opacity: 0; transform: translateY(0); } 3% { opacity: 1; } 10% { transform: translateY(var(--y)); } 12% { transform: translateY(calc(var(--y) - 4px)); } 14%, 80% { opacity: 1; transform: translateY(var(--y)); } 90%, 100% { opacity: 0; transform: translateY(var(--y)); } }
    @keyframes take { 0%, 70% { opacity: 0; transform: translateX(-10px); } 76%, 86% { opacity: 1; transform: none; } 94%, 100% { opacity: 0; transform: translateX(10px); } }`,
    };
  },
  // a syllabus page filling with lines, then a qr code stamped into the corner
  page() {
    let s = `<rect x="430" y="34" width="104" height="134" rx="6" fill="#121a24" stroke="${C.border}" stroke-width="1.4"/>
      <rect x="442" y="46" width="52" height="7" rx="3.5" fill="${C.sky}" opacity="0.8"/>`;
    [70, 82, 94, 106, 118].forEach((y, i) => {
      s += `<rect x="442" y="${y}" width="${[78, 66, 74, 50, 60][i]}" height="5" rx="2.5" fill="${C.muted}" opacity="0.5" class="ln" style="animation-delay:${(0.2 + i * 0.25).toFixed(2)}s"/>`;
    });
    const qr = ["11101", "10101", "11011", "00110", "11101"];
    let q = `<rect x="496" y="130" width="30" height="30" rx="3" fill="${C.text}"/>`;
    qr.forEach((row, r) => [...row].forEach((b, c) => { if (b === "1") q += `<rect x="${499 + c * 5}" y="${133 + r * 5}" width="4.4" height="4.4" fill="${C.bg}"/>`; }));
    s += `<g class="qr">${q}</g><rect x="490" y="124" width="42" height="42" rx="6" fill="none" stroke="${C.blue}" stroke-width="2" class="flash"/>`;
    return {
      svg: s,
      css: `.ln { transform-box: fill-box; transform-origin: 0 50%; transform: scaleX(0); animation: ln ${LOOP}s ease-out infinite; }
    .qr { opacity: 0; transform-box: fill-box; transform-origin: center; animation: qr ${LOOP}s cubic-bezier(.2,1.6,.4,1) 1.6s infinite; }
    .flash { opacity: 0; transform-box: fill-box; transform-origin: center; animation: flash ${LOOP}s ease-out 1.6s infinite; }
    @keyframes ln { 0% { transform: scaleX(0); opacity: 1; } 6% { transform: scaleX(1); } 82% { transform: scaleX(1); opacity: 1; } 92%, 100% { transform: scaleX(1); opacity: 0; } }
    @keyframes qr { 0% { opacity: 0; transform: scale(2.2) rotate(-12deg); } 6% { opacity: 1; transform: scale(1) rotate(0); } 56% { opacity: 1; } 66%, 100% { opacity: 0; } }
    @keyframes flash { 0%, 4% { opacity: 0; transform: scale(1); } 6% { opacity: 1; } 16%, 100% { opacity: 0; transform: scale(1.5); } }`,
    };
  },
  // a sheet ticking off present / absent, row by row
  sheet() {
    let s = `<rect x="416" y="40" width="140" height="122" rx="6" fill="#121a24" stroke="${C.border}" stroke-width="1.4"/>
      <rect x="416" y="40" width="140" height="20" rx="6" fill="#16202c"/>`;
    for (let c = 0; c < 6; c++) s += `<rect x="${438 + c * 19}" y="47" width="10" height="5" rx="2.5" fill="${C.muted}" opacity="0.6"/>`;
    const absent = new Set(["1-3", "3-1", "2-5", "4-4"]);
    for (let r = 0; r < 5; r++) {
      s += `<rect x="424" y="${70 + r * 18}" width="8" height="8" rx="4" fill="${C.border}"/>`;
      for (let c = 0; c < 6; c++) {
        const off = absent.has(`${r}-${c}`);
        s += `<rect x="${438 + c * 19}" y="${68 + r * 18}" width="12" height="12" rx="3" fill="${off ? "#3d444d" : C.blue}" class="cell" style="animation-delay:${(0.2 + r * 0.42 + c * 0.07).toFixed(2)}s"/>`;
      }
    }
    s += `<text x="486" y="178" text-anchor="middle" class="tiny" fill="${C.green}">● synced</text>`;
    return {
      svg: s,
      css: `.cell { opacity: 0; transform-box: fill-box; transform-origin: center; animation: cell ${LOOP}s ease-out infinite; }
    .tiny { font-family: ${MONO}; font-size: 10px; opacity: 0; animation: sync ${LOOP}s ease infinite; }
    @keyframes cell { 0% { opacity: 0; transform: scale(0.2); } 4% { opacity: 1; transform: scale(1.15); } 6% { transform: scale(1); } 80% { opacity: 1; } 90%, 100% { opacity: 0; } }
    @keyframes sync { 0%, 42% { opacity: 0; } 48%, 80% { opacity: 1; } 90%, 100% { opacity: 0; } }`,
    };
  },
};

const projects = [
  { file: "json-vision", num: "01", title: "json-vision", tech: "typescript", draw: "tree",
    desc: "paste json and see it as a tree or a graph instead of a wall of brackets.", foot: "view repo" },
  { file: "token-bucket", num: "02", title: "token bucket", tech: "java · rate limiter", draw: "bucket",
    desc: "refills on read, so no background thread. built it to actually get locking.", foot: "view repo" },
  { file: "prefaceme", num: "03", title: "prefaceme", tech: "node · python", draw: "page",
    desc: "summarises a syllabus unit by unit and stamps a qr code back into the pdf.", foot: "presented at ic-ai-4i-2025" },
  { file: "attendance", num: "04", title: "attendance", tech: "node · express · sheets", draw: "sheet",
    desc: "ran my college's attendance across classes and sections for three months, no downtime.", foot: "view repo" },
];

projects.forEach((p, idx) => {
  const W = 580, H = 210;
  const d = drawings[p.draw]();
  const lines = wrap(p.desc, "sans-400", 15, 345);
  if (lines.length > 2) throw new Error(`description for ${p.title} needs 3 lines, shorten it`);
  const desc = lines.map((l, i) => `<text x="32" y="${128 + i * 22}" class="desc">${esc(l)}</text>`).join("");
  const footW = textWidth(p.foot, "mono-400", 12);
  save(`project-${p.file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("serif-italic", "sans-400", "mono-400")}
    .meta { font-family: ${MONO}; font-size: 12px; fill: ${C.muted}; }
    .title { font-family: ${SERIF}; font-style: italic; font-size: 42px; fill: ${C.text}; }
    .desc { font-family: ${SANS}; font-size: 15px; fill: ${C.soft}; }
    .foot { font-family: ${MONO}; font-size: 12px; fill: ${C.sky}; }
    .card { opacity: 0; animation: rise 0.7s cubic-bezier(.2,.8,.2,1) ${(idx * 0.12).toFixed(2)}s forwards; }
    .nudge { animation: nudge 1.8s ease-in-out infinite; }
    @keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
    @keyframes nudge { 0%, 100% { transform: none; } 50% { transform: translate(2px, -2px); } }
    ${d.css}
    ${REDUCED} .card { opacity: 1; }
  </style>
  <g class="card">
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>
    <text x="32" y="44" class="meta">${esc(p.tech)}</text>
    <text x="30" y="94" class="title">${esc(p.title)}</text>
    ${desc}
    <text x="32" y="${H - 26}" class="foot">${esc(p.foot)}</text>
    <g class="nudge"><path d="M${(40 + footW).toFixed(1)},${H - 30} l7,-7 m-6,0 h6 v6" fill="none" stroke="${C.sky}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g>
    ${d.svg}
  </g>
</svg>
`);
});

// ---------- lately ----------

{
  const items = ["learning system design properly", "one dsa problem a day", "graduating 2027"];
  const size = 14, gap = 14, padX = 18;
  let x = 2, out = "";
  items.forEach((t, i) => {
    const w = textWidth(t, "mono-400", size) + padX * 2 + 18;
    out += `<g class="hide pill" style="animation-delay:${(i * 0.15).toFixed(2)}s">
    <rect x="${x}" y="8" width="${w.toFixed(1)}" height="40" rx="20" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>
    <circle cx="${x + padX + 4}" cy="28" r="4" fill="${[C.blue, C.warm, C.green][i]}" class="dot" style="animation-delay:${(i * 0.6).toFixed(1)}s"/>
    <text x="${(x + padX + 18).toFixed(1)}" y="33" class="t">${esc(t)}</text>
  </g>`;
    x += w + gap;
  });
  const W = Math.ceil(x - gap + 2);
  save("lately.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="56" viewBox="0 0 ${W} 56">
  <style>
    ${fontFaces("mono-400")}
    .t { font-family: ${MONO}; font-size: ${size}px; fill: ${C.soft}; }
    .hide { opacity: 0; }
    .pill { animation: rise 0.6s cubic-bezier(.2,.8,.2,1) forwards; }
    .dot { transform-box: fill-box; transform-origin: center; animation: beat 1.8s ease-in-out infinite; }
    @keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    @keyframes beat { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.6); opacity: 0.5; } }
    @media (prefers-color-scheme: light) { .t { fill: #1f2328; } .pill rect { fill: #ffffff; stroke: #d0d7de; } }
    ${REDUCED}
  </style>
  ${out}
</svg>
`);
}
