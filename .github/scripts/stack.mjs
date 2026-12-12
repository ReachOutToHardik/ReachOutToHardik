// draws the "what i write with" card. edit the list below, then run:
//   node .github/scripts/stack.mjs
// it rewrites assets/stack.svg, which the readme shows.

import { writeFileSync, mkdirSync } from "node:fs";

const rows = [
  ["languages", ["typescript", "javascript", "java", "python", "c", "sql"]],
  ["frontend", ["react", "next.js", "tailwind"]],
  ["backend", ["node", "express", "postgresql", "mysql", "drizzle", "firebase"]],
  ["cloud", ["aws", "google cloud"]],
  ["everyday", ["git", "postman", "figma"]],
];
const aside = "+ a terminal that's always open";

const W = 1200;
const FONT = 16;
const CHAR = FONT * 0.6; // monospace advance width
const chipH = 34, chipPadX = 14, gap = 10;
const padX = 40, top = 34, rowH = 54;
const labelW = 150;

const chipW = (t) => Math.round(t.length * CHAR + chipPadX * 2);
const H = top * 2 + (rows.length - 1) * rowH + chipH;

let body = "";
rows.forEach(([label, items], r) => {
  const cy = top + r * rowH + chipH / 2;
  body += `<text x="${padX}" y="${cy}" dy="5" class="label">${label}</text>\n`;
  let x = padX + labelW;
  for (const item of items) {
    const w = chipW(item);
    body += `  <rect x="${x}" y="${cy - chipH / 2}" width="${w}" height="${chipH}" rx="8" class="chip"/>`;
    body += `<text x="${x + w / 2}" y="${cy}" dy="5" text-anchor="middle" class="item">${item}</text>\n`;
    x += w + gap;
  }
  if (r === rows.length - 1) body += `  <text x="${x + 8}" y="${cy}" dy="5" class="aside">${aside.replace(/'/g, "&#39;")}</text>\n`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    text { font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace; font-size: ${FONT}px; }
    .label { fill: #3b82c4; }
    .item { fill: #e6edf3; }
    .aside { fill: #8b949e; font-style: italic; }
    .chip { fill: #161b22; stroke: #30363d; stroke-width: 1; }
  </style>
  <rect width="${W}" height="${H}" rx="10" fill="#0d1117" stroke="#21262d"/>
  <line x1="${padX + labelW - 22}" x2="${padX + labelW - 22}" y1="${top - 4}" y2="${H - top + 4}" stroke="#21262d"/>
  ${body}</svg>
`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/stack.svg", svg);
console.log("wrote assets/stack.svg");
