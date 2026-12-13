// Dashboard: quanto cada conta do Claude já usou do limite (e se vai durar a semana), para onde foram
// os tokens (por projeto, modelo e dia) e o que o GitHub conta do trabalho (dias, pull requests e
// repositórios), pelo `gh` já logado.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, layout, run, exec, home, appHome, shared, setShared, settings, checking } from "herdr";
import * as accounts from "./accounts.js";
import * as alias from "./alias.js";
import config from "./config.js";
import { tr, lang } from "./i18n.js";

// De onde vêm contribuições, pull requests e repositórios: o script do provedor (github, gitlab ou bitbucket)
// (escolhido por "provider" no template.config.json). Com "none" a seção do provedor não aparece.
const PROVIDER = ["gitlab", "bitbucket", "none"].includes(config.provider) ? config.provider : "github";
const PNAME = { github: "GitHub", gitlab: "GitLab", bitbucket: "Bitbucket", none: "Git" }[PROVIDER];

const find = (n, id) => (n?.id === id ? n : (n?.children ?? []).map((c) => find(c, id)).find(Boolean));
const shown = () => find(layout(), "main-stack")?.active === "dashboard";
const mods = () => `${home()}/.config/herdr-app/mods`;
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const months = () => (lang() === "pt" ? MONTHS_PT : MONTHS_EN);
const day = (iso) => (lang() === "pt" ? `${Number(iso.slice(8, 10))} ${months()[Number(iso.slice(5, 7)) - 1]}` : `${months()[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`);
const RANGES = [[7, "7 days"], [30, "30 days"], [366, "1 year"]];
const TOKEN_RANGES = [[7, "7 days"], [30, "30 days"], [90, "90 days"]];
const WEEK = 7 * 86400000;
// A transição do Herdr anima opacidade, tamanho e posição, não cor. Então o "brilho" do hover é uma camada
// atrás do conteúdo (o elemento pai precisa de `.relative()`) que sobe de 0 a 1 de opacidade, em vez de a cor trocar de uma vez.
const glow = (color, radius) => div().absolute().top(0).left(0).size_full().rounded(radius).bg(color).opacity(0)
  .hover((s) => s.opacity(1)).transition("opacity", { duration: 160, easing: "ease-out" });
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_PT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const weekdays = () => (lang() === "pt" ? WEEKDAYS_PT : WEEKDAYS_EN);

const fmt = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// "claude-sonnet-5-5-20260101" → "Sonnet 5.5"
function modelName(id) {
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/.exec(id);
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ""}` : id.replace(/^claude-/, "");
}
// A semana não é um "vai que vai": com o ritmo de agora, quanto terá gasto quando renovar, ou quando acaba.
function forecast(w) {
  if (!w || w.pct == null || !w.resets) return null;
  const end = Date.parse(w.resets), now = Date.now();
  if (!(end > now)) return null;
  const elapsed = 1 - (end - now) / WEEK;
  const at = (ms) => { const d = new Date(ms); return `${weekdays()[d.getDay()]} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  if (w.pct >= 100) return { pace: elapsed, tone: "blocked", text: tr("Weekly limit reached · {when}", { when: renews(w.resets) }) };
  if (elapsed < 0.05) return { pace: elapsed, tone: null, text: tr("Start of the week: too early to forecast.") };
  const projected = w.pct / elapsed;
  if (projected <= 100) return { pace: elapsed, tone: projected >= 85 ? "working" : "done", text: tr("At the current pace it reaches ~{pct}% by the reset. It will last.", { pct: Math.round(projected) }) };
  const left = ((100 - w.pct) / w.pct) * (now - (end - WEEK));
  return { pace: elapsed, tone: "blocked", text: tr("At the current pace the limit runs out {at}, before the reset ({end}).", { at: at(now + left), end: at(end) }) };
}

