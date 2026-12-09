// Blue Sky: the settings screen of this setup. What it saves goes to template.config.json and from
// there to every mod's config.js (apply.py), so nothing needs the installer to run again.

import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, layout, exec, home, appHome, shared, setShared, readTextFile, pickFolder, notify, checking, run } from "herdr";
import * as fs from "fs/promises";
import * as models from "./models.js";
import VERSION from "./version.js";

const find = (n, id) => (n?.id === id ? n : (n?.children ?? []).map((c) => find(c, id)).find(Boolean));
const shown = () => find(layout(), "main-stack")?.active === "bluesky";
const soft = (color, alpha = "22") => (/^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color);
const pretty = (p) => (p?.startsWith(`${home()}/`) ? `~${p.slice(home().length)}` : p);
const expand = (p) => p?.replace(/^~/, home());

const PROVIDERS = [["github", "GitHub"], ["gitlab", "GitLab"], ["bitbucket", "Bitbucket"], ["none", "Nenhum"]];
// What can be hidden from the sidebar and the tab bar.
const FEATURES = [
  ["dashboard", "Dashboard", "uso das contas e pull requests"],
  ["history", "Histórico", "conversas anteriores"],
  ["changes", "Changes", "o que mudou nos arquivos"],
  ["branch", "Branch", "o grafo de commits"],
  ["backlog", "Backlog", "as issues da esteira"],
  ["worklog", "Worklog", "o que os agentes fizeram no dia"],
];

export default class BlueSky extends View {
  init(_props, cx) {
    this.cfg = null;
    this.checks = null;
    this.visible = false;
    this.fields = {};
    if (checking()) return;
    // Reads the file again every time the screen comes up, unless there are unsaved changes.
    cx.timer.every(500, (cx) => {
      const now = shown();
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
        this.error = `Não consegui ler o template.config.json: ${e?.message ?? e}`;
        return cx.notify();
      }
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
      accounts: (cfg.accounts?.length ? cfg.accounts : [{ id: "pessoal", name: "Pessoal", dir: null, letter: "P" }]).map((a) => ({ ...a })),
      dashboardNote: cfg.dashboardNote ?? "",
      esteira: { ...cfg.esteira, inProgressLabel: cfg.esteira?.inProgressLabel ?? "em-andamento" },
      worklog: { ...cfg.worklog, model: models.normalize(cfg.worklog?.model) },
    };
    this.saved = JSON.stringify(this.cfg);
    this.input("label", this.cfg.esteira.inProgressLabel, "em-andamento", (v) => { this.cfg.esteira.inProgressLabel = v; });
    this.input("note", this.cfg.dashboardNote, "Aviso opcional no Dashboard", (v) => { this.cfg.dashboardNote = v; });
    this.cfg.accounts.forEach((a) => this.accountInput(a));
  }

