// The factory sidebar: the window's top row, its fixed actions, workstreams
// (spaces) and sessions (tabs) grouped by recency, and the person's footer.
// The layout places three copies of this mod: part "head", "nav" and "foot";
// a fourth part, "list", holds workstreams and sessions.
//
// Clicks: a workstream selects its space, a session selects its tab and shows
// the work area. The flower goes back to the home screen.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, agents, panes, machines, run, openOverlay, theme, layout, window, home, props, shared, setShared, nextCommand, updates, settings, exec, focused, checking } from "herdr";
import * as accounts from "./accounts.js";
import * as alias from "./alias.js";
import { tr } from "./i18n.js";

const I = (name) => `mods/workspace-chrome/${name}.svg`;
const RAIL_ICON_SIZE = 18;

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The rail goes by the sidebar's width, so dragging its edge narrows it too.
const rail = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;
const stack = () => find(layout(), "main-stack");
const startSession = () => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 });

function showWork() {
  if ((stack()?.active ?? "main") !== "main") run("layout.select", { stack: "main-stack", child: "main" });
}
// Return to the last expanded width after the icon rail.
function toggleRail() {
  if (rail()) {
    const width = shared("factory.rail.width");
    run("layout.resize", { id: "sidebar", px: typeof width === "number" && width >= 160 ? width : 300 });
  } else {
    setShared("factory.rail.width", find(layout(), "sidebar")?.size?.px ?? 268);
    run("layout.resize", { id: "sidebar", px: window()?.platform === "macos" ? 76 : 44 });
  }
}

function showScreen(id) {
  if (stack()?.active !== id) run("layout.select", { stack: "main-stack", child: id });
}
const showHome = () => showScreen("home");

