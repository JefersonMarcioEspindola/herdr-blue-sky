// Modified from Herdr's `workspace-status` mod (version 0.1.18, Apache-2.0): see NOTICE at the
// repository root. Changes, each marked "names:": made-up names for the machine and the branch
// while shared `names.hidden` is on (alias.js), the command `hide-names.toggle` that turns it on
// and off, and turning it off when the app has started again since it was turned on.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, theme, run, window, keys, shared, setShared, nextCommand, exec, checking, focused, home, openOverlay, layout } from "herdr";
import * as alias from "./alias.js";
import config from "./config.js";
const ACCOUNTS = Array.isArray(config.accounts) && config.accounts.length ? config.accounts : [{ id: "pessoal", name: "Personal", dir: null }];
const ACCOUNT_DIRS = Object.fromEntries(ACCOUNTS.map((a) => [a.id, a.dir ? `~/${a.dir}` : ""]));

// names: the Herdr app's own process (its id and when it started), read through the parent of a
// program it runs. Its executable is called Herdr on macOS.
const BOOT = 'ps -o comm= -p "$PPID"; echo "$PPID $(ps -o lstart= -p "$PPID")"';

const accountOf = (term) => (shared("accounts.byTerminal") ?? {})[term] ?? ACCOUNTS[0].id;

