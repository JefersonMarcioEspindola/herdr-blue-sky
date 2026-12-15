// Derivado do mod `changes` do Herdr (Apache-2.0, veja NOTICE). Mudanças: três modos de ver o diff
// (o que ainda não foi commitado, a branch inteira contra a base, o último commit), cabeçalho do arquivo
// com navegação entre arquivos (‹ ›, ou as setas), o diff de um commit escolhido no grafo da aba Branch,
// arquivos agrupados por pasta, diff com quebra de linha e interface em inglês.
import { View, div, list } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, Scrollbar } from "gpui-base";
import { tr } from "./i18n.js";
import { spaces, panes, focused, exec, readTextFile, watchFolder, theme, settings, window, shared } from "herdr";

// The panels share data in one VM, but their host tasks belong to separate copies.
const scans = globalThis[Symbol.for("herdr.repoStatus.v2")] ??= new Map();

async function repoStatus(root, on, { after, visiting, urgent, allowInactive }, cx, current) {
  const repo = JSON.stringify([on, root]), now = Date.now();
  for (const [key, scan] of scans) {
    if (scan.pollAt <= now || (!scan.pollAt && scan.task.is_done())) scans.delete(key);
  }
  while (current()) {
    let scan = scans.get(repo);
    const pending = scan && !scan.pollAt && !scan.task.is_done();
    const reusable = scan?.status?.code === 0 && Date.now() < scan.pollAt
      && (scan.started >= after || (!urgent && Date.now() < scan.watchAt));
    if (!reusable && (!pending || (visiting && scan.started !== undefined && scan.started < after))) {
      if (!allowInactive && window()?.active === false) return null;
      const next = {};
      next.task = cx.spawn(async cx => {
        await cx.sleep(25); // Let both listeners for a watch batch join before starting Git.
        if (!allowInactive && window()?.active === false) return;
        next.started = Date.now();
        try {
          next.status = await exec("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all"], { cwd: root, on });
        } catch (error) {
          next.error = error;
        } finally {
          const finished = Date.now(), duration = finished - next.started;
          const delay = duration < 500 ? 0 : Math.min(60000, 5 * duration);
          next.watchAt = finished + delay;
          next.pollAt = finished + Math.max(10000, delay);
          if (next.status?.code !== 0 && scans.get(repo) === next) scans.delete(repo);
        }
      });
      scans.set(repo, next);
      scan = next;
    }
    // Resume through our own host task, so another copy's close cannot cancel our follow-up work.
    while (current() && !scan.pollAt && !scan.task.is_done()) await cx.sleep(50);
    if (!current()) return null;
    if (!scan.pollAt) continue; // The scanning copy closed or reloaded.
    return scan;
  }
  return null;
}

