// The home screen: the mark, the question, and a composer that starts a
// session. Enter in the box starts it; the pill picks the agent, the chip
// picks the folder, and both fall back to the workstream's own.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex, TextareaState, Textarea } from "gpui-base";
import { checking, run, layout, theme, spaces, machines, focused, knownAgents, pickFolder, nextCommand, openOverlay, closeOverlay, props, shared, setShared, home, exec, settings } from "herdr";
import { tr } from "./i18n.js";
import * as accounts from "./accounts.js";
import * as alias from "./alias.js";
import config from "./config.js";

const I = (name) => `mods/workspace-chrome/${name}.svg`;

// "My Projects" and "My-projects" are the same project.
const same = (a) => String(a ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
const baseName = (path) => String(path ?? "").replace(/[\\/]+$/, "").split(/[\\/]/).pop() ?? "";

// The Space a folder belongs to: one whose own folder holds it, else one named like a folder on
// its path, nearest first (Desktop/Acme/Acme-web is the Acme Space's).
function spaceFor(folder) {
  if (!folder) return null;
  const h = home();
  const list = spaces().filter((s) => !s.machine);
  const owner = list.filter((s) => s.folder && s.folder !== h && (folder === s.folder || folder.startsWith(`${s.folder}/`)))
    .sort((a, b) => b.folder.length - a.folder.length)[0];
  if (owner) return owner;
  const path = folder.startsWith(`${h}/`) ? folder.slice(h.length + 1) : folder;
  const parts = path.split("/").filter(Boolean).reverse();
  // Exactly the Space's name first; else a folder that starts with it (acme-app, acme site).
  for (const fits of [(part, name) => part === name, (part, name) => part.startsWith(`${name}-`)]) {
    for (const part of parts) {
      const named = list.find((s) => fits(same(part), same(s.name)));
      if (named) return named;
    }
  }
  return null;
}

// A picture for a Space, by its name (files in ~/.config/herdr-app/space-icons/), as the sidebar does.
// Ícones dos Spaces: `spaceIcons` em template.config.json, por nome do Space (minúsculas) ->
// "arquivo" em space-icons/ ou { file, bg } (bg = fundo, para logos escuros).
const ICON_CFG = config.spaceIcons ?? {};
const SPACE_ICONS = Object.fromEntries(Object.entries(ICON_CFG).map(([k, v]) => [k.trim().toLowerCase(), typeof v === "string" ? v : v.file]));
const SPACE_ICON_BG = Object.fromEntries(Object.entries(ICON_CFG).filter(([, v]) => v && typeof v === "object" && v.bg).map(([k, v]) => [k.trim().toLowerCase(), v.bg]));

// The Space's picture; without one (or while names are hidden), its first letter; for a new Space, a "+".
function logo(t, space, hidden) {
  // Corners at 20% of the side. The image is rounded too: the box's own corners don't clip it.
  const box = div().size(16).flex_none().rounded(3.2).overflow_hidden();
  const key = String(space?.name ?? "").trim().toLowerCase();
  if (space) return svg("mods/workspace-chrome/folder.svg").size(14).flex_none().text_color(t.dim);
  const file = !hidden && SPACE_ICONS[key];
  // A dark mark can ask for a ground (`bg` in spaceIcons).
  if (file) return box.when(Boolean(SPACE_ICON_BG[key]), (el) => el.bg(SPACE_ICON_BG[key])).child(image(`space-icons/${file}.png`).size(16).rounded(3.2));
  return box.bg(t.raised).flex().items_center().justify_center().text_size(10).font_semibold().text_color(t.foreground)
    .child(!space ? "+" : hidden ? "•" : key.slice(0, 1).toUpperCase());
}

export default class FactoryHome extends View {
  init(_props, cx) {
    // Opened by itself as the Space picker: no composer there.
    if (props()?.pick) return;
    this.input = TextareaState.new({ placeholder: tr("Describe a task or ask a question"), rows: 2 });
    // Grows with the text up to about 600 px (28 lines), then scrolls inside.
    this.input.set_auto_grow(2, 28);
    this.input.set_soft_wrap(true);
    // Enter or the button sends. Shift+Enter only breaks the line (the textarea has already added it).
    this.input.on("submit", (e, cx) => { if (!e?.shift) this.submit(cx); });
    if (checking()) return;
    this.input.focus();
    cx.spawn(async () => {
      for (;;) {
        const command = await nextCommand();
        if (command === "focus") this.input.focus();
        if (command === "browse") await this.browse();
      }
    });
  }

  loadAgents(target, cx) {
    const request = { target, agents: null, failed: false };
    this.agentRequest = request;
    cx.spawn(async (cx) => {
      try {
        request.agents = (await knownAgents({ on: target || null })).filter((agent) => agent.installed);
      } catch {
        request.agents = [];
        request.failed = true;
      }
      if (this.agentRequest === request) cx.notify();
    });
  }

  // This mod's own icons.
  m(name) {
    return `mods/factory-home/${name}.svg`;
  }

  agent() {
    const chosen = shared("factory.agent");
    const list = this.agentRequest?.agents ?? [];
    if (chosen === "Shell") return null;
    return list.find((a) => a.name === chosen) ?? list[0] ?? null;
  }

  // "" is this computer, a name is another machine: the session starts where the space is.
  target(space) {
    return space?.machine ?? "";
  }

  // A pasta escolhida na lista fica até a sessão começar, em qualquer Space.
  picked() {
    return shared("factory.folder")?.path ?? null;
  }

  async browse() {
    try {
      const path = await pickFolder({ prompt: tr("Choose the session folder") });
      if (path) setShared("factory.folder", { path });
    } catch { /* sem seletor: fica como estava */ }
  }

  machineState(target) {
    return target ? (machines().find((machine) => machine.name === target)?.layout ?? "unavailable") : "ready";
  }

  // The tool (claude, codex or agy) of an agent on this computer that has accounts to choose from.
  // Claude always has one; Codex and Antigravity only when accounts were added in Settings.
  toolOf(agent, target) {
    const tool = target ? null : accounts.toolOfRun(agent?.run?.[0]);
    return tool && accounts.forTool(tool).length ? tool : null;
  }

  folderFor(space, target) {
    // A folder of this computer that was moved, deleted or sent to the Trash is left out: a session
    // must not start there. (A running program's folder follows it into the Trash.)
    const here = (p) => (p && (target || (!this.gone?.has(p) && !p.includes("/.Trash/"))) ? p : null);
    return (!target && here(this.picked())) || ((space?.machine ?? "") === target && (here(focused()?.cwd) || here(space?.folder)));
  }

  // Looks, at most every 10 s each, whether the folders the composer may use still exist; a chosen
  // one that is gone is forgotten.
  probe(space, cx) {
    this.gone ??= new Set(); this.probed ??= new Map();
    for (const path of [this.picked(), focused()?.cwd, space?.folder]) {
      if (!path || Date.now() - (this.probed.get(path) ?? 0) < 10000) continue;
      this.probed.set(path, Date.now());
      cx.spawn(async (cx) => {
        const r = await exec("test", ["-d", path]).catch(() => null);
        if (!r) return;
        if (r.code === 0) { if (this.gone.delete(path)) cx.notify(); return; }
        this.gone.add(path);
        if (this.picked() === path) setShared("factory.folder", null);
        cx.notify();
      });
    }
  }

  // Em qual Space a sessão entra: o escolhido à mão (vale até a sessão começar), senão o do projeto
  // da pasta. Pasta escolhida sem Space correspondente vira um Space novo; sem escolha, o atual.
  destination(space, target) {
    if (target) return { space };
    const folder = this.folderFor(space, target) || "";
    const manual = shared("factory.space");
    // A escolha feita à mão vale até a sessão começar, mesmo que a pasta mude depois.
    if (manual) {
      if (manual.fresh) return { space: null };
      const chosen = spaces().find((s) => s.id === manual.id);
      if (chosen) return { space: chosen };
    }
    const match = spaceFor(folder);
    if (match) return { space: match };
    return { space: this.picked() ? null : space };
  }

  // A lista de Spaces, aberta como popup deste mesmo mod. Um popup tem o tamanho do conteúdo, então
  // a lista precisa de altura própria: só com um teto ela encolhe para nada.
  spacePicker(t) {
    const p = props() ?? {};
    const hidden = shared("names.hidden") === true;
    const row = (id, label, on, value, space) => h_flex()
      .id(`dest-${id}`).h(31).px(9).gap(9).flex_none().items_center().rounded(7).cursor_pointer()
      .text_color(t.foreground).when(on, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover))
      .on_click(() => { setShared("factory.space", { ...value, folder: p.folder }); closeOverlay(p.overlay); })
      .child(logo(t, space, hidden))
      .child(div().flex_1().min_w(0).truncate().child(label));
    const list = spaces().filter((s) => !s.machine);
    return v_flex().min_h(0).w_full().p(5).bg(t.popover).text_size(12.8)
      .child(div().px(9).pt(3).pb(4).flex_none().text_size(11).text_color(t.dim).child(tr("Open in Space")))
      .child(v_flex().id("dest-list").h(Math.min(248, list.length * 31)).overflow_y_scrollbar()
        .children(list.map((s, i) => row(s.id, hidden ? tr("Space {n}", { n: i + 1 }) : s.name, p.selected === s.id, { id: s.id }, s))))
      .child(div().mx(7).my(4).h(1).flex_none().bg(t.border))
      .child(row("new", tr("New space"), p.selected === null, { fresh: true }, null));
  }

  // A conta é a última que a pessoa escolheu no menu, seja qual for o Space.
  account(tool = "claude") {
    return accounts.account(shared("factory.account"), tool);
  }

  submit(cx) {
    const space = spaces().find((s) => s.active);
    const target = this.target(space);
    if (this.machineState(target) !== "ready" || this.agentRequest?.target !== target || !this.agentRequest.agents
      || (this.agentRequest.failed && shared("factory.agent") !== "Shell")) return;
    const text = (this.input.value() ?? "").trim();
    const agent = this.agent();
    const dest = this.destination(space, target).space;
    const sameSpace = dest && target === (dest.machine ?? "");
    const folder = this.folderFor(space, target);
    const args = {};
    // A pasta mostrada no campo é a pasta em que a sessão começa.
    if (!target && folder) args.folder = folder;
    const tool = this.toolOf(agent, target);
    if (tool === "claude") {
      args.argv = accounts.argvFor(this.account(tool), agent.run, home());
      if (text) args.argv.push("--", text);
    } else if (agent?.run) {
      args.argv = tool ? accounts.argvFor(this.account(tool), agent.run, home()) : agent.run;
      // The Antigravity CLI reads a prompt only from -i/--prompt-interactive (a bare argument is an error);
      // the others take the first message from Herdr.
      if (text && accounts.toolOfRun(agent.run[0]) === "agy") args.argv = [...args.argv, "-i", text];
      else if (text) args.task = text;
    }
    if (sameSpace) {
      // The tab stays unnamed, so it follows the title the agent gives the conversation.
      run("tab.new", { ...args, space: dest.id });
    } else {
      run("space.new", { ...args, machine: target, ...(!target && folder && { name: baseName(folder) }) });
    }
    run("layout.select", { stack: "main-stack", child: "main" });
    this.input.set_value("");
    setShared("factory.folder", null);
    setShared("factory.space", null);
    if (cx) cx.notify();
  }

  composer(t, space, target, machineState) {
    const agent = this.agent();
    const request = this.agentRequest;
    const ready = machineState === "ready";
    const loading = ready && !request?.agents;
    const canChoose = ready && !loading;
    const canStart = canChoose && (!request.failed || shared("factory.agent") === "Shell");
    const icon = agent?.icon
      ? (agent.tint ? svg(agent.icon).size(14).flex_none().text_color(t.accent) : image(agent.icon).w(14).h(14).flex_none())
      : svg(agent || loading ? this.m("autonomy") : I("terminal")).size(14).flex_none().text_color(t.accent);
    const pill = h_flex()
      .id("factory-agent")
      .h(28)
      .px(7)
      .gap(7)
      .flex_none()
      .items_center()
      .rounded(6)
      .font_family("Geist Mono")
      .text_size(11.5)
      .text_color(t.muted)
      .when(canChoose, (el) => el.cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .tooltip(tr("Choose what to start"))
        .on_click(() => openOverlay({ mod: "factory-agents", kind: "popup", width: 270,
          height: 84 + Math.min(240, 30 * request.agents.reduce((n, a) => n + (this.toolOf(a, target) ? accounts.forTool(this.toolOf(a, target)).length : 1), 0)) + (request.failed ? 24 : 0),
          props: { agents: request.agents, selected: canStart ? (agent?.name ?? "Shell") : null, failed: request.failed, local: !target,
            account: this.account(this.toolOf(agent, target) ?? "claude").id } })))
      .child(icon)
      .child(div().max_w(200).truncate().child(!ready ? (machineState === "loading" ? tr("Loading the machine…") : tr("Machine unavailable")) : loading ? tr("Looking for agents…")
        : !canStart ? tr("Couldn't look for agents") : this.toolOf(agent, target) ? `${accounts.TOOLS[this.toolOf(agent, target)]} / ${shared("names.hidden") === true ? tr("Account") : this.account(this.toolOf(agent, target)).name}` : agent?.name ?? "Shell"))
      .when(canChoose, (el) => el.child(svg(I("chevron-down")).size(11).flex_none().text_color(t.dim)));
    const folder = this.folderFor(space, target);
    const hidden = shared("names.hidden") === true;
    const realName = folder ? folder.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || folder : "~";
    const folderName = hidden && folder ? alias.project(realName) : realName;
    const chip = h_flex()
      .id("factory-folder")
      .h(26)
      .px(7)
      .gap(6)
      .min_w(0)
      .items_center()
      .rounded(6)
      .font_family("Geist Mono")
      .text_size(11.5)
      .text_color(t.muted)
      .tooltip(hidden ? folderName : target ? (folder || tr("The machine's home folder")) : (folder || tr("Choose a folder")))
      .when(!target, (el) => el.cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click(() => openOverlay({ mod: "factory-folders", kind: "popup", width: 300, height: 360,
          props: { current: folder || null } })))
      .child(svg(I("folder")).size(13).flex_none().text_color(t.dim))
      .child(div().min_w(0).max_w(180).truncate().child(folderName))
      .when(!target, (el) => el.child(svg(I("chevron-down")).size(11).flex_none().text_color(t.dim)));
    const dest = this.destination(space, target).space;
    const destName = !dest ? tr("New space") : hidden ? tr("Space") : dest.name;
    const where = h_flex()
      .id("factory-space").h(26).px(7).gap(6).min_w(0).items_center().rounded(6).cursor_pointer()
      .font_family("Geist Mono").text_size(11.5).text_color(t.muted)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(tr("The space the session will appear in"))
      .on_click(() => openOverlay({ mod: "factory-home", kind: "popup", width: 240, height: 340,
        props: { pick: "space", folder: folder || "", selected: dest?.id ?? null } }))
      .child(div().flex_none().text_color(t.dim).child(tr("in")))
      .child(logo(t, dest, hidden))
      .child(div().min_w(0).max_w(140).truncate().text_color(t.foreground).child(destName))
      .child(svg(I("chevron-down")).size(11).flex_none().text_color(t.dim));
    const send = div()
      .id("factory-send")
      .size(30)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded_full()
      .bg(canStart ? t.solid : t.raised)
      .when(canStart, (el) => el.cursor_pointer()
        .hover((s) => s.opacity(0.88))
        .tooltip(agent ? tr("Start a session with an agent") : tr("Start a terminal"))
        .on_click((_e, cx) => this.submit(cx)))
      .child(svg(this.m("arrow-up")).size(15).text_color(canStart ? t.solid_foreground : t.dim));
    return v_flex()
      .w_full()
      .max_w(680)
      .mt(30)
      .rounded(10)
      .bg(t.background)
      .border_1()
      .border_color(t.border)
      .shadow_lg()
      .child(Textarea.new(this.input).min_h(74).max_h(600).px(16).pt(15).font_family("Geist Mono").text_size(13).text_color(t.foreground))
      .child(h_flex()
        .px(12)
        .pb(12)
        .pt(4)
        .gap(8)
        .items_center()
        .child(pill)
        .child(div().flex_1())
        .child(chip)
        .when(!target, (el) => el.child(where))
        .child(send));
  }

  // Opens this setup's own settings screen, from the top corner. Only where the layout has it.
  setupButton(t) {
    return h_flex().id("factory-bluesky").absolute().top(12).right(12).h(28).px(11).gap(7).items_center().rounded_full()
      .bg(t.raised).text_size(11.8).text_color(t.muted).cursor_pointer()
      .hover((s) => s.bg(t.selected).text_color(t.foreground))
      .tooltip(tr("Blue Sky settings"))
      .on_click(() => run("layout.select", { stack: "main-stack", child: "bluesky" }))
      .child(svg("mods/factory-sidebar/blue-sky.svg").size(13).flex_none())
      .child(tr("Settings"));
  }

  // O céu pontilhado, cortado como "cover" e preso no canto de baixo à direita, onde o brilho nasce. Cada tema tem o seu.
  sky(t) {
    const W = 2400, H = 1400;
    const { w, h } = this.box ?? { w: W / 2, h: H / 2 };
    const scale = Math.max(w / W, h / H);
    const bg = String(t.background ?? "#000000");
    const dark = (parseInt(bg.slice(1, 3), 16) + parseInt(bg.slice(3, 5), 16) + parseInt(bg.slice(5, 7), 16)) / 3 < 128;
    return image(`mods/factory-home/${dark ? "halftone-blue-soft" : "halftone-light"}.png`)
      .absolute().left(w - W * scale).top(h - H * scale).w(W * scale).h(H * scale);
  }

  render(cx) {
    const t = theme();
    if (props()?.pick) return this.spacePicker(t);
    const space = spaces().find((s) => s.active);
    const target = this.target(space);
    const machineState = this.machineState(target);
    if (!target && !checking()) this.probe(space, cx);
    if (machineState === "ready" && this.agentRequest?.target !== target && !checking()) this.loadAgents(target, cx);
    if (machineState !== "ready") this.agentRequest = null;
    // When the layout paints the (dark) picture behind everything, the Home draws none of its own.
    const bg0 = String(t.background ?? "#000000");
    const isDark = (parseInt(bg0.slice(1, 3), 16) + parseInt(bg0.slice(3, 5), 16) + parseInt(bg0.slice(5, 7), 16)) / 3 < 128;
    // The layout's picture is the dark sky; in the light theme the Home draws its own light one.
    const bare = Boolean(layout()?.background?.image) && isDark;
    const has = (node) => node?.id === "bluesky" || (node?.children ?? []).some(has);
    return v_flex()
      .id("home-root")
      .size_full()
      .relative()
      .overflow_hidden()
      .when(!layout()?.background?.image, (el) => el.rounded(10).border_1().border_color(t.border))
      .on_size_change((size, cx) => {
        const w = Math.floor(size.width / (settings().zoom || 1)), h = Math.floor(size.height / (settings().zoom || 1));
        if (w > 0 && h > 0 && (w !== this.box?.w || h !== this.box?.h)) { this.box = { w, h }; cx.notify(); }
      })
      .when(!bare, (el) => el.child(this.sky(t)))
      .child(v_flex()
        .size_full()
        .flex_1()
        .items_center()
        .justify_center()
        .px(24)
        .pb(40)
      .child(div().mt(26).text_size(34).font_normal().text_color(t.foreground).child(tr("What are we working on?")))
      .child(this.composer(t, space, target, machineState)));
  }
}
