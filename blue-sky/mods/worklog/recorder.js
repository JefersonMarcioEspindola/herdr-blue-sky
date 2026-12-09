// The recorder: turns each stretch of an agent's work into one entry of the day's log.
//
// An agent (any program that reports a status to Herdr: Claude Code, Codex, Antigravity, ...) that
// starts `working` opens an entry; when it stops (done, idle, blocked, gone) the entry closes and gets
// the commits made and the files they touched, from git. A stretch that paused only to ask the person
// something (blocked) and went back to work is the same entry.
//
// Only one copy records: the `status` part, in the status bar. Everything else only reads the files.
// Reports and edits come in through the inbox (see store.js) and are applied here.

import { agents, panes, terminals, exec, readTextFile, writeTextFile, watchFolder, shared } from "herdr";
import * as fs from "fs/promises";
import * as store from "./store.js";

// The task as the agent shows it; the Antigravity sets none, so its conversation's title (factory-sidebar's agy-titles.py).
const taskTitle = (a) => store.cleanTitle(a.title, a.program?.name, a.address) ?? shared("agy.titles")?.[a.address] ?? null;

const RESUME = 15 * 60000; // a blocked stretch that goes back to work within this is the same entry
const JOIN = 30 * 60000;   // a report joins a stretch of the same folder that ended this recently
const SEEN = 60000;        // how often a working entry's "last seen" is saved

const base = (p) => String(p ?? "").replace(/\/+$/, "").split("/").pop() || "~";
const local = (address) => !String(address).includes("/");

export class Recorder {
  constructor() {
    this.days = new Map();   // day -> { text, data }
    this.open = new Map();   // terminal -> { day, id }
    this.dirty = new Set();  // days to write
    this.removed = new Set(); // ids dropped, so a merge never brings them back
    this.saving = false;
    this.seenAt = 0;
    this.ready = false;
  }