function location() {
  const space = spaces().find((s) => s.active), f = focused();
  const pane = f?.pane ? panes().find(p => p.pane === f.pane) : null;
  const on = f?.pane === null ? (f.terminal?.includes("/") ? f.terminal.split("/")[0] : null) : space?.machine ?? null;
  return { cwd: pane?.cwd || f?.cwd || space?.folder, on };
}
// O modo escolhido fica em localStorage, para todas as cópias do painel verem o mesmo.
const SCOPES = [
  ["work", "Now", "What is not committed yet"],
  ["branch", "Branch", "Everything this branch changed since its base (main, master or develop), committed"],
  ["last", "Last commit", "What the last commit changed"],
];
const scope = () => {
  const s = localStorage.getItem("changes.scope");
  return s === "commit" && localStorage.getItem("changes.commitHash") ? "commit" : SCOPES.some(([id]) => id === s) ? s : "work";
};
const pickedHash = () => localStorage.getItem("changes.commitHash") ?? "";
// A aba Branch guarda o commit clicado em shared("changes.commit"); aqui ele vira o modo "commit".
// `at` evita reaplicar o mesmo clique depois (ou ao reabrir o app).
function applyPick() {
  const pick = shared("changes.commit");
  if (!pick?.at || !/^[0-9a-f]{7,64}$/.test(pick.hash ?? "") || String(pick.at) === localStorage.getItem("changes.commitSeen")) return;
  localStorage.setItem("changes.commitSeen", String(pick.at));
  localStorage.setItem("changes.commitHash", pick.hash);
  localStorage.setItem("changes.scope", "commit");
}
const scopeChips = () => scope() === "commit" ? [...SCOPES, ["commit", `Commit ${pickedHash().slice(0, 7)}`, "The commit picked in the Branch graph"]] : SCOPES;
const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"; // o "antes" de um primeiro commit
const key = () => JSON.stringify([location(), scope(), scope() === "commit" ? pickedHash() : null]);
// Reads write nothing under .git (no index refresh or lock, no fsmonitor cookie):
// the folder watch would see it, and every refresh would start the next one.
const READ = ["--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "diff.autoRefreshIndex=false"];
const countLines = (text) => text ? text.split("\n").length - Number(text.endsWith("\n")) : 0;
// A long folder keeps its end, which is what tells one from another.
const shortDir = (dir, max = 46) => {
  if (dir.length <= max) return dir;
  const parts = dir.split("/");
  while (parts.length > 1 && parts.join("/").length > max - 2) parts.shift();
  return `…/${parts.join("/")}`;
};
const split = (path) => { const at = path.lastIndexOf("/"); return [at < 0 ? "" : path.slice(0, at), path.slice(at + 1)]; };
// Files of one folder stay together, so the list and the ‹ › order are the same.
const byFolder = (files) => files.sort((a, b) => {
  const [ad, an] = split(a.path), [bd, bn] = split(b.path);
  return ad < bd ? -1 : ad > bd ? 1 : an < bn ? -1 : an > bn ? 1 : 0;
});
// A translucent theme color, for soft fills.
const soft = (color, alpha) => (/^#[0-9a-f]{6}/i.test(color) ? `${color.slice(0, 7)}${alpha}` : color);
// "Seen" marks: file -> the content it had when marked. Another content, and the mark is gone.
const seenMarks = () => { try { return JSON.parse(localStorage.getItem("changes.seenFiles")) ?? {}; } catch { return {}; } };
const saveMarks = (marks) => localStorage.setItem("changes.seenFiles", JSON.stringify(Object.fromEntries(Object.entries(marks).slice(-2000))));
const markKey = (root, path) => `${root}\n${path}`;
const statusColor = (t, s) => s === "A" ? t.done : s === "D" || s === "U" ? t.blocked : t.working;

// Text draws a tab as nothing: pad each to the next 4-column stop.
const untab = (text) => text.replace(/[^\t]*\t/g, (s) => s.slice(0, -1).padEnd((s.length - 1) - (s.length - 1) % 4 + 4));

// Numbers each diff line once, so a frame only draws the rows on screen.
function diffRows(lines) {
  let old = 0, next = 0;
  return lines.map((line) => {
    const match = /^@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(line);
    if (match) { old = +match[1]; next = +match[2]; return { kind: "@", text: line }; }
    const kind = line[0];
    if (kind === "-") return { kind, number: old++, text: untab(line.slice(1)) || " " };
    if (kind === "+") return { kind, number: next++, text: untab(line.slice(1)) || " " };
    if (kind === " ") { old++; return { kind, number: next++, text: untab(line.slice(1)) || " " }; }
    return { kind: "", text: line };
  });
}

export default class Changes extends View {
  init(_props, cx) {
    this.files = []; this.rows = []; this.gutterChars = 3; this.message = ""; this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: tr("Commit message") });
    this.input.on("change", (_e, cx) => {
      const hadMessage = Boolean(this.message.trim());
      this.message = this.input.value();
      if (hadMessage !== Boolean(this.message.trim())) cx.notify();
    });
    this.input.on("submit", (_e, cx) => this.commit(cx));
    this.input.on("focus", (_e, cx) => { this.typing = true; cx.notify(); });
    this.input.on("blur", (_e, cx) => { this.typing = false; cx.notify(); });
    this.query = "";
    this.filter = InputState.new({ placeholder: tr("Filter files") });
    this.filter.on("change", (_e, cx) => { this.query = this.filter.value().trim().toLowerCase(); cx.notify(); });
    this.filter.on("focus", (_e, cx) => { this.typing = true; cx.notify(); });
    this.filter.on("blur", (_e, cx) => { this.typing = false; cx.notify(); });
    this.filter.on("submit", (_e, cx) => { const first = this.visible()[0]; if (first && first.path !== this.open) this.pick(first.path, cx); });
    this.refresh(cx);
    cx.timer.every(500, cx => this.refreshIfDue(cx));
  }

  refreshIfDue(cx) {
    applyPick();
    if (this.context && key() !== this.context.key) return this.refresh(cx);
    const active = window()?.active !== false, context = this.context;
    const refocused = active && this.windowActive === false;
    this.windowActive = active;
    if (!context) return;
    if (refocused && (context.dirtyAt || !context.watch)) context.catchUp = true;
    if (!active || this.loading || this.busy) return;
    const now = Date.now();
    if (context.catchUp || (context.dirtyAt && now >= context.watchAt) || now >= context.pollAt) this.refresh(cx);
  }

  watch(root, context, cx) {
    if (context.on || context.watch?.root === root) return;
    context.watch?.pending?.cancel();
    const watch = { root };
    context.watch = watch;
    cx.spawn(async cx => {
      try {
        while (this.context === context && context.watch === watch) {
          watch.pending = watchFolder(root);
          const paths = await watch.pending;
          if (paths.length && context.watch === watch && this.current(context)) {
            context.dirtyAt = Date.now() + 1;
            this.refreshIfDue(cx);
          }
        }
      } catch {
        if (context.watch === watch) context.watch = null;
      }
    });
  }

  // One visit to a folder: results from an earlier visit to the same folder are stale too.
  current(context) {
    return this.context === context && key() === context.key;
  }

  refresh(cx, force = false) {
    const { cwd, on } = location(), next = key();
    const visiting = next !== this.context?.key;
    if (visiting) {
      this.context?.watch?.pending?.cancel();
      this.context = { key: next, on, dirtyAt: 0 }; this.query = ""; this.filter.set_value(""); this.root = null; this.files = []; this.open = null;
      this.setLines([]); this.message = ""; this.input.set_value(""); this.error = null; this.note = null; this.closed = false; this.limited = false; this.range = null; this.rangeNote = null;
      this.loading = false;
    }
    // A load left behind in another folder (a slow git, a read that never ends) must not hold this one.
    const context = this.context;
    const now = Date.now();
    if (!cwd) {
      context.catchUp = false;
      context.dirtyAt = 0;
      context.pollAt = now + 10000;
      return;
    }
    if (this.loading || this.busy) return;
    if (force || (context.catchUp && !context.dirtyAt)) context.dirtyAt = now + 1;
    const request = {
      after: visiting ? now + 1 : context.dirtyAt || (context.lastStatus ?? -1) + 1,
      visiting,
      urgent: force || visiting || context.catchUp,
      allowInactive: force || visiting,
    };
    context.catchUp = false;
    context.pollAt = context.watchAt = now + 10000;
    this.loading = true;
    cx.spawn(async (cx) => {
      try {
        const top = await exec("git", ["rev-parse", "--show-toplevel"], { cwd, on });
        if (!this.current(context)) return;
        if (top.code !== 0) { this.root = null; this.files = []; this.setLines([]); this.open = null; this.error = tr("This folder is not a git repository"); return; }
        const root = top.stdout.trim(), git = (args) => exec("git", [...READ, ...args], { cwd: root, on });
        this.watch(root, context, cx);
        if (scope() !== "work") {
          context.lastStatus = Date.now(); context.dirtyAt = 0;
          await this.scanRange(root, on, context);
          return;
        }
        const scan = await repoStatus(root, on, request, cx, () => this.context === context);
        if (!scan || !this.current(context)) return;
        const { status, started, pollAt, watchAt } = scan;
        context.lastStatus = started;
        context.pollAt = pollAt;
        context.watchAt = watchAt;
        // A failed scan still answers the edit that asked for it: retrying at once would spin.
        if (context.dirtyAt <= started) context.dirtyAt = 0;
        if (scan.error) throw scan.error;
        if (status.code !== 0) throw new Error(status.stderr);
        if (request.urgent && request.after > started) context.catchUp = true;
        const entries = status.stdout.split("\0").filter(Boolean), shown = entries.slice(0, 1000);
        const tracked = shown.some(entry => !entry.startsWith("??"));
        const hasHead = tracked && (await git(["rev-parse", "--verify", "HEAD"])).code === 0;
        const stats = {};
        const results = !tracked ? [] : hasHead ? [await git(["diff", "HEAD", "--numstat", "-z", "--no-renames"])] : [await git(["diff", "--cached", "--numstat", "-z", "--no-renames"]), await git(["diff", "--numstat", "-z", "--no-renames"])];
        for (const result of results) {
          if (result.code !== 0) throw new Error(result.stderr);
          for (const entry of result.stdout.split("\0")) {
            const [a, d, ...parts] = entry.split("\t");
            if (!parts.length) continue;
            const path = parts.join("\t"), old = stats[path] ?? { add: 0, del: 0 };
            stats[path] = { add: old.add + (Number(a) || 0), del: old.del + (Number(d) || 0), binary: a === "-" };
          }
        }
        const files = [];
        for (const entry of shown) {
          const xy = entry.slice(0, 2), path = entry.slice(3), fresh = xy === "??";
          const conflict = xy.includes("U") || xy === "AA" || xy === "DD";
          const s = conflict ? "U" : xy.includes("D") ? "D" : fresh || xy.includes("A") ? "A" : "M";
          const stat = stats[path] ?? { add: 0, del: 0 };
          files.push({ path, status: s, fresh, ...stat });
        }
        const marks = seenMarks(), marked = files.filter((f) => marks[markKey(root, f.path)]);
        for (const f of marked) if (f.status === "D") f.blob = "0".repeat(40);
        const present = marked.filter((f) => f.status !== "D");
        if (present.length) {
          const hashed = await git(["hash-object", "--", ...present.map((f) => f.path)]);
          if (hashed.code === 0) hashed.stdout.trim().split("\n").forEach((blob, i) => { if (present[i]) present[i].blob = blob; });
        }
        if (!this.current(context)) return;
        byFolder(files);
        this.root = root; this.on = on; this.hasHead = hasHead; this.files = files; this.limited = entries.length > 1000; this.error = null;
        if (this.open && !files.some((f) => f.path === this.open)) { this.open = null; this.setLines([]); }
        // The first file's diff shows until you pick another.
        if (!this.open && !this.closed && files.length) this.open = files[0].path;
        if (this.open) {
          try { await this.load(this.open, context); }
          catch { if (this.current(context)) this.setLines([tr("Couldn't show this diff (too large or unreadable)")]); }
        }
      } catch (e) { if (this.current(context)) this.error = String(e); }
      finally {
        if (this.context === context) this.loading = false;
        cx.notify();
      }
    });
  }

  async load(path, context) {
    const file = this.files.find((f) => f.path === path), root = this.root, on = this.on;
    if (!file) return;
    let lines;
    if (file.fresh || (!this.hasHead && file.status === "A")) {
      const text = await readTextFile(`${root}/${path}`, { on }).catch(() => null);
      if (text === null) lines = [tr("Couldn't show this file (binary, too large or unreadable)")];
      else if (text.includes("\0")) lines = [tr("Binary file · no text diff")];
      else {
        file.add = countLines(text);
        lines = [`@@ -0,0 +1,${file.add} @@`, ...text.slice(0, 400000).replace(/\n$/, "").split("\n").slice(0, 1500).map(l => `+${l}`)];
      }
    } else {
      const spec = scope() === "work" ? (this.hasHead ? ["HEAD"] : []) : [this.range.from, this.range.to];
      const r = await exec("git", [...READ, "diff", ...spec, "--no-ext-diff", "--no-textconv", "--no-color", "--", path], { cwd: root, on });
      if (r.code !== 0) throw new Error(r.stderr);
      const all = r.stdout.replace(/\n$/, "").split("\n"), first = all.findIndex((l) => l.startsWith("@@"));
      lines = first < 0 ? [file.binary ? tr("Binary file changed") : tr("No text diff")] : all.slice(first);
    }
    if (this.current(context) && this.open === path) this.setLines(lines.slice(0, 1500).map(line => line.length > 4000 ? line.slice(0, 4000) + "… (linha cortada)" : line));
  }

  // Modos Branch e Último commit: compara dois commits em vez da pasta de trabalho.
  async scanRange(root, on, context) {
    const git = (args) => exec("git", [...READ, ...args], { cwd: root, on });
    const out = async (args) => { const r = await git(args); return r.code === 0 ? r.stdout.trim() : null; };
    const head = await out(["rev-parse", "--verify", "-q", "HEAD"]);
    let from = null, to = head, label = "", short = "", note = null;
    if (!head) note = tr("This repository has no commits yet.");
    else if (scope() === "commit") {
      to = await out(["rev-parse", "--verify", "-q", `${pickedHash()}^{commit}`]);
      if (!to) note = tr("This commit is not in this repository. Pick another in the Branch graph.");
      else {
        from = (await out(["rev-parse", "--verify", "-q", `${to}^`])) ?? EMPTY_TREE;
        label = (await out(["log", "-1", "--format=%h %s", to])) ?? "";
        short = label.split(" ")[0];
      }
    } else if (scope() === "last") {
      from = (await out(["rev-parse", "--verify", "-q", "HEAD~1"])) ?? EMPTY_TREE;
      label = (await out(["log", "-1", "--format=%h %s"])) ?? "";
      short = label.split(" ")[0];
    } else {
      const names = [];
      const origin = await out(["symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD"]);
      if (origin) names.push(origin);
      names.push("origin/main", "origin/master", "main", "master", "origin/develop", "develop");
      for (const name of names) {
        if (!(await out(["rev-parse", "--verify", "-q", `${name}^{commit}`]))) continue;
        const base = await out(["merge-base", "HEAD", name]);
        if (!base) continue;
        if (base === head) note = `This branch has no commits beyond ${name}. See "Last commit" or "Now".`;
        else {
          from = base;
          label = `${(await out(["rev-list", "--count", `${base}..HEAD`])) ?? "?"} commits since ${name}`;
        }
        break;
      }
      if (!from && !note) note = tr("Couldn't find a base branch (main, master or develop).");
    }
    const files = [];
    if (from) {
      const [names, nums] = await Promise.all([
        git(["diff", "--raw", "--no-abbrev", "-z", "--no-renames", from, to]),
        git(["diff", "--numstat", "-z", "--no-renames", from, to]),
      ]);
      for (const r of [names, nums]) if (r.code !== 0) throw new Error(r.stderr);
      const stats = {};
      for (const entry of nums.stdout.split("\0")) {
        const [a, d, ...parts] = entry.split("\t");
        if (parts.length) stats[parts.join("\t")] = { add: Number(a) || 0, del: Number(d) || 0, binary: a === "-" };
      }
      const tokens = names.stdout.split("\0").filter(Boolean);
      for (let i = 0; i + 1 < tokens.length; i += 2) {
        const [, , , blob, change] = tokens[i].split(" "), letter = change[0], path = tokens[i + 1];
        files.push({ path, blob, status: letter === "A" || letter === "D" || letter === "U" ? letter : "M", fresh: false, add: 0, del: 0, ...(stats[path] ?? {}) });
      }
    }
    if (!this.current(context)) return;
    this.root = root; this.on = on; this.hasHead = true; this.error = null;
    this.range = from ? { from, to, label, short } : null; this.rangeNote = note;
    this.files = byFolder(files.slice(0, 1000)); this.limited = files.length > 1000;
    if (this.open && !this.files.some((f) => f.path === this.open)) { this.open = null; this.setLines([]); }
    if (!this.open && !this.closed && this.files.length) this.open = this.files[0].path;
    if (this.open) {
      try { await this.load(this.open, context); }
      catch { if (this.current(context)) this.setLines([tr("Couldn't show this diff (too large or unreadable)")]); }
    }
  }

  setScope(id, cx) {
    if (id === scope()) return;
    localStorage.setItem("changes.scope", id);
    this.refresh(cx, true);
    cx.notify();
  }

  visible() {
    return this.query ? this.files.filter((f) => f.path.toLowerCase().includes(this.query)) : this.files;
  }

  seen(file, marks = seenMarks()) {
    return Boolean(file.blob) && marks[markKey(this.root, file.path)] === file.blob;
  }

  // Marking moves on to the next file still to be seen.
  toggleSeen(file, cx) {
    const root = this.root, on = this.on, context = this.context, id = markKey(root, file.path);
    const marks = seenMarks();
    if (this.seen(file, marks)) { delete marks[id]; saveMarks(marks); cx.notify(); return; }
    cx.spawn(async (cx) => {
      if (!file.blob || scope() === "work") {
        if (file.status === "D") file.blob = "0".repeat(40);
        else {
          const r = await exec("git", [...READ, "hash-object", "--", file.path], { cwd: root, on });
          if (r.code !== 0) { this.note = tr("Couldn't mark this file as seen"); cx.notify(); return; }
          file.blob = r.stdout.trim();
        }
      }
      const now = seenMarks();
      now[id] = file.blob;
      saveMarks(now);
      if (this.current(context) && this.open === file.path) {
        const list = this.visible(), at = list.indexOf(file);
        const next = [...list.slice(at + 1), ...list.slice(0, at)].find((f) => !this.seen(f, now));
        if (next) this.pick(next.path, cx);
      }
      cx.notify();
    });
  }

  // Vai para o arquivo anterior (-1) ou o próximo (+1), dando a volta na lista (a filtrada, se houver filtro).
  step(dir, cx) {
    const list = this.visible(), n = list.length;
    if (!n) return;
    const at = list.findIndex((f) => f.path === this.open);
    const next = list[at < 0 ? 0 : (at + dir + n) % n];
    if (next.path !== this.open) this.pick(next.path, cx);
  }

  setLines(lines) {
    this.rows = diffRows(lines);
    this.gutterChars = Math.max(3, String(Math.max(0, ...this.rows.map(row => row.number ?? 0))).length);
  }

  pick(path, cx) {
    this.open = this.open === path ? null : path; this.setLines([]); this.note = null;
    this.closed = !this.open;
    const context = this.context;
    if (this.open) cx.spawn(async (cx) => {
      try { await this.load(path, context); }
      catch (e) { if (this.current(context) && this.open === path) this.note = `Couldn't show this diff: ${e}`; }
      cx.notify();
    });
    cx.notify();
  }

  commit(cx) {
    if (!this.message.trim() || !this.root || this.busy || this.loading || this.context?.key !== key()) return;
    const root = this.root, on = this.on, context = this.context, message = this.message.trim();
    this.busy = true; this.note = null;
    cx.spawn(async (cx) => {
      try {
        for (const args of [["add", "-A"], ["commit", "-m", message]]) {
          const r = await exec("git", args, { cwd: root, on });
          if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim());
        }
        if (this.current(context)) { this.message = ""; this.input.set_value(""); }
      } catch (e) { if (this.current(context)) this.note = `O commit falhou: ${e}`; }
      finally { this.busy = false; this.refresh(cx, true); cx.notify(); }
    });
    cx.notify();
  }

  gutter(size) { return Math.ceil(this.gutterChars * size * 0.62) + 8; }

  // Long lines wrap: nothing hides to the right in a narrow panel.
  diffRow({ kind, number, text }, t, size) {
    if (kind === "@") {
      const at = /^@@ -\S+ \+(\d+)\S* @@ ?(.*)$/.exec(text);
      return div().w_full().px(10).py(3).bg(t.raised).text_size(size - 1).text_color(t.dim).truncate()
        .child(at ? `Line ${at[1]}${at[2] ? ` · ${at[2]}` : ""}` : text);
    }
    const color = kind === "+" ? t.done : kind === "-" ? t.blocked : null;
    return h_flex().w_full().items_start().gap(6).line_height(1.55).when(Boolean(color), (e) => e.bg(soft(color, "1c")))
      .child(div().w(this.gutter(size)).flex_none().text_right().text_color(t.dim).child(number === undefined ? "" : String(number)))
      .child(div().w(8).flex_none().text_color(color ?? t.dim).child(kind === "+" ? "+" : kind === "-" ? "−" : " "))
      .child(div().flex_1().min_w(0).pr(8).whitespace_normal().child(text));
  }

  fileList(t) {
    const items = [], marks = seenMarks();
    let last = null;
    for (const f of this.visible()) {
      const [dir, name] = split(f.path);
      if (dir !== last) {
        last = dir;
        items.push(div().id(`dir-${dir}`).h(24).flex_none().flex().items_end().px(8).pb(3).text_size(11).text_color(t.dim).tooltip(dir || tr("Repository root"))
          .child(div().min_w(0).truncate().child(dir ? shortDir(dir) : "root")));
      }
      const on = this.open === f.path, done = this.seen(f, marks);
      items.push(h_flex().id(`change-${f.path}`).h(26).flex_none().px(8).gap(8).items_center().rounded(6).cursor_pointer()
        .when(on, (e) => e.bg(soft(t.accent, "2e"))).hover((s) => s.bg(on ? soft(t.accent, "2e") : t.hover)).tooltip(f.path)
        .on_click((_e, cx) => { if (!on) this.pick(f.path, cx); })
        .child(div().w(10).flex_none().text_size(11).text_color(done ? t.done : statusColor(t, f.status)).child(done ? "✓" : f.status))
        .child(div().flex_1().min_w(0).truncate().text_size(12.5).text_color(done ? t.dim : t.foreground).child(name))
        .when(f.add > 0, (e) => e.child(div().flex_none().text_size(11).text_color(t.done).child(`+${f.add}`)))
        .when(f.del > 0, (e) => e.child(div().flex_none().text_size(11).text_color(t.blocked).child(`−${f.del}`))));
    }
    return items;
  }

  render(cx) {
    applyPick();
    if (key() !== this.context?.key) this.refresh(cx);
    else this.refreshIfDue(cx);
    const t = theme(), size = Math.min(12, settings().font_size), add = this.files.reduce((n, f) => n + f.add, 0), del = this.files.reduce((n, f) => n + f.del, 0);
    const enabled = Boolean(this.message.trim() && this.root && !this.busy && !this.loading);
    const open = this.files.find((f) => f.path === this.open);
    const wide = Boolean(open) && localStorage.getItem("changes.wide") === "1";
    const listHeight = this.files.length * 26 + new Set(this.files.map((f) => split(f.path)[0])).size * 24 + 12;
    const marks = seenMarks(), seen = this.files.filter((f) => this.seen(f, marks)).length;
    const filtering = !wide && this.files.length > 6;
    const range = this.range && (shared("names.hidden") === true && this.range.short ? this.range.short : this.range.label);
    return v_flex().id("changes").size_full().min_h(0).overflow_hidden().bg(t.background).text_color(t.foreground).text_size(13).track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "escape" && this.query) { this.query = ""; this.filter.set_value(""); cx.stop_propagation(); cx.notify(); }
        else if (e.key === "escape" && this.typing) { this.typing = false; this.handle.focus(); cx.stop_propagation(); cx.notify(); }
        else if (!this.typing && (e.key === "down" || e.key === "up") && this.files.length > 1) { this.step(e.key === "down" ? 1 : -1, cx); cx.stop_propagation(); }
      })
      .child(h_flex().h(42).flex_none().px(14).gap(8).items_center()
        .child(div().font_semibold().child(tr("Changes")))
        .child(div().px(5).py(1).rounded(4).border_1().border_color(t.border).text_size(10).text_color(t.muted).child(`${this.files.length} ${this.files.length === 1 ? "file" : "files"}`))
        .when(seen > 0, (e) => e.child(div().text_size(11).text_color(t.done).child(`✓ ${seen}/${this.files.length}`)))
        .child(div().flex_1()).child(div().text_size(11).text_color(t.ansi2).child(`+${add}`)).child(div().text_size(11).text_color(t.ansi1).child(`−${del}`)))
      .child(h_flex().flex_none().h(34).px(10).gap(2).items_center().border_b(1).border_color(t.border)
        .children(scopeChips().map(([id, label, tip]) => div().id(`scope-${id}`).h(24).px(9).flex_none().flex().items_center().rounded(6).text_size(11.5).cursor_pointer().tooltip(tr(tip))
          .text_color(scope() === id ? t.foreground : t.muted).when(scope() === id, (e) => e.bg(t.selected))
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => this.setScope(id, cx)).child(label.startsWith("Commit ") ? label : tr(label))))
        )
      .when(Boolean(range), (e) => e.child(div().flex_none().px(14).py(5).truncate().text_size(11).text_color(t.dim).border_b(1).border_color(t.border).child(range)))
      .when(filtering, (e) => e.child(div().flex_none().px(8).py(6)
        .child(div().id("changes-filter").w_full().h(28).px(9).flex().items_center().rounded(7).border_1().border_color(this.query ? t.accent : t.border).cursor_text()
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).child(Input.new(this.filter).h_full().text_size(12).text_color(t.foreground)))))
      // overflow_y_scrollbar() wraps the list, so its flex sizing never reached the panel's layout.
      .when(!wide, (e) => e.child(div().when(Boolean(open), (x) => x.h(Math.min(listHeight, 260)).flex_none()).when(!open, (x) => x.flex_1().min_h(44)).relative().border_b(1).border_color(t.border)
        .child(v_flex().id("changes-list").absolute().inset_0().overflow_y_scroll().px(6).pb(6).children(this.fileList(t))
          .when(this.files.length > 0 && !this.visible().length, (x) => x.child(div().p(8).text_color(t.dim).child(tr("No file matches the filter"))))
          .when(!this.files.length, (x) => x.child(div().p(8).text_color(t.dim).child(this.error || (this.loading ? tr("Loading…") : this.root ? (scope() === "work" ? tr("Nothing to commit") : this.rangeNote ?? tr("Nothing to show")) : tr("No folder"))))))
        .child(Scrollbar.vertical("changes-list").absolute().inset_0())))
      .when(this.limited, el => el.child(div().px(12).py(4).text_size(11).text_color(t.dim).child(tr("Showing only the first 1,000 files"))))
      .when(Boolean(open), (e) => {
        const shown = this.visible(), at = shown.indexOf(open), many = shown.length > 1, [dir, name] = split(open.path);
        const done = this.seen(open, marks), copied = this.copied === open.path;
        const button = (id, label, tip, onClick) => div().id(id).w(24).h(24).flex_none().flex().items_center().justify_center().rounded(5).cursor_pointer().text_color(t.muted).tooltip(tip)
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(onClick).child(label);
        return e.child(h_flex().flex_none().h(44).pl(12).pr(6).gap(6).items_center().border_b(1).border_color(t.border).bg(t.surface)
          .child(v_flex().id("file-title").flex_1().min_w(0).tooltip(open.path)
            .child(div().truncate().text_size(12.5).font_semibold().child(name))
            .child(div().truncate().text_size(10.5).text_color(t.dim).child(dir ? shortDir(dir) : "root")))
          .when(many, (x) => x.child(div().flex_none().text_size(11).text_color(t.dim).child(`${at < 0 ? "–" : at + 1}/${shown.length}`))
            .child(button("file-prev", "‹", tr("Previous file (↑)"), (_ev, cx) => this.step(-1, cx)))
            .child(button("file-next", "›", tr("Next file (↓)"), (_ev, cx) => this.step(1, cx))))
          .child(button("file-copy", copied ? "✓" : "⧉", copied ? tr("Copied") : tr("Copy path"), (_ev, cx) => { cx.write_to_clipboard(open.path); this.copied = open.path; cx.notify(); }))
          .child(button("file-seen", done ? "●" : "○", done ? tr("Seen · click to unmark") : tr("Mark as seen and go to the next"), (_ev, cx) => this.toggleSeen(open, cx)))
          .child(button("diff-wide", wide ? "▾" : "▴", wide ? tr("Show the file list") : tr("Hide the file list"), (_ev, cx) => { localStorage.setItem("changes.wide", wide ? "0" : "1"); cx.notify(); })));
      })
      .when(Boolean(open), (e) => e.child(div().flex_1().min_h(0).relative().font_family(settings().font_family ?? "JetBrains Mono").text_size(size)
        // One list per file, so each one opens at its top.
        .child(list(`changes-diff-${open.path}`, this.rows.length, (i) => String(i), (i) => this.diffRow(this.rows[i], t, size)).size_full())
        .child(Scrollbar.vertical(`changes-diff-${open.path}`).viewport_from_layout().absolute().inset_0())))
      .when(!open && this.files.length > 0, (e) => e.child(div().flex_none().px(12).py(8).text_size(11).text_color(t.dim).child(tr("Pick a file to see its diff"))))
      .when(Boolean(this.note), (e) => e.child(div().px(10).pb(8).text_size(11).text_color(t.ansi1).child(this.note)))
      .when(scope() === "work", (e) => e.child(h_flex().flex_none().p(10).gap(8).border_t(1).border_color(t.border)
        .child(div().id("commit-message").flex_1().min_w(0).h(32).px(10).flex().items_center().rounded(8).border_1().border_color(this.typing ? t.accent : t.border).cursor_text().on_mouse_down("left", (_e, cx) => cx.stop_propagation()).child(Input.new(this.input).h_full().text_size(12).text_color(t.foreground)))
        .child(div().id("commit").h(32).px(14).flex().items_center().rounded(8).bg(enabled ? t.solid : t.raised).text_color(enabled ? t.solid_foreground : t.dim).text_size(12).when(enabled, (e) => e.cursor_pointer()).on_click((_e, cx) => this.commit(cx)).child(this.busy ? tr("Committing…") : tr("Commit")))));
  }
}
