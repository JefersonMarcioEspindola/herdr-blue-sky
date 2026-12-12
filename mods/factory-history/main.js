// Histórico: as conversas do Claude Code desta máquina. Um clique retoma a conversa numa aba nova,
// na conta em que ela nasceu; se ainda está aberta, leva até a aba dela.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, spaces, panes, layout, run, exec, home, shared, notify, checking } from "herdr";
import * as accounts from "./accounts.js";
import * as alias from "./alias.js";
import { tr } from "./i18n.js";

const find = (n, id) => (n?.id === id ? n : (n?.children ?? []).map((c) => find(c, id)).find(Boolean));
const shown = () => find(layout(), "main-stack")?.active === "history";
const under = (path, root) => {
  const a = path.toLowerCase(), b = (root ?? "").replace(/\/+$/, "").toLowerCase();
  return Boolean(b) && (a === b || a.startsWith(`${b}/`));
};
const base = (path) => path.replace(/\/+$/, "").split("/").pop() || "~";

function ago(ms) {
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 60) return tr("{n}min ago", { n: Math.max(1, m) });
  if (m < 1440) return tr("{n}h ago", { n: Math.floor(m / 60) });
  const d = Math.floor(m / 1440);
  return d === 1 ? tr("yesterday") : tr("{n} days ago", { n: d });
}

export default class FactoryHistory extends View {
  init(_props, cx) {
    this.list = null;
    this.failed = null;
    this.all = localStorage.getItem("history.all") === "1";
    this.limit = 60;
    this.input = InputState.new({ placeholder: tr("Search by title, folder or branch…") });
    this.input.on("change", (_e, cx) => cx.notify());
    if (checking()) return;
    this.load(cx);
    // Enquanto a tela está à mostra, relê a cada 10 s; ao voltar para ela, relê na hora.
    cx.timer.every(1000, (cx) => {
      const on = shown();
      if (on && (!this.was || Date.now() - this.read > 10000)) this.load(cx);
      this.was = on;
    });
  }

