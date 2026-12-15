// Agente: a side panel to change the model and effort of the agent in the focused terminal with a
// click, and to see how much of the session it has used. Works for Claude Code; Antigravity shows
// its picker (its own commands are not mapped yet).
//
//   MODELO / EFFORT  a click types `/model <x>` or `/effort <x>` into the agent's terminal and presses
//                    Enter, only when the agent is idle (`hc send --if idle`), so it never lands in the
//                    middle of a turn. What was sent last is kept in shared state, per terminal.
//   USO              read from the newest ~/.claude/projects/<folder>/*.jsonl: model in use, context
//                    filled, tokens in/out/cache and turns. Read only.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { tr } from "./i18n.js";
import { exec, focused, theme, shared, setShared, window, home, checking, props } from "herdr";
import config from "./config.js";
const ACCOUNTS = Array.isArray(config.accounts) && config.accounts.length ? config.accounts : [{ id: "pessoal", name: "Personal", dir: null }];

const POLL = 8000;
const MODELS = [["opus", "Opus"], ["sonnet", "Sonnet"], ["haiku", "Haiku"]];
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const SCRIPT = `${home()}/.config/herdr-app/mods/agent-control/usage.py`;

const k = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k` : String(n));
const until = (iso) => {
  const m = Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 60000));
  return m >= 1440 ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h` : m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};
// The 5.x models have a 1M context; older ones 200k until the usage shows more.
const windowOf = (model, used) => (used > 200000 || /^claude-[a-z]+-5(-|$)/.test(model ?? "") ? 1000000 : 200000);
const pretty = (m) => (m ? m.replace(/^claude-/, "").replace(/-(\d+)-(\d+)$/, " $1.$2").replace(/-/g, " ") : "—");

// An account folder (".claude", ".claude-x") as the name it has in template.config.json, else the folder's own.
const accountName = (dir) => ACCOUNTS.find((a) => (a.dir ?? ".claude") === dir)?.name ?? dir.replace(/^\.claude-?/, "");
const WHO = `${home()}/.config/herdr-app/mods/agent-control/account.py`;
const AGY_CONTEXT = `${home()}/.config/herdr-app/mods/agent-control/agy-context.py`;

export default class AgentControl extends View {
  init(_props, cx) {
    this.agent = null; this.usage = null; this.effort = null; this.loaded = false; this.phase = 0; this.width = 320; this.msg = null; this.key = null;
    if (checking()) return;
    cx.timer.every(90, (cx) => { if (!this.loaded) { this.phase = (this.phase + 0.035) % 1; cx.notify(); } });
    cx.timer.every(POLL, (cx) => { if (window()?.active !== false) this.refresh(cx); });
  }

  // Which agent is in the focused terminal, and its usage.
  refresh(cx) {
    const f = focused(); const tg = shared("agent.target");
    const term = f?.terminal ?? tg?.terminal; const cwd = f?.cwd ?? tg?.cwd;
    if (!term) { this.agent = null; this.loaded = true; cx.notify(); return; }
    cx.spawn(async (cx) => {
      try {
        const r = await exec("hc", ["ls", "--json"], { timeout: 8000 });
        const t = JSON.parse(r.stdout).terminals.find((x) => x.address === term);
        this.agent = t ? { address: t.address, kind: t.agent, status: t.status, cwd: cwd || t.cwd } : null;
        this.effort = null;
        // Antigravity prints "auto · Gemini 4 Hydrogen · medium" at the bottom right.
        this.agyModel = null; this.agyUse = null; this.agyCtx = null;
        if (this.agent?.kind === "antigravity") {
          // How full the conversation is: read from the conversation file the agy process has open.
          const ctx = await exec("python3", ["-I", AGY_CONTEXT, term], { timeout: 15000 }).catch(() => null);
          try { const d = ctx?.code === 0 ? JSON.parse(ctx.stdout) : null; this.agyCtx = d && !d.none ? d : null; this.agyLimits = d?.limits ?? []; } catch { this.agyCtx = null; this.agyLimits = []; }
          const scr = await exec("hc", ["read", term, "--lines", "6"], { timeout: 8000 }).catch(() => null);
          // The footer reads "auto · Orchestrator · Gemini 4 Neon · medium · 2 subagent(s)": the model is the
          // part with the Gemini name (or one of its code names), and the effort is the word right after it.
          const m = String(scr?.stdout ?? "").split("\n").reverse().map((l) => /·\s*([^·]*(?:Gemini|Neon|Carbon|Hydrogen)[^·]*?)\s*·\s*(low|medium|high|xhigh|max)\b/i.exec(l)).find(Boolean);
          if (m) { this.agyModel = m[1].trim(); this.effort = m[2].toLowerCase(); }
          // The last turn's counts, printed as "75.7k in | 516 out | 206 thinking" above the prompt.
          this.agyUse = null;
          const big = await exec("hc", ["read", term, "--lines", "120"], { timeout: 8000 }).catch(() => null);
          const all = [...String(big?.stdout ?? "").matchAll(/([\d.,]+k?)\s+in\s*\|\s*([\d.,]+k?)\s+out(?:\s*\|\s*([\d.,]+k?)\s+thinking)?/gi)];
          const last = all[all.length - 1];
          if (last) this.agyUse = { input: last[1], output: last[2], thinking: last[3] ?? null };
          else {
            // Newer versions only print "▸ Thought for 9s, 574 tokens" under each reply.
            const th = [...String(big?.stdout ?? "").matchAll(/Thought for ([\d.]+m?s?)\s*,\s*([\d.,]+k?)\s+tokens/gi)].pop();
            if (th) this.agyUse = { input: null, output: null, thinking: th[2], seconds: th[1] };
          }
        }
        // The chat running in this terminal: its account, model, effort and usage.
        this.who = null; this.usage = null;
        if (this.agent?.kind === "claude-code") {
          const u = await exec("python3", ["-I", SCRIPT, term], { timeout: 15000 });
          const d = u.code === 0 ? JSON.parse(u.stdout) : null;
          this.usage = d && !d.none ? d : null;
          if (this.usage) {
            this.effort = this.usage.effort ?? null;
            const dir = this.usage.account;
            const r = await exec("python3", ["-I", WHO, dir === ".claude" ? "" : `~/${dir}`], { timeout: 8000 }).catch(() => null);
            this.who = { name: accountName(dir), email: r?.code === 0 ? JSON.parse(r.stdout).email : null };
          }
        }
      } catch { this.agent = null; }
      this.loaded = true;
      cx.notify();
    });
  }

