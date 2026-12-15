// Worklog: what the agents did, day by day. One mod, two parts (props.part):
//
//   (none)    the side panel: week strip, filters, the day card and the timeline.
//   "status"  the status bar chip. It is also the recorder (recorder.js): it must stay in the layout.
//
// Colors come from the theme; there is no theme switch of its own.
// Hide Names (shared `names.hidden`) draws made-up names and no report text.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, TextView, InputState, Input } from "gpui-base";
import { theme, agents, panes, layout, run, shared, nextCommand, watchFolder, exec, checking, props, notify, window, home, appHome } from "herdr";
import * as store from "./store.js";
import * as alias from "./alias.js";
import { Recorder } from "./recorder.js";
import { tr } from "./i18n.js";
import { summarize, model } from "./summary.js";

const ICON = (name) => `mods/worklog/${name}.svg`;
const CHEVRON = (side) => `mods/workspace-chrome/chevron-${side}.svg`;
// A theme color made translucent, for soft fills.
const soft = (color, alpha = "22") => (/^#[0-9a-f]{6}/i.test(color) ? `${color.slice(0, 7)}${alpha}` : color);
const CLEAR = "#00000000";
// The summary text as { lead, sections: [{ name, items: [{ tag, text }] }] }. Takes the asked-for
// format ("## project", "feito: ...", "falta: ...") and plain markdown alike.
function parseSummary(text) {
  let lead = "";
  const sections = [];
  for (const raw of String(text).split("\n")) {
    const line = raw.replace(/\*\*|__|`/g, "").trim();
    if (!line || /^-{3,}$/.test(line)) continue;
    const heading = /^#{1,6}\s*(.+)$/.exec(line);
    const bullet = /^(?:[-*•]|\d+\.)\s+(.+)$/.exec(line);
    const body = bullet ? bullet[1] : line;
    const tagged = /^(feito|falta)\s*:\s*(.+)$/i.exec(body);
    if (heading) sections.push({ name: heading[1].replace(/:$/, ""), items: [] });
    else if (!lead && !sections.length && !bullet && !tagged) lead = line;
    else if (!bullet && !tagged && line.length < 40 && !/[.!?]$/.test(line)) sections.push({ name: line.replace(/:$/, ""), items: [] });
    else {
      if (!sections.length) sections.push({ name: "", items: [] });
      sections[sections.length - 1].items.push(tagged ? { tag: tagged[1].toLowerCase(), text: tagged[2] } : { tag: null, text: body });
    }
  }
  return { lead, sections: sections.filter((x) => x.items.length) };
}

// The summary as markdown to paste elsewhere: "feito:" and "falta:" lines become list items.
function summaryMarkdown(label, text) {
  const body = String(text).split("\n").map((line) => line.replace(/^\s*(feito|falta)\s*:/i, "- $1:")).join("\n").trim();
  return `# ${tr("Day summary · {label}", { label })}\n\n${body}\n`;
}

const find = (n, id) => (n?.id === id ? n : (n?.children ?? []).map((c) => find(c, id)).find(Boolean));

function togglePanel() {
  const panel = find(layout(), "panel"), body = find(layout(), "panel-body");
  if (!find(body, "worklog")) return notify({ title: tr("Worklog is not in this layout"), body: tr("This layout has no Worklog panel.") });
  if (!panel.hidden && body.active === "worklog") run("layout.hide", { id: "panel" });
  else { run("layout.select", { stack: "panel-body", child: "worklog" }); run("layout.show", { id: "panel" }); }
}

export default class Worklog extends View {
  init(p, cx) {
    this.part = props()?.part ?? p?.part ?? "panel";
    this.day = store.today();
    this.days = {};          // day -> entries
    this.summaries = {};     // day -> summary
    this.filter = { project: null, time: "any", agent: null, kind: null, session: null };
    this.menu = null;        // "project" | "time" | "more" | "calendar" | "move"
    this.selected = null;    // { day, id }
    this.page = "log";       // "log" | "guide"
    this.month = this.day;   // the month the calendar shows
    this.renaming = null;
    this.moving = false;
    this.summarizing = null;
    this.summaryShut = null;  // the day whose summary box was folded
    this.copied = null;      // `at` of the summary last copied
    this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: tr("Name") });
    this.input.on("submit", (_e, cx) => this.saveInput(cx));
    this.input.on("change", (_e, cx) => cx.notify());

    if (this.part === "status" || this.part === "recorder") {
      this.recorder = new Recorder();
      if (checking()) return;
      cx.spawn(async (cx) => { await this.recorder.start(cx); cx.notify(); });
      cx.timer.every(2000, (cx) => { this.recorder.sync(cx); });
      cx.timer.every(30000, (cx) => cx.notify());
      cx.spawn(async (cx) => {
        for (;;) {
          const c = await nextCommand();
          if (c === "panel") togglePanel();
          cx.notify();
        }
      });
      return;
    }
    if (checking()) return;
    this.reload(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        try { await watchFolder(store.dir()); } catch { return; }
        await this.reload(cx);
      }
    });
    // Durations of what is still running, and a new day.
    cx.timer.every(30000, (cx) => {
      if (window()?.visible === false) return;
      this.reload(cx);
    });
  }

  // ---- data ----

  // The days the screen needs: the week strip and the month's dots.
  wanted() {
    const out = new Set();
    const monday = store.weekStart(this.day);
    for (let i = 0; i < 7; i++) out.add(store.addDays(monday, i));
    const first = `${this.month.slice(0, 7)}-01`;
    for (let i = -6; i < 37; i++) out.add(store.addDays(first, i));
    out.add(store.today());
    return [...out];
  }

  async reload(cx) {
    if (this.loading) { this.again = true; return; }
    this.loading = true;
    try {
      do {
        this.again = false;
        for (const day of this.wanted()) {
          this.days[day] = (await store.readDay(day)).data.entries;
        }
        this.summaries[this.day] = await store.readSummary(this.day);
        cx.notify();
      } while (this.again);
    } finally { this.loading = false; }
  }

  entries(day) {
    return (this.days[day] ?? []).filter((e) => store.matches(e, this.filter)).slice().reverse();
  }

  current() {
    if (!this.selected) return null;
    return (this.days[this.selected.day] ?? []).find((e) => e.id === this.selected.id) ?? null;
  }

  // ---- actions ----

  go(day, cx) {
    this.day = day; this.month = day; this.selected = null; this.menu = null; this.renaming = null;
    cx.spawn(async (cx) => this.reload(cx));
    cx.notify();
  }

  step(n, cx) { this.go(store.addDays(this.day, n), cx); }

  back(cx) {
    if (this.menu) this.menu = null;
    else if (this.renaming || this.moving) { this.renaming = null; this.moving = false; }
    else if (this.page === "guide") this.page = "log";
    else if (this.selected) this.selected = null;
    cx.notify();
  }

  key(e, cx) {
    if (this.renaming || this.moving) { if (e.key === "escape") this.back(cx); return; }
    if (e.key === "left") this.step(-1, cx);
    else if (e.key === "right") this.step(1, cx);
    else if (e.key === "t") this.go(store.today(), cx);
    else if (e.key === "escape") this.back(cx);
    else return;
    cx.stop_propagation();
  }

  saveInput(cx) {
    const e = this.current(), value = (this.input.value() ?? "").trim();
    if (e) {
      const day = this.selected.day, type = this.moving ? "move" : "rename";
      if (type === "move") e.movedTo = value || undefined; else e.renamed = value || undefined;
      cx.spawn(async () => {
        await store.send(type === "move" ? { type, day, id: e.id, project: value } : { type, day, id: e.id, title: value });
      });
    }
    this.renaming = null; this.moving = false;
    this.input.blur();
    cx.notify();
  }

  startInput(value, kind, cx) {
    this.input.set_value(value);
    this.renaming = kind === "rename" ? this.selected.id : null;
    this.moving = kind === "move";
    this.input.focus();
    cx.notify();
  }

  summarizeDay(cx) {
    const day = this.day, entries = this.days[day] ?? [];
    if (this.summarizing || !entries.length) return;
    this.summarizing = day;
    cx.notify();
    cx.spawn(async (cx) => {
      try { await summarize(day, entries); this.summaries[day] = await store.readSummary(day); }
      catch (err) { notify({ title: tr("Couldn't summarize the day"), body: String(err?.message ?? err), level: "error" }); }
      this.summarizing = null;
      cx.notify();
    });
  }

  // ---- names (Hide Names) ----

  hidden() { return shared("names.hidden") === true; }
  project(name) { return this.hidden() ? alias.project(name) : name; }
  title(e) { return this.hidden() ? alias.title(store.titleOf(e)) : store.titleOf(e); }
  branch(name) { return this.hidden() ? alias.branch(name) : name; }

  // ---- small pieces ----

  iconButton(t, id, icon, tip, action) {
    return div().id(id).size(24).flex_none().flex().items_center().justify_center().rounded(6).cursor_pointer()
      .text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(tip).on_click(action).child(svg(icon).size(14));
  }

  pill(t, id, label, on, action, drop = false) {
    return h_flex().id(id).h(26).px(10).gap(5).flex_none().items_center().rounded_full()
      .bg(on ? soft(t.accent) : t.raised).text_size(11.8).text_color(on ? t.accent : t.muted).cursor_pointer()
      .hover((s) => s.bg(on ? soft(t.accent, "33") : t.selected).text_color(on ? t.accent : t.foreground)).on_click(action)
      .child(div().max_w(120).truncate().child(label))
      .when(drop, (el) => el.child(svg(CHEVRON("down")).size(11).flex_none()));
  }

  chip(t, text, max = 130, color = null) {
    return h_flex().max_w(max).h(18).px(7).gap(5).items_center().rounded(5)
      .bg(color ? soft(color, "1c") : t.raised).text_size(10.5).text_color(color ?? t.muted)
      .child(div().min_w(0).truncate().child(text));
  }

  menuList(t, items) {
    // As tall as its rows; only a list taller than MAX gets a fixed height and a scrollbar (a
    // scroll area takes all the height it is allowed, so it can't size itself to a short list).
    const MAX = 260;
    const natural = items.reduce((sum, x) => sum + (x.head ? 22 : 26), 10);
    return v_flex().id("wl-menu").flex_none().p(4).rounded(10).border_1().border_color(t.border).bg(t.popover)
      .when(natural > MAX, (el) => el.h(MAX).overflow_y_scrollbar())
      .children(items.map(({ id, label, on, pick, head }) => head
        ? div().h(22).px(8).pt(6).flex_none().text_size(10).text_color(t.dim).child(head.toUpperCase())
        : h_flex().id(id).h(26).flex_none().px(8).gap(8).items_center().rounded(6).cursor_pointer().hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => { pick(); this.menu = null; this.selected = null; cx.notify(); })
          .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(on ? t.accent : t.foreground).child(label))
          .when(Boolean(on), (el) => el.child(svg("mods/workspace-chrome/check.svg").size(12).text_color(t.accent)))));
  }

  // The values seen in the loaded days, for the filter menus.
  seen(read) {
    const out = new Map();
    for (const day of Object.values(this.days)) for (const e of day) { const [k, label] = read(e) ?? []; if (k) out.set(k, label ?? k); }
    return [...out].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  }

  openMenu(name, cx) { this.menu = this.menu === name ? null : name; cx.notify(); }

  filters(t) {
    const f = this.filter;
    const time = store.TIMES.find((x) => x.id === f.time);
    return h_flex().flex_none().gap(6).items_center()
      .child(this.pill(t, "wl-f-project", f.project ? this.project(f.project) : tr("Projects"), Boolean(f.project), (_e, cx) => this.openMenu("project", cx), true))
      .child(this.pill(t, "wl-f-time", f.time === "any" ? tr("Time") : tr(time.label), f.time !== "any", (_e, cx) => this.openMenu("time", cx), true))
      .child(this.pill(t, "wl-f-more", tr("More"), Boolean(f.agent || f.kind || f.session), (_e, cx) => this.openMenu("more", cx), true));
  }

  filterMenu(t) {
    const f = this.filter;
    if (this.menu === "project") {
      return this.menuList(t, [{ id: "wl-p-all", label: tr("All projects"), on: !f.project, pick: () => { f.project = null; } },
        ...this.seen((e) => [store.projectOf(e), this.project(store.projectOf(e))]).map(([k, label]) => ({ id: `wl-p-${k}`, label, on: f.project === k, pick: () => { f.project = k; } }))]);
    }
    if (this.menu === "time") {
      return this.menuList(t, store.TIMES.map((x) => ({ id: `wl-t-${x.id}`, label: tr(x.label), on: f.time === x.id, pick: () => { f.time = x.id; } })));
    }
    if (this.menu === "more") {
      return this.menuList(t, [
        { id: "wl-clear", label: tr("Clear filters"), pick: () => { this.filter = { project: null, time: "any", agent: null, kind: null, session: null }; } },
        { head: tr("Agent") },
        ...this.seen((e) => [e.agent]).map(([k]) => ({ id: `wl-a-${k}`, label: k, on: f.agent === k, pick: () => { f.agent = f.agent === k ? null : k; } })),
        { head: tr("Type") },
        ...Object.entries(store.KIND_WORDS).map(([k, label]) => ({ id: `wl-k-${k}`, label: tr(label), on: f.kind === k, pick: () => { f.kind = f.kind === k ? null : k; } })),
        ...(f.session ? [{ head: tr("Session") }, { id: "wl-s-off", label: tr("Only session {id}", { id: f.session }), on: true, pick: () => { f.session = null; } }] : []),
      ]);
    }
    return null;
  }

  header(t) {
    return h_flex().flex_none().h(58).pt(16).pl(14).pr(10).gap(4).items_center()
      .child(h_flex().flex_1().min_w(0).gap(8).items_center()
        .child(div().truncate().text_size(13).font_semibold().text_color(t.foreground).child(tr("Worklog"))))
      .child(this.iconButton(t, "wl-prev", CHEVRON("left"), tr("Previous day (←)"), (_e, cx) => this.step(-1, cx)))
      .child(div().id("wl-date").px(6).h(24).flex().flex_none().items_center().rounded(6).text_size(12.5).text_color(t.foreground).cursor_pointer()
        .hover((s) => s.bg(t.hover)).tooltip(tr("Calendar")).on_click((_e, cx) => this.openMenu("calendar", cx)).child(store.dayLabel(this.day)))
      .child(this.iconButton(t, "wl-next", CHEVRON("right"), tr("Next day (→)"), (_e, cx) => this.step(1, cx)));
  }

  dots(t, day, on) {
    const n = Math.min(3, (this.days[day] ?? []).length);
    return h_flex().h(4).gap(2).justify_center().children(Array.from({ length: n }, () => div().size(4).rounded_full().bg(on ? t.accent : t.dim)));
  }

  week(t) {
    const monday = store.weekStart(this.day), now = store.today();
    return h_flex().flex_none().gap(3).p(3).rounded(12).bg(t.surface).children(store.WEEK_NAMES.map((name, i) => {
      const day = store.addDays(monday, i), on = day === this.day;
      return v_flex().id(`wl-w-${i}`).flex_1().h(50).gap(3).items_center().justify_center().rounded(9)
        .bg(on ? soft(t.accent, "26") : CLEAR).cursor_pointer().hover((s) => s.bg(on ? soft(t.accent, "33") : t.raised))
        .on_click((_e, cx) => this.go(day, cx))
        .child(div().text_size(9.5).text_color(on ? t.accent : t.dim).child(tr(name)))
        .child(div().text_size(13.5).font_semibold().text_color(on || day === now ? t.accent : day > now ? t.dim : t.foreground).child(String(Number(day.slice(8)))))
        .child(this.dots(t, day, on));
    }));
  }

  calendar(t) {
    const first = `${this.month.slice(0, 7)}-01`, start = store.weekStart(first), now = store.today();
    const shift = (n, cx) => {
      const d = new Date(store.parseDay(first)); d.setMonth(d.getMonth() + n);
      this.month = store.dayKey(d.getTime());
      cx.spawn(async (cx) => this.reload(cx));
      cx.notify();
    };
    const cell = (child) => div().flex_1().h(24).flex().items_center().justify_center().child(child);
    const rows = [];
    for (let w = 0; w < 6; w++) {
      const days = Array.from({ length: 7 }, (_x, i) => store.addDays(start, w * 7 + i));
      if (w > 3 && days[0].slice(0, 7) !== first.slice(0, 7)) break;
      rows.push(h_flex().children(days.map((day) => {
        const mine = day.slice(0, 7) === first.slice(0, 7), on = day === this.day;
        return cell(div().id(`wl-c-${day}`).size(22).flex().items_center().justify_center().rounded_full().cursor_pointer()
          .when(on, (el) => el.bg(t.accent))
          .when(!on && (this.days[day] ?? []).length > 0, (el) => el.bg(t.selected))
          .hover((s) => s.border_1().border_color(t.accent))
          .on_click((_e, cx) => this.go(day, cx))
          .text_size(11.5).text_color(on ? t.accent_foreground : day === now ? t.accent : mine ? t.foreground : t.dim)
          .child(mine ? String(Number(day.slice(8))) : ""));
      })));
    }
    return v_flex().flex_none().gap(2)
      .child(h_flex().gap(4).items_center()
        .child(div().flex_1().text_size(12.5).font_semibold().text_color(t.foreground).child(store.monthLabel(first)))
        .child(this.iconButton(t, "wl-m-prev", CHEVRON("left"), tr("Previous month"), (_e, cx) => shift(-1, cx)))
        .child(this.iconButton(t, "wl-m-next", CHEVRON("right"), tr("Next month"), (_e, cx) => shift(1, cx))))
      .child(h_flex().children(store.WEEK_LETTERS.map((l) => cell(div().text_size(10).text_color(t.dim).child(tr(l))))))
      .children(rows);
  }

  stat(t, value, label) {
    return v_flex().flex_1().min_w(0).gap(1)
      .child(div().truncate().text_size(19).font_semibold().text_color(t.foreground).child(value))
      .child(div().truncate().text_size(10.5).text_color(t.dim).child(label));
  }

  // The day at a glance.
  card(t) {
    const list = this.entries(this.day), sum = store.totals(list), summary = this.summaries[this.day];
    const busy = this.summarizing === this.day;
    return v_flex().id("wl-card").flex_none().p(14).gap(12).rounded(12).bg(t.surface).border_1().border_color(t.border)
      .child(h_flex().items_center()
        .child(div().flex_1().text_size(10.5).font_semibold().text_color(t.dim).child(this.day === store.today() ? tr("TODAY") : store.dayLabel(this.day).toUpperCase()))
        .when(model() !== "off" && (this.days[this.day] ?? []).length > 0, (el) => el.child(div().id("wl-summarize").h(22).px(9).flex().items_center().rounded_full()
          .bg(soft(t.accent)).text_size(11.5).text_color(busy ? t.dim : t.accent).cursor_pointer().hover((s) => s.bg(soft(t.accent, "3a")))
          .tooltip(tr("Summarizes the day with {model}. Uses a bit of the account limit.", { model: model() === "auto" ? tr("the lightest model available") : model().split(":")[1] }))
          .on_click((_e, cx) => { this.summaryShut = null; this.summarizeDay(cx); }).child(busy ? tr("Summarizing…") : summary ? tr("Refresh") : tr("Summarize")))))
      .child(h_flex().gap(8)
        .child(this.stat(t, String(sum.entries), tr(sum.entries === 1 ? "entry" : "entries")))
        .child(this.stat(t, String(sum.projects), tr(sum.projects === 1 ? "project" : "projects")))
        .child(this.stat(t, sum.entries ? store.duration(sum.active) : "—", tr("active"))));
  }

  summaryItem(t, item, i) {
    const tone = item.tag === "feito" ? t.done : item.tag === "falta" ? t.working : null;
    return div().flex().flex_row().flex_none().gap(8)
      .child(div().w(36).flex_none().pt(1).flex().flex_col()
        .child(tone
          ? div().h(16).flex().items_center().justify_center().rounded(4).bg(soft(tone, "1f")).text_size(9.5).font_semibold().text_color(tone).child(tr(item.tag === "falta" ? "todo" : "done"))
          : div().h(16).flex().items_center().justify_center().child(div().size(4).rounded_full().bg(t.dim))))
      .child(div().flex_1().min_w(0).text_size(12).line_height(1.45).text_color(t.muted).child(item.text));
  }

  summaryActions(t, summary) {
    const day = this.day, copied = this.copied === summary.at;
    return h_flex().gap(6).items_center()
      .when(model() !== "off", (el) => el.child(this.pill(t, "wl-sum-redo", this.summarizing === day ? tr("Summarizing…") : tr("Regenerate"), false, (_e, cx) => this.summarizeDay(cx))))
      .child(this.pill(t, "wl-sum-copy", copied ? tr("Copied") : tr("Copy MD"), copied, (_e, cx) => {
        cx.write_to_clipboard(summaryMarkdown(store.dayLabel(day), summary.text));
        this.copied = summary.at;
        cx.notify();
      }));
  }

  // The day's summary: its own box, the headline first and then one block per project.
  summaryBox(t) {
    const summary = this.summaries[this.day];
    if (!summary?.text || this.hidden()) return null;
    const { lead, sections } = parseSummary(summary.text);
    const shut = this.summaryShut === this.day;
    return v_flex().flex_none().rounded(12).bg(soft(t.accent, "0f")).border_1().border_color(soft(t.accent, "40"))
      .child(h_flex().id("wl-sum-head").h(34).px(12).gap(7).items_center().cursor_pointer()
        .on_click((_e, cx) => { this.summaryShut = shut ? null : this.day; cx.notify(); })
        .child(div().w(3).h(13).flex_none().rounded_full().bg(t.accent))
        .child(div().flex_1().text_size(11.8).font_semibold().text_color(t.foreground).child(tr("Day summary")))
        .child(div().text_size(10.5).text_color(t.dim).child(store.hhmm(summary.at)))
        .child(svg(CHEVRON(shut ? "right" : "down")).size(12).text_color(t.dim)))
      .when(!shut, (el) => el.child(v_flex().px(12).pb(12).gap(10)
        .when(Boolean(lead), (x) => x.child(div().text_size(13).line_height(1.45).text_color(t.foreground).child(lead)))
        .children(sections.map((section) => v_flex().p(10).gap(7).rounded(9).bg(t.background)
          .when(Boolean(section.name), (x) => x.child(h_flex().gap(6).items_center()
            .child(div().size(7).flex_none().rounded_full().bg(store.colorOf(section.name, t)))
            .child(div().flex_1().min_w(0).truncate().text_size(11.8).font_semibold().text_color(t.foreground).child(section.name))))
          .children(section.items.map((item, i) => this.summaryItem(t, item, i)))))
        .child(this.summaryActions(t, summary))));
  }

  working(t) {
    const list = agents().filter((a) => a.status === "working");
    if (!list.length) return null;
    const names = [...new Set(list.map((a) => this.project(a.space_name)))].join(", ");
    return h_flex().flex_none().h(30).px(10).gap(8).items_center().rounded(8).bg(soft(t.done, "14")).text_size(11.8)
      .child(div().size(7).flex_none().rounded_full().bg(t.done).loop("opacity", { from: 0.35, to: 1, period: 1400 }))
      .child(div().flex_none().text_color(t.done).child(tr("{n} working", { n: list.length })))
      .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(names));
  }

  row(t, day, e, last) {
    const state = store.stateOf(e), live = state === "working";
    const color = store.colorOf(store.projectOf(e), t);
    const on = this.selected?.id === e.id;
    const body = e.report && !this.hidden() ? e.report.body?.split("\n").find((l) => l.trim())?.replace(/^[#*\- ]+/, "") : null;
    const stateColor = live ? t.done : state === "failed" ? t.blocked : state === "blocked" || state === "partial" ? t.working : t.dim;
    return div().id(`wl-e-${e.id}`).flex().flex_row().flex_none().gap(8)
      .cursor_pointer()
      .on_click((_e, cx) => { this.selected = { day, id: e.id }; this.renaming = null; this.moving = false; this.menu = null; cx.notify(); })
      .child(div().w(34).flex_none().pt(10).text_size(10.8).text_color(t.dim).child(store.hhmm(e.start)))
      .child(v_flex().w(14).flex_none().items_center()
        .child(div().w(1).h(10).bg(CLEAR))
        .child(div().size(14).flex_none().flex().items_center().justify_center().rounded_full().bg(live ? soft(color, "40") : CLEAR)
          .child(div().size(7).rounded_full().bg(color)))
        .child(div().w(1).flex_1().bg(last ? CLEAR : t.border)))
      .child(div().flex().flex_col().flex_1().min_w(0).pb(6)
        .child(v_flex().id(`wl-eb-${e.id}`).p(8).gap(5).rounded(9).bg(on ? t.selected : CLEAR).hover((s) => s.bg(on ? t.selected : t.raised))
          .child(div().truncate().text_size(12.8).font_semibold().text_color(t.foreground).child(this.title(e)))
          .when(Boolean(body), (el) => el.child(div().truncate().text_size(11.5).text_color(t.muted).child(body)))
          .child(h_flex().gap(5).items_center().flex_wrap()
            .child(this.chip(t, this.project(store.projectOf(e)), 120, color))
            .when(Boolean(e.branch), (el) => el.child(this.chip(t, this.branch(e.branch), 90)))
            .when(Boolean(e.report?.kind), (el) => el.child(this.chip(t, tr(store.KIND_WORDS[e.report.kind] ?? "relato"), 80)))
            .child(div().flex_1())
            .child(div().flex_none().text_size(10.8).text_color(stateColor)
              .child(live ? tr("now · {d}", { d: store.duration(Date.now() - e.start) }) : state === "done" ? store.duration(e.end - e.start) : `${tr(store.STATE_WORDS[state] ?? state)} · ${store.duration(e.end - e.start)}`)))));
  }

  timeline(t, day) {
    const list = this.entries(day);
    if (!list.length) {
      const hiddenByFilter = store.filtered(this.filter) && (this.days[day] ?? []).length;
      return v_flex().flex_none().py(28).gap(8).items_center()
        .child(svg(ICON("worklog")).size(22).text_color(t.dim))
        .child(div().text_size(12.5).text_color(t.muted).child(tr(hiddenByFilter ? "Nothing matches these filters" : "Nothing on this day")))
        .when(!hiddenByFilter, (el) => el.child(div().text_size(11).text_color(t.dim).child(tr("Agent work shows up here."))));
    }
    return v_flex().flex_none().children(list.map((e, i) => this.row(t, day, e, i === list.length - 1)));
  }

  section(t, label) {
    return div().flex_none().pt(8).text_size(10.5).font_semibold().text_color(t.dim).child(label.toUpperCase());
  }

  button(t, id, label, action) {
    return div().id(id).h(30).flex_none().flex().items_center().justify_center().rounded(8).border_1().border_color(t.border)
      .text_size(12.5).text_color(t.foreground).cursor_pointer().hover((s) => s.bg(t.hover)).on_click(action).child(label);
  }

  detail(t) {
    const e = this.current();
    if (!e) return null;
    const state = store.stateOf(e), r = e.report, hidden = this.hidden();
    const alive = e.terminal && panes().some((p) => p.terminal === e.terminal);
    const range = `${store.hhmm(e.start)} – ${e.end == null ? tr("now") : store.hhmm(e.end)} · ${tr(store.STATE_WORDS[state] ?? state)} · ${store.duration((e.end ?? Date.now()) - e.start)}`;
    const mono = (text, i) => div().flex_none().truncate().font_family("Geist Mono").text_size(11).text_color(t.muted).child(text);
    const field = () => div().flex_none().h(32).px(8).flex().items_center().rounded(8).border_1().border_color(t.accent)
      .child(Input.new(this.input).w_full().text_size(13).text_color(t.foreground));
    const files = e.files ?? [], dirty = e.uncommitted ?? [];
    return v_flex().flex_none().gap(8)
      .child(h_flex().items_center().gap(6)
        .child(this.iconButton(t, "wl-back", CHEVRON("left"), tr("Back (Esc)"), (_ev, cx) => { this.selected = null; this.renaming = null; this.moving = false; cx.notify(); }))
        .child(div().flex_1().text_size(12).text_color(t.dim).child(store.dayLabel(this.selected.day))))
      .child(div().text_size(12).text_color(state === "working" ? t.done : t.muted).child(range))
      .child(this.renaming === e.id ? field()
        : div().id("wl-title").text_size(17).font_semibold().text_color(t.foreground).cursor_pointer().tooltip(tr("Click to rename; Enter saves"))
          .on_click((_ev, cx) => { if (!hidden) this.startInput(store.titleOf(e), "rename", cx); }).child(this.title(e)))
      .child(h_flex().flex_wrap().gap(4)
        .child(this.chip(t, this.project(store.projectOf(e)), 260))
        .when(Boolean(e.branch), (el) => el.child(this.chip(t, this.branch(e.branch), 260)))
        .child(this.chip(t, e.agent))
        .when(Boolean(e.terminal), (el) => el.child(this.chip(t, tr("session {id}", { id: e.terminal }))))
        .children((r?.labels ?? []).map((l) => this.chip(t, hidden ? tr("label") : l))))
      .when(Boolean(r?.body) && !hidden, (el) => el.child(this.section(t, tr("Report")))
        .child(div().text_size(12.5).text_color(t.foreground).child(TextView.markdown(`wl-body-${e.id}-${r.at}`, r.body).raw_html(false))))
      .when(Boolean(r?.next?.length) && !hidden, (el) => el.child(this.section(t, tr("To do")))
        .children(r.next.map((n) => div().text_size(12.5).text_color(t.working).child(`• ${n}`))))
      .when(Boolean(r?.links?.length) && !hidden, (el) => el.child(this.section(t, tr("Links")))
        .children(r.links.map((url, i) => div().id(`wl-l-${i}`).truncate().text_size(12).text_color(t.accent).cursor_pointer()
          .on_click((_ev, cx) => { if (/^https?:\/\//.test(url)) cx.spawn(async () => { await exec("open", [url]); }); }).child(url))))
      .when(Boolean(e.commits?.length) && !hidden, (el) => el.child(this.section(t, tr("Commits ({n})", { n: e.commits.length })))
        .children(e.commits.map((c, i) => mono(`${c.hash}  ${c.subject}`, i))))
      .when(files.length > 0 && !hidden, (el) => el.child(this.section(t, tr("Files in commits ({n})", { n: files.length }))).children(files.slice(0, 20).map(mono)))
      .when(dirty.length > 0 && !hidden, (el) => el.child(this.section(t, tr("Uncommitted at the end ({n})", { n: dirty.length }))).children(dirty.slice(0, 20).map(mono)))
      .when(Boolean(e.cwd) && !hidden, (el) => el.child(this.section(t, tr("Folder"))).child(mono(e.cwd.replace(home(), "~"))))
      .child(div().h(4))
      .when(Boolean(alive), (el) => el.child(this.button(t, "wl-goto", tr("Go to agent"), () => {
        run("pane.focus", { terminal: e.terminal });
        if (find(layout(), "main-stack")) run("layout.select", { stack: "main-stack", child: "main" });
      })))
      .when(Boolean(e.terminal), (el) => el.child(this.button(t, "wl-session", tr("Show only this session"), (_ev, cx) => { this.filter.session = e.terminal; this.selected = null; cx.notify(); })))
      .when(this.moving, (el) => el.child(this.section(t, tr("Move to project (Enter saves)"))).child(field()))
      .when(!this.moving && !hidden, (el) => el.child(this.button(t, "wl-move", tr("Move to another project"), (_ev, cx) => this.startInput(store.projectOf(e), "move", cx))));
  }

  guide(t) {
    const hidden = this.hidden();
    const cli = `${hidden ? "~/…" : `${appHome().replace(home(), "~")}`}/mods/worklog`;
    const text = [
      tr("### Where entries come from"),
      tr("- **Captured:** each stretch of agent work in Herdr becomes an entry, with git commits and files."),
      tr("- **Reported:** the agent says what it did and what is left, with the `report` tool."),
      "",
      tr("### Finding work"),
      tr("- Pick a day in the week, or click the date for the calendar."),
      tr("- Filter by project and time and, under More, by agent, type or session."),
      tr("- Click an entry for details; click its title to rename it."),
      "",
      tr("### Keys"),
      tr("← → previous and next day · T today · Esc back"),
      "",
      tr("### Turn on reports (once)"),
      "```",
      `claude mcp add --scope user worklog -- python3 -I ${cli}/report.py`,
      "```",
      tr("To have agents report on their own, paste `AGENTS.md` (in this mod's folder) into your CLAUDE.md."),
    ].join("\n");
    return v_flex().flex_none().gap(8)
      .child(h_flex().items_center().gap(6)
        .child(this.iconButton(t, "wl-guide-back", CHEVRON("left"), tr("Back (Esc)"), (_e, cx) => { this.page = "log"; cx.notify(); }))
        .child(div().text_size(13).font_semibold().text_color(t.foreground).child(tr("Guide"))))
      .child(div().text_size(12.5).text_color(t.foreground).child(TextView.markdown("wl-guide", text).raw_html(false).selectable(true)));
  }

  root(t) {
    return h_flex().size_full().bg(t.background).text_color(t.foreground)
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx))
      .on_mouse_down("left", () => { if (!this.renaming && !this.moving) this.handle.focus(); })
      .on_mouse_down("back", (_e, cx) => this.back(cx));
  }

  scroll(id) {
    return v_flex().id(id).flex_1().min_h(0).overflow_y_scrollbar().gap(10).pb(16);
  }

  panel(t) {
    const body = this.page === "guide" ? [this.guide(t)]
      : this.selected && this.current() ? [this.detail(t)]
        : [this.week(t), this.filters(t), this.filterMenu(t), this.card(t), this.summaryBox(t), this.working(t), this.timeline(t, this.day)];
    return this.root(t).overflow_hidden().child(v_flex().size_full().min_w(0)
      .child(this.header(t))
      .child(v_flex().flex_1().min_h(0).px(12).pt(10).gap(10)
        .when(this.menu === "calendar", (el) => el.child(this.calendar(t)))
        .child(this.scroll("wl-panel").children(body.filter(Boolean)))));
  }

  chipBar(t) {
    const n = this.recorder.days.get(store.today())?.data.entries.length ?? 0;
    return h_flex().id("wl-chip").size_full().px(10).gap(6).items_center().justify_end().bg(t.chrome).border_t(1).border_color(t.border)
      .text_size(11.8).text_color(t.muted).cursor_pointer().hover((s) => s.text_color(t.foreground))
      .tooltip(tr("Worklog: what the agents did today")).on_click(() => togglePanel())
      .child(svg(ICON("worklog")).size(13))
      .child(tr("{n} today", { n }));
  }

  render() {
    const t = theme();
    if (this.part === "recorder") return div();
    if (this.part === "status") return this.chipBar(t);
    return this.panel(t);
  }
}
