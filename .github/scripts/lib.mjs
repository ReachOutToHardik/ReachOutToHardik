// shared bits for the drawing scripts: colours, embedded fonts, contribution data.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const C = {
  bg: "#0d1117", panel: "#0f151d", line: "#21262d", border: "#30363d",
  text: "#e6edf3", soft: "#c9d1d9", muted: "#8b949e",
  blue: "#3b82c4", sky: "#79b8ff", warm: "#ffc86b", kite: "#f2994a", green: "#3fb950",
};

// images on github can't load web fonts, so each svg carries its own copy (basic latin only).
// ask only for the faces an image uses: fontFaces("serif-italic", "sans-600", "mono-400")
const FACES = {
  "serif-italic": ["Instrument Serif", "italic", 400, "instrument-serif-400-italic"],
  "serif-400": ["Instrument Serif", "normal", 400, "instrument-serif-400-normal"],
  "sans-400": ["Inter", "normal", 400, "inter-400-normal"],
  "sans-600": ["Inter", "normal", 600, "inter-600-normal"],
  "sans-700": ["Inter", "normal", 700, "inter-700-normal"],
  "mono-400": ["JetBrains Mono", "normal", 400, "jetbrains-mono-400-normal"],
  "mono-500": ["JetBrains Mono", "normal", 500, "jetbrains-mono-500-normal"],
};
export function fontFaces(...names) {
  return names.map((n) => {
    const [family, style, weight, file] = FACES[n];
    const data = readFileSync(fileURLToPath(new URL(`fonts/${file}.woff2`, import.meta.url))).toString("base64");
    return `@font-face { font-family: "${family}"; font-style: ${style}; font-weight: ${weight}; src: url(data:font/woff2;base64,${data}) format("woff2"); }`;
  }).join("\n    ");
}
export const SERIF = `"Instrument Serif", Georgia, serif`;
export const SANS = `Inter, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif`;
export const MONO = `"JetBrains Mono", ui-monospace, Consolas, monospace`;
export const MONO_ADVANCE = 0.6; // jetbrains mono glyph width, in em

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
export const fmt = (n) => n.toLocaleString("en-US");
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const dayLabel = (iso) => { const [, m, d] = iso.split("-"); return `${Number(d)} ${MONTHS[Number(m) - 1]}`; };

const UA = { "User-Agent": "profile-drawings" };

// every contribution day since the account was made, oldest first: [{ date, count }]
export async function fetchAllDays(user) {
  const created = await fetch(`https://api.github.com/users/${user}`, { headers: authHeaders() }).then((r) => r.json()).then((u) => u.created_at);
  const firstYear = created ? Number(created.slice(0, 4)) : new Date().getUTCFullYear() - 1;
  const days = new Map();
  for (let y = firstYear; y <= new Date().getUTCFullYear(); y++) {
    for (const d of await fetchYear(user, y)) days.set(d.date, d.count);
  }
  const today = new Date().toISOString().slice(0, 10);
  return [...days].map(([date, count]) => ({ date, count })).filter((d) => d.date <= today).sort((a, b) => a.date.localeCompare(b.date));
}

// the same calendar github shows on the profile, read from its html
async function fetchYear(user, year) {
  const res = await fetch(`https://github.com/users/${user}/contributions?from=${year}-01-01&to=${year}-12-31`, { headers: UA });
  if (!res.ok) throw new Error(`contributions page returned ${res.status}`);
  const html = await res.text();
  const dateById = new Map();
  for (const [td] of html.matchAll(/<td[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const id = td.match(/id="([^"]+)"/)?.[1], date = td.match(/data-date="([^"]+)"/)?.[1];
    if (id && date) dateById.set(id, date);
  }
  const out = [];
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const date = dateById.get(id);
    if (date) out.push({ date, count: Number(text.match(/^(\d[\d,]*) contribution/)?.[1].replace(/,/g, "") ?? 0) });
  }
  if (!out.length) throw new Error(`couldn't find the calendar for ${year}`);
  return out;
}

export function streaks(days) {
  let best = 0, run = 0;
  for (const d of days) { run = d.count ? run + 1 : 0; best = Math.max(best, run); }
  // today not done yet doesn't break the streak
  let i = days.length - 1;
  if (i >= 0 && !days[i].count) i--;
  let current = 0;
  while (i >= 0 && days[i].count) { current++; i--; }
  return { current, best };
}

function authHeaders() {
  return process.env.GITHUB_TOKEN ? { ...UA, Authorization: `bearer ${process.env.GITHUB_TOKEN}` } : UA;
}

// bytes of code per language across the user's own (non-fork) public repos
export async function fetchLanguages(user) {
  const repos = await fetch(`https://api.github.com/users/${user}/repos?per_page=100&type=owner`, { headers: authHeaders() }).then((r) => r.json());
  if (!Array.isArray(repos)) throw new Error(`repo list failed: ${JSON.stringify(repos).slice(0, 200)}`);
  const totals = {};
  for (const repo of repos.filter((r) => !r.fork)) {
    const langs = await fetch(repo.languages_url, { headers: authHeaders() }).then((r) => r.json());
    for (const [lang, bytes] of Object.entries(langs)) if (typeof bytes === "number") totals[lang] = (totals[lang] ?? 0) + bytes;
  }
  return Object.entries(totals).sort((a, b) => b[1] - a[1]);
}

export const LANG_COLORS = {
  JavaScript: "#f1e05a", TypeScript: "#3178c6", Java: "#b07219", Python: "#3572A5", C: "#555555",
  HTML: "#e34c26", CSS: "#663399", PHP: "#4F5D95", Shell: "#89e051", "C++": "#f34b7d", Dart: "#00B4AB",
  Kotlin: "#A97BFF", Go: "#00ADD8", Rust: "#dea584", SCSS: "#c6538c", Vue: "#41b883", "Jupyter Notebook": "#DA5B0B",
};

// width of a string in px for one of the embedded faces, from the fonts' own metrics
const METRICS = JSON.parse(readFileSync(fileURLToPath(new URL("fonts/metrics.json", import.meta.url)), "utf8"));
const FACE_FILE = { "serif-italic": "instrument-serif-400-italic", "serif-400": "instrument-serif-400-normal", "sans-400": "inter-400-normal", "sans-600": "inter-600-normal", "sans-700": "inter-700-normal", "mono-400": "jetbrains-mono-400-normal", "mono-500": "jetbrains-mono-500-normal" };
export function textWidth(text, face, size) {
  const m = METRICS[FACE_FILE[face]];
  return [...text].reduce((s, ch) => s + (m[ch] ?? 600), 0) * size / 1000;
}

// split text into lines no wider than maxWidth
export function wrap(text, face, size, maxWidth) {
  const lines = [];
  let cur = "";
  for (const word of text.split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && textWidth(next, face, size) > maxWidth) { lines.push(cur); cur = word; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}