function ago(ms) {
  if (!ms) return "";
  const minutes = Math.floor((Date.now() - ms) / 60000);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d` : `${Math.floor(days / 7)}w`;
}

// Calendar days between a moment and today: 0 is today, 1 yesterday.
function dayIndex(ms) {
  const then = new Date(ms);
  then.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((now - then) / 86400000);
}

const BUCKETS = [
  { id: "today", label: "Today", within: 1 },
  { id: "week", label: "Last 7 days", within: 7 },
  { id: "month", label: "Last 30 days", within: 30 },
  { id: "older", label: "Older", within: Infinity },
];

function bucketOf(ms) {
  if (!ms) return "today";
  const days = dayIndex(ms);
  return (BUCKETS.find((b) => days < b.within) ?? BUCKETS[BUCKETS.length - 1]).id;
}

// A session's name: what someone called it, else what runs in it ("OpenCode"),
// else its number.
// Switched off on the Blue Sky screen.
const on = (id) => shared("bluesky.features")?.[id] !== false;
const strip = (text) => (text ?? "").replace(/^[^\p{L}\p{N}~/]+/u, "").trim();

function sessionName(tab, pane) {
  // A tab named after its program ("Claude Code") follows the live title, as the tab bar does.
  if (tab.named && tab.name !== pane?.program?.name) return tab.name;
  if (pane?.program?.shell) return tab.name;
  const title = strip(pane?.title);
  const program = pane?.program?.name;
  if (title && title !== program && title !== pane?.terminal && !/^[~/]|^[A-Za-z]:\\/.test(title)) return title;
  // O Antigravity não põe título no terminal: o título da conversa vem do próprio agy (agy-titles.py).
  const agy = pane?.program?.agent ? shared("agy.titles")?.[pane.terminal] : null;
  if (agy) return agy;
  // Aba sem nome rodando um agente: o nome do programa diz mais que o número.
  if (pane?.program?.agent && program) return program;
  return tab.name;
}

const lastTouch = (space) => Math.max(0, ...(space.tabs ?? []).map((tab) => tab.changed_at ?? 0)) || null;

export default class FactorySidebar extends View {
  // Pergunta aos processos em qual conta cada terminal está e publica para os outros mods.
  detect(cx) {
    if (this.detecting) return;
    this.detecting = true;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${home()}/.config/herdr-app/mods/factory-sidebar/accounts.py`], { timeout: 10000 });
        const found = JSON.parse(r.stdout);
        if (JSON.stringify(found) !== JSON.stringify(shared("accounts.byTerminal"))) setShared("accounts.byTerminal", found);
      } catch { /* fica a última leitura */ }
      this.detecting = false;
      cx.notify();
    });
  }

  // Título das conversas do Antigravity, por terminal, para os outros mods (barra lateral e abas).
  detectTitles(cx) {
    if (this.detectingTitles) return;
    this.detectingTitles = true;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${home()}/.config/herdr-app/mods/factory-sidebar/agy-titles.py`], { timeout: 30000 });
        const found = JSON.parse(r.stdout);
        if (JSON.stringify(found) !== JSON.stringify(shared("agy.titles") ?? {})) setShared("agy.titles", found);
      } catch { /* fica a última leitura */ }
      this.detectingTitles = false;
      cx.notify();
    });
  }

  init(_props, cx) {
    const part = props()?.part ?? "list";
    if (part === "nav" && !checking()) {
      cx.timer.every(8000, (cx) => { if (window()?.visible !== false) this.detect(cx); });
      cx.spawn(async (cx) => { await null; this.detect(cx); });
      // O título só aparece depois das primeiras mensagens, então pergunta de novo de tempos em tempos.
      cx.timer.every(20000, (cx) => { if (window()?.visible !== false) this.detectTitles(cx); });
      cx.spawn(async (cx) => { await null; this.detectTitles(cx); });
    }
    if (part === "list") {
      let folded;
      try { folded = JSON.parse(localStorage.getItem("factory.folded")); } catch {}
      this.folded = new Set(Array.isArray(folded) ? folded : ["week", "month", "older", "settled"]);
      this.mine = localStorage.getItem("factory.mine") === "1";
      this.pressed = null;
      this.over = null;
      this.hovered = null;
      cx.timer.every(60000, (cx) => { if (!rail()) cx.notify(); });
    }
    // The status bar forwards toggle requests to the head while it is visible.
    if (part === "head") {
      cx.spawn(async (cx) => {
        for (;;) {
          try {
            const command = await nextCommand();
            if (command === "toggle") toggleRail();
          } catch {
            return;
          }
          cx.notify();
        }
      });
    }
  }

  // This mod's own icons.
  m(name) {
    return `mods/factory-sidebar/${name}.svg`;
  }
  fold(id, cx) {
    if (this.folded.has(id)) this.folded.delete(id);
    else this.folded.add(id);
    localStorage.setItem("factory.folded", JSON.stringify([...this.folded]));
    if (cx) cx.notify();
  }

  // A nav row: an icon and a label, with something on the right.
  nav(t, id, icon, label, action, right, on) {
    return h_flex()
      .id(id)
      .h(30)
      .flex_none()
      .px(8)
      .gap(10)
      .rounded(7)
      .items_center()
      .text_size(13)
      .text_color(on ? t.foreground : t.muted)
      .when(on, (el) => el.bg(t.selected))
      .cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click(action)
      .child(svg(icon).size(15).flex_none().text_color(on ? t.foreground : t.dim))
      .child(div().flex_1().min_w(0).truncate().child(label))
      .when(Boolean(right), (el) => el.child(right));
  }

  section(t, label, id, action, right) {
    const open = !this.folded.has(id);
    return h_flex()
      .id(`sec-${id}`)
      .h(30)
      .flex_none()
      .px(8)
      .pt(8)
      .gap(6)
      .items_center()
      .text_size(10.5)
      .font_medium()
      .text_color(t.dim)
      .when(Boolean(action), (el) => el.cursor_pointer()
        .hover((s) => s.text_color(t.foreground))
        .on_click((_e, cx) => { cx.stop_propagation(); action(cx); }))
      .child(div().flex_1().truncate().child(label.toUpperCase()))
      .when(Boolean(right), (el) => el.child(right))
      .when(Boolean(action), (el) => el.child(svg(I(open ? "chevron-down" : "chevron-right")).size(11).flex_none()));
  }

  // A count that speaks up: an orange pill the person can't miss.
  badge(t, count, hot) {
    if (!count) return null;
    return h_flex()
      .flex_none()
      .gap(5)
      .items_center()
      .child(div().size(6).rounded_full().bg(hot ? t.accent : t.dim))
      .child(div().text_size(11.5).text_color(hot ? t.accent : t.dim).child(String(count)));
  }

  head(t, compact) {
    const w = window();
    // On the rail the window buttons own the top row: leave it to them.
    if (compact) return v_flex().size_full().bg(t.chrome);
    const lights = w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen;
    // Native window buttons stay the same size when Herdr zoom changes.
    const left = lights ? ((layout()?.traffic_lights?.[0] ?? 12) + 64) / settings().zoom : 12;
    const icon = (id, name, action, tip) => div()
      .id(id)
      .size(26)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(6)
      .text_color(t.dim)
      .cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(tip)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(action)
      .child(svg(name).size(15));
    return h_flex()
      .size_full()
      .items_center()
      .gap(4)
      .pl(left)
      .pr(10)
      .child(div()
        .id("factory-sidebar-toggle")
        .size(26)
        .flex_none()
        .flex()
        .items_center()
        .justify_center()
        .rounded(7)
        .cursor_pointer()
        .text_color(t.muted)
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .tooltip("Collapse the sidebar")
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click(toggleRail)
        .child(svg(I("sidebar")).size(16)))
      .child(div().flex_1())
      .child(icon("factory-prev", I("chevron-left"), () => run("space.prev"), "Previous workstream"))
      .child(icon("factory-next", I("chevron-right"), () => run("space.next"), "Next workstream"))
      .when(Boolean(w?.buttons), (el) => el
        .child(icon("factory-minimize", "mods/tabs/win-min.svg", () => run("window.minimize"), "Minimize"))
        .child(icon("factory-maximize", w.maximized ? "mods/tabs/win-restore.svg" : "mods/tabs/win-max.svg",
          () => run("window.maximize"), w.maximized ? "Restore" : "Maximize"))
        .child(icon("factory-close-window", "mods/tabs/win-close.svg", () => run("window.close"), "Close window")));
  }

  // A conta do Claude no terminal em foco (a última vista, enquanto a Home está aberta).
  activeAccount() {
    const term = focused()?.terminal ?? shared("agent.target")?.terminal;
    const agent = term ? agents().find((a) => a.address === term) : null;
    const id = term ? (shared("accounts.byTerminal") ?? {})[term] : null;
    return { agent, acc: id ? accounts.account(id) : null };
  }

  // "Claude / <conta>" com o ícone do agente, no mesmo formato do menu da Home.
  accountRow(t, compact) {
    const { agent, acc } = this.activeAccount();
    const hidden = shared("names.hidden") === true;
    const label = acc ? `Claude / ${hidden ? tr("Account") : acc.name}` : agent ? agent.program?.name ?? tr("Agent") : tr("No agent in focus");
    const program = agent?.program;
    const mark = program?.icon
      ? (program.tint ? svg(program.icon).size(15).flex_none().text_color(t.accent) : image(program.icon).size(15).flex_none())
      : div().size(15).flex_none().rounded(4).border_1().border_color(t.border);
    if (compact) return div().id("factory-account").w(32).h(28).flex_none().flex().items_center().justify_center().tooltip(label).child(mark);
    return h_flex().id("factory-account").h(30).flex_none().px(8).gap(10).rounded(7).items_center().text_size(12.5)
      .border_1().border_color(t.border).text_color(agent ? t.foreground : t.dim)
      .tooltip(acc ? tr("Claude account in the focused terminal") : tr("No Claude Code in the focused terminal"))
      .child(mark).child(div().flex_1().min_w(0).truncate().child(label));
  }

  navPart(t, compact) {
    const atHome = stack()?.active === "home";
    const list = agents();
    const needing = list.filter((a) => a.status === "blocked" || a.status === "done").length;
    const working = list.filter((a) => a.status === "working").length;
    // Este bloco fica sempre visível: é ele que sai da Home quando a aba muda por fora
    // (teclado, barra de abas, lista de espaços) e devolve o teclado ao campo quando ela volta.
    const space = spaces().find((s) => s.active);
    const tab = space?.tabs.find((item) => item.active)?.id;
    const screen = stack()?.active ?? "main";
    if (screen !== "main" && screen === this.screen && tab && tab !== this.tab) showWork();
    else if (atHome && this.screen && this.screen !== "home") run("factory-home.focus");
    this.screen = screen;
    this.tab = tab;
    const agentsDialog = () => openOverlay({ mod: "agents", kind: "dialog", width: 420, height: 560 });
    if (compact) {
      const cell = (id, name, action, tip, tone) => div()
        .id(id).w(32).h(28).flex_none().flex().items_center().justify_center().rounded(7)
        .text_color(tone ?? t.muted).cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .tooltip(tip).on_click(action).child(svg(name).size(RAIL_ICON_SIZE));
      return v_flex().size_full().items_center().pt(2).gap(2)
        .child(cell("factory-home", this.m("house"), showHome, "Home", atHome ? t.accent : undefined))
        .when(on("dashboard"), (el) => el.child(cell("factory-dashboard", this.m("gauge"), () => showScreen("dashboard"), "Dashboard", screen === "dashboard" ? t.accent : undefined)))
        .child(cell("factory-new", I("plus"), startSession, "New session"))
        .child(cell("factory-agents", I("circle-check"), agentsDialog, needing ? `${needing} need attention` : "Agents", needing ? t.accent : working ? t.working : undefined))
        .when(on("history"), (el) => el.child(cell("factory-history", this.m("history"), () => showScreen("history"), tr("History"), screen === "history" ? t.accent : undefined)))
        .child(this.accountRow(t, true));
    }
    return v_flex().size_full().pt(4).gap(1)
      .child(this.nav(t, "factory-home", this.m("house"), "Home", showHome, null, atHome))
      .when(on("dashboard"), (el) => el.child(this.nav(t, "factory-dashboard", this.m("gauge"), "Dashboard", () => showScreen("dashboard"), null, screen === "dashboard")))
      .child(this.nav(t, "factory-new", I("plus"), "New session", startSession))
      .child(this.nav(t, "factory-agents", I("circle-check"), working ? `Agents · ${working} working` : "Agents",
        agentsDialog, this.badge(t, needing, true)))
      .when(on("history"), (el) => el.child(this.nav(t, "factory-history", this.m("history"), tr("History"), () => showScreen("history"), null, screen === "history")))
      .child(div().h(3).flex_none())
      .child(this.accountRow(t, false));
  }


  // A workstream's colour, shared with Herdr's own lists so every view agrees.
  colors() {
    const palette = ["ansi6", "ansi3", "ansi4", "ansi5", "ansi2", "ansi1"];
    const kept = { ...(shared("space.colors") ?? {}) };
    const list = spaces();
    const ids = new Set(list.map((p) => p.id));
    let changed = false;
    for (const id of Object.keys(kept)) if (!ids.has(id)) { delete kept[id]; changed = true; }
    for (const space of list) {
      if (kept[space.id]) continue;
      const uses = (c) => Object.values(kept).filter((v) => v === c).length;
      kept[space.id] = palette.reduce((best, c) => (uses(c) < uses(best) ? c : best));
      changed = true;
    }
    if (changed) setShared("space.colors", kept);
    return kept;
  }

  mark(t, space, colors) {
    const name = colors[space.id];
    return h_flex()
      .size(18)
      .flex_none()
      .rounded(5)
      .items_center()
      .justify_center()
      .text_size(10.5)
      .font_bold()
      .text_color(t.solid_foreground)
      .bg(t[name] ?? t.dim)
      .child([...space.name][0]?.toUpperCase() ?? "?");
  }

  workstreams(t, compact) {
    const list = spaces();
    if (compact) {
      return v_flex().w_full().items_center().gap(3).pt(6)
        .children(list.map((s) => div()
          .id(`ws-${s.id}`)
          .relative()
          .size(26)
          .flex_none()
          .flex()
          .items_center()
          .justify_center()
          .rounded(7)
          .text_size(11.5)
          .font_semibold()
          .text_color(s.active ? t.foreground : t.muted)
          .when(s.active, (el) => el.bg(t.selected))
          .hover((s2) => s2.bg(t.hover))
          .tooltip(s.name)
          .on_click(() => { run("space.select", { id: s.id }); showWork(); })
          .child([...s.name][0]?.toUpperCase() ?? "?")
          .when(Boolean(s.status), (s2) => s2.child(div().absolute().right(4).bottom(4).size(5).rounded_full().bg(t[s.status] ?? t.dim)))));
    }
    const colors = this.colors();
    const pressedIndex = list.findIndex((space) => space.id === this.pressed);
    const unavailable = new Set(machines().filter((machine) => machine.layout === "unavailable").map((machine) => machine.name));
    return v_flex()
      .child(this.section(t, "Workstreams", "workstreams", null,
        div().id("ws-new").size(20).flex_none().flex().items_center().justify_center().rounded(5)
          .text_color(t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip("New workstream")
          .on_click((_e, cx) => { cx.stop_propagation(); run("space.new"); })
          .child(svg(I("plus")).size(13))))
      .children(list.map((space, i) => {
        const time = lastTouch(space);
        const branch = space.branch && space.branch !== "main" && space.branch !== "master" ? space.branch : null;
        return h_flex()
          .id(`ws-${space.id}`)
          .relative()
          .h(30)
          .flex_none()
          .px(8)
          .gap(9)
          .rounded(6)
          .items_center()
          .text_size(13)
          .text_color(space.active ? t.foreground : t.muted)
          .when(space.active, (el) => el.bg(t.selected))
          .when(!space.active, (el) => el.hover((s) => s.bg(t.hover).text_color(t.foreground)))
          .cursor_pointer()
          .when(this.pressed === space.id && this.over !== space.id, (el) => el.opacity(0.5))
          .when(this.pressed !== null && this.over === space.id && this.pressed !== space.id, (el) => el.child(
            div().absolute().left(0).right(0).h(2).bg(t.accent)
              .when(pressedIndex < i, (line) => line.bottom(0))
              .when(pressedIndex > i, (line) => line.top(0))))
          .on_mouse_down("left", () => { this.pressed = space.id; this.over = space.id; })
          .on_mouse_move((_e, cx) => {
            if (this.pressed === null) return;
            const source = list.find((item) => item.id === this.pressed);
            const over = source?.machine === space.machine ? space.id : null;
            if (this.over === over) return;
            this.over = over;
            cx.notify();
          })
          .on_mouse_up("left", (_e, cx) => {
            const from = this.pressed;
            const to = this.over;
            this.pressed = null;
            this.over = null;
            if (from && to === space.id && from !== to && list.find((item) => item.id === from)?.machine === space.machine) {
              run("space.move", { id: from, index: i + 1 });
            } else if (from === space.id) {
              run("space.select", { id: space.id });
              showWork();
            }
            cx.notify();
          })
          .on_mouse_down("right", () => openOverlay({ mod: "menu", kind: "popup", width: 220, height: 300, props: { tab: "space", target: { id: space.id } } }))
          .child(this.mark(t, space, colors))
          .child(div().flex_1().min_w(0).truncate().child(space.name))
          .when(Boolean(space.machine), (el) => el.child(h_flex().flex_none().gap(4).items_center()
            .child(div().font_family("Geist Mono").text_size(10).text_color(t.dim).max_w(64).truncate().child(space.machine))
            .when(unavailable.has(space.machine),
              (off) => off.tooltip(`${space.machine} is not answering`).child(div().size(5).rounded_full().bg(t.blocked)))))
          .when(Boolean(branch), (el) => el.child(h_flex().flex_none().gap(3).items_center()
            .child(svg(I("branch")).size(10).flex_none().text_color(t.dim))
            .child(div().font_family("Geist Mono").text_size(10).text_color(t.dim).max_w(88).truncate().child(branch))))
          .when(Boolean(space.status), (el) => el.child(space.status === "working"
            ? div().size(5).rounded_full().flex_none().bg(t.working).loop("opacity", { from: 0.35, to: 1, period: 1300 })
            : div().size(5).rounded_full().flex_none().bg(t[space.status] ?? t.dim)))
          .when(Boolean(time), (el) => el.child(div().flex_none().font_family("Geist Mono").text_size(10.5).text_color(t.dim).child(ago(time))));
      }));
  }

  sessions(t, compact) {
    if (compact) return div();
    const workstreams = spaces();
    const active = workstreams.find((s) => s.active);
    const lead = new Map();
    for (const pane of panes()) if (pane.terminal && !lead.has(pane.tab)) lead.set(pane.tab, pane);
    const list = (this.mine && active ? [active] : workstreams)
      .flatMap((space) => (space.tabs ?? []).map((tab) => ({ space, tab })))
      .sort((a, b) => (b.tab.changed_at ?? 0) - (a.tab.changed_at ?? 0));
    const newSession = div()
      .id("sessions-new")
      .size(20)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(5)
      .text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip("New session: a terminal or an agent")
      .on_click((_e, cx) => { cx.stop_propagation(); startSession(); })
      .child(svg(I("plus")).size(13));
    const filter = div()
      .id("sessions-filter")
      .size(20)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(5)
      .text_color(this.mine ? t.accent : t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(this.mine ? `Showing ${shared("names.hidden") === true ? "this workstream" : active?.name ?? "this workstream"}: click for all` : "Showing every workstream: click for this one")
      .on_click((_e, cx) => {
        cx.stop_propagation();
        this.mine = !this.mine;
        localStorage.setItem("factory.mine", this.mine ? "1" : "0");
        cx.notify();
      })
      .child(svg(this.m("filter")).size(13));
    const rows = [this.section(t, "Sessions", "sessions", null,
      h_flex().flex_none().gap(2).items_center().child(filter).child(newSession))];

    const action = (tab, command, icon, label) => div()
      .id(`session-${command}-${tab.id}`)
      .size(16)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(4)
      .text_color(t.dim)
      .hover((s) => s.bg(t.raised).text_color(t.foreground))
      .tooltip(label)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { cx.stop_propagation(); run(command, { id: tab.id }); })
      .child(svg(icon).size(10));

    const line = ({ space, tab }, settled) => {
      const on = tab.active && space.active;
      const pane = lead.get(tab.id);
      const hidden = shared("names.hidden") === true;
      const real = sessionName(tab, pane);
      const name = hidden ? alias.label(real, pane?.program?.name) : real;
      const mine = panes().filter((p) => p.tab === tab.id && p.terminal);
      const byTerminal = shared("accounts.byTerminal") ?? {};
      const used = [...new Set(mine.map((p) => byTerminal[p.terminal]).filter(Boolean))];
      const program = (mine.find((p) => p.program?.agent) ?? mine[0])?.program;
      const where = hidden ? alias.project(space.name) : space.name;
      const hovered = this.hovered === tab.id;
      return h_flex()
        .id(`session-${tab.id}`)
        .h(28)
        .flex_none()
        .px(8)
        .gap(8)
        .rounded(7)
        .items_center()
        .text_size(13)
        .text_color(on ? t.foreground : settled ? t.dim : t.muted)
        .when(on, (el) => el.bg(t.selected))
        .when(!on, (el) => el.hover((s) => s.bg(t.hover).text_color(t.foreground)))
        .cursor_pointer()
        .on_hover((over, cx) => {
          const next = over ? tab.id : null;
          if (this.hovered !== next) { this.hovered = next; cx.notify(); }
        })
        .on_click(() => { run("space.select", { id: space.id }); run("tab.select", { id: tab.id }); showWork(); })
        .on_mouse_down("left", (e) => { if (e.click_count === 2) run("tab.rename", { id: tab.id }); })
        .on_mouse_down("right", () => openOverlay({ mod: "menu", kind: "popup", width: 220, height: 320, props: { tab: "tab", target: { id: tab.id, space: space.id } } }))
        .child(div()
          .w(12)
          .flex_none()
          .flex()
          .items_center()
          .child(tab.status === "working"
            ? div().size(6).rounded_full().bg(t.working).loop("opacity", { from: 0.35, to: 1, period: 1300 })
            : div().size(5).rounded_full().bg(tab.status ? t[tab.status] ?? t.dim : on ? t.muted : t.input)))
        .when(Boolean(program?.agent && program.icon), (el) => el.child(program.tint
          ? svg(program.icon).size(13).flex_none().text_color(t.muted) : image(program.icon).size(13).flex_none()))
        .child(div().flex_1().min_w(0).truncate().child(name))
        .child(div().flex_none().max_w(70).truncate().text_size(10.5).text_color(t.dim).child(where))
        .children(used.map((id) => accounts.mark(accounts.account(id), t, hidden, `acc-${tab.id}-${id}`)))
        .when(tab.zoomed, (el) => el.child(div().flex_none().font_family("Geist Mono").text_size(10).text_color(t.dim).child("Z")))
        .when(hovered, (el) => el
          .child(action(tab, tab.settled ? "tab.unsettle" : "tab.settle", I(tab.settled ? "chevron-left" : "archive"),
            tab.settled ? "Restore this session" : "Settle this session"))
          .child(action(tab, "tab.close", "mods/pane/close.svg", "Close this session")))
        .when(!hovered, (el) => el.child(div().flex_none().font_family("Geist Mono").text_size(10.5).text_color(t.dim).child(ago(tab.changed_at))));
    };

    const groups = new Map(BUCKETS.map((bucket) => [bucket.id, []]));
    const away = [];
    for (const session of list) {
      const { tab, space } = session;
      const settled = tab.settled && !(tab.active && space.active) && tab.status !== "blocked" && tab.status !== "done";
      (settled ? away : groups.get(bucketOf(tab.changed_at))).push(session);
    }
    for (const group of BUCKETS) {
      const sessions = groups.get(group.id);
      if (!sessions.length) continue;
      rows.push(this.section(t, group.label, group.id, (cx) => this.fold(group.id, cx), null));
      if (!this.folded.has(group.id)) for (const session of sessions) rows.push(line(session, false));
    }
    if (away.length) {
      rows.push(this.section(t, `Settled · ${away.length}`, "settled", (cx) => this.fold("settled", cx), null));
      if (!this.folded.has("settled")) for (const x of away) rows.push(line(x, true));
    }
    return v_flex().children(rows);
  }

  foot(t, compact) {
    const name = home().split(/[\\/]/).filter(Boolean).pop() ?? "you";
    const needing = agents().filter((a) => a.status === "blocked" || a.status === "done").length;
    const gear = div()
      .id("factory-settings")
      .size(26)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(6)
      .text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip("Settings")
      .on_click(() => run("app.settings"))
      .child(svg(I("settings")).size(compact ? RAIL_ICON_SIZE : 15))
      .when(Boolean(updates()?.app?.ready), (el) => el.relative().child(div().absolute().top(3).right(3).size(5).rounded_full().bg(t.accent)));
    if (compact) {
      const unfold = div()
        .id("factory-unfold")
        .size(26)
        .flex_none()
        .flex()
        .items_center()
        .justify_center()
        .rounded(6)
        .text_size(RAIL_ICON_SIZE)
        .text_color(t.dim)
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .tooltip("Show the sidebar")
        .on_click(toggleRail)
        .child("»");
      return v_flex().size_full().items_center().justify_center().gap(2).pb(4)
        .child(unfold)
        .child(gear);
    }
    return h_flex().size_full().items_center().gap(9).px(10)
      .child(div().size(22).flex_none().rounded_full().bg(t.ansi6).flex().items_center().justify_center()
        .text_size(11).font_semibold().text_color("#08120f").child([...name][0]?.toUpperCase() ?? "?"))
      .child(div().flex_1().min_w(0).truncate().text_size(13).text_color(t.muted).child(name))
      .when(needing > 0, (el) => el.child(div().size(6).flex_none().rounded_full().bg(t.accent)))
      .child(gear);
  }

  render() {
    const t = theme();
    const compact = rail();
    const part = props()?.part ?? "list";
    if (part === "head") return v_flex().size_full().bg(t.chrome).child(this.head(t, compact));
    if (part === "nav") return v_flex().size_full().bg(t.chrome).px(compact ? 0 : 8).child(this.navPart(t, compact));
    if (part === "foot") return v_flex().size_full().bg(t.chrome).child(this.foot(t, compact));
    return v_flex()
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .border_t(1)
      .border_color(t.border)
      .px(compact ? 0 : 8)
      .pb(8)
      .child(v_flex()
        .id("factory-sidebar-scroll")
        .flex_1()
        .min_h(0)
        .on_mouse_up("left", (_e, cx) => {
          if (this.pressed === null) return;
          this.pressed = null;
          this.over = null;
          cx.notify();
        })
        .overflow_y_scrollbar()
        .children([this.sessions(t, compact)]));
  }
}
