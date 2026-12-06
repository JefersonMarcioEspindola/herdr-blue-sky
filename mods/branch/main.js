// Branch: o pull request da branch em que o terminal em foco está e o grafo dos commits.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, layout, spaces, focused, exec, shared, setShared, run, checking, appHome } from "herdr";
import * as fs from "fs/promises";
import * as alias from "./alias.js";
import config from "./config.js";
import { pick } from "./provider.js";
import { parseLog, layout as lanesOf, toSvg, ROW } from "./graph.js";

const GRAPH_DIR = "branch-graph";
const hex = (c, fallback) => (typeof c === "string" && /^#[0-9a-f]{6}/i.test(c) ? c.slice(0, 7) : fallback);
const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };

// Abre um link no navegador em qualquer sistema: macOS (open), Windows (start) ou Linux (xdg-open).
async function openUrl(url) {
  for (const [cmd, args] of [["open", [url]], ["cmd", ["/c", "start", "", url]], ["xdg-open", [url]]]) {
    try { const r = await exec(cmd, args, { timeout: 8000 }); if (!r.code) return; } catch {}
  }
}

// Escreve o SVG do grafo na pasta do app (image() só lê de lá) e apaga os antigos desta pasta.
async function saveGraph(key, svg) {
  const dir = `${appHome()}/${GRAPH_DIR}`;
  const prefix = `g-${hash(key)}-`;
  const name = `${prefix}${hash(svg)}.svg`;
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(`${dir}/${name}`, svg);
  try { for (const f of await fs.readdir(dir)) if (f.startsWith(prefix) && f !== name) await fs.unlink(`${dir}/${f}`); } catch {}
  return `${GRAPH_DIR}/${name}`;
}

const find = (n, id) => (n?.id === id ? n : (n?.children ?? []).map((c) => find(c, id)).find(Boolean));
const shown = () => find(layout(), "panel")?.hidden !== true && find(layout(), "panel-body")?.active === "branch";

function ago(seconds) {
  const m = Math.floor((Date.now() / 1000 - seconds) / 60);
  if (m < 60) return `${Math.max(1, m)}min`;
  if (m < 1440) return `${Math.floor(m / 60)}h`;
  return `${Math.floor(m / 1440)}d`;
}

export default class FactoryGit extends View {
  init(_props, cx) {
    this.data = null;
    if (checking()) return;
    cx.timer.every(1000, (cx) => {
      if (!shown()) return;
      const where = this.where();
      if (where.key !== this.key || Date.now() - this.read > 30000) this.load(cx);
    });
  }

  where() {
    const space = spaces().find((s) => s.active);
    const cwd = focused()?.cwd || space?.folder;
    return { cwd, on: space?.machine ?? null, key: `${space?.machine ?? ""}:${cwd}` };
  }

  load(cx) {
    if (this.loading) return;
    const { cwd, on, key } = this.where();
    if (!cwd) return;
    this.loading = true;
    this.read = Date.now();
    if (key !== this.key) this.data = null;
    this.key = key;
    cx.notify();
    cx.spawn(async (cx) => {
      const opt = { cwd, on, timeout: 30000 };
      try {
        const log = await exec("git", ["log", "--all", "--date-order", "-n", "80", "--pretty=format:%H%x1f%P%x1f%h%x1f%s%x1f%ct%x1f%D"], opt);
        if (log.code) {
          this.data = { repo: false };
        } else {
          const branch = (await exec("git", ["branch", "--show-current"], opt)).stdout.trim();
          let pr = null, note = null;
          const provider = pick(config.provider);
          if (shared("setup.github") === false || !provider) note = "Sem provedor de repositório ligado. O grafo funciona normalmente.";
          else ({ pr, note } = await provider.currentPr((c, a, o) => exec(c, a, { ...o, on }), cwd));
          const t = theme();
          const g = lanesOf(parseLog(log.stdout));
          const file = await saveGraph(key, toSvg(g.rows, g.lanes, { bg: hex(t.background, "#0b0b0b"), ring: hex(t.foreground, "#ffffff") })).catch(() => null);
          this.data = { repo: true, branch, pr, note, rows: g.rows, lanes: g.lanes, file };
        }
      } catch {
        this.data = { repo: false };
      }
      this.loading = false;
      cx.notify();
    });
  }

