// draws the animated "what i write with" icon grid: tiles pop in one by one,
// then a slow wave runs across them.
//   node .github/scripts/stack.mjs   ->  assets/stack.svg
//
// icons are from skillicons.dev (MIT, github.com/tandpfun/skill-icons). to change the list,
// re-download .github/scripts/icons/skillicons.svg with the ids you want, e.g.
//   curl -o .github/scripts/icons/skillicons.svg "https://skillicons.dev/icons?i=ts,js,java&perline=9"

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const src = readFileSync(".github/scripts/icons/skillicons.svg", "utf8");
const [, vbW, vbH] = src.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
const PAD = 70; // room for the wave to lift tiles without clipping

let i = 0;
const tiles = src.replace(/<g transform="translate\((\d+), (\d+)\)">([\s\S]*?<\/svg>)\s*<\/g>/g, (_, x, y, inner) => {
  const col = Number(x) / 300;
  const n = i++;
  return `<g transform="translate(${x}, ${Number(y) + PAD})"><g class="t" style="animation-delay:${(n * 0.08).toFixed(2)}s, ${(2.2 + col * 0.18 + (Number(y) ? 0.35 : 0)).toFixed(2)}s">${inner}</g></g>`;
});
const body = tiles.slice(tiles.indexOf(">", tiles.indexOf("<svg")) + 1, tiles.lastIndexOf("</svg>"));

const H = vbH + PAD * 2;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${vbW / 4}" height="${H / 4}" viewBox="0 0 ${vbW} ${H}" fill="none">
  <style>
    .t { transform-box: fill-box; transform-origin: 50% 50%; opacity: 0;
         animation: pop 0.55s cubic-bezier(.3,1.6,.5,1) forwards, wave 3.6s ease-in-out infinite; }
    @keyframes pop { from { opacity: 0; transform: scale(0.4); } to { opacity: 1; transform: scale(1); } }
    @keyframes wave { 0%, 60%, 100% { translate: 0 0; } 30% { translate: 0 -46px; } }
    @media (prefers-reduced-motion: reduce) { .t { animation: none; opacity: 1; } }
  </style>
${body}
</svg>
`;

if (!i) throw new Error("no icons found in skillicons.svg");
mkdirSync("assets", { recursive: true });
writeFileSync("assets/stack.svg", svg);
console.log(`wrote assets/stack.svg (${i} icons)`);
