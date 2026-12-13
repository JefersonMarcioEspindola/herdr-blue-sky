// Blue Sky: the settings screen of this setup. What it saves goes to template.config.json and from
// there to every mod's config.js (apply.py), so nothing needs the installer to run again.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, layout, exec, home, appHome, shared, setShared, readTextFile, pickFolder, notify, checking, run, props, settings } from "herdr";
import * as fs from "fs/promises";
import * as models from "./models.js";
import VERSION from "./version.js";
import { tr, lang } from "./i18n.js";

const find = (n, id) => (n?.id === id ? n : (n?.children ?? []).map((c) => find(c, id)).find(Boolean));
const shown = () => find(layout(), "main-stack")?.active === "bluesky";
const soft = (color, alpha = "22") => (/^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color);
const pretty = (p) => (p?.startsWith(`${home()}/`) ? `~${p.slice(home().length)}` : p);
const expand = (p) => p?.replace(/^~/, home());

const TOOL_NAMES = { claude: "Claude", codex: "Codex", agy: "Antigravity" };
const AUTHOR = "JefersonMarcioEspindola";
const REPO = "https://github.com/JefersonMarcioEspindola/herdr-blue-sky";
const PROVIDERS = [["github", "GitHub"], ["gitlab", "GitLab"], ["bitbucket", "Bitbucket"], ["none", "None"]];
// What can be hidden from the sidebar and the tab bar.
const FEATURES = [
  ["dashboard", "Overview", "usage and pull requests"],
  ["history", "History", "past conversations"],
  ["changes", "Changes", "what changed in your files"],
  ["branch", "Branch", "the commit graph"],
  ["backlog", "Backlog", "the issues in the queue"],
  ["worklog", "Worklog", "what the agents did during the day"],
];

export default class BlueSky extends View {
  init(_props, cx) {
    this.cfg = null;
    this.checks = null;
    this.visible = false;
    this.popup = props()?.popup === true || _props?.popup === true;
    this.fields = {};
    if (checking()) return;
    if (this.popup) { this.visible = true; this.load(cx); this.verify(cx); }
    // Reads the file again every time the screen comes up, unless there are unsaved changes.
    cx.timer.every(500, (cx) => {
      const now = this.popup || shown();
      if (now && !this.visible && !this.dirty()) { this.load(cx); this.verify(cx); }
      this.visible = now;
    });
  }

  input(key, value, placeholder, apply) {
    const state = InputState.new({ placeholder });
    state.set_value(value ?? "");
    state.on("change", (_e, cx) => { apply((state.value() ?? "")); cx.notify(); });
    this.fields[key] = state;
    return state;
  }

  load(cx) {
    cx.spawn(async (cx) => {
      this.error = null;
      let cfg;
      try {
        cfg = JSON.parse((await readTextFile(`${appHome()}/template.config.json`)) || "{}");
      } catch (e) {
        this.error = tr("Couldn't read template.config.json: {err}", { err: e?.message ?? e });
        return cx.notify();
      }
      try { this.appearance = JSON.parse(await readTextFile(`${appHome()}/settings.json`)).appearance; } catch {}
      let dirs = [];
      try { dirs = (await fs.readdir(home())).filter((n) => /^\.claude-[^.]+$/.test(n)).sort(); } catch {}
      this.dirs = dirs;
      this.use(cfg);
      cx.notify();
      // The model lists come after: asking Antigravity takes a few seconds.
      this.hasClaude = await models.installed("claude");
      this.agy = (await models.installed("agy")) ? await models.agyModels() : null;
      cx.notify();
    });
  }

  // Takes a config as the starting point of the form.
  use(cfg) {
    for (const field of Object.values(this.fields)) field.release?.();
    this.fields = {};
    const root = shared("setup.projectsRoot") ?? expand(cfg.projectsRoot) ?? `${home()}/Desktop`;
    this.cfg = {
      provider: shared("setup.github") === false ? "none" : cfg.provider ?? "github",
      projectsRoot: pretty(root),
      accounts: (cfg.accounts?.length ? cfg.accounts : [{ id: "pessoal", name: "Personal", dir: null, letter: "P" }]).map((a) => ({ ...a })),
      dashboardNote: cfg.dashboardNote ?? "",
      esteira: { ...cfg.esteira, inProgressLabel: cfg.esteira?.inProgressLabel ?? "em-andamento" },
      worklog: { ...cfg.worklog, model: models.normalize(cfg.worklog?.model) },
    };
    this.saved = JSON.stringify(this.cfg);
    this.input("label", this.cfg.esteira.inProgressLabel, "em-andamento", (v) => { this.cfg.esteira.inProgressLabel = v; });
    this.input("note", this.cfg.dashboardNote, tr("Optional note on the Overview"), (v) => { this.cfg.dashboardNote = v; });
    this.cfg.accounts.forEach((a) => this.accountInput(a));
  }

