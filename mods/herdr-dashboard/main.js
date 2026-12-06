// Herdr Dashboard: quanto cada conta do Claude já usou do limite e o que o GitHub conta do trabalho
// (dias, pull requests e repositórios), pelo `gh` já logado.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, run, exec, home, appHome, shared, settings, window, checking } from "herdr";
import config from "./config.js";

// De onde vêm contribuições, pull requests e repositórios: o script do provedor (github, gitlab ou bitbucket)
// (escolhido por "provider" no template.config.json). Com "none" a seção do provedor não aparece.
const PROVIDER = ["gitlab", "bitbucket", "none"].includes(config.provider) ? config.provider : "github";
const PNAME = { github: "GitHub", gitlab: "GitLab", bitbucket: "Bitbucket", none: "Git" }[PROVIDER];

const mods = () => `${appHome()}/mods/herdr-dashboard`;
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const day = (iso) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const RANGES = [[7, "7 dias"], [30, "30 dias"], [366, "1 ano"]];

function ago(iso) {
  if (!iso) return "";
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (m < 60) return `há ${Math.max(1, m)}min`;
  if (m < 1440) return `há ${Math.floor(m / 60)}h`;
  const d = Math.floor(m / 1440);
  return d === 1 ? "ontem" : d < 60 ? `há ${d} dias` : `há ${Math.floor(d / 30)} meses`;
}

// Quando o limite renova: a hora, e o dia quando não é hoje.
function renews(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return d.toDateString() === new Date().toDateString() ? `renova ${hm}` : `renova ${d.getDate()} ${MONTHS[d.getMonth()]} ${hm}`;
}

const saved = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