  async start(cx) {
    await fs.mkdir(store.inbox(), { recursive: true }).catch(() => {});
    await fs.mkdir(`${store.dir()}/summaries`, { recursive: true }).catch(() => {});
    const t = store.today();
    for (const day of [store.addDays(t, -1), t]) this.days.set(day, await store.readDay(day));
    // Entries left open by the last run: still working now, they go on; else they ended when last seen.
    const live = new Map(agents().map((a) => [a.address, a]));
    for (const [day, d] of this.days) for (const e of d.data.entries) {
      if (e.end != null) continue;
      const a = live.get(e.terminal);
      if (a && a.status === "working") this.open.set(e.terminal, { day, id: e.id });
      else { e.end = e.seen ?? e.start; e.status = "stopped"; this.dirty.add(day); }
    }
    this.ready = true;
    await this.ingest();
    this.sync(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        const watch = watchFolder(store.inbox());
        await watch.catch(() => null);
        await this.ingest();
        await this.flush(cx);
      }
    });
  }

  entry(ref) {
    return this.days.get(ref.day)?.data.entries.find((e) => e.id === ref.id) ?? null;
  }

  async loadDay(day) {
    if (!this.days.has(day)) this.days.set(day, await store.readDay(day));
    return this.days.get(day);
  }

  // Compares Herdr's agents with the open entries. Cheap: called every couple of seconds.
  sync(cx) {
    if (!this.ready) return;
    const now = Date.now();
    const list = agents();
    const seen = new Set();
    for (const a of list) {
      seen.add(a.address);
      const ref = this.open.get(a.address);
      if (a.status === "working") {
        if (ref) { if (this.refresh(this.entry(ref), a)) this.dirty.add(ref.day); continue; }
        this.begin(a, now, cx);
      } else if (ref) {
        this.finish(ref, a.status === "blocked" ? "blocked" : "done", a.since ?? now, cx);
      }
    }
    for (const [address, ref] of [...this.open]) if (!seen.has(address)) this.finish(ref, "stopped", now, cx);
    // Entradas do Antigravity gravadas com o endereço do terminal ("t30") ganham o título da conversa.
    if (now - (this.healAt ?? 0) > 15000) {
      this.healAt = now;
      const titles = shared("agy.titles") ?? {};
      for (const [day, d] of this.days) {
        for (const e of d.data.entries) {
          if (store.isAddress(e.terminalTitle) && titles[e.terminal]) { e.terminalTitle = titles[e.terminal]; this.dirty.add(day); }
        }
      }
    }
    if (this.open.size && now - this.seenAt > SEEN) {
      this.seenAt = now;
      for (const ref of this.open.values()) { const e = this.entry(ref); if (e) { e.seen = now; this.dirty.add(ref.day); } }
    }
    if (this.dirty.size) cx.spawn(async (cx) => this.flush(cx));
  }

  where(a) {
    const pane = panes().find((p) => p.pane === a.pane);
    const term = terminals().find((t) => t.address === a.address);
    return { cwd: pane?.cwd ?? term?.cwd ?? null, branch: pane?.branch ?? null };
  }

  // The task's name as the agent shows it on its terminal. True when it changed.
  refresh(e, a) {
    if (!e) return false;
    const title = taskTitle(a);
    let changed = false;
    if (title && title !== e.terminalTitle) { e.terminalTitle = title; changed = true; }
    if (a.tab_name && a.tab_name !== e.tab) { e.tab = a.tab_name; changed = true; }
    return changed;
  }

  begin(a, now, cx) {
    const day = store.today();
    const d = this.days.get(day) ?? { text: null, data: { entries: [] } };
    this.days.set(day, d);
    // A stretch that stopped to ask something and came back: the same entry.
    for (const [k, dd] of this.days) {
      const back = [...dd.data.entries].reverse().find((e) => e.terminal === a.address && e.status === "blocked" && e.end != null && now - e.end < RESUME);
      if (back) {
        back.end = null; back.status = "working";
        this.open.set(a.address, { day: k, id: back.id });
        this.dirty.add(k);
        return;
      }
    }
    const { cwd, branch } = this.where(a);
    const start = a.since && a.since <= now ? a.since : now;
    const e = {
      id: `${a.address.replace("/", "_")}-${start}`,
      source: "captured",
      terminal: a.address,
      app: a.app,
      agent: a.program?.name ?? a.app ?? "agente",
      icon: a.program?.icon ?? null,
      tint: Boolean(a.program?.tint),
      space: a.space_name,
      tab: a.tab_name,
      cwd,
      project: a.space_name || base(cwd),
      branch,
      start,
      end: null,
      status: "working",
      terminalTitle: taskTitle(a),
    };
    d.data.entries.push(e);
    this.open.set(a.address, { day, id: e.id });
    this.dirty.add(day);
    if (cwd && local(a.address)) cx.spawn(async (cx) => { await this.locate(e, cwd); this.dirty.add(day); await this.flush(cx); });
  }

  finish(ref, status, at, cx) {
    this.open.delete([...this.open].find(([, r]) => r === ref)?.[0]);
    const e = this.entry(ref);
    if (!e) return;
    e.end = Math.max(at, e.start);
    e.status = status;
    delete e.seen;
    this.dirty.add(ref.day);
    // A flicker (a program redrawing, an agent starting up) is not work.
    if (e.end - e.start < 3000 && !e.report) {
      const list = this.days.get(ref.day).data.entries;
      list.splice(list.indexOf(e), 1);
      this.removed.add(e.id);
      return;
    }
    if (e.repo) cx.spawn(async (cx) => { await this.collect(e); this.dirty.add(ref.day); await this.flush(cx); });
  }

  // The repo of the folder: names the project after it, with its branch.
  async locate(e, cwd) {
    const top = await exec("git", ["-C", cwd, "rev-parse", "--show-toplevel"], { timeout: 8000 }).catch(() => null);
    const root = top?.code === 0 ? top.stdout.trim() : "";
    if (!root) return;
    e.repo = root;
    e.project = base(root);
    const br = await exec("git", ["-C", root, "branch", "--show-current"], { timeout: 8000 }).catch(() => null);
    if (br?.code === 0 && br.stdout.trim()) e.branch = br.stdout.trim();
  }

  // Commits made during the stretch, the files they touched, and what is left uncommitted.
  async collect(e) {
    const since = `@${Math.floor((e.start - 60000) / 1000)}`, until = `@${Math.ceil((e.end + 60000) / 1000)}`;
    const log = await exec("git", ["-C", e.repo, "log", "--all", `--since=${since}`, `--until=${until}`, "--format=%x1e%h%x1f%s", "--name-only"], { timeout: 15000 }).catch(() => null);
    const commits = [], files = new Set();
    for (const chunk of (log?.code === 0 ? log.stdout : "").split("\x1e").slice(1)) {
      const [head, ...rest] = chunk.split("\n");
      const [hash, subject] = head.split("\x1f");
      if (hash) commits.push({ hash, subject: subject ?? "" });
      for (const f of rest) if (f.trim()) files.add(f.trim());
    }
    e.commits = commits.slice(0, 40);
    e.files = [...files].slice(0, 80);
    const st = await exec("git", ["-C", e.repo, "status", "--porcelain"], { timeout: 15000 }).catch(() => null);
    e.uncommitted = (st?.code === 0 ? st.stdout : "").split("\n").filter(Boolean).map((l) => l.slice(3)).slice(0, 40);
  }

  // Reports and edits from the inbox, applied and deleted.
  async ingest() {
    let names = [];
    try { names = (await fs.readdir(store.inbox())).filter((n) => n.endsWith(".json")).sort(); } catch { return; }
    for (const name of names) {
      const path = `${store.inbox()}/${name}`;
      let msg = null;
      try { msg = JSON.parse(await readTextFile(path)); } catch { msg = null; }
      if (msg) await this.apply(msg).catch((err) => console.log(`worklog: ${name}: ${err}`));
      await fs.unlink(path).catch(() => {});
    }
  }

  async apply(msg) {
    if (msg.type === "rename" || msg.type === "move") {
      const d = await this.loadDay(msg.day);
      const e = d.data.entries.find((x) => x.id === msg.id);
      if (!e) return;
      if (msg.type === "rename") e.renamed = String(msg.title ?? "").trim() || undefined;
      else e.movedTo = String(msg.project ?? "").trim() || undefined;
      this.dirty.add(msg.day);
      return;
    }
    if (msg.type !== "report" && !msg.title) return;
    const at = Number(msg.at) || Date.now();
    const report = {
      title: String(msg.title ?? "").slice(0, 200),
      body: msg.body ? String(msg.body).slice(0, 8000) : "",
      kind: msg.kind ?? null,
      status: ["done", "partial", "blocked", "failed"].includes(msg.status) ? msg.status : "done",
      next: Array.isArray(msg.next) ? msg.next.map(String).slice(0, 20) : [],
      labels: Array.isArray(msg.labels) ? msg.labels.map(String).slice(0, 12) : [],
      links: Array.isArray(msg.links) ? msg.links.map(String).slice(0, 12) : [],
      at,
    };
    const day = store.dayKey(at);
    const days = [store.addDays(day, -1), day];
    for (const k of days) await this.loadDay(k);
    // The stretch it belongs to: the same terminal, else the same folder (or repo), most recent first.
    const cwd = msg.cwd ? String(msg.cwd).replace(/\/+$/, "") : null;
    const inside = (e) => cwd && ((e.repo && (cwd === e.repo || cwd.startsWith(`${e.repo}/`))) || (e.cwd && cwd === e.cwd.replace(/\/+$/, "")));
    const fits = (e) => e.start <= at + 60000 && (e.end == null || at - e.end < JOIN) && !(e.report && e.end != null && e.report.at < e.end);
    let found = null;
    for (const k of days.reverse()) {
      const list = [...this.days.get(k).data.entries].reverse();
      found = list.find((e) => msg.terminal && e.terminal === msg.terminal && fits(e)) ?? list.find((e) => inside(e) && fits(e));
      if (found) { found.report = report; this.dirty.add(k); return; }
    }
    // No stretch: a reported entry of its own.
    const d = this.days.get(day);
    d.data.entries.push({
      id: `r-${at}-${Math.random().toString(36).slice(2, 6)}`,
      source: "reported",
      terminal: msg.terminal ?? null,
      agent: msg.agent ?? "agente",
      app: null,
      cwd,
      project: cwd ? base(cwd) : "sem projeto",
      branch: null,
      start: at,
      end: at,
      status: report.status,
      report,
    });
    if (cwd) { const e = d.data.entries[d.data.entries.length - 1]; await this.locate(e, cwd).catch(() => {}); }
    this.dirty.add(day);
  }

  // Writes the changed days. One writer, so a stale file only means it was edited by hand: re-read and merge.
  async flush(_cx) {
    if (this.saving || !this.dirty.size) return;
    this.saving = true;
    try {
      for (const day of [...this.dirty]) {
        this.dirty.delete(day);
        const d = this.days.get(day);
        if (!d) continue;
        d.data.entries.sort((a, b) => a.start - b.start);
        const text = JSON.stringify({ version: 1, day, entries: d.data.entries }, null, 1);
        try { await writeTextFile(store.dayFile(day), text, d.text); d.text = text; } catch {
          const fresh = await store.readDay(day);
          const ids = new Set(d.data.entries.map((e) => e.id));
          d.data.entries.push(...fresh.data.entries.filter((e) => !ids.has(e.id) && !this.removed.has(e.id)));
          d.text = fresh.text;
          this.dirty.add(day);
        }
      }
    } finally { this.saving = false; }
    // Old days stay out of memory.
    const keep = new Set([store.today(), store.addDays(store.today(), -1)]);
    for (const day of [...this.days.keys()]) if (!keep.has(day) && ![...this.open.values()].some((r) => r.day === day)) this.days.delete(day);
  }
}