  accountInput(a) {
    this.input(`acc-${a.id}`, a.name, tr("Account name"), (v) => {
      // The letter beside each session follows a new name.
      if (v !== a.name) a.letter = v.trim().slice(0, 1).toUpperCase() || a.letter;
      a.name = v;
    });
  }

  dirty() {
    return Boolean(this.cfg) && JSON.stringify(this.cfg) !== this.saved;
  }

  verify(cx) {
    const has = (name) => exec("sh", ["-c", `command -v ${name}`]).then((r) => r.code === 0, () => false);
    cx.spawn(async (cx) => {
      const [git, python, gh, claude] = await Promise.all([has("git"), has("python3"), has("gh"), has("claude")]);
      const logged = gh && (await exec("gh", ["auth", "status"], { timeout: 20000 }).then((r) => r.code === 0, () => false));
      this.checks = [
        ["Git", git, tr("Changes and Branch need it."), "xcode-select --install"],
        ["Python 3", python, tr("Overview, History and saving this screen need it."), "brew install python"],
        ["GitHub CLI", gh && logged, gh ? tr("Installed, but not logged in.") : tr("GitHub pull requests and Backlog need it."), gh ? "gh auth login" : "brew install gh"],
        ["Claude Code", claude, tr("Sessions and the day summary need it."), "npm install -g @anthropic-ai/claude-code"],
      ];
      cx.notify();
    });
  }

