// Assistente inicial: abre sozinho na primeira vez e depois por "Configurar Herdr" na paleta ou pela
// tela de Configurações. Começa nas boas-vindas; no perfil completo vêm quatro passos (máquina, projetos, contas, o que ligar);
// no essencial, só os dois primeiros. Nada é gravado antes de "Concluir". Guarda em `shared`:
//   setup.projectsRoot  pasta dos projetos (usada pela lista de pastas e por "+ novo agente")
//   setup.github        false esconde o que depende do provedor (cartão do PR, Esteira)
//   setup.done          true depois de concluir ou pular
//   bluesky.features    o que a pessoa escondeu
// O resto vai para template.config.json pelo apply.py da tela de Configurações (mod blue-sky).
// Rodando como "floating" do layout, o mod não desenha nada: só abre o diálogo e escuta o comando.
// Não tem config.js de propósito: gravar a configuração não recarrega o assistente no meio.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, shared, setShared, nextCommand, openOverlay, closeOverlay, pickFolder, props, home, appHome, exec, readTextFile, notify, checking } from "herdr";
import * as fs from "fs/promises";
import { tr, lang } from "./i18n.js";

// O diálogo e o céu pontilhado da Home, cortado na mesma proporção.
const WIDTH = 700, HEIGHT = 540;
const SKY = "mods/setup/img/ceu.png";

const GUESS = ["Desktop", "Documents", "Projects", "projetos", "Projetos", "dev", "Developer", "code", "Code", "repos", "src", "workspace", "GitHub"];
const PROVIDERS = [["github", "GitHub"], ["gitlab", "GitLab"], ["bitbucket", "Bitbucket"], ["none", "None"]];
// id, nome, frase, foto (largura x altura na tela)
const FEATURES = [
  ["dashboard", "Dashboard", "Account limits and pull requests.", "dashboard", 360, 190],
  ["history", "History", "Pick up past conversations.", "historico", 360, 202],
  ["changes", "Changes", "What changed in your files.", "changes", 148, 330],
  ["branch", "Branch", "Commit graph and the PR.", "branch", 148, 330],
  ["backlog", "Backlog", "Issues in the queue and in progress.", "backlog", 148, 330],
  ["worklog", "Worklog", "What the agents did during the day.", "worklog", 148, 330],
];

const isDark = (t) => { const b = String(t.background ?? "#000000"); return (parseInt(b.slice(1, 3), 16) + parseInt(b.slice(3, 5), 16) + parseInt(b.slice(5, 7), 16)) / 3 < 128; };
const pretty = (p, h) => (p === h ? "~" : p.startsWith(h + "/") ? "~" + p.slice(h.length) : p);
const soft = (color, alpha = "22") => (/^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color);

// Quantos repositórios Git há dentro da pasta (um nível). Serve para sugerir a pasta certa.
async function repos(dir) {
  let names = [];
  try { names = (await fs.readdir(dir)).slice(0, 300); } catch { return -1; }
  let n = 0;
  for (const name of names) {
    if (name.startsWith(".")) continue;
    try { if ((await fs.readdir(`${dir}/${name}`)).includes(".git")) n++; } catch {}
  }
  return n;
}

