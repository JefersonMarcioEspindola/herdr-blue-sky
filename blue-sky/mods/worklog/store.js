// Worklog: where the log lives and how a day is read, filtered and described.
//
//   ~/.config/herdr-app/worklog/<YYYY-MM-DD>.json   one day: { entries: [...] }. Written only by the
//                                                    recorder (the `status` part), never by two copies.
//   ~/.config/herdr-app/worklog/inbox/*.json        what reaches the recorder from outside: reports
//                                                    (`worklog-report`) and edits made in the panel
//                                                    (rename, move to project). It applies and deletes them.
//   ~/.config/herdr-app/worklog/summaries/<day>.json the day's summary, written by the panel.

import { appHome, readTextFile } from "herdr";
import * as fs from "fs/promises";
import { tr, lang } from "./i18n.js";

export const dir = () => `${appHome()}/worklog`;
export const inbox = () => `${dir()}/inbox`;
export const dayFile = (day) => `${dir()}/${day}.json`;
export const summaryFile = (day) => `${dir()}/summaries/${day}.json`;

// ---- dates (local time) ----

const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const today = () => dayKey(Date.now());
export const parseDay = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };
export const addDays = (key, n) => { const d = new Date(parseDay(key)); d.setDate(d.getDate() + n); return dayKey(d.getTime()); };
// Monday of the week of `key`.
export const weekStart = (key) => { const d = new Date(parseDay(key)); return addDays(key, -((d.getDay() + 6) % 7)); };
export const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

export const WEEK_LETTERS = ["M", "T", "W", "T", "F", "S", "S"]; // segunda primeiro
export const WEEK_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]; // segunda primeiro
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const dayLabel = (key) => { const d = new Date(parseDay(key)); return `${tr(WEEKDAYS[d.getDay()])}, ${lang() === "pt" ? `${d.getDate()} ${tr(MONTHS[d.getMonth()])}` : `${MONTHS[d.getMonth()]} ${d.getDate()}`}`; };
export const monthLabel = (key) => { const d = new Date(parseDay(key)); return `${lang() === "pt" && d.getMonth() === 4 ? "Maio" : tr(MONTHS_LONG[d.getMonth()])} ${d.getFullYear()}`; };

export function duration(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

// ---- reading ----

export async function readDay(day) {
  const text = await readTextFile(dayFile(day)).catch(() => null);
  if (!text) return { text: null, data: { entries: [] } };
  try {
    const data = JSON.parse(text);
    return { text, data: { ...data, entries: Array.isArray(data.entries) ? data.entries : [] } };
  } catch { return { text, data: { entries: [] } }; }
}

export async function readSummary(day) {
  const text = await readTextFile(summaryFile(day)).catch(() => null);
  try { return text ? JSON.parse(text) : null; } catch { return null; }
}

// Something for the recorder to apply (an edit from the panel). Written as its own file so two
// copies never write the same one.
export async function send(message) {
  await fs.mkdir(inbox(), { recursive: true });
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
  await fs.writeFile(`${inbox()}/${name}`, JSON.stringify(message));
}

// ---- describing an entry ----

// A terminal title that names a task: without the spinner glyph in front, and not just the program.
export function cleanTitle(title, program, address) {
  const s = String(title ?? "").replace(/^[^\p{L}\p{N}"'([/~]+/u, "").trim();
  if (!s || s.startsWith("/") || s.startsWith("~") || s === address) return null;
  const low = s.toLowerCase();
  const plain = ["claude", "claude code", "codex", "antigravity", "agy", "zsh", "bash", "node", "opencode", "pi", String(program ?? "").toLowerCase()];
  return plain.includes(low) ? null : s.slice(0, 160);
}

// What an entry is called: a rename, else the agent's report, else the task on its terminal, else where it worked.
// A terminal's own address ("t30") is not a task: the Antigravity reports it as its title.
export const isAddress = (s) => /^t[0-9a-z]{1,4}$/.test(String(s ?? ""));
export const titleOf = (e) => e.renamed || e.report?.title || (isAddress(e.terminalTitle) ? null : e.terminalTitle) || `Agent in ${projectOf(e)}`;
export const projectOf = (e) => e.movedTo || e.project || e.space || "no project";

// Its state as a word: a report's status wins once the stretch has ended.
export function stateOf(e) {
  if (e.end == null) return "working";
  return e.report?.status || e.status || "done";
}

export const STATE_WORDS = {
  working: "working…", done: "done", partial: "partial", blocked: "waiting", failed: "failed", stopped: "stopped",
};

export const KIND_WORDS = {
  feature: "feature", fix: "fix", refactor: "refactor", docs: "docs", test: "test", chore: "chore", research: "research", review: "review",
};

// ---- filters ----

export const TIMES = [
  { id: "any", label: "Any time" },
  { id: "last-hour", label: "Last hour" },
  { id: "this-hour", label: "This hour" },
  { id: "morning", label: "Morning", from: 6, to: 12 },
  { id: "afternoon", label: "Afternoon", from: 12, to: 18 },
  { id: "evening", label: "Evening", from: 18, to: 24 },
  { id: "night", label: "Night", from: 0, to: 6 },
];

// filter: { project, time, agent, kind, session, hours: [from, to] | null }
export function matches(e, f) {
  if (!f) return true;
  if (f.project && projectOf(e) !== f.project) return false;
  if (f.agent && e.agent !== f.agent) return false;
  if (f.kind && e.report?.kind !== f.kind) return false;
  if (f.session && e.terminal !== f.session) return false;
  const start = e.start, end = e.end ?? Date.now();
  const h = new Date(start).getHours();
  if (f.hours) { const [a, b] = f.hours; if (h < a || h > b) return false; }
  const t = TIMES.find((x) => x.id === f.time);
  if (!t || t.id === "any") return true;
  if (t.id === "last-hour") return end >= Date.now() - 3600000;
  if (t.id === "this-hour") { const top = new Date(); top.setMinutes(0, 0, 0); return end >= top.getTime(); }
  return h >= t.from && h < t.to;
}

export const filtered = (f) => Boolean(f && (f.project || (f.time && f.time !== "any") || f.agent || f.kind || f.session || f.hours));

// Totals for the day card: entries, projects and the time agents were working (overlaps counted once).
export function totals(entries) {
  const projects = new Set(entries.map(projectOf));
  const spans = entries.map((e) => [e.start, e.end ?? Date.now()]).sort((a, b) => a[0] - b[0]);
  let active = 0, from = null, to = null;
  for (const [a, b] of spans) {
    if (from === null || a > to) { if (from !== null) active += to - from; from = a; to = b; } else to = Math.max(to, b);
  }
  if (from !== null) active += to - from;
  return { entries: entries.length, projects: projects.size, active };
}

// A steady color per project, from the theme's ANSI colors.
const PROJECT_COLORS = ["ansi6", "ansi2", "ansi4", "ansi5", "ansi3", "ansi1", "ansi14", "ansi10", "ansi12", "ansi13", "ansi11", "ansi9"];
export function colorOf(name, t) {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  return t[PROJECT_COLORS[(h >>> 0) % PROJECT_COLORS.length]] ?? t.accent;
}