  send(text, label, cx) {
    const a = this.agent;
    if (!a) return;
    cx.spawn(async (cx) => {
      // The status is read again right before typing: "done" (finished, not yet looked at) is as free as "idle".
      const now = await exec("hc", ["ls", "--json"], { timeout: 8000 }).then((r) => JSON.parse(r.stdout).terminals.find((x) => x.address === a.address)?.status).catch(() => null);
      const r = now === "working" || now === "blocked" ? null : await exec("hc", ["send", a.address, text], { timeout: 10000 }).catch(() => null);
      if (r && r.code === 0) {
        const cur = shared(`agent.${a.address}`) ?? {};
        setShared(`agent.${a.address}`, { ...cur, ...label });
        this.msg = `Sent: ${text}`;
      } else this.msg = tr("Couldn't send: the agent is busy or the terminal did not answer.");
      cx.notify();
      this.refresh(cx);
    });
  }

  section(t, label) {
    return h_flex().items_center().gap(8).px(4).pt(14).pb(6).flex_none()
      .child(div().w(2).h(12).rounded(1).bg(t.dim))
      .child(div().text_size(11).font_medium().text_color(t.foreground).child(label));
  }

  chip(t, id, label, on, enabled, click) {
    return div().id(id).h(28).px(10).flex().items_center().rounded(7).border(1).text_size(12.5)
      .border_color(on ? t.accent : t.border).bg(on ? t.selected : t.background)
      .text_color(enabled ? t.foreground : t.muted)
      .when(enabled, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).on_click(click)).child(label);
  }

  render(cx) {
    const t = theme();
    const f = focused();
    const popup = props()?.overlay != null;
    const key = `${f?.terminal ?? shared("agent.target")?.terminal}|${f?.cwd}`;
    if (key !== this.key) { this.key = key; this.msg = null; cx.spawn(async (cx) => { await null; this.refresh(cx); }); }
    const shell = (...c) => v_flex().id("agent-root").on_size_change((s, cx) => { if (Math.abs(s.width - this.width) > 1) { this.width = s.width; cx.notify(); } })
      .when(popup, (el) => el.w(340).h(460)).when(!popup, (el) => el.size_full().min_h(0)).bg(t.chrome).text_size(13).children(c);
    const head = (name, status, sub) => h_flex().h(sub ? 58 : 46).flex_none().px(16).gap(8).items_center().justify_between().border_b(1).border_color(t.border)
      .child(v_flex().flex_1().min_w(0).gap(2)
        .child(div().truncate().font_semibold().text_size(14).text_color(t.foreground).child(name))
        .when(Boolean(sub), (el) => el.child(div().truncate().text_size(11.5).text_color(t.muted).child(sub ?? ""))))
      .child(div().text_size(11.5).text_color(t[status] ?? t.dim).child(status ?? ""));
    const note = (s) => div().px(16).pt(16).text_size(12.5).text_color(t.muted).child(s);

    if (!this.loaded) {
      const track = 180, seg = 64;
      return shell(head(tr("Agent"), null), v_flex().id("agent-loading").when(popup, (el) => el.h(412)).when(!popup, (el) => el.flex_1()).items_center().justify_center()
        .child(div().w(track).h(4).rounded(2).bg(t.border).overflow_hidden()
          .child(div().w(seg).h(4).rounded(2).bg(t.accent).ml(Math.round((track + seg) * this.phase - seg)))));
    }
    const a = this.agent;
    if (!a) return shell(head(tr("Agent")), note(tr("Focus a terminal running an agent (Claude Code or Antigravity).")));
    const claude = a.kind === "claude-code", agy = a.kind === "antigravity";
    if (!claude && !agy) return shell(head(tr("Agent")), note(tr("This terminal runs no known agent.")));

    const idle = a.status === "idle" || a.status === "done";
    const mine = { ...(shared(`agent.${a.address}`) ?? {}) };
    // What the last reply ran with wins over what was last clicked.
    if (this.effort) mine.effort = this.effort;
    const fx = claude ? this.usage?.effortless : null;
    const curModel = this.usage?.model ?? "";
    const wrap = (...c) => h_flex().gap(6).px(4).pb(2).flex_wrap().children(c);

    const w = claude ? this.who : null;
    const who = !w ? null : shared("names.hidden") === true ? tr("Account hidden") : `${w.name} · ${w.email ?? "no e-mail login"}`;
    const body = v_flex().id("agent-body").when(popup, (el) => el.h(who ? 400 : 412)).when(!popup, (el) => el.flex_1().min_h(0)).px(12).pb(10).overflow_y_scrollbar().mode("always")
      .child(this.section(t, tr("MODEL")))
      .child(claude
        ? wrap(...MODELS.map(([id, name]) => this.chip(t, `m-${id}`, name, curModel.includes(id), idle, (_e, cx) => this.send(`/model ${id}`, { model: id }, cx))))
        : wrap(...["Neon", "Carbon", "Hydrogen"].map((n) => this.chip(t, `m-${n}`, n, (this.agyModel ?? "").includes(n), false, null))))
      .child(this.section(t, tr("EFFORT")))
      .child(this.effortBar(t, mine.effort, idle && claude))
      .when(Boolean(fx), (el) => el.child(h_flex().px(4).pt(10).gap(8).items_center()
        .child(v_flex().flex_1().min_w(0).gap(2)
          .child(div().text_size(12.5).text_color(t.foreground).child("effortless"))
          .child(div().text_size(11).text_color(t.muted).child(fx?.auto ? tr("Picks the effort for each prompt") : tr("Off: the effort is yours"))))
        .child(this.chip(t, "fx-auto", fx?.auto ? tr("Auto on") : tr("Auto off"), fx?.auto === true, idle, (_e, cx) => this.send("/effortless auto", {}, cx)))))
      .when(agy, (el) => el.child(note(tr("Antigravity: shows the current model and effort only. To change them, type /model inside it."))))
      .when(!idle && claude, (el) => el.child(note(tr("Working… the buttons come back when it is idle."))))
      .when(Boolean(this.msg), (el) => el.child(div().px(4).pt(8).text_size(12).text_color(t.foreground).child(this.msg)));

    const lim = shared("agent.limits");
    if (claude && lim && !lim.error) {
      const bar = Math.max(20, this.width - 24 - 8);
      const win = (label, w) => !w ? null : v_flex().gap(5).child(h_flex().justify_between()
        .child(div().text_color(t.foreground).child(label))
        .child(div().text_color(t.foreground).child(tr("{n}% · resets in {t}", { n: Math.round(w.pct), t: until(w.resets) }))))
        .child(div().w(bar).h(6).rounded(3).bg(t.border).child(div().w(Math.max(4, Math.round((bar * w.pct) / 100))).h(6).rounded(3).bg(w.pct >= 90 ? t.blocked : w.pct >= 70 ? t.working : t.accent)));
      body.child(this.section(t, `PLAN LIMITS${lim.plan ? ` (${lim.plan})` : ""}`))
        .child(v_flex().gap(10).px(4).children([win(tr("5h window"), lim.five_hour), win(tr("Week"), lim.seven_day)].filter(Boolean)));
    }
    if (claude) {
      const u = this.usage;
      body.child(this.section(t, tr("SESSION USAGE")));
      if (!u || u.empty) body.child(note(tr("No session usage yet for this terminal.")));
      else {
        const size = windowOf(u.model, u.context);
        const pct = Math.min(100, Math.round((u.context / size) * 100));
        const bar = Math.max(20, this.width - 24 - 8);
        body.child(v_flex().gap(6).px(4)
          .child(h_flex().justify_between().child(div().text_color(t.foreground).child(tr("Context"))).child(div().text_color(t.foreground).child(`${k(u.context)} / ${k(size)} · ${pct}%`)))
          .child(div().w(bar).h(6).rounded(3).bg(t.border).child(div().w(Math.max(4, Math.round((bar * pct) / 100))).h(6).rounded(3).bg(pct > 85 ? t.blocked : pct > 60 ? t.working : t.accent)))
          .child(this.row(t, tr("Model in use"), pretty(u.model)))
          .child(this.row(t, tr("Replies"), String(u.turns)))
          .child(this.row(t, tr("Input"), k(u.total.input)))
          .child(this.row(t, tr("Output"), k(u.total.output)))
          .child(this.row(t, tr("Cache read"), k(u.total.cache_read)))
          .child(this.row(t, tr("Cache write"), k(u.total.cache_write))));
      }
    } else {
      const c = this.agyCtx;
      if (c) {
        const pct = Math.min(100, Math.round((c.used / c.limit) * 100));
        const bar = Math.max(20, this.width - 24 - 8);
        body.child(this.section(t, tr("SESSION USAGE")))
          .child(v_flex().gap(6).px(4)
            .child(h_flex().justify_between().child(div().text_color(t.foreground).child(tr("Context"))).child(div().text_color(t.foreground).child(`${k(c.used)} / ${k(c.limit)} · ${pct}%`)))
            .child(div().w(bar).h(6).rounded(3).bg(t.border).child(div().w(Math.max(4, Math.round((bar * pct) / 100))).h(6).rounded(3).bg(pct > 85 ? t.blocked : pct > 60 ? t.working : t.accent)))
            .child(this.row(t, tr("Model calls"), String(c.calls))));
      }
      // The model's group: Gemini models share one pair of limits, Claude and GPT another.
      const grp = (this.agyModel ?? "").match(/gemini|neon|carbon|hydrogen/i) ? "Gemini" : "Claude and GPT";
      const lim = (this.agyLimits ?? []).filter((l) => l.group.startsWith(grp));
      if (lim.length) {
        const left = (kind) => lim.find((l) => l.kind === kind);
        const meter = (label, l) => l && v_flex().gap(4).px(4)
          .child(h_flex().justify_between().child(div().text_color(t.foreground).child(label)).child(div().text_color(t.foreground).child(tr("{n}% left", { n: l.left }))))
          .child(div().w(Math.max(20, this.width - 32)).h(6).rounded(3).bg(t.border).child(div().w(Math.max(l.left ? 4 : 0, Math.round(((this.width - 32) * l.left) / 100))).h(6).rounded(3).bg(l.left < 15 ? t.blocked : l.left < 40 ? t.working : t.accent)));
        body.child(this.section(t, `LIMITS · ${grp.toUpperCase()}`))
          .child(meter("5 hours", left("5h")))
          .child(meter(tr("Week"), left("week")));
      }
      body.child(this.section(t, tr("LAST REPLY")));
      const u = this.agyUse;
      if (!u) body.child(note(tr("No reply in this session yet.")));
      else body.child(v_flex().gap(6).px(4)
        .children(u.input ? [this.row(t, tr("Input"), u.input), this.row(t, tr("Output"), u.output)] : [])
        .children(u.thinking ? [this.row(t, tr("Thinking"), u.seconds ? `${u.thinking} tokens · ${u.seconds}` : u.thinking)] : []))
        .child(note(tr("Antigravity only shows the last turn's usage, not the session total.")));
    }

    return shell(head(claude ? "Claude Code" : "Antigravity", a.status, who), body);
  }

  // low … max as one bar: filled up to the current level, a click on a step sets it.
  effortBar(t, current, enabled) {
    const at = EFFORTS.indexOf(current);
    return v_flex().gap(6).px(4)
      .child(h_flex().gap(4).children(EFFORTS.map((e, i) => div().id(`e-${e}`).flex_1().h(10).rounded(3)
        .bg(i <= at ? (i === EFFORTS.length - 1 ? t.working : t.accent) : t.border)
        .when(enabled, (el) => el.cursor_pointer().hover((s) => s.opacity(0.75)).on_click((_e, cx) => this.send(`/effort ${e}`, { effort: e }, cx))))))
      .child(h_flex().children(EFFORTS.map((e, i) => div().flex_1().text_center().text_size(11).text_color(i === at ? t.foreground : t.muted).child(e))));
  }

  row(t, a, b) {
    return h_flex().justify_between().child(div().text_color(t.muted).text_size(12).child(a)).child(div().text_color(t.foreground).text_size(12).child(b));
  }
}
