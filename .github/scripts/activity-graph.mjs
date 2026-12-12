// draws the last 31 days of contributions as an svg line graph.
// runs in the snake workflow: node .github/scripts/activity-graph.mjs <user> <out.svg>
// uses GITHUB_TOKEN if set, otherwise reads the public contributions page. MOCK=1 draws random data.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [user, out = "dist/activity.svg"] = process.argv.slice(2);
const DAYS = 31;

async function fetchDays() {
  if (process.env.MOCK) {
    const today = new Date();
    return Array.from({ length: DAYS }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (DAYS - 1 - i));
      return { date: d.toISOString().slice(0, 10), count: Math.max(0, Math.round(Math.random() * 14 - 3)) };
    });
  }
  if (process.env.GITHUB_TOKEN) {
    try {
      return (await fromGraphql()).slice(-DAYS);
    } catch (err) {
      console.log(`graphql didn't work (${err.message}), reading the public contributions page instead`);
    }
  }
  return (await fromProfilePage()).slice(-DAYS);
}

async function fromGraphql() {
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json", "User-Agent": "activity-graph" },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json).slice(0, 300));
  return json.data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount }));
}

// the same calendar github shows on the profile, read from its html
async function fromProfilePage() {
  const res = await fetch(`https://github.com/users/${user}/contributions`, { headers: { "User-Agent": "activity-graph" } });
  if (!res.ok) throw new Error(`contributions page returned ${res.status}`);
  const html = await res.text();
  const dateById = new Map();
  for (const [td] of html.matchAll(/<td[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const id = td.match(/id="([^"]+)"/)?.[1], date = td.match(/data-date="([^"]+)"/)?.[1];
    if (id && date) dateById.set(id, date);
  }
  const days = [];
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const date = dateById.get(id);
    if (date) days.push({ date, count: Number(text.match(/^(\d[\d,]*) contribution/)?.[1].replace(/,/g, "") ?? 0) });
  }
  if (!days.length) throw new Error("couldn't find the calendar on the contributions page");
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

// monotone cubic curve through the points, so the line never dips below zero between days
function smoothPath(pts) {
  const n = pts.length;
  const dx = [], slope = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    slope[i] = (pts[i + 1].y - pts[i].y) / dx[i];
  }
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

function render(days) {
  const W = 1200, H = 380;
  const pad = { top: 78, right: 36, bottom: 52, left: 64 };
  const cw = W - pad.left - pad.right, ch = H - pad.top - pad.bottom;
  const total = days.reduce((s, d) => s + d.count, 0);
  const max = niceMax(Math.max(...days.map((d) => d.count)));
  const x = (i) => pad.left + (i / (days.length - 1)) * cw;
  const y = (v) => pad.top + ch - (v / max) * ch;
  const pts = days.map((d, i) => ({ x: x(i), y: y(d.count) }));
  const line = smoothPath(pts);
  const area = `${line} L${x(days.length - 1).toFixed(1)},${(pad.top + ch).toFixed(1)} L${pad.left},${(pad.top + ch).toFixed(1)} Z`;
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const label = (iso) => { const [, mo, da] = iso.split("-"); return `${Number(da)} ${months[Number(mo) - 1]}`; };

  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = max * f, yy = y(v).toFixed(1);
    return `<line x1="${pad.left}" x2="${W - pad.right}" y1="${yy}" y2="${yy}" stroke="#21262d" stroke-width="1"/>
    <text x="${pad.left - 14}" y="${yy}" dy="4" text-anchor="end" class="axis">${Number.isInteger(v) ? v : v.toFixed(1)}</text>`;
  }).join("\n    ");

  const xticks = days.map((d, i) => (i % 5 === 0 || i === days.length - 1)
    ? `<text x="${x(i).toFixed(1)}" y="${H - pad.bottom + 28}" text-anchor="middle" class="axis">${label(d.date)}</text>` : "").join("");

  // dots pop in left to right just behind the line as it draws; the last day gets a pulsing ring
  const dots = days.map((d, i) => `<circle cx="${pts[i].x.toFixed(1)}" cy="${pts[i].y.toFixed(1)}" r="${d.count ? 3.5 : 2.5}" fill="${d.count ? "#e6edf3" : "#30363d"}" class="dot" style="animation-delay:${(0.1 + (i / (days.length - 1)) * 2).toFixed(2)}s"><title>${d.date}: ${d.count}</title></circle>`).join("");
  const last = pts[pts.length - 1];
  const pulse = `<circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4" fill="none" stroke="#3b82c4" stroke-width="2" opacity="0">
    <animate attributeName="r" values="4;16" dur="1.8s" begin="2.2s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="1;0" dur="1.8s" begin="2.2s" repeatCount="indefinite"/>
  </circle>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    .title { fill: #3b82c4; font-size: 22px; font-weight: 600; }
    .sub { fill: #8b949e; font-size: 14px; }
    .axis { fill: #8b949e; font-size: 12px; }
    .line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 2s linear 0.2s forwards; }
    .area { opacity: 0; animation: show 1.2s ease 1.2s forwards; }
    .dot { opacity: 0; transform-box: fill-box; transform-origin: center; animation: pop 0.4s ease-out forwards; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes show { to { opacity: 1; } }
    @keyframes pop { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }
    @media (prefers-reduced-motion: reduce) { .line, .area, .dot { animation: none; opacity: 1; stroke-dashoffset: 0; } }
  </style>
  <defs>
    <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3b82c4" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#3b82c4" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" rx="8" fill="#0d1117"/>
  <text x="${pad.left}" y="40" class="title">what my last month looked like</text>
  <text x="${W - pad.right}" y="40" text-anchor="end" class="sub">${total} contributions · ${label(days[0].date)} – ${label(days[days.length - 1].date)}</text>
  <g>
    ${grid}
  </g>
  <path d="${area}" fill="url(#fill)" class="area"/>
  <path d="${line}" pathLength="1" class="line" fill="none" stroke="#3b82c4" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
  ${dots}
  ${pulse}
  ${xticks}
</svg>
`;
}

const days = await fetchDays();
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, render(days));
console.log(`wrote ${out} (${days.length} days, ${days.reduce((s, d) => s + d.count, 0)} contributions)`);
