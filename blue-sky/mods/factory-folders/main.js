// As pastas da Mesa, para escolher o projeto da próxima sessão. Só pastas: a seta abre o que há
// dentro, o clique na linha escolhe. "Outra pasta…" abre o seletor do sistema.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { checking, exec, home, theme, shared, setShared, closeOverlay, props, run } from "herdr";
import * as alias from "./alias.js";
import config from "./config.js";

const I = (name) => `mods/workspace-chrome/${name}.svg`;

export default class FactoryFolders extends View {
  init(_props, cx) {
    this.root = shared("setup.projectsRoot") ?? (config.projectsRoot ? config.projectsRoot.replace(/^~/, home()) : `${home()}/Desktop`);
    this.kids = {};
    this.open = new Set();
    this.failed = false;
    if (!checking()) cx.spawn(async (cx) => { await this.load(this.root); cx.notify(); });
  }

  async load(path) {
    try {
      const r = await exec("find", ["-L", path, "-mindepth", "1", "-maxdepth", "1", "-type", "d", "-not", "-name", ".*", "-not", "-name", "node_modules"], { timeout: 10000 });
      const list = r.stdout.split("\n").filter(Boolean).sort((a, b) => a.localeCompare(b));
      if (r.code !== 0 && !list.length) throw new Error(r.stderr);
      this.kids[path] = list;
    } catch {
      this.kids[path] = [];
      if (path === this.root) this.failed = true;
    }
  }

  toggle(path, cx) {
    if (this.open.has(path)) this.open.delete(path);
    else {
      this.open.add(path);
      if (!this.kids[path]) cx.spawn(async (cx) => { await this.load(path); cx.notify(); });
    }
    cx.notify();
  }

  choose(path) {
    setShared("factory.folder", { path });
    closeOverlay(props()?.overlay);
  }

  rows(t, path, depth, out) {
    const hidden = shared("names.hidden") === true;
    for (const dir of this.kids[path] ?? []) {
      const real = dir.split("/").pop();
      const open = this.open.has(dir);
      const empty = this.kids[dir] && !this.kids[dir].length;
      const chosen = props()?.current === dir;
      out.push(h_flex().id(`dir-${dir}`).h(30).flex_none().pr(8).pl(4 + depth * 16).gap(4).items_center().rounded(6)
        .text_size(12.5).text_color(chosen ? t.foreground : t.muted).when(chosen, (el) => el.bg(t.selected))
        .cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click(() => this.choose(dir))
        .child(div().id(`open-${dir}`).size(20).flex_none().flex().items_center().justify_center().rounded(4)
          .text_color(t.dim).hover((s) => s.bg(t.raised).text_color(t.foreground))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => { cx.stop_propagation(); this.toggle(dir, cx); })
          .when(!empty, (el) => el.child(svg(I(open ? "chevron-down" : "chevron-right")).size(11))))
        .child(svg(I("folder")).size(13).flex_none().text_color(t.accent))
        .child(div().flex_1().min_w(0).pl(4).truncate().child(hidden ? alias.project(real) : real)));
      if (open) this.rows(t, dir, depth + 1, out);
    }
    return out;
  }

  render() {
    const t = theme();
    const list = this.rows(t, this.root, 0, []);
    const note = !this.kids[this.root] ? "Reading the folder…" : this.failed ? "Couldn't read the folder." : !list.length ? "No folders here." : null;
    // Do tamanho do conteúdo: só a lista tem um teto, e rola depois dele.
    return v_flex().min_h(0).w_full().p(6).bg(t.popover)
      .child(div().px(8).pt(3).pb(6).text_size(10.5).font_medium().text_color(t.dim).child("PASTAS DOS PROJETOS"))
      .when(Boolean(note), (el) => el.child(div().px(8).pb(6).text_size(12).text_color(t.muted).child(note)))
      .child(v_flex().id("factory-folder-list").h(Math.min(286, list.length * 30)).overflow_y_scrollbar().children(list))
      .child(h_flex().id("factory-folder-other").h(30).flex_none().px(8).gap(8).items_center().rounded(6)
        .border_t(1).border_color(t.border).text_size(12).text_color(t.dim).cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click(() => { run("factory-home.browse"); closeOverlay(props()?.overlay); })
        .child("Outra pasta…"));
  }
}