  prCard(t, d, hidden) {
    const box = v_flex().flex_none().mx(10).p(10).gap(4).rounded(8).border_1().border_color(t.border).bg(t.surface);
    if (!d.pr) return box.child(div().text_size(12).text_color(t.muted).child(d.note ?? "Sem pull request."));
    const p = d.pr;
    const checks = p.statusCheckRollup ?? [];
    const failed = checks.filter((c) => ["FAILURE", "ERROR", "TIMED_OUT", "CANCELLED"].includes(c.conclusion || c.state)).length;
    const pending = checks.filter((c) => (c.status && c.status !== "COMPLETED") || c.state === "PENDING").length;
    const state = p.state === "MERGED" ? "mergeado" : p.state === "CLOSED" ? "fechado" : p.isDraft ? "rascunho" : "aberto";
    const review = p.reviewDecision === "APPROVED" ? "aprovado" : p.reviewDecision === "CHANGES_REQUESTED" ? "pediram mudança" : p.reviewDecision === "REVIEW_REQUIRED" ? "falta review" : null;
    const ci = !checks.length ? null : failed ? `${failed} checks falhando` : pending ? `${pending} checks rodando` : "checks ok";
    return box.id("branch-pr").cursor_pointer().hover((s) => s.bg(t.hover)).tooltip("Abrir no GitHub")
      .on_click(() => openUrl(p.url))
      .child(div().text_size(12.5).font_semibold().text_color(t.foreground).child(hidden ? `Pull request #${p.number}` : `#${p.number} ${p.title}`))
      .child(div().text_size(11).text_color(failed ? t.blocked : t.muted).child([state, review, ci].filter(Boolean).join(" · ")));
  }

  // Clicar num commit guarda qual é e abre a aba Changes, que mostra o diff dele.
  showCommit(c) {
    setShared("changes.commit", { hash: c.hash, at: Date.now() });
    run("layout.select", { stack: "panel-body", child: "changes" });
    run("layout.show", { id: "panel" });
  }

  // Uma linha de texto do grafo: etiquetas das branches, assunto e há quanto tempo. O desenho fica numa imagem à esquerda.
  line(t, r, hidden) {
    const c = r.commit;
    const refs = hidden ? [] : c.refs.slice(0, 1);
    const more = hidden ? 0 : c.refs.length - 1;
    return h_flex().id(`g-${c.hash}`).h(ROW).flex_none().pr(10).gap(6).items_center().cursor_pointer()
      .on_click(() => this.showCommit(c))
      .hover((s) => s.bg(t.hover)).tooltip(hidden ? `${c.short} · clique para ver o diff` : `${c.short} · ${c.subject}${c.refs.length ? ` (${c.refs.join(", ")})` : ""} · clique para ver o diff`)
      .children(refs.map((ref, k) => div().id(`r-${c.hash}-${k}`).flex_none().max_w(110).truncate().px(5).py(1).rounded(4).bg(t.selected).text_size(10).text_color(t.foreground).child(ref)))
      .when(more > 0, (el) => el.child(div().flex_none().text_size(10).text_color(t.dim).child(`+${more}`)))
      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.muted).child(hidden ? c.short : c.subject))
      .child(div().flex_none().font_family("Geist Mono").text_size(10).text_color(t.dim).child(ago(c.time)));
  }

  render() {
    const t = theme();
    const d = this.data;
    const hidden = shared("names.hidden") === true;
    const folder = (this.where().cwd ?? "").split("/").pop() || "~";
    const title = !d?.repo ? "Branch" : hidden ? "Branch" : d.branch || "sem branch";
    const root = v_flex().size_full().bg(t.background)
      .child(h_flex().flex_none().h(38).px(12).gap(8).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(13).font_semibold().text_color(t.foreground).child(title))
        .child(div().flex_none().max_w(120).truncate().text_size(10.5).text_color(t.dim).child(hidden ? alias.project(folder) : folder)));
    if (!d) return root.child(div().px(12).text_size(12).text_color(t.muted).child("Lendo o repositório…"));
    if (!d.repo) return root.child(div().px(12).text_size(12).text_color(t.muted).child("A pasta do terminal em foco não é um repositório Git."));
    return root
      .child(this.prCard(t, d, hidden))
      .child(div().flex_none().px(12).pt(12).pb(4).text_size(10.5).font_medium().text_color(t.dim).child("GRAFO"))
      .child(v_flex().id("branch-graph").flex_1().min_h(0).overflow_y_scrollbar().pb(10)
        .child(h_flex().flex_none().items_start()
          .child(d.file ? image(d.file).w(d.lanes * 14 + 10).h(d.rows.length * ROW).flex_none() : div().w(10).flex_none())
          .child(v_flex().flex_1().min_w(0).children(d.rows.map((r) => this.line(t, r, hidden))))));
  }
}