function ago(iso) {
  if (!iso) return "";
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (m < 60) return tr("{n}min ago", { n: Math.max(1, m) });
  if (m < 1440) return tr("{n}h ago", { n: Math.floor(m / 60) });
  const d = Math.floor(m / 1440);
  return d === 1 ? tr("yesterday") : d < 60 ? tr("{n} days ago", { n: d }) : tr("{n} months ago", { n: Math.floor(d / 30) });
}

// Quando o limite renova: a hora, e o dia quando não é hoje.
function renews(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return d.toDateString() === new Date().toDateString() ? tr("resets {hm}", { hm }) : tr("resets {date} {hm}", { date: lang() === "pt" ? `${d.getDate()} ${months()[d.getMonth()]}` : `${months()[d.getMonth()]} ${d.getDate()}`, hm });
}

// A translucent version of a theme color, as the Worklog panel does.
const soft = (color, alpha = "22") => (/^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color);

const saved = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

export default class FactoryDashboard extends View {
  init(_props, cx) {
    this.github = null;
    this.usage = saved("dashboard.usage") ?? {};
    this.usageAt = 0;
    this.agy = saved("dashboard.agy") ?? null;
    this.tokens = null;
    this.tokensAt = 0;
    this.tokRange = Number(localStorage.getItem("dashboard.tokrange")) || 30;
    this.range = Number(localStorage.getItem("dashboard.range")) || 30;
    this.owner = null;
    this.limit = 25;
    this.input = InputState.new({ placeholder: tr("Search repositories…") });
    this.input.on("change", (_e, cx) => cx.notify());
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", `${mods()}/factory-dashboard/${PROVIDER}.py`, "--cache"]);
        this.github = JSON.parse(r.stdout);
      } catch { /* sem cache */ }
      cx.notify();
    });
    // Só pergunta ao GitHub e ao Claude enquanto a tela está à mostra.
    cx.timer.every(1000, (cx) => {
      if (!shown()) return;
      if (!this.triedGithub || (Date.now() - (this.github?.at ?? 0) > 600000 && Date.now() - this.triedGithub > 60000)) {
        if (Date.now() - (this.github?.at ?? 0) > 600000) this.loadGithub(cx);
      }
      if (Date.now() - this.usageAt > 180000) this.loadUsage(cx);
      if (Date.now() - this.tokensAt > 300000) this.loadTokens(cx);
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
        const r = await exec("python3", ["-I", `${mods()}/factory-dashboard/${PROVIDER}.py`], { timeout: 180000 });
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
    this.loadAgy(cx);
    for (const a of accounts.forTool("claude")) {
      cx.spawn(async (cx) => {
        try {
          const r = await exec("python3", ["-I", `${mods()}/agent-control/limits.py`, a.dir ? `${home()}/${a.dir}` : ""], { timeout: 30000 });
          const data = JSON.parse(r.stdout);
          if (data.error) return;
          this.usage[a.id] = data;
          localStorage.setItem("dashboard.usage", JSON.stringify(this.usage));
        } catch { /* fica a última leitura */ }
        cx.notify();
      });
    }
  }

  // Tokens por dia, projeto e modelo, somados das conversas de todas as contas (usage.py guarda um resumo por arquivo).
  loadTokens(cx) {
    this.tokensAt = Date.now();
    cx.spawn(async (cx) => {
      try {
        const dirs = accounts.forTool("claude").map((a) => a.dir ?? "");
        const r = await exec("python3", ["-I", `${mods()}/factory-dashboard/usage.py`, `${appHome()}/data/dashboard-usage.json`, ...dirs], { timeout: 180000 });
        this.tokens = JSON.parse(r.stdout);
      } catch { /* fica o que já havia */ }
      cx.notify();
    });
  }

  open(url) {
    exec("open", [url]);
  }

  heading(t, label, right) {
    return h_flex().flex_none().pt(26).h(54).gap(8).items_center()
      .child(div().flex_1().text_size(13).font_semibold().text_color(t.foreground).child(label))
      .when(Boolean(right), (el) => el.child(right));
  }

  // A pill, tinted with the accent while on.
  chip(t, id, label, on, action) {
    return h_flex().id(id).relative().h(26).px(11).flex_none().items_center().rounded_full().text_size(11.8).cursor_pointer()
      .bg(on ? soft(t.accent) : t.raised).text_color(on ? t.accent : t.muted)
      .hover((s) => s.text_color(on ? t.accent : t.foreground))
      .on_click(action).child(glow(on ? soft(t.accent, "33") : t.selected, 999)).child(label);
  }

  tag(t, text, color) {
    return h_flex().h(17).px(6).flex_none().items_center().rounded(5).bg(color ? soft(color, "1f") : t.raised)
      .text_size(10).font_semibold().text_color(color ?? t.muted).child(text);
  }

  card(t) {
    return v_flex().p(18).gap(14).rounded(18).border_1().border_color(t.border).bg(t.surface);
  }

  meter(t, label, w, pace) {
    const pct = Math.round(w?.pct ?? 0);
    const tone = pct >= 90 ? t.blocked : pct >= 70 ? t.working : t.accent;
    return v_flex().flex_1().min_w(0).gap(6).px(14).py(12).rounded(14).bg(t.background)
      .child(div().text_size(11.5).text_color(t.dim).child(label))
      .child(div().text_size(30).font_semibold().text_color(pct >= 70 ? tone : t.foreground).child(`${pct}%`))
      .child(h_flex().relative().h(6).w_full().rounded_full().bg(t.raised)
        .child(div().h(6).rounded_full().bg(tone).w(`${Math.min(100, pct)}%`))
        // A linha é o ritmo parelho: onde a barra estaria se o uso fosse igual todos os dias.
        .when(pace != null, (el) => el.child(h_flex().absolute().top(0).left(0).size_full()
          .child(div().w(`${Math.max(0, Math.min(100, pace * 100))}%`).h(6))
          .child(div().w(2).h(6).bg(t.foreground).opacity(0.75)))))
      .child(div().min_w(0).truncate().text_size(10.5).text_color(t.dim).child(renews(w?.resets)));
  }

  usageCard(t, a, hidden) {
    const u = this.usage[a.id];
    const has = Boolean(u?.five_hour || u?.seven_day);
    const fc = forecast(u?.seven_day);
    return this.card(t).id(`use-${a.id}`).relative().flex_1().min_w(250)
      .child(h_flex().gap(8).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(13).font_semibold().text_color(t.foreground).child(hidden ? tr("Account") : a.name))
        .when(Boolean(u?.plan), (el) => el.child(this.tag(t, u.plan, t.accent))))
      .when(has, (el) => el.child(h_flex().gap(12)
        .child(this.meter(t, tr("5 hours"), u.five_hour)).child(this.meter(t, tr("Week"), u.seven_day, fc?.pace))))
      .when(Boolean(fc), (el) => el.child(h_flex().gap(8).items_stretch()
        .child(div().w(3).flex_none().rounded_full().bg(fc.tone ? t[fc.tone] : t.dim))
        .child(div().flex_1().min_w(0).text_size(11.5).text_color(t.muted).child(fc.text))))
      .when(!has, (el) => el.child(div().text_size(11.5).text_color(t.dim).child(u ? tr("No subscription limit to show") : tr("Reading…"))));
  }

  // Antigravity: o agy não mostra limite de assinatura, então o cartão mostra o que ele guarda no computador.
  loadAgy(cx) {
    cx.spawn(async (cx) => {
      try {
        const r = await exec(`${home()}/.local/bin/agy`, ["conversations", "list"], { timeout: 20000 });
        const rows = r.stdout.split("\n").map((l) => l.match(/^\S{8}-\S+\s+([\d.]+ \w+)\s+(\d{4}-\d\d-\d\d \d\d:\d\d)\s+(\w+)\s+(.*)$/)).filter(Boolean);
        const total = (r.stdout.match(/Saved conversations: (\d+)/) ?? [])[1];
        const week = Date.now() - 7 * 86400000;
        if (!/Saved conversations/.test(r.stdout)) { this.agy = false; cx.notify(); return; }
        this.agy = {
          total: Number(total ?? rows.length),
          week: rows.filter((m) => new Date(m[2].replace(" ", "T")).getTime() > week).length,
          size: (r.stdout.match(/\(total ([^)]+)\)/) ?? [])[1] ?? "",
          last: rows[0] ? { title: rows[0][4], at: rows[0][2] } : null,
        };
        localStorage.setItem("dashboard.agy", JSON.stringify(this.agy));
      } catch { if (!this.agy) this.agy = false; /* sem agy neste computador: o cartão some */ }
      cx.notify();
    });
  }

  agyCard(t, hidden) {
    const a = this.agy;
    const box = (value, label) => v_flex().flex_1().min_w(0).gap(6).px(14).py(12).rounded(14).bg(t.background)
      .child(div().text_size(11.5).text_color(t.dim).child(label))
      .child(div().text_size(30).font_semibold().text_color(t.foreground).child(String(value)));
    return this.card(t).id("use-agy").flex_1().min_w(250)
      .child(h_flex().gap(8).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(13).font_semibold().text_color(t.foreground).child("Antigravity"))
        .child(this.tag(t, "agy", t.accent)))
      .when(Boolean(a), (el) => el.child(h_flex().gap(12).child(box(a.week, "Conversations, 7 days")).child(box(a.total, "Saved conversations"))))
      .when(Boolean(a?.last) && !hidden, (el) => el.child(div().min_w(0).truncate().text_size(11.5).text_color(t.muted).child(`${tr("Last")}: ${a.last.title} · ${a.last.at}`)))
      .when(!a, (el) => el.child(div().text_size(11.5).text_color(t.dim).child(tr("Reading…"))))
      .child(div().text_size(11).text_color(t.dim).child(tr("Antigravity does not show a subscription limit, so this is what it keeps on this computer.")));
  }

  // Para onde foram os tokens: o total, o dia a dia, e quem gastou (projetos e modelos).
  tokensSection(t, hidden) {
    if (!this.tokens) return div().py(12).text_size(12).text_color(t.dim).child(tr("Reading your conversations… the first time takes a few seconds."));
    const R = this.tokRange, today = new Date();
    const keys = (from, n) => Array.from({ length: n }, (_x, i) => { const d = new Date(today); d.setDate(today.getDate() - from - (n - 1 - i)); return dayKey(d); });
    const cur = keys(0, R), prev = keys(R, R);
    const sum = (o) => Object.values(o ?? {}).reduce((n, m) => n + Object.values(m).reduce((a, b) => a + b, 0), 0);
    const perDay = cur.map((k) => sum(this.tokens.days[k]));
    const total = perDay.reduce((a, b) => a + b, 0);
    const before = prev.reduce((n, k) => n + sum(this.tokens.days[k]), 0);
    if (total === 0) return div().py(12).text_size(12).text_color(t.dim).child(tr("No usage in the last {n} days.", { n: R }));
    const byProject = {}, byModel = {};
    for (const k of cur) for (const [p, models] of Object.entries(this.tokens.days[k] ?? {})) for (const [m, n] of Object.entries(models)) {
      byProject[p] = (byProject[p] ?? 0) + n;
      const name = modelName(m);
      byModel[name] = (byModel[name] ?? 0) + n;
    }
    const top = (o, k) => {
      const all = Object.entries(o).sort((a, b) => b[1] - a[1]);
      const head = all.slice(0, k), rest = all.slice(k).reduce((n, [, v]) => n + v, 0);
      return rest > 0 ? [...head, [tr("{n} others", { n: all.length - k }), rest]] : head;
    };
    const list = (rows, label, names) => {
      const max = Math.max(1, ...rows.map(([, v]) => v));
      return v_flex().flex_1().min_w(220).gap(4).p(16).rounded(18).border_1().border_color(t.border).bg(t.surface)
        .child(div().px(6).pt(4).pb(4).text_size(10.5).font_semibold().text_color(t.dim).child(label.toUpperCase()))
        .children(rows.map(([name, v], i) => v_flex().id(`tokrow-${label}-${i}`).relative().gap(3).px(6).py(5).rounded(8)
          .child(glow(t.hover, 8))
          .child(h_flex().gap(8)
            .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.foreground).child(names ? tr("Project {n}", { n: i + 1 }) : name))
            .child(div().text_size(11.5).text_color(t.muted).child(fmt(v)))
            .child(div().w(34).text_size(11).text_color(t.dim).flex().justify_end().child(`${Math.round((v / total) * 100)}%`)))
          .child(div().h(4).w_full().rounded_full().bg(t.raised).child(div().h(4).rounded_full().bg(t.accent).w(`${Math.max(2, (v / max) * 100)}%`)))));
    };
    const peak = Math.max(1, ...perDay);
    // Só compara quando há registro desde o começo do período anterior; senão a porcentagem engana.
    const first = Object.keys(this.tokens.days).sort()[0];
    const change = before > 0 && first && first <= prev[0] ? Math.round(((total - before) / before) * 100) : null;
    return v_flex().flex_none().gap(8)
      .child(h_flex().gap(18).p(20).rounded(18).border_1().border_color(t.border).bg(t.surface).items_end()
        .child(v_flex().w(150).flex_none().gap(2)
          .child(div().text_size(26).text_color(t.foreground).child(fmt(total)))
          .child(div().text_size(11).text_color(t.dim).child(tr("tokens in {n} days", { n: R })))
          .when(change != null, (el) => el.child(div().pt(4).child(this.tag(t, `${change > 0 ? "+" : ""}${change}% ${tr("vs. previous period")}`, change > 0 ? t.working : t.done)))))
        .child(h_flex().flex_1().min_w(0).h(64).gap(R > 30 ? 1 : 2).items_end()
          .children(perDay.map((n, i) => div().id(`tok-${cur[i]}`).flex_1().min_w(1).rounded(2)
            .h(n === 0 ? 2 : Math.max(3, (n / peak) * 64)).bg(n === 0 ? t.raised : t.accent)
            .opacity(0.8).hover((s) => s.opacity(1)).transition("opacity", { duration: 120, easing: "ease-out" })
            .tooltip(`${day(cur[i])} · ${fmt(n)} tokens`)))))
      .child(h_flex().gap(8).flex_wrap().items_stretch()
        .child(list(top(byProject, 3), tr("Projects"), hidden))
        .child(list(top(byModel, 3), tr("Models"), false)));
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
    const box = (value, label) => v_flex().flex_1().min_w(110).px(12).py(8).rounded(9).bg(t.background)
      .child(div().text_size(22).text_color(t.foreground).child(String(value)))
      .child(div().text_size(11).text_color(t.dim).child(label));
    if (g.noCalendar) return h_flex().flex_none().gap(8).child(box(g.open.count, tr("your open PRs")));
    return h_flex().flex_none().gap(8).flex_wrap()
      .child(box(total, tr("contributions")))
      .child(box(active, tr("days worked")))
      .child(box(streak, tr("day streak")))
      .child(box(g.open.count, tr("your open PRs")));
  }

  calendar(t, g) {
    const days = g.weeks.flat();
    const from = days[Math.max(0, days.length - this.range)]?.[0] ?? "";
    const max = Math.max(1, ...days.map(([, c]) => c));
    const color = (c) => (c === 0 ? t.raised : t.accent + (c <= max * 0.1 ? "66" : c <= max * 0.25 ? "90" : c <= max * 0.5 ? "bb" : "ff"));
    // Os quadradinhos preenchem a largura do cartão: o lado sai da largura medida.
    const gap = 3, n = g.weeks.length;
    const side = this.width ? Math.max(4, (this.width - gap * (n - 1)) / n) : 12;
    return v_flex().flex_none().p(10).gap(6).rounded(9).bg(t.background)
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
            .tooltip(`${day(date)} · ${count} ${count === 1 ? tr("contribution") : tr("contributions")}`))))))
      .child(div().w_full().flex().justify_center().text_size(10.5).text_color(t.dim).child(tr("{n} contributions in the last year · {from} until today", { n: g.total, from: day(days[0][0]) })));
  }

  prList(t, key, label, data, hidden) {
    const tone = { open: t.accent, review: t.working, merged: t.done }[key];
    const rows = data.items.slice(0, 6).map((p) => {
      const bad = p.checks === "FAILURE" || p.checks === "ERROR";
      const state = key === "merged" ? tr("merged") : p.draft ? tr("draft") : bad ? tr("checks failing") : p.checks === "PENDING" ? tr("checks running")
        : p.review === "CHANGES_REQUESTED" ? tr("changes requested") : p.review === "APPROVED" ? tr("approved") : p.checks === "SUCCESS" ? tr("checks ok") : "";
      const color = bad ? t.blocked : p.draft ? null : p.checks === "PENDING" || p.review === "CHANGES_REQUESTED" ? t.working
        : state ? t.done : null;
      return v_flex().id(`pr-${key}-${p.repo}-${p.number}`).relative().p(10).gap(5).rounded(9).bg(t.background).cursor_pointer()
        .tooltip(hidden ? tr("Open in {name}", { name: PNAME }) : p.title).on_click(() => this.open(p.url))
        .child(glow(t.hover, 9))
        .child(div().min_w(0).truncate().text_size(12.5).text_color(t.foreground)
          .child(hidden ? `Pull request #${p.number}` : p.title))
        .child(h_flex().gap(6).items_center()
          .child(div().flex_1().min_w(0).truncate().text_size(10.5).text_color(t.dim)
            .child(`#${p.number} · ${hidden ? alias.project(p.repo.split("/").pop()) : p.repo.split("/").pop()} · ${ago(p.at)}`))
          .when(Boolean(state), (el) => el.child(this.tag(t, state, color))));
    });
    return this.card(t).flex_1().min_w(240).p(8).gap(6)
      .child(h_flex().px(4).pt(2).gap(8).items_center()
        .child(div().size(7).flex_none().rounded_full().bg(tone))
        .child(div().flex_1().min_w(0).truncate().text_size(12).font_semibold().text_color(t.foreground).child(label))
        .child(this.tag(t, String(data.count), tone)))
      .children(rows)
      .when(!rows.length, (el) => el.child(div().px(4).py(4).text_size(11.5).text_color(t.dim).child(tr("Nothing here."))));
  }

  repoRow(t, r, prefix, hidden) {
    const short = r.name.split("/")[1];
    return h_flex().id(`${prefix}-${r.name}`).relative().h(34).flex_none().px(10).gap(10).items_center().rounded(9).cursor_pointer()
      .tooltip(tr("Open in {name}", { name: PNAME })).on_click(() => this.open(r.url))
      .child(glow(t.hover, 9))
      .child(div().size(8).flex_none().rounded_full().bg(r.color ?? t.dim))
      .child(div().flex_1().min_w(0).truncate().text_size(12.5).text_color(t.foreground).child(hidden ? alias.project(short) : short))
      .child(div().flex_none().max_w(160).truncate().text_size(11).text_color(t.dim).child(hidden ? "" : r.owner))
      .child(div().flex_none().w(80).truncate().text_size(11).text_color(t.dim).child(r.lang ?? ""))
      .child(div().flex_none().w(52).text_size(11).text_color(t.dim).child(r.archived ? tr("archived") : r.private ? tr("private") : tr("public")))
      .child(div().flex_none().w(84).text_size(11).text_color(t.muted).child(ago(r.pushed)));
  }

  repos(t, g, hidden) {
    return v_flex().flex_none().gap(2)
      .child(this.heading(t, tr("Recently pushed")))
      .child(this.card(t).p(6).gap(2)
        .children(g.repos.filter((r) => !r.archived).slice(0, 6).map((r) => this.repoRow(t, r, "recent", hidden))));
  }

  render() {
    const t = theme();
    const hidden = shared("names.hidden") === true;
    const g = this.github;
    const refresh = this.chip(t, "dash-refresh", this.loading ? tr("Updating…") : tr("Refresh"), false,
      (_e, cx) => { this.loadGithub(cx); this.loadUsage(cx); this.loadTokens(cx); });
    const body = v_flex().w_full().max_w(1000).px(32).pt(72).pb(48).gap(10)
      .child(h_flex().flex_none().gap(8).items_center()
        .child(v_flex().flex_1().gap(2)
          .child(div().text_size(30).font_semibold().text_color(t.foreground).child("Overview"))
          .child(div().text_size(11.5).text_color(t.dim).child(g?.at ? tr("Updated {when}", { when: ago(new Date(g.at).toISOString()) }) : tr("Your work and your account limits"))))
        .child(refresh))
      .child(this.heading(t, tr("Account usage")))
      .child(h_flex().flex_none().gap(8).flex_wrap().items_stretch().children(accounts.forTool("claude").map((a) => this.usageCard(t, a, hidden))))
      .when(this.agy !== false, (el) => el.child(h_flex().flex_none().items_stretch().child(this.agyCard(t, hidden))))
      .child(div().flex_none().text_size(10.5).text_color(t.dim).child(tr("The line on the week bar is an even pace. {note}", { note: hidden ? "" : accounts.NOTE ?? "" })))
      .child(this.heading(t, tr("Where the usage went"), h_flex().gap(6).children(TOKEN_RANGES.map(([n, label]) => this.chip(t, `tok-${n}`, tr(label), this.tokRange === n,
        (_e, cx) => { this.tokRange = n; localStorage.setItem("dashboard.tokrange", String(n)); cx.notify(); })))))
      .child(this.tokensSection(t, hidden))
      .child(this.heading(t, PNAME, h_flex().gap(6).children(RANGES.map(([n, label]) => this.chip(t, `range-${n}`, tr(label), this.range === n,
        (_e, cx) => { this.range = n; localStorage.setItem("dashboard.range", String(n)); cx.notify(); })))));
    if (this.failed) body.child(div().text_size(12).text_color(t.blocked).child(`${PNAME}: ${this.failed}`));
    if (PROVIDER === "none") body.child(div().py(16).text_size(13).text_color(t.muted).child(tr("No provider configured (\"provider\": \"none\"): only the Claude account usage shows.")));
    else if (!g?.weeks) body.child(div().py(16).text_size(13).text_color(t.muted).child(tr("Fetching from {name}…", { name: PNAME })));
    else {
      body.child(v_flex().flex_none().p(8).gap(8).rounded(12).bg(soft(t.accent, "0f")).border_1().border_color(soft(t.accent, "40"))
        .child(this.stats(t, g))
        .when(!g.noCalendar, (el) => el.child(this.calendar(t, g))))
        .child(this.heading(t, "Pull requests"))
        .child(h_flex().flex_none().gap(8).flex_wrap().items_start()
          .child(this.prList(t, "open", tr("Yours, open"), g.open, hidden))
          .child(this.prList(t, "review", tr("Waiting for your review"), g.review, hidden))
          .child(this.prList(t, "merged", tr("Merged in the last 7 days"), g.merged, hidden)))
        .child(this.repos(t, g, hidden));
    }
    return v_flex().size_full().bg(t.background).overflow_hidden()
      .child(v_flex().id("dash-scroll").size_full().items_center().overflow_y_scrollbar().child(body));
  }
}