export default class FactoryDashboard extends View {
  init(_props, cx) {
    this.github = null;
    this.accounts = saved("dashboard.accounts") ?? [];
    this.usage = saved("dashboard.usage") ?? {};
    this.usageAt = 0;
    this.range = Number(localStorage.getItem("dashboard.range")) || 30;
    this.owner = null;
    this.limit = 25;
    this.input = InputState.new({ placeholder: "Buscar repositório…" });
    this.input.on("change", (_e, cx) => cx.notify());
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${mods()}/${PROVIDER}.py`, "--cache"]);
        this.github = JSON.parse(r.stdout);
      } catch { /* sem cache */ }
      cx.notify();
    });
    // Atualiza só com a janela à mostra: GitHub a cada 10 min, limites a cada 3 min.
    cx.timer.every(2000, (cx) => {
      if (window()?.visible === false) return;
      if (Date.now() - (this.github?.at ?? 0) > 600000 && Date.now() - (this.triedGithub ?? 0) > 60000) this.loadGithub(cx);
      if (Date.now() - this.usageAt > 180000) this.loadUsage(cx);
    });
  }

  loadGithub(cx) {
    if (this.loading || PROVIDER === "none") return;
    this.loading = true;
    this.triedGithub = Date.now();
    this.failed = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${mods()}/${PROVIDER}.py`], { timeout: 180000 });
        const data = JSON.parse(r.stdout);
        if (data.error) this.failed = data.error;
        else this.github = data;
      } catch (e) {
        this.failed = String(e?.message ?? e);
      }
      this.loading = false;
      cx.notify();
    });
  }

  loadUsage(cx) {
    this.usageAt = Date.now();
    const script = `${mods()}/claude.py`;
    cx.spawn(async (cx) => {
      try {
        this.accounts = JSON.parse((await exec("python3", ["-I", script, "accounts"])).stdout);
        localStorage.setItem("dashboard.accounts", JSON.stringify(this.accounts));
      } catch { return; }
      cx.notify();
      for (const a of this.accounts) {
        cx.spawn(async (cx) => {
          try {
            const data = JSON.parse((await exec("python3", ["-I", script, "usage", a.dir], { timeout: 30000 })).stdout);
            if (data.error) return;
            this.usage[a.dir] = data;
            localStorage.setItem("dashboard.usage", JSON.stringify(this.usage));
          } catch { /* fica a última leitura */ }
          cx.notify();
        });
      }
    });
  }

  open(url) {
    const os = window()?.platform;
    if (os === "windows") exec("cmd", ["/c", "start", "", url]);
    else exec(os === "macos" ? "open" : "xdg-open", [url]);
  }

  // Uma aba nova do Claude Code naquela conta.
  start(a) {
    const argv = a.dir ? ["env", `CLAUDE_CONFIG_DIR=${home()}/${a.dir}`, "claude"] : ["env", "-u", "CLAUDE_CONFIG_DIR", "claude"];
    run("tab.new", { argv, name: `Claude / ${a.name}` });
  }

  heading(t, label, right) {
    return h_flex().flex_none().pt(18).pb(2).gap(8).items_center()
      .child(div().flex_1().text_size(10.5).font_medium().text_color(t.dim).child(label.toUpperCase()))
      .when(Boolean(right), (el) => el.child(right));
  }

  chip(t, id, label, on, action) {
    return div().id(id).h(24).px(9).flex_none().flex().items_center().rounded(6).text_size(11.5).cursor_pointer()
      .text_color(on ? t.foreground : t.muted).when(on, (el) => el.bg(t.selected))
      .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(action).child(label);
  }

  card(t) {
    return v_flex().p(12).gap(6).rounded(10).border_1().border_color(t.border).bg(t.surface);
  }

  meter(t, label, w) {
    const pct = Math.round(w?.pct ?? 0);
    const tone = pct >= 90 ? t.blocked : pct >= 70 ? t.working : t.accent;
    return v_flex().gap(3)
      .child(h_flex().gap(6).items_center()
        .child(div().flex_1().text_size(11.5).text_color(t.muted).child(label))
        .child(div().font_family("Geist Mono").text_size(11.5).text_color(t.foreground).child(`${pct}%`)))
      .child(h_flex().h(5).w_full().rounded_full().bg(t.raised)
        .child(div().h(5).rounded_full().bg(tone).w(`${Math.min(100, pct)}%`)))
      .child(div().text_size(10.5).text_color(t.dim).child(renews(w?.resets)));
  }

  usageCard(t, a, i, hidden) {
    const u = this.usage[a.dir];
    const has = Boolean(u?.five_hour || u?.seven_day);
    return this.card(t).id(`use-${i}`).flex_1().min_w(170).cursor_pointer().hover((s) => s.bg(t.hover))
      .tooltip("Abrir uma aba do Claude Code nesta conta")
      .on_click(() => this.start(a))
      .child(h_flex().gap(6).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(13).font_semibold().text_color(t.foreground).child(hidden ? `Conta ${i + 1}` : a.name))
        .child(div().text_size(10.5).text_color(t.dim).child(u?.plan ?? "")))
      .when(has, (el) => el.child(this.meter(t, "5 horas", u.five_hour)).child(this.meter(t, "Semana", u.seven_day)))
      .when(!has, (el) => el.child(div().text_size(11.5).text_color(t.dim).child(u ? "Sem limite de assinatura para mostrar" : "Lendo…")));
  }

  stats(t, g) {
    const days = g.weeks.flat();
    const inRange = days.slice(-this.range);
    const total = inRange.reduce((n, [, c]) => n + c, 0);
    const active = inRange.filter(([, c]) => c > 0).length;
    let i = days.length - 1;
    if (days[i]?.[1] === 0) i--;
    let streak = 0;
    while (i >= 0 && days[i][1] > 0) { streak++; i--; }
    const box = (value, label) => this.card(t).flex_1().min_w(120).gap(2)
      .child(div().text_size(22).text_color(t.foreground).child(String(value)))
      .child(div().text_size(11).text_color(t.dim).child(label));
    if (g.noCalendar) return h_flex().flex_none().gap(8).child(box(g.open.count, "PRs seus abertos"));
    return h_flex().flex_none().gap(8)
      .child(box(total, "contribuições"))
      .child(box(active, "dias trabalhados"))
      .child(box(streak, "dias seguidos"))
      .child(box(g.open.count, "PRs seus abertos"));
  }

  calendar(t, g) {
    const days = g.weeks.flat();
    const from = days[Math.max(0, days.length - this.range)]?.[0] ?? "";
    const max = Math.max(1, ...days.map(([, c]) => c));
    const color = (c) => (c === 0 ? t.raised : t.accent + (c <= max * 0.1 ? "66" : c <= max * 0.25 ? "90" : c <= max * 0.5 ? "bb" : "ff"));
    // Os quadradinhos preenchem a largura do cartão: o lado sai da largura medida.
    const gap = 3, n = g.weeks.length;
    const side = this.width ? Math.max(4, (this.width - gap * (n - 1)) / n) : 12;
    return this.card(t).flex_none()
      .child(h_flex().w_full().gap(gap).items_start()
        .on_size_change((size, cx) => {
          const w = Math.floor(size.width / (settings().zoom || 1));
          if (w > 0 && w !== this.width) { this.width = w; cx.notify(); }
        })
        .children(g.weeks.map((week, w) => v_flex().flex_1().min_w(0).gap(gap)
          // A primeira semana do ano pode começar no meio: empurra para o dia certo.
          .when(w === 0, (el) => el.pt((7 - week.length) * (side + gap)))
          .children(week.map(([date, count]) => div().id(`d-${date}`).w_full().h(side).flex_none().rounded(3)
            .bg(color(count)).when(date < from, (el) => el.opacity(0.35))
            .tooltip(`${day(date)} · ${count} ${count === 1 ? "contribuição" : "contribuições"}`))))))
      .child(div().w_full().flex().justify_center().text_size(10.5).text_color(t.dim).child(`${g.total} contribuições no último ano · ${day(days[0][0])} até hoje`));
  }

  prList(t, key, label, data, hidden) {
    const rows = data.items.slice(0, 6).map((p) => {
      const bad = p.checks === "FAILURE" || p.checks === "ERROR";
      const state = key === "merged" ? "mergeado" : p.draft ? "rascunho" : bad ? "checks falhando" : p.checks === "PENDING" ? "checks rodando"
        : p.review === "CHANGES_REQUESTED" ? "pediram mudança" : p.review === "APPROVED" ? "aprovado" : p.checks === "SUCCESS" ? "checks ok" : "";
      return v_flex().id(`pr-${key}-${p.repo}-${p.number}`).px(8).py(5).gap(1).rounded(7).cursor_pointer()
        .hover((s) => s.bg(t.hover)).tooltip(`Abrir no ${PNAME}`).on_click(() => this.open(p.url))
        .child(div().min_w(0).truncate().text_size(12.5).text_color(t.foreground)
          .child(hidden ? `Pull request #${p.number}` : `#${p.number} ${p.title}`))
        .child(h_flex().gap(6)
          .child(div().flex_1().min_w(0).truncate().text_size(10.5).text_color(t.dim)
            .child(`${hidden ? "repositório" : p.repo} · ${ago(p.at)}`))
          .child(div().flex_none().text_size(10.5).text_color(bad ? t.blocked : t.muted).child(state)));
    });
    return this.card(t).flex_1().min_w(0).p(8).gap(2)
      .child(div().px(8).py(2).text_size(12).font_semibold().text_color(t.muted).child(`${label} (${data.count})`))
      .children(rows)
      .when(!rows.length, (el) => el.child(div().px(8).py(4).text_size(11.5).text_color(t.dim).child("Nada aqui.")));
  }

  repoRow(t, r, prefix, hidden) {
    const short = r.name.split("/")[1];
    return h_flex().id(`${prefix}-${r.name}`).h(32).flex_none().px(10).gap(10).items_center().rounded(7).cursor_pointer()
      .hover((s) => s.bg(t.hover)).tooltip(`Abrir no ${PNAME}`).on_click(() => this.open(r.url))
      .child(div().size(8).flex_none().rounded_full().bg(r.color ?? t.dim))
      .child(div().flex_1().min_w(0).truncate().text_size(12.5).text_color(t.foreground).child(hidden ? "repositório" : short))
      .child(div().flex_none().max_w(160).truncate().text_size(11).text_color(t.dim).child(hidden ? "" : r.owner))
      .child(div().flex_none().w(80).truncate().text_size(11).text_color(t.dim).child(r.lang ?? ""))
      .child(div().flex_none().w(52).text_size(11).text_color(t.dim).child(r.archived ? "arquivo" : r.private ? "privado" : "público"))
      .child(div().flex_none().w(84).text_size(11).text_color(t.muted).child(ago(r.pushed)));
  }

  repos(t, g, hidden) {
    const query = (this.input.value() ?? "").trim().toLowerCase();
    const owners = [...new Set(g.repos.map((r) => r.owner))];
    const list = g.repos.filter((r) => (!this.owner || r.owner === this.owner) && (!query || r.name.toLowerCase().includes(query)));
    return v_flex().flex_none().gap(2)
      .child(this.heading(t, "Mexidos recentemente"))
      .children(g.repos.filter((r) => !r.archived).slice(0, 6).map((r) => this.repoRow(t, r, "recent", hidden)))
      .child(this.heading(t, `Todos os repositórios (${list.length})`))
      .child(h_flex().flex_none().gap(2).flex_wrap()
        .child(this.chip(t, "owner-all", "Todos", !this.owner, (_e, cx) => { this.owner = null; cx.notify(); }))
        .children(owners.map((o, i) => this.chip(t, `owner-${o}`, hidden ? `Org ${i + 1}` : o, this.owner === o,
          (_e, cx) => { this.owner = o; this.limit = 25; cx.notify(); }))))
      .child(div().flex_none().h(32).my(4).px(10).flex().items_center().rounded(8).border_1().border_color(t.border)
        .child(Input.new(this.input).w_full().text_size(12.5).text_color(t.foreground)))
      .children(list.slice(0, this.limit).map((r) => this.repoRow(t, r, "all", hidden)))
      .when(list.length > this.limit, (el) => el.child(div().id("repos-more").flex_none().h(30).flex().items_center().justify_center()
        .rounded(7).text_size(12).text_color(t.accent).cursor_pointer().hover((s) => s.bg(t.hover))
        .on_click((_e, cx) => { this.limit += 100; cx.notify(); }).child(`Mostrar todos (${list.length - this.limit} a mais)`)));
  }

  render() {
    const t = theme();
    const hidden = shared("names.hidden") === true;
    const g = this.github;
    const refresh = this.chip(t, "dash-refresh", this.loading ? "Atualizando…" : "Atualizar", false,
      (_e, cx) => { this.loadGithub(cx); this.loadUsage(cx); });
    const body = v_flex().w_full().max_w(920).px(20).pt(22).pb(24).gap(8)
      .child(h_flex().flex_none().gap(8).items_center()
        .child(div().flex_1().text_size(22).text_color(t.foreground).child("Dashboard"))
        .child(refresh))
      .child(this.heading(t, "Uso das contas do Claude"))
      .child(h_flex().flex_none().gap(8).flex_wrap().items_stretch().children(this.accounts.map((a, i) => this.usageCard(t, a, i, hidden))))
      .child(this.heading(t, PNAME, h_flex().gap(2).children(RANGES.map(([n, label]) => this.chip(t, `range-${n}`, label, this.range === n,
        (_e, cx) => { this.range = n; localStorage.setItem("dashboard.range", String(n)); cx.notify(); })))));
    if (this.failed) body.child(div().text_size(12).text_color(t.blocked).child(`${PNAME}: ${this.failed}`));
    if (PROVIDER === "none") body.child(div().py(16).text_size(13).text_color(t.muted).child("Sem provedor configurado (\"provider\": \"none\"): só o uso das contas do Claude aparece."));
    else if (!g?.weeks) body.child(div().py(16).text_size(13).text_color(t.muted).child(`Buscando no ${PNAME}…`));
    else {
      body.child(this.stats(t, g))
        .when(!g.noCalendar, (el) => el.child(this.calendar(t, g)))
        .child(this.heading(t, "Pull requests"))
        .child(h_flex().flex_none().gap(8).items_start()
          .child(this.prList(t, "open", "Seus abertos", g.open, hidden))
          .child(this.prList(t, "review", "Esperando seu review", g.review, hidden))
          .child(this.prList(t, "merged", "Mergeados em 7 dias", g.merged, hidden)))
        .child(this.repos(t, g, hidden));
    }
    return v_flex().size_full().bg(t.background)
      .child(v_flex().id("dash-scroll").size_full().items_center().overflow_y_scrollbar().child(body));
  }
}