export default class Setup extends View {
  init(_props, cx) {
    if (checking()) return;
    this.dialog = props()?.dialog === true;
    if (!this.dialog) {
      // O mod em segundo plano: abre o diálogo na primeira vez e quando pedirem pelo comando.
      if (shared("setup.done") !== true) cx.timer.after(1500, () => this.show());
      cx.spawn(async () => { for (;;) { if ((await nextCommand()) === "open") this.show(); } });
      return;
    }
    // -1 são as boas-vindas.
    this.step = -1;
    this.full = false;
    this.options = [];
    this.names = {};
    this.accounts = [];
    this.features = { ...shared("bluesky.features") };
    this.preview = "changes";
    this.checks = null;
    this.verify(cx);
    cx.spawn(async (cx) => {
      let cfg = {};
      try { cfg = JSON.parse((await readTextFile(`${appHome()}/template.config.json`)) || "{}"); } catch {}
      this.full = Boolean(await readTextFile(`${appHome()}/mods/blue-sky/apply.py`).catch(() => null));
      this.provider = shared("setup.github") === false ? "none" : cfg.provider ?? "github";
      this.model = cfg.worklog?.model === "off" ? "off" : cfg.worklog?.model ?? "auto";
      this.root = shared("setup.projectsRoot") ?? (cfg.projectsRoot ? cfg.projectsRoot.replace(/^~/, home()) : null);
      await this.findAccounts(cfg);
      const h = home();
      const found = [];
      for (const name of GUESS) {
        const path = `${h}/${name}`;
        const n = await repos(path);
        // No Mac "projetos" e "Projetos" são a mesma pasta.
        if (n >= 0 && !found.some((f) => f.path.toLowerCase() === path.toLowerCase())) found.push({ path, n });
      }
      found.sort((a, b) => b.n - a.n);
      this.options = found.slice(0, 6);
      this.root ??= (found.find((f) => f.n > 0) ?? found[0])?.path ?? h;
      this.ready = true;
      cx.notify();
    });
  }

  // As contas já configuradas, mais as pastas ~/.claude-* que ainda não entraram (desmarcadas).
  async findAccounts(cfg) {
    const saved = cfg.accounts?.length ? cfg.accounts : [{ id: "pessoal", name: "Personal", dir: null, letter: "P" }];
    let dirs = [];
    try { dirs = (await fs.readdir(home())).filter((n) => /^\.claude-[^.]+$/.test(n)).sort(); } catch {}
    this.accounts = saved.map((a) => ({ ...a, use: true }));
    for (const dir of dirs) {
      if (this.accounts.some((a) => a.dir === dir)) continue;
      const name = dir.replace(/^\.claude-/, "");
      this.accounts.push({ id: dir.slice(1), name, dir, letter: name.slice(0, 1).toUpperCase(), use: false });
    }
    for (const a of this.accounts) {
      const state = InputState.new({ placeholder: "Nome da conta" });
      state.set_value(a.name);
      state.on("change", (_e, cx) => {
        const v = state.value() ?? "";
        if (v !== a.name) a.letter = v.trim().slice(0, 1).toUpperCase() || a.letter;
        a.name = v;
        cx.notify();
      });
      this.names[a.id] = state;
    }
  }

  verify(cx) {
    const has = (name) => exec("sh", ["-c", `command -v ${name}`]).then((r) => r.code === 0, () => null);
    this.checks = null;
    cx.spawn(async (cx) => {
      const [git, python, gh, claude, agy] = await Promise.all(["git", "python3", "gh", "claude", "agy"].map(has));
      const logged = gh && (await exec("gh", ["auth", "status"], { timeout: 20000 }).then((r) => r.code === 0, () => false));
      this.checks = git === null ? [] : [
        ["Git", git, tr("Changes and Branch need it."), "xcode-select --install"],
        ["Python 3", python, tr("Dashboard, History and Settings need it."), "brew install python"],
        ["GitHub CLI", Boolean(logged), gh ? tr("Installed, but not logged in.") : tr("GitHub pull requests and Backlog."), gh ? "gh auth login" : "brew install gh"],
        [tr("Claude Code or Antigravity"), claude || agy, tr("Install at least one agent."), "npm install -g @anthropic-ai/claude-code"],
      ];
      cx.notify();
    });
  }

  show() {
    // Uma janela só: pedir de novo troca a anterior em vez de empilhar.
    if (this.open) try { closeOverlay(this.open); } catch {}
    this.open = openOverlay({ mod: "setup", kind: "dialog", modal: true, width: WIDTH, height: HEIGHT, props: { dialog: true } });
  }

  steps() {
    return this.full ? [tr("Your machine"), tr("Projects"), tr("Accounts"), tr("What to turn on")] : [tr("Your machine"), tr("Projects")];
  }

  skip() {
    setShared("setup.done", true);
    closeOverlay(props()?.overlay);
  }

