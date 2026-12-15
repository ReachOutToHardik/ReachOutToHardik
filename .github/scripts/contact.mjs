// draws the two "say hi" buttons: a light sweeps across them now and then,
// the arrow nudges, and the border breathes in the profile blue.
//   node .github/scripts/contact.mjs   ->  assets/say-hi-email.svg, assets/say-hi-linkedin.svg

import { writeFileSync, mkdirSync } from "node:fs";
import { fontFaces, SANS, MONO } from "./lib.mjs";

const W = 360, H = 72;

const icons = {
  email: `<rect x="27" y="27" width="26" height="19" rx="3" fill="none" stroke="#3b82c4" stroke-width="2"/>
      <path d="M28,29 L40,38 L52,29" fill="none" stroke="#3b82c4" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`,
  linkedin: `<text x="40" y="44" text-anchor="middle" class="in">in</text>`,
};

function button({ file, kind, label, value, delay }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    ${fontFaces("sans-600", "sans-700", "mono-400")}
    .label { font-family: ${MONO}; fill: #8b949e; font-size: 12px; }
    .value { font-family: ${SANS}; fill: #e6edf3; font-size: 17px; font-weight: 600; }
    .in { font-family: ${SANS}; fill: #3b82c4; font-size: 22px; font-weight: 700; }
    .glow { opacity: 0.25; animation: breathe 3.2s ease-in-out ${delay}s infinite; }
    .sweep { transform: translateX(-140px); animation: sweep 4.8s ease-in-out ${delay + 0.6}s infinite; }
    .arrow { animation: nudge 1.6s ease-in-out ${delay}s infinite; }
    .in-btn { opacity: 0; animation: rise 0.6s cubic-bezier(.2,1.4,.5,1) ${delay}s forwards; }
    @keyframes breathe { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
    @keyframes sweep { 0% { transform: translateX(-140px); } 35%, 100% { transform: translateX(${W + 140}px); } }
    @keyframes nudge { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(5px); } }
    @keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .in-btn { opacity: 1; } }
  </style>
  <defs>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#fff" stop-opacity="0.09"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="clip"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16"/></clipPath>
  </defs>
  <g class="in-btn">
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16" fill="#0d1117" stroke="#30363d"/>
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16" fill="none" stroke="#3b82c4" stroke-width="1.5" class="glow"/>
    <g clip-path="url(#clip)"><rect x="0" y="-20" width="90" height="${H + 40}" fill="url(#shine)" transform="skewX(-20)" class="sweep"/></g>
    <rect x="16" y="16" width="48" height="40" rx="11" fill="#3b82c4" fill-opacity="0.14"/>
    ${icons[kind]}
    <text x="80" y="31" class="label">${label}</text>
    <text x="80" y="53" class="value">${value}</text>
    <g class="arrow"><path d="M${W - 42},36 h16 M${W - 33},28 l8,8 l-8,8" fill="none" stroke="#3b82c4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
  </g>
</svg>
`;
  writeFileSync(`assets/${file}`, svg);
  console.log(`wrote assets/${file}`);
}

mkdirSync("assets", { recursive: true });
button({ file: "say-hi-email.svg", kind: "email", label: "mail me", value: "joshi14hardik@gmail.com", delay: 0 });
button({ file: "say-hi-linkedin.svg", kind: "linkedin", label: "connect on linkedin", value: "in/ReachOutToHardik", delay: 0.25 });
