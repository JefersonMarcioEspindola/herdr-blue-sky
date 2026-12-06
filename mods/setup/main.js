// Configuração inicial: abre sozinha na primeira vez e depois por "Configurar Herdr" na paleta.
// Pergunta onde ficam os projetos e se a pessoa usa GitHub. Guarda em `shared`:
//   setup.projectsRoot  pasta dos projetos (usada pela lista de pastas e por "+ novo agente")
//   setup.github        false esconde o que depende do provedor (cartão do PR, Esteira)
//   setup.done          true depois de salvar uma vez
// Rodando como "floating" do layout, o mod não desenha nada: só abre o diálogo e escuta o comando.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, shared, setShared, nextCommand, openOverlay, closeOverlay, pickFolder, props, home, checking } from "herdr";
import * as fs from "fs/promises";
import config from "./config.js";

const GUESS = ["Desktop", "Documents", "Projects", "projetos", "Projetos", "dev", "Developer", "code", "Code", "repos", "src", "workspace", "GitHub"];
const pretty = (p, h) => (p === h ? "~" : p.startsWith(h + "/") ? "~" + p.slice(h.length) : p);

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
    this.root = shared("setup.projectsRoot") ?? (config.projectsRoot ? config.projectsRoot.replace(/^~/, home()) : null);
    this.github = shared("setup.github") !== false;
    this.options = [];
    cx.spawn(async (cx) => {
      const h = home();
      const found = [];
      for (const name of GUESS) {
        const path = `${h}/${name}`;
        const n = await repos(path);
        if (n >= 0) found.push({ path, n });
      }
      found.sort((a, b) => b.n - a.n);
      this.options = found;
      this.root ??= (found.find((f) => f.n > 0) ?? found[0])?.path ?? h;
      cx.notify();
    });
  }

  show() {
    if (this.open) return;
    this.open = openOverlay({ mod: "setup", kind: "dialog", modal: true, width: 520, height: 480, props: { dialog: true } });
  }

  save() {
    setShared("setup.projectsRoot", this.root);
    setShared("setup.github", this.github);
    setShared("setup.done", true);
    closeOverlay(props()?.overlay);
  }

  choice(t, id, selected, title, hint, onClick) {
    return h_flex().id(id).flex_none().px(12).py(8).gap(10).items_center().rounded(8).border_1()
      .border_color(selected ? t.accent : t.border).bg(selected ? t.selected : t.surface)
      .cursor_pointer().hover((s) => s.bg(t.hover)).on_click(onClick)
      .child(div().flex_none().size(14).rounded(7).border_1().border_color(selected ? t.accent : t.dim).flex().items_center().justify_center()
        .when(selected, (el) => el.child(div().size(8).rounded(4).bg(t.accent))))
      .child(v_flex().flex_1().min_w(0)
        .child(div().truncate().text_size(12.5).font_medium().text_color(t.foreground).child(title))
        .when(Boolean(hint), (el) => el.child(div().truncate().text_size(11).text_color(t.dim).child(hint))));
  }

  render() {
    const t = theme();
    if (!this.dialog) return div();
    const h = home();
    const known = this.options.some((o) => o.path === this.root);
    const rows = this.options.map((o) => this.choice(t, `root-${o.path}`, o.path === this.root, pretty(o.path, h),
      o.n > 0 ? `${o.n} ${o.n === 1 ? "projeto" : "projetos"} com Git` : "sem projetos Git ainda", (_e, cx) => { this.root = o.path; cx.notify(); }));
    if (this.root && !known) rows.push(this.choice(t, "root-custom", true, pretty(this.root, h), "pasta escolhida por você", () => {}));
    return v_flex().size_full().p(20).gap(14).bg(t.popover)
      .child(v_flex().gap(2)
        .child(div().text_size(16).font_semibold().text_color(t.foreground).child("Vamos configurar o Herdr"))
        .child(div().text_size(12).text_color(t.muted).child("Dois ajustes rápidos. Dá para mudar depois pela paleta: Configurar Herdr.")))
      .child(div().text_size(10.5).font_medium().text_color(t.dim).child("ONDE FICAM SEUS PROJETOS?"))
      .child(v_flex().id("setup-roots").flex_1().min_h(0).gap(6).overflow_y_scrollbar().children(rows)
        .child(h_flex().id("setup-other").flex_none().h(34).px(12).items_center().rounded(8).border_1().border_color(t.border)
          .text_size(12).text_color(t.muted).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
          .on_click((_e, cx) => cx.spawn(async (cx) => { const p = await pickFolder({ prompt: "Usar esta pasta" }); if (p) { this.root = p; cx.notify(); } }))
          .child("Escolher outra pasta…")))
      .child(div().text_size(10.5).font_medium().text_color(t.dim).child("VOCÊ USA GITHUB, GITLAB OU BITBUCKET?"))
      .child(h_flex().gap(8)
        .child(div().flex_1().child(this.choice(t, "gh-yes", this.github, "Uso", "mostra o cartão do PR e a Esteira", (_e, cx) => { this.github = true; cx.notify(); })))
        .child(div().flex_1().child(this.choice(t, "gh-no", !this.github, "Não uso", "esconde o que depende dele", (_e, cx) => { this.github = false; cx.notify(); }))))
      .child(h_flex().flex_none().justify_end().gap(8)
        .child(h_flex().id("setup-later").h(32).px(14).items_center().rounded(8).text_size(12.5).text_color(t.muted).cursor_pointer()
          .hover((s) => s.bg(t.hover)).on_click(() => { setShared("setup.done", true); closeOverlay(props()?.overlay); }).child("Agora não"))
        .child(h_flex().id("setup-save").h(32).px(16).items_center().rounded(8).bg(t.accent).text_size(12.5).font_semibold().text_color(t.foreground)
          .cursor_pointer().hover((s) => s.opacity(0.85)).on_click(() => this.save()).child("Salvar")));
  }
}