  finish(cx) {
    if (this.saving) return;
    this.saving = true;
    this.error = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        if (this.full) {
          const accounts = this.accounts.filter((a) => a.use).map(({ use, ...a }) => ({ ...a, name: a.name.trim() }));
          const changes = { provider: this.provider, projectsRoot: pretty(this.root, home()), accounts, worklog: { model: this.model } };
          const r = await exec("python3", ["-I", `${appHome()}/mods/blue-sky/apply.py`, appHome(), JSON.stringify(changes)], { timeout: 20000 });
          if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim().slice(0, 200));
          setShared("bluesky.features", this.features);
        }
        setShared("setup.projectsRoot", this.root);
        setShared("setup.github", this.provider !== "none");
        setShared("setup.done", true);
        notify({ title: tr("All set"), body: this.full ? tr("To change later: Home > Settings.") : tr("To change later: Configure Herdr, in the palette.") });
        closeOverlay(props()?.overlay);
      } catch (e) {
        this.error = tr("Couldn't save: {err}", { err: e?.message ?? e });
        this.saving = false;
        cx.notify();
      }
    });
  }

  // ---- peças ----

  pill(t, id, label, on, action) {
    return h_flex().id(id).h(28).px(13).flex_none().items_center().rounded_full().text_size(12).cursor_pointer()
      .bg(on ? soft(t.accent) : t.raised).text_color(on ? t.accent : t.muted)
      .hover((s) => s.bg(on ? soft(t.accent, "33") : t.selected))
      .on_click(action).child(label);
  }

  toggle(t, id, on, action) {
    return h_flex().id(id).w(34).h(20).px(2).flex_none().items_center().rounded_full().cursor_pointer()
      .bg(on ? t.accent : t.raised).when(on, (el) => el.justify_end())
      .on_click(action).child(div().size(16).rounded_full().bg("#ffffff"));
  }

  set(change) {
    return (_e, cx) => { change(); cx.notify(); };
  }

  label(t, text) {
    return div().flex_none().text_size(10.5).font_semibold().text_color(t.dim).child(text.toUpperCase());
  }

  machine(t) {
    if (!this.checks) return v_flex().child(div().text_size(12).text_color(t.dim).child(tr("Checking…")));
    if (!this.checks.length) return v_flex().child(div().text_size(12).text_color(t.dim).child(tr("Can't check on this system. You can continue.")));
    return v_flex().gap(8)
      .children(this.checks.map(([name, ok, why, fix]) => h_flex().flex_none().min_h(46).px(12).gap(12).items_center().rounded(10).bg(t.surface)
        .child(div().size(8).flex_none().rounded_full().bg(ok ? t.done : t.working))
        .child(v_flex().flex_1().min_w(0)
          .child(div().text_size(12.8).text_color(t.foreground).child(name))
          .child(div().text_size(11).text_color(t.dim).child(ok ? tr("Ready") : why)))
        .when(!ok, (el) => el.child(this.pill(t, `fix-${name}`, tr("Copy command"), false, (_e, cx) => {
          cx.write_to_clipboard(fix);
          notify({ title: tr("Command copied"), body: fix });
        })))))
      .child(h_flex().flex_none().gap(8).items_center()
        .child(div().flex_1().text_size(11).text_color(t.dim).child(tr("Anything missing can be installed later.")))
        .child(this.pill(t, "verify", tr("Check again"), false, (_e, cx) => { this.verify(cx); cx.notify(); })));
  }

  projects(t) {
    const h = home();
    const known = this.options.some((o) => o.path === this.root);
    const list = known ? this.options : [{ path: this.root, n: null }, ...this.options];
    return v_flex().gap(10)
      .child(this.label(t, tr("Where are your projects?")))
      .child(h_flex().flex_none().gap(6).flex_wrap()
        .children(list.map((o) => this.pill(t, `root-${o.path}`, `${pretty(o.path, h)}${o.n > 0 ? ` · ${o.n}` : ""}`, o.path === this.root,
          this.set(() => { this.root = o.path; }))))
        .child(this.pill(t, "root-other", tr("Choose another…"), false, (_e, cx) => cx.spawn(async (cx) => {
          const p = await pickFolder({ prompt: tr("Use this folder") }).catch(() => null);
          if (p) { this.root = p; cx.notify(); }
        }))))
      .child(div().text_size(11).text_color(t.dim).child(tr("The number is how many Git projects are in each folder.")))
      .child(div().h(8).flex_none())
      .child(this.label(t, tr("Where are your issues and pull requests?")))
      .child(h_flex().flex_none().gap(6).flex_wrap()
        .children(PROVIDERS.map(([id, name]) => this.pill(t, `prov-${id}`, tr(name), this.provider === id, this.set(() => { this.provider = id; })))));
  }

  accountsStep(t) {
    const hidden = shared("names.hidden") === true;
    return v_flex().gap(8)
      .child(div().flex_none().text_size(12).text_color(t.muted).child(this.accounts.length > 1
        ? tr("I found these Claude Code accounts. Turn on the ones you want and give each a name.")
        : tr("I only found the default Claude Code account. You can add others later.")))
      .children(this.accounts.map((a, i) => h_flex().flex_none().min_h(44).px(12).gap(12).items_center().rounded(10).bg(t.surface)
        .child(hidden ? div().w(200).text_size(12.5).text_color(t.dim).child(tr("Account {n}", { n: i + 1 }))
          : div().w(200).h(30).px(10).flex_none().flex().items_center().rounded(8).bg(t.background).border_1().border_color(t.border)
            .child(Input.new(this.names[a.id]).w_full().text_size(12.5).text_color(t.foreground)))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(hidden ? "" : a.dir ? `~/${a.dir}` : tr("~/.claude (default)")))
        .when(Boolean(a.dir), (el) => el.child(this.toggle(t, `use-${a.id}`, a.use, this.set(() => { a.use = !a.use; }))))));
  }

  featuresStep(t) {
    const shown = FEATURES.find(([id]) => id === this.preview) ?? FEATURES[2];
    const [, , , file, w, h] = shown;
    return h_flex().gap(14).items_start()
      .child(v_flex().w(290).flex_none().gap(4)
        .children(FEATURES.map(([id, name0, hint0]) => {
          const name = tr(name0), hint = tr(hint0);
          const on = this.features[id] !== false;
          return h_flex().id(`row-${id}`).flex_none().h(42).px(10).gap(10).items_center().rounded(9).cursor_pointer()
            .when(this.preview === id, (el) => el.bg(t.surface)).hover((s) => s.bg(t.surface))
            .on_click(this.set(() => { this.preview = id; }))
            .child(v_flex().flex_1().min_w(0)
              .child(div().text_size(12.5).text_color(on ? t.foreground : t.dim).child(name))
              .child(div().truncate().text_size(10.5).text_color(t.dim).child(hint)))
            .child(this.toggle(t, `feat-${id}`, on, (_e, cx) => { cx.stop_propagation(); this.preview = id; this.features[id] = !on; cx.notify(); }));
        }))
        .child(h_flex().flex_none().pt(8).gap(6).items_center()
          .child(div().flex_1().text_size(11.5).text_color(t.muted).child(tr("Day summary")))
          .child(this.pill(t, "model-on", this.model === "auto" || this.model === "off" ? tr("Automatic") : this.model.split(":")[1] ?? this.model,
            this.model !== "off", this.set(() => { if (this.model === "off") this.model = "auto"; })))
          .child(this.pill(t, "model-off", tr("Off"), this.model === "off", this.set(() => { this.model = "off"; })))))
      .child(v_flex().flex_1().min_w(0).h(338).items_center().justify_center().rounded(10).bg(t.background)
        .child(image(`mods/setup/img/${file}.png`).w(w).h(h).rounded(8)));
  }

  sky(opacity) {
    return image(SKY).absolute().top(0).left(0).w(WIDTH).h(HEIGHT).rounded(10).opacity(opacity);
  }

  // As boas-vindas: o céu inteiro, com o texto por cima. Fica escuro também no tema claro.
  welcome() {
    const t = theme();
    return div().relative().size_full().bg("#06070c")
      .child(this.sky(1))
      .child(h_flex().absolute().top(18).right(22).gap(4).children([["en", "English"], ["pt", "Português"]].map(([id, label]) =>
        h_flex().id(`setup-lang-${id}`).h(26).px(12).items_center().rounded_full().text_size(11.5).cursor_pointer()
          .when(lang() === id, (el) => el.bg("#ffffff26").text_color("#ffffff")).when(lang() !== id, (el) => el.text_color("#a9b4cc"))
          .hover((x) => x.text_color("#ffffff")).on_click((_e, cx) => { setShared("bluesky.lang", id); cx.notify(); }).child(label))))
      .child(v_flex().absolute().top(0).left(0).size_full().p(40).justify_center().gap(6)
        .child(div().text_size(18).text_color("#a9b4cc").child(tr("Welcome to")))
        .child(div().text_size(52).font_semibold().text_color("#ffffff").child("Blue Sky"))
        .child(div().max_w(360).text_size(13.5).text_color("#a9b4cc").child(tr("Your coding agents, with a control panel. Let's set it up your way in under a minute.")))
        .child(h_flex().pt(22).gap(10).items_center()
          .child(h_flex().id("setup-start").h(38).px(24).flex_none().items_center().rounded_full().bg(t.accent).text_size(13.5).font_semibold()
            .text_color("#ffffff").cursor_pointer().hover((s) => s.opacity(0.88))
            .on_click(this.set(() => { this.step = 0; })).child(tr("Get started")))
          .child(h_flex().id("setup-later").h(38).px(16).flex_none().items_center().rounded_full().text_size(12.5).text_color("#a9b4cc")
            .cursor_pointer().hover((s) => s.text_color("#ffffff")).on_click(() => this.skip()).child(tr("Not now")))));
  }

  render() {
    const t = theme();
    if (!this.dialog) return div();
    if (this.step < 0) return this.welcome();
    const steps = this.steps();
    const last = this.step === steps.length - 1;
    const body = !this.ready ? div().text_size(12).text_color(t.dim).child(tr("Reading…"))
      : [this.machine(t), this.projects(t), this.accountsStep(t), this.featuresStep(t)][this.step];
    const invalid = this.ready && this.accounts.some((a) => a.use && !a.name.trim());
    const page = v_flex().absolute().top(0).left(0).size_full().p(20).gap(14)
      .child(v_flex().flex_none().gap(10)
        .child(h_flex().gap(6).children(steps.map((_name, i) => div().flex_1().h(3).rounded_full().bg(i <= this.step ? t.accent : t.raised))))
        .child(v_flex().gap(2)
          .child(div().text_size(11).text_color(t.dim).child(tr("Step {n} of {total}", { n: this.step + 1, total: steps.length })))
          .child(div().text_size(18).font_semibold().text_color(t.foreground).child(steps[this.step]))))
      .child(v_flex().id(`setup-body-${this.step}`).flex_1().min_h(0).overflow_y_scrollbar().child(body))
      .when(Boolean(this.error), (el) => el.child(div().flex_none().text_size(11.5).text_color(t.blocked).child(this.error)))
      .child(h_flex().flex_none().gap(8).items_center()
        .child(this.pill(t, "setup-skip", tr("Skip setup"), false, () => this.skip()))
        .child(div().flex_1().text_size(11).text_color(t.blocked).child(invalid ? tr("Every account that's on needs a name.") : ""))
        .when(this.step > 0, (el) => el.child(this.pill(t, "setup-back", tr("Back"), false, this.set(() => { this.step -= 1; }))))
        .child(h_flex().id("setup-next").h(32).px(18).flex_none().items_center().rounded_full().bg(t.accent).text_size(12.5).font_semibold()
          .text_color("#ffffff").cursor_pointer().hover((s) => s.opacity(0.88))
          .on_click((_e, cx) => {
            if (!this.ready || invalid) return;
            if (last) return this.finish(cx);
            this.step += 1;
            cx.notify();
          })
          .child(!last ? tr("Continue") : this.saving ? tr("Saving…") : tr("Finish"))));
    return div().relative().size_full().bg(t.popover)
      .when(isDark(t), (el) => el.child(this.sky(0.35)))
      .child(page);
  }
}