  load(cx) {
    if (this.loading) return;
    this.loading = true;
    this.read = Date.now();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${home()}/.config/herdr-app/mods/factory-history/history.py`], { timeout: 60000 });
        this.list = JSON.parse(r.stdout);
        this.failed = null;
      } catch (e) {
        this.failed = String(e?.message ?? e);
      }
      this.loading = false;
      cx.notify();
    });
  }

  open(s) {
    if (s.open) {
      if (s.terminal && panes().some((p) => p.terminal === s.terminal)) {
        run("pane.focus", { terminal: s.terminal });
        run("layout.select", { stack: "main-stack", child: "main" });
      } else {
        notify({ title: tr("That session is already open"), body: tr("It is running outside Herdr's tabs, so I didn't open another one on top."), level: "info" });
      }
      return;
    }
    const agy = s.tool === "agy";
    const argv = accounts.argvFor(accounts.account(s.account, agy ? "agy" : "claude"), agy ? ["agy", "--conversation", s.id] : ["claude", "--resume", s.id], home());
    const name = s.title.split(" ").slice(0, 6).join(" ").slice(0, 44);
    const space = spaces().filter((p) => !p.machine && under(s.cwd, p.folder))
      .sort((a, b) => b.folder.length - a.folder.length)[0];
    if (space) run("tab.new", { space: space.id, folder: s.cwd, argv, name });
    else run("space.new", { machine: "", folder: s.cwd, argv, tab: name });
    run("layout.select", { stack: "main-stack", child: "main" });
  }

  chip(t, id, label, on, action) {
    return div().id(id).h(26).px(10).flex().items_center().rounded(6).text_size(12).cursor_pointer()
      .text_color(on ? t.foreground : t.muted).when(on, (el) => el.bg(t.selected))
      .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(action).child(label);
  }

  row(t, s, hidden) {
    const folder = hidden ? alias.project(base(s.cwd)) : base(s.cwd);
    const title = hidden ? alias.label(s.title, s.tool === "agy" ? "Antigravity" : "Claude Code") : s.title;
    return h_flex().id(`h-${s.account}-${s.id}`).h(40).flex_none().px(12).gap(10).items_center().rounded(8)
      .cursor_pointer().hover((x) => x.bg(t.hover))
      .tooltip(s.open ? tr("Go to this session's tab") : tr("Resume in a new tab"))
      .on_click(() => this.open(s))
      .child(div().size(7).flex_none().rounded_full().when(s.open, (el) => el.bg(t.accent)).when(!s.open, (el) => el.border_1().border_color(t.dim)))
      .child(div().flex_1().min_w(0).truncate().text_size(13).text_color(t.foreground).child(title))
      .child(div().flex_none().max_w(150).truncate().text_size(11).text_color(t.dim).child(folder))
      .when(Boolean(s.branch) && !hidden, (el) => el.child(div().flex_none().max_w(110).truncate().font_family("Geist Mono").text_size(10.5).text_color(t.dim).child(s.branch)))
      .child(s.tool === "agy" ? div().flex_none().text_size(10.5).text_color(t.dim).child("Antigravity") : accounts.mark(accounts.account(s.account), t, hidden, `hm-${s.account}-${s.id}`))
      .child(div().flex_none().w(76).text_size(11).text_color(t.dim).child(ago(s.at)))
      .child(div().flex_none().w(62).text_size(11.5).text_color(t.accent).child(s.open ? tr("go to tab") : tr("resume")));
  }

  render() {
    const t = theme();
    const hidden = shared("names.hidden") === true;
    const space = spaces().find((s) => s.active);
    const query = (this.input.value() ?? "").trim().toLowerCase();
    const list = (this.list ?? [])
      .filter((s) => this.all || under(s.cwd, space?.folder))
      .filter((s) => !query || `${s.title} ${s.cwd} ${s.branch ?? ""}`.toLowerCase().includes(query));
    const midnight = new Date().setHours(0, 0, 0, 0);
    const groups = [[tr("Open now"), (s) => s.open], [tr("Today"), (s) => s.at >= midnight],
      [tr("Last 7 days"), (s) => s.at >= midnight - 6 * 86400000], [tr("Earlier"), () => true]];
    const rows = [];
    let rest = list.slice(0, this.limit);
    for (const [label, test] of groups) {
      const mine = rest.filter(test);
      rest = rest.filter((s) => !test(s));
      if (!mine.length) continue;
      rows.push(div().px(12).pt(14).pb(4).flex_none().text_size(10.5).font_medium().text_color(t.dim).child(label.toUpperCase()));
      rows.push(...mine.map((s) => this.row(t, s, hidden)));
    }
    const project = space ? (hidden ? alias.project(space.name) : space.name) : tr("This project");
    const empty = this.failed ? tr("Couldn't read the history: {err}", { err: this.failed })
      : !this.list ? tr("Reading your conversations…")
      : !list.length ? (this.all ? tr("No conversations found.") : tr("No conversations in this project. See All.")) : null;
    return v_flex().size_full().bg(t.background).rounded(10).overflow_hidden().border_1().border_color(t.border).items_center()
      .child(v_flex().size_full().max_w(920).px(20).pt(22).gap(10)
        .child(h_flex().flex_none().gap(8).items_center()
          .child(div().flex_1().min_w(0).truncate().text_size(22).text_color(t.foreground).child(tr("History")))
          .child(this.chip(t, "history-mine", project, !this.all, (_e, cx) => this.scope(false, cx)))
          .child(this.chip(t, "history-all", tr("All"), this.all, (_e, cx) => this.scope(true, cx))))
        .child(div().flex_none().h(34).px(10).flex().items_center().rounded(8).border_1().border_color(t.border)
          .child(Input.new(this.input).w_full().text_size(13).text_color(t.foreground)))
        .child(v_flex().id("history-list").flex_1().min_h(0).overflow_y_scrollbar().pb(16)
          .when(Boolean(empty), (el) => el.child(div().px(12).py(20).text_size(13).text_color(t.muted).child(empty)))
          .children(rows)
          .when(list.length > this.limit, (el) => el.child(div().id("history-more").flex_none().mt(8).h(32).flex().items_center().justify_center()
            .rounded(8).text_size(12).text_color(t.accent).cursor_pointer().hover((s) => s.bg(t.hover))
            .on_click((_e, cx) => { this.limit += 60; cx.notify(); })
            .child(tr("Show more ({n})", { n: list.length - this.limit }))))));
  }

  scope(all, cx) {
    this.all = all;
    this.limit = 60;
    localStorage.setItem("history.all", all ? "1" : "0");
    cx.notify();
  }
}