  accountInput(a) {
    this.input(`acc-${a.id}`, a.name, "Nome da conta", (v) => {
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
        ["Git", git, "Changes e Branch precisam dele.", "xcode-select --install"],
        ["Python 3", python, "Dashboard, Histórico e salvar esta tela precisam dele.", "brew install python"],
        ["GitHub CLI", gh && logged, gh ? "Instalado, mas sem login." : "Pull requests e Backlog do GitHub precisam dele.", gh ? "gh auth login" : "brew install gh"],
        ["Claude Code", claude, "Sessões e resumo do dia precisam dele.", "npm install -g @anthropic-ai/claude-code"],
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
        notify({ title: "Configuração salva", body: "Já vale no Herdr, sem reinstalar." });
      } catch (e) {
        this.error = `Não salvei: ${e?.message ?? e}`;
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
    if (!this.checks) return this.card(t).child(div().text_size(11.5).text_color(t.dim).child("Verificando…"));
    return this.card(t).gap(6).children(this.checks.map(([name, ok, why, fix]) => h_flex().min_h(28).gap(10).items_center()
      .child(div().size(7).flex_none().rounded_full().bg(ok ? t.done : t.working))
      .child(div().w(100).flex_none().text_size(12.5).text_color(t.foreground).child(name))
      .child(div().flex_1().min_w(0).text_size(11.5).text_color(t.dim).child(ok ? "pronto" : why))
      .when(!ok, (el) => el.child(this.pill(t, `fix-${name}`, `copiar: ${fix}`, false, (_e, cx) => {
        cx.write_to_clipboard(fix);
        notify({ title: "Comando copiado", body: fix });
      })))));
  }

  accountsCard(t, hidden) {
    const list = this.cfg.accounts;
    const free = (this.dirs ?? []).filter((d) => !list.some((a) => a.dir === d));
    return this.card(t)
      .children(list.map((a, i) => h_flex().flex_none().gap(10).items_center()
        .child(hidden ? div().w(200).text_size(12.5).text_color(t.dim).child(`Conta ${i + 1}`) : this.field(t, `acc-${a.id}`, 200))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(hidden ? "" : a.dir ? `~/${a.dir}` : "~/.claude (padrão)"))
        .when(Boolean(a.dir), (el) => el.child(this.pill(t, `acc-del-${a.id}`, "Remover", false,
          this.set(() => { this.cfg.accounts = list.filter((x) => x !== a); }))))))
      .when(free.length > 0 && !hidden, (el) => el.child(h_flex().flex_none().gap(6).flex_wrap().items_center()
        .child(div().text_size(11).text_color(t.dim).child("Pastas encontradas:"))
        .children(free.map((dir) => this.pill(t, `acc-add-${dir}`, `+ ${dir}`, false, this.set(() => {
          const name = dir.replace(/^\.claude-/, "");
          const account = { id: dir.slice(1), name, dir, letter: name.slice(0, 1).toUpperCase() };
          this.cfg.accounts = [...this.cfg.accounts, account];
          this.accountInput(account);
        }))))))
      .child(this.row(t, "Aviso no Dashboard", "por exemplo, duas contas no mesmo limite", this.field(t, "note", 300)));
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
      .child(this.row(t, "Modelo do resumo", w.model === "off" ? "o botão de resumo some do Worklog"
        : w.model === "auto" ? `o mais leve que você tiver (Claude: haiku${light ? `; Antigravity: ${light}` : ""})` : w.model.replace(":", " · "),
        h_flex().flex_none().gap(4).child(option("auto", "Automático")).child(option("off", "Desligado"))))
      .when(this.hasClaude === true, (el) => el.child(group("Claude Code", models.CLAUDE.map(([id, label]) => option(`claude:${id}`, label)))))
      .when(Boolean(this.agy?.length), (el) => el.child(group("Antigravity", this.agy.map(([id, label]) => option(`agy:${id}`, label)))))
      .when(this.agy === undefined, (el) => el.child(div().text_size(11).text_color(t.dim).child("Procurando modelos…")));
  }

  render(cx) {
    const t = theme();
    const hidden = shared("names.hidden") === true;
    const body = v_flex().w_full().max_w(760).px(20).pt(16).pb(24).gap(8)
      .child(v_flex().flex_none().gap(2)
        .child(div().text_size(22).text_color(t.foreground).child("Blue Sky"))
        .child(div().text_size(11.5).text_color(t.dim).child(`As configurações deste setup, por cima do Herdr · versão ${VERSION}`)));
    if (this.error) body.child(div().flex_none().text_size(12).text_color(t.blocked).child(this.error));
    if (!this.cfg) return this.page(t, body.child(div().text_size(12).text_color(t.muted).child("Lendo…")));
    const c = this.cfg;
    body.child(this.card(t).child(this.row(t, "Assistente inicial", "refazer o passo a passo", this.pill(t, "wizard", "Abrir", false, () => run("setup.open")))))
      .child(this.heading(t, "Verificação")).child(this.checksCard(t))
      .child(this.heading(t, "Geral"))
      .child(this.card(t)
        .child(this.row(t, "Provedor", "de onde vêm pull requests e issues", h_flex().flex_none().gap(4)
          .children(PROVIDERS.map(([id, label]) => this.pill(t, `prov-${id}`, label, c.provider === id, this.set(() => { c.provider = id; }))))))
        .child(this.row(t, "Pasta dos projetos", "onde a lista de pastas procura", this.pill(t, "root", hidden ? "Escolher…" : c.projectsRoot, false,
          (_e, cx) => cx.spawn(async (cx) => {
            const path = await pickFolder({ prompt: "Usar esta pasta" }).catch(() => null);
            if (path) { c.projectsRoot = pretty(path); cx.notify(); }
          }))))
        .child(this.row(t, "Etiqueta de “em andamento”", "usada pelo Backlog", this.field(t, "label", 200))))
      .child(this.heading(t, "Contas do Claude")).child(this.accountsCard(t, hidden))
      .child(this.heading(t, "Resumo do dia (Worklog)")).child(this.modelCard(t))
      .child(this.heading(t, "O que mostrar"))
      .child(this.card(t).gap(6)
        .children(FEATURES.map(([id, label, hint]) => {
          const on = shared("bluesky.features")?.[id] !== false;
          return this.row(t, label, hint, this.toggle(t, `feat-${id}`, on, (_e, cx) => { setShared("bluesky.features", { ...shared("bluesky.features"), [id]: !on }); cx.notify(); }));
        }))
        .child(div().text_size(11).text_color(t.dim).child("Vale na hora, sem salvar.")))
      .child(this.heading(t, "Aparência"))
      .child(this.card(t).child(this.row(t, "Ocultar nomes", "para gravar a tela; vale na hora",
        this.toggle(t, "hide", hidden, (_e, cx) => { setShared("names.hidden", !hidden); cx.notify(); }))));
    return this.page(t, body);
  }

  // The scrolling body, with the save bar held at the bottom while there is something to save.
  page(t, body) {
    return v_flex().size_full().bg(t.background).rounded(10).overflow_hidden().border_1().border_color(t.border)
      .child(v_flex().id("bs-scroll").flex_1().min_h(0).w_full().items_center().overflow_y_scrollbar().child(body))
      .when(this.dirty(), (el) => el.child(h_flex().flex_none().h(48).px(20).gap(8).items_center().justify_end().border_t(1).border_color(t.border)
        .child(div().flex_1().text_size(11.5).text_color(t.dim).child("Alterações não salvas"))
        .child(this.pill(t, "bs-discard", "Descartar", false, (_e, cx) => { this.cfg = null; this.load(cx); cx.notify(); }))
        .child(this.pill(t, "bs-save", this.saving ? "Salvando…" : "Salvar", true, (_e, cx) => this.save(cx)))));
  }
}