  save(cx) {
    if (this.saving || !this.dirty()) return;
    this.saving = true;
    this.error = null;
    cx.notify();
    const next = JSON.parse(JSON.stringify(this.cfg));
    next.accounts = next.accounts.map((a) => ({ ...a, name: a.name.trim() }));
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${appHome()}/mods/blue-sky/apply.py`, appHome(), JSON.stringify(next)], { timeout: 20000 });
        if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim().slice(0, 300));
        setShared("setup.projectsRoot", expand(next.projectsRoot));
        setShared("setup.github", next.provider !== "none");
        setShared("setup.done", true);
        this.saved = JSON.stringify(this.cfg);
        notify({ title: tr("Settings saved"), body: tr("Already in effect in Herdr, no reinstall.") });
      } catch (e) {
        this.error = tr("Couldn't save: {err}", { err: e?.message ?? e });
      }
      this.saving = false;
      cx.notify();
    });
  }

  // ---- pieces ----

  pill(t, id, label, on, action) {
    return h_flex().id(id).h(26).px(11).flex_none().items_center().rounded_full().text_size(11.8).cursor_pointer()
      .bg(on ? soft(t.accent) : t.raised).text_color(on ? t.accent : t.muted)
      .hover((s) => s.bg(on ? soft(t.accent, "33") : t.selected))
      .on_click(action).child(label);
  }

  heading(t, label) {
    return h_flex().flex_none().pt(8).h(36).gap(8).items_center()
      .child(div().w(3).h(12).flex_none().rounded_full().bg(t.accent))
      .child(div().text_size(10.5).font_semibold().text_color(t.dim).child(label.toUpperCase()));
  }

  card(t) {
    return v_flex().flex_none().p(12).gap(10).rounded(12).border_1().border_color(t.border).bg(t.surface);
  }

  row(t, title, hint, right) {
    return h_flex().flex_none().min_h(34).gap(12).items_center()
      .child(v_flex().flex_1().min_w(0)
        .child(div().text_size(12.5).text_color(t.foreground).child(title))
        .when(Boolean(hint), (el) => el.child(div().text_size(11).text_color(t.dim).child(hint))))
      .child(right);
  }

  field(t, key, width) {
    return div().w(width).h(30).px(10).flex_none().flex().items_center().rounded(8).bg(t.background).border_1().border_color(t.border)
      .child(Input.new(this.fields[key]).w_full().text_size(12.5).text_color(t.foreground));
  }

  toggle(t, id, on, action) {
    return h_flex().id(id).w(34).h(20).px(2).flex_none().items_center().rounded_full().cursor_pointer()
      .bg(on ? t.accent : t.raised).when(on, (el) => el.justify_end())
      .on_click(action).child(div().size(16).rounded_full().bg("#ffffff"));
  }

  set(change) {
    return (_e, cx) => { change(); cx.notify(); };
  }

  checksCard(t) {
    if (!this.checks) return this.card(t).child(div().text_size(11.5).text_color(t.dim).child(tr("Checking…")));
    return this.card(t).gap(6).children(this.checks.map(([name, ok, why, fix]) => h_flex().min_h(28).gap(10).items_center()
      .child(div().size(7).flex_none().rounded_full().bg(ok ? t.done : t.working))
      .child(div().w(100).flex_none().text_size(12.5).text_color(t.foreground).child(name))
      .child(div().flex_1().min_w(0).text_size(11.5).text_color(t.dim).child(ok ? tr("ready") : why))
      .when(!ok, (el) => el.child(this.pill(t, `fix-${name}`, tr("copy: {fix}", { fix }), false, (_e, cx) => {
        cx.write_to_clipboard(fix);
        notify({ title: tr("Command copied"), body: fix });
      })))));
  }

  accountsCard(t, hidden) {
    const list = this.cfg.accounts;
    const free = (this.dirs ?? []).filter((d) => !list.some((a) => a.dir === d));
    return this.card(t)
      .children(list.map((a, i) => h_flex().flex_none().gap(10).items_center()
        .child(hidden ? div().w(200).text_size(12.5).text_color(t.dim).child(tr("Account {n}", { n: i + 1 })) : this.field(t, `acc-${a.id}`, 200))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(hidden ? "" : `${TOOL_NAMES[a.tool ?? "claude"]} · ${a.dir ? `~/${a.dir}` : tr("~/.claude (default)")}`))
        .when(Boolean(a.dir), (el) => el.child(this.pill(t, `acc-del-${a.id}`, tr("Remove"), false,
          this.set(() => { this.cfg.accounts = list.filter((x) => x !== a); }))))))
      .when(free.length > 0 && !hidden, (el) => el.child(h_flex().flex_none().gap(6).flex_wrap().items_center()
        .child(div().text_size(11).text_color(t.dim).child(tr("Folders found:")))
        .children(free.map((dir) => this.pill(t, `acc-add-${dir}`, `+ ${dir}`, false, this.set(() => {
          const name = dir.replace(/^\.claude-/, "");
          const account = { id: dir.slice(1), name, dir, letter: name.slice(0, 1).toUpperCase() };
          this.cfg.accounts = [...this.cfg.accounts, account];
          this.accountInput(account);
        }))))))
      .child(h_flex().flex_none().gap(6).flex_wrap().items_center()
        .child(div().text_size(11).text_color(t.dim).child(tr("Add an account of:")))
        .children(["codex", "agy"].map((tool) => this.pill(t, `acc-new-${tool}`, `+ ${TOOL_NAMES[tool]}`, false, this.set(() => {
          const n = this.cfg.accounts.filter((x) => (x.tool ?? "claude") === tool).length + 1;
          const id = `${tool}-${n}`;
          const account = { id, name: n === 1 ? tr("Work") : `${tr("Work")} ${n}`, dir: `.${tool}-${n}`, tool, letter: "W" };
          this.cfg.accounts = [...this.cfg.accounts, account];
          this.accountInput(account);
        })))))
      .child(div().text_size(11).text_color(t.dim).child(tr("Codex and Antigravity accounts each keep their own login in a folder of their own. Sign in once from a new terminal: run the tool under that account the first time.")))
      .child(this.row(t, tr("Note on the Overview"), tr("for example, two accounts on the same limit"), this.field(t, "note", 300)));
  }

  // Every model of every installed tool; "auto" stays on the lightest one.
  modelCard(t) {
    const w = this.cfg.worklog;
    const option = (id, label) => this.pill(t, `model-${id}`, label, w.model === id, this.set(() => { w.model = id; }));
    const group = (title, items) => v_flex().flex_none().gap(6)
      .child(div().text_size(11).text_color(t.dim).child(title))
      .child(h_flex().gap(6).flex_wrap().children(items));
    const light = this.agy ? models.lightest(this.agy) : null;
    return this.card(t)
      .child(this.row(t, tr("Summary model"), w.model === "off" ? tr("the summary button disappears from the Worklog")
        : w.model === "auto" ? tr("the lightest you have (Claude: haiku{agy})", { agy: light ? tr("; Antigravity: {m}", { m: light }) : "" }) : w.model.replace(":", " · "),
        h_flex().flex_none().gap(4).child(option("auto", tr("Automatic"))).child(option("off", tr("Off")))))
      .when(this.hasClaude === true, (el) => el.child(group("Claude Code", models.CLAUDE.map(([id, label]) => option(`claude:${id}`, label)))))
      .when(Boolean(this.agy?.length), (el) => el.child(group("Antigravity", this.agy.map(([id, label]) => option(`agy:${id}`, label)))))
      .when(this.agy === undefined, (el) => el.child(div().text_size(11).text_color(t.dim).child(tr("Looking for models…"))));
  }

  // Sections, as in Herdr's own Settings: a list on the left, the chosen one on the right.
  sections(t, c, hidden) {
    return [
      ["general", tr("General"), "settings", () => [
        this.card(t).child(this.row(t, tr("Setup assistant"), tr("redo the step by step"), this.pill(t, "wizard", tr("Open"), false, () => run("setup.open")))),
        this.heading(t, tr("Checks")), this.checksCard(t),
        this.heading(t, tr("General")),
        this.card(t)
          .child(this.row(t, tr("Provider"), tr("where pull requests and issues come from"), h_flex().flex_none().gap(4)
            .children(PROVIDERS.map(([id, label]) => this.pill(t, `prov-${id}`, tr(label), c.provider === id, this.set(() => { c.provider = id; }))))))
          .child(this.row(t, tr("Projects folder"), tr("where the folder list looks"), this.pill(t, "root", hidden ? tr("Choose…") : c.projectsRoot, false,
            (_e, cx) => cx.spawn(async (cx) => {
              const path = await pickFolder({ prompt: tr("Use this folder") }).catch(() => null);
              if (path) { c.projectsRoot = pretty(path); cx.notify(); }
            }))))
          .child(this.row(t, tr("“In progress” label"), tr("used by Backlog"), this.field(t, "label", 200))),
      ]],
      ["accounts", tr("Accounts"), "monitor", () => [this.heading(t, tr("Accounts")), this.accountsCard(t, hidden)]],
      ["worklog", "Worklog", "clock", () => [this.heading(t, tr("Day summary (Worklog)")), this.modelCard(t)]],
      ["show", tr("What to show"), "layers", () => [this.heading(t, tr("What to show")),
        this.card(t).gap(6)
          .children(FEATURES.map(([id, label, hint]) => {
            const on = shared("bluesky.features")?.[id] !== false;
            return this.row(t, tr(label), tr(hint), this.toggle(t, `feat-${id}`, on, (_e, cx) => { setShared("bluesky.features", { ...shared("bluesky.features"), [id]: !on }); cx.notify(); }));
          }))
          .child(div().text_size(11).text_color(t.dim).child(tr("Takes effect right away, no save needed.")))]],
      ["look", tr("Appearance"), "panel-left", () => [this.heading(t, tr("Colors")),
        this.card(t)
          .child(this.row(t, tr("Appearance"), tr("light or dark, or as your system is now"), h_flex().flex_none().gap(4)
            .children([["system", tr("System")], ["light", tr("Light")], ["dark", tr("Dark")]].map(([id, label]) => this.pill(t, `app-${id}`, label,
              (this.appearance ?? "system") === id, (_e, cx) => this.setAppearance(id, cx))))))
          .child(this.row(t, tr("Dark theme"), tr("used in dark mode"), this.pill(t, "theme-dark", "Blue Sky", true, () => run("app.theme", { name: "blue-sky" }))))
          .child(this.row(t, tr("Light theme"), tr("used in light mode"), this.pill(t, "theme-light", "Blue Sky Light", true, () => run("app.theme", { name: "blue-sky-light" })))),
        this.heading(t, tr("Appearance")),
        this.card(t)
          .child(this.row(t, tr("Language"), tr("the panel's language; takes effect right away"), h_flex().flex_none().gap(4)
            .children([["en", "English"], ["pt", "Português"]].map(([id, label]) => this.pill(t, `lang-${id}`, label, lang() === id,
              (_e, cx) => { setShared("bluesky.lang", id); cx.notify(); })))))
          .child(this.row(t, tr("Hide names"), tr("to record the screen; takes effect right away"),
            this.toggle(t, "hide", hidden, (_e, cx) => { setShared("names.hidden", !hidden); cx.notify(); })))]],
      ["about", tr("About"), "file-text", () => [this.heading(t, tr("About")),
        this.card(t)
          .child(this.row(t, `Herdr Blue Sky ${VERSION}`, tr("Made by {who}", { who: AUTHOR }), this.pill(t, "about-gh", "GitHub", false, () => exec("open", [REPO]))))
          .child(this.row(t, tr("Found a bug or have an idea?"), tr("Open an issue on GitHub"), this.pill(t, "about-issues", tr("Open an issue"), false, () => exec("open", [`${REPO}/issues`]))))
          .child(this.row(t, tr("Release notes"), tr("what changed in each version"), this.pill(t, "about-notes", tr("Changelog"), false, () => exec("open", [`${REPO}/blob/main/CHANGELOG.md`]))))
          .child(div().text_size(11).text_color(t.dim).child(tr("Open source under MIT. The week forecast is inspired by herdr-powertools.")))]],
    ];
  }

  // Light, dark or the system's: settings.json holds it, and Herdr picks the change up from there.
  setAppearance(id, cx) {
    cx.spawn(async (cx) => {
      const file = `${appHome()}/settings.json`;
      let cfg = {};
      try { cfg = JSON.parse(await readTextFile(file)); } catch {}
      if (id === "system") delete cfg.appearance; else cfg.appearance = id;
      this.appearance = cfg.appearance;
      await fs.writeFile(file, JSON.stringify(cfg, null, 2) + "\n");
      cx.notify();
    });
  }

  render(cx) {
    const t = theme();
    const hidden = shared("names.hidden") === true;
    const head = v_flex().flex_none().gap(2).pb(6)
      .child(div().text_size(11.5).text_color(t.dim).child(tr("This setup's settings, on top of Herdr · version {v}", { v: VERSION })));
    const body = v_flex().w_full().max_w(760).px(24).pt(20).pb(24).gap(8).child(head);
    if (this.error) body.child(div().flex_none().text_size(12).text_color(t.blocked).child(this.error));
    if (!this.cfg) return this.page(t, body.child(div().text_size(12).text_color(t.muted).child(tr("Reading…"))), this.sections(t, {}, hidden), "general");
    const list = this.sections(t, this.cfg, hidden);
    const current = list.find((x) => x[0] === this.section) ?? list[0];
    for (const node of current[3]()) body.child(node);
    return this.page(t, body, list, current[0]);
  }

  // The left list: the title, one row per section.
  rail(t, list, active) {
    return v_flex().flex_none().w(190).h_full().px(10).pt(18).pb(12).gap(2).border_r(1).border_color(t.border)
      .child(div().px(10).pb(12).text_size(18).text_color(t.foreground).child("Blue Sky"))
      .children(list.map(([id, label, icon]) => h_flex().id(`bs-nav-${id}`).h(34).flex_none().px(10).gap(10).items_center().rounded(8).text_size(13)
        .text_color(id === active ? t.foreground : t.muted).when(id === active, (el) => el.bg(t.selected))
        .cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click((_e, cx) => { this.section = id; cx.notify(); })
        .child(svg(`mods/workspace-chrome/${icon}.svg`).size(15).flex_none())
        .child(label)));
  }

  // The scrolling body, with the save bar held at the bottom while there is something to save.
  page(t, body, list, active) {
    const main = v_flex().flex_1().min_w(0).h_full()
      .child(v_flex().id("bs-scroll").flex_1().min_h(0).w_full().items_center().overflow_y_scrollbar().child(body))
      .when(this.dirty(), (el) => el.child(h_flex().flex_none().h(48).px(20).gap(8).items_center().justify_end().border_t(1).border_color(t.border)
        .child(div().flex_1().text_size(11.5).text_color(t.dim).child(tr("Unsaved changes")))
        .child(this.pill(t, "bs-discard", tr("Discard"), false, (_e, cx) => { this.cfg = null; this.load(cx); cx.notify(); }))
        .child(this.pill(t, "bs-save", this.saving ? tr("Saving…") : tr("Save"), true, (_e, cx) => this.save(cx)))));
    return v_flex().size_full().bg(t.background).overflow_hidden()
      .child(h_flex().size_full().child(list.length ? this.rail(t, list, active) : div()).child(main));
  }
}