export default class WorkspaceStatus extends View {
  // names: the toggle, and the start check.
  init(_props, cx) {
    if (checking()) return;
    // names: the Agent chip (model and context of the focused agent), read every few seconds.
    this.chip = null; this.chipKey = null;
    this.limits = {};
    // names: the focused pane's border takes the color of its agent (Claude orange, Gemini blue, ChatGPT green).
    this.painted = null;
    cx.timer.every(400, () => this.paint());
    cx.timer.every(8000, (cx) => this.readChip(cx));
    cx.spawn(async (cx) => { await null; this.readChip(cx); });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "toggle") setShared("names.hidden", shared("names.hidden") !== true);
        cx.notify();
      }
    });
    // Names hidden in an earlier run of the app are shown again: the mode is for a screenshot.
    cx.spawn(async () => {
      try {
        const r = await exec("sh", ["-c", BOOT], { timeout: 5000 });
        const [comm, id] = r.stdout.trim().split("\n").map((l) => l.trim());
        if (r.code !== 0 || !/(^|\/)Herdr$/i.test(comm ?? "") || !id) return;
        const boot = id.replace(/\s+/g, " ");
        if (shared("names.boot") === boot) return;
        if (shared("names.hidden") === true) setShared("names.hidden", false);
        setShared("names.boot", boot);
      } catch { /* no ps: the flag stays as it is */ }
    });
  }

  // names: sets `focus.color` of the main pane block to the focused agent's brand color. The layout is
  // rewritten only when that color changes.
  paint() {
    const f = focused();
    const a = f?.terminal ? agents().find((x) => x.address === f.terminal) : null;
    const id = `${a?.app ?? ""} ${a?.program?.name ?? ""}`.toLowerCase();
    const want = /claude/.test(id) ? "#d97757" : /antigravity|gemini/.test(id) ? "#4285f4" : /codex|chatgpt|openai/.test(id) ? "#10a37f" : "accent";
    if (want === this.painted) return;
    const tree = layout();
    const find = (n) => (n?.id === "main" ? n : (n?.children ?? []).map(find).find(Boolean));
    const main = find(tree);
    this.painted = want;
    if (!main?.content?.pane || main.content.pane.focus?.color === want) return;
    const copy = JSON.parse(JSON.stringify(tree));
    const target = find(copy);
    target.content.pane.focus = { ...(target.content.pane.focus ?? { width: 1 }), color: want };
    run("layout.set", { layout: copy });
  }

  // Os limites do plano são de cada conta: guarda a leitura de cada uma por 5 minutos e publica a
  // da conta do terminal em foco.
  limitsFor(acc, cx) {
    const kept = this.limits[acc] ?? (this.limits[acc] = { at: 0, data: null, busy: false });
    const publish = () => {
      const next = kept.data ? { ...kept.data, account: acc, at: kept.at } : null;
      if (JSON.stringify(shared("agent.limits") ?? null) !== JSON.stringify(next)) setShared("agent.limits", next);
    };
    publish();
    if (kept.busy || Date.now() - kept.at < 300000) return;
    kept.busy = true;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${home()}/.config/herdr-app/mods/agent-control/limits.py`, acc === ".claude" ? "" : `~/${acc}`], { timeout: 25000 });
        const d = JSON.parse(r.stdout);
        if (!d.error) kept.data = d;
      } catch { /* keeps the last reading */ }
      kept.at = Date.now();
      kept.busy = false;
      if (this.account === acc) publish();
      cx.notify();
    });
  }

  // names: model and context of the focused terminal's Claude Code, for the footer chip.
  readChip(cx) {
    const f = focused(); let term = f?.terminal; let cwd = f?.cwd;
    if (term && cwd) { const old = shared("agent.target"); if (old?.terminal !== term || old?.cwd !== cwd) setShared("agent.target", { terminal: term, cwd }); }
    else { const tg = shared("agent.target"); term = tg?.terminal; cwd = tg?.cwd; }
    if (!term || !cwd) { if (this.chip) { this.chip = null; cx.notify(); } return; }
    cx.spawn(async (cx) => {
      try {
        const r = await exec("hc", ["ls", "--json"], { timeout: 8000 });
        const a = JSON.parse(r.stdout).terminals.find((x) => x.address === term);
        let chip = a ? { kind: a.agent, status: a.status } : null;
        if (a?.agent === "claude-code") {
          const u = await exec("python3", ["-I", `${home()}/.config/herdr-app/mods/agent-control/usage.py`, term], { timeout: 15000 });
          const d = u.code === 0 ? JSON.parse(u.stdout) : null;
          if (d && !d.none) {
            // The plan limits are the account's: the folder the chat really runs in.
            this.account = d.account;
            this.limitsFor(d.account, cx);
            chip = { ...chip, auto: d.effortless?.auto === true };
            if (!d.empty) chip = { ...chip, model: d.model, effort: d.effort, pct: Math.min(100, Math.round((d.context / (d.context > 200000 || /^claude-[a-z]+-5(-|$)/.test(d.model ?? "") ? 1000000 : 200000)) * 100)) };
          }
        }
        if (a?.agent === "antigravity") {
          // Antigravity prints "auto · Gemini 4 Hydrogen · medium" at the bottom right of its screen.
          const scr = await exec("hc", ["read", term, "--lines", "6"], { timeout: 8000 }).catch(() => null);
          const m = String(scr?.stdout ?? "").split("\n").reverse().map((l) => /·\s*([^·]+?)\s*·\s*(low|medium|high|xhigh|max)\s*$/i.exec(l.trimEnd())).find(Boolean);
          if (m) chip = { ...chip, model: m[1].trim(), effort: m[2].toLowerCase() };
        }
        this.chip = chip;
      } catch { this.chip = null; }
      const pub = this.chip ? { ...this.chip, terminal: term } : null;
      if (JSON.stringify(pub) !== JSON.stringify(shared("agent.chip"))) setShared("agent.chip", pub);
      cx.notify();
    });
  }

  // The palette key as actually bound, not a hardcoded one; without a
  // binding the hint stays useful ("commands") instead of lying.
  hint(t) {
    const mac = window()?.platform === "macos";
    const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const parts = b && b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b?.keys.split("-");
    const key = parts && parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("");
    return key ? `${key}  commands` : "commands";
  }

  render() {
    const t = theme();
    const space = spaces().find(s => s.active);
    const list = agents();
    const needs = list.filter(a => a.status === "blocked").length;
    const label = (icon, text) => h_flex().gap(6).items_center().child(svg(`mods/workspace-chrome/${icon}.svg`).size(13)).child(text);
    // names: made up while hidden.
    const hidden = shared("names.hidden") === true;
    const machine = space?.machine ? (hidden ? alias.machine(space.machine) : space.machine) : "This computer";
    const branch = hidden ? alias.branch(space?.branch) : space?.branch;
    return h_flex().size_full().px(14).gap(16).items_center().bg(t.chrome).border_t(1).border_color(t.border).text_size(11.8).text_color(t.muted)
      .child(label(space?.machine ? "server" : "monitor", machine))
      .when(Boolean(space?.branch), el => el.child(label("branch", branch)))
      .child(h_flex().gap(6).items_center().child(div().size(6).rounded(3).bg(t.dim)).child(`${list.length} ${list.length === 1 ? "agent" : "agents"}`)
        .when(needs > 0, el => el.child(div().text_color(t.blocked).child(`· ${needs} ${needs === 1 ? "needs" : "need"} you`))))
      .child(div().flex_1())
      .child(div().id("palette").text_color(t.dim).on_click(() => run("app.palette")).child(this.hint(t)));
  }
}
