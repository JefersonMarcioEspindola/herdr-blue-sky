// Esteira: a side panel for the repo of the shown space. What is being built now (AGORA), what is
// waiting (FILA) and what was delivered with its GIF (ENTREGUE), read from GitHub with `gh`.
//
//   AGORA     open issues labelled `em-andamento`. The card shows the issue and what the space's agent
//             is doing (building, waiting for you, idle).
//   FILA      the other open issues, oldest first.
//   ENTREGUE  merged pull requests, newest first. The first image in a PR's body (a GIF of the
//             feature working) is its thumbnail.
//
// Read only: it never writes to GitHub. Nothing leaves the machine except `gh`'s own calls, and a
// thumbnail's download (the GitHub token is sent only to github.com hosts).
// Hide Names (shared `names.hidden`) draws made-up titles and no issue text.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex, TextView, Scrollbar } from "gpui-base";
import { exec, spaces, agents, panes, focused, theme, shared, setShared, nextCommand, window, home, checking, props } from "herdr";
import * as alias from "./alias.js";

const POLL = 15000;
const LSKEY = "esteira.cache.v1"; // what was read for each folder, kept across switches and restarts
const STALE = 8000; // a folder read less than this long ago is shown without asking GitHub again
const STALE_ERROR = 60000; // a folder with no repo is asked again only this often
const LABEL = "em-andamento";
const CACHE = "esteira-cache"; // under the app's folder
const SHOWN = 4; // delivered items before "ver mais"
const MAX = 8;

// ---- data ----

// The repo of the shown space: the focused terminal's folder, else the space's.
function location() {
  const space = spaces().find((s) => s.active), f = focused();
  const pane = f?.pane ? panes().find((p) => p.pane === f.pane) : null;
  const on = f?.pane === null ? (f.terminal?.includes("/") ? f.terminal.split("/")[0] : null) : space?.machine ?? null;
  return { cwd: pane?.cwd || f?.cwd || space?.folder || null, on, space: space?.id ?? null };
}

// The first picture in a pull request's body: markdown, an <img>, or a bare GitHub attachment URL.
export function firstImage(body) {
  const text = String(body ?? "");
  const found = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)/.exec(text)
    ?? /<img[^>]+src=["'](https?:\/\/[^"']+)/i.exec(text)
    ?? /(https:\/\/github\.com\/user-attachments\/(?:assets|files)\/[^\s)"']+)/.exec(text);
  return found ? found[1] : null;
}

const github = (url) => {
  try { const h = new URL(url).hostname; return h === "github.com" || h.endsWith(".githubusercontent.com") || h.endsWith(".github.com"); } catch { return false; }
};

const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
const EXT = { "image/gif": "gif", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" };

// Downloads a thumbnail once, into the app's folder (image() reads only from there). Resolves with
// { path (relative to the app folder), gif } or null.
async function thumbnail(url) {
  const name = hash(url);
  const dir = `${home()}/.config/herdr-app/${CACHE}`;
  const script = `mkdir -p "$1"; f="$1/$2"; out=""
for e in gif png jpg webp svg; do [ -s "$f.$e" ] && { out="$f.$e"; break; }; done
if [ -z "$out" ]; then
if [ -n "$5" ]; then gh api -H "Accept: application/vnd.github.raw" "$5" >"$f.tmp" 2>/dev/null || { rm -f "$f.tmp"; exit 1; }
else
if [ "$4" = 1 ]; then t=$(gh auth token 2>/dev/null); fi
if [ -n "$t" ]; then curl -fsSL --max-time 20 --max-filesize 15000000 -H "Authorization: Bearer $t" -o "$f.tmp" "$3" || { rm -f "$f.tmp"; exit 1; }
else curl -fsSL --max-time 20 --max-filesize 15000000 -o "$f.tmp" "$3" || { rm -f "$f.tmp"; exit 1; }; fi
fi
m=$(file -b --mime-type "$f.tmp")
case "$m" in image/gif) e=gif;; image/png) e=png;; image/jpeg) e=jpg;; image/webp) e=webp;; image/svg+xml) e=svg;; *) rm -f "$f.tmp"; exit 1;; esac
mv "$f.tmp" "$f.$e" && out="$f.$e"
fi
case "$out" in
*.gif) set -- $(od -An -tu1 -j6 -N4 "$out"); echo "$out $(( $1 + 256*$2 )) $(( $3 + 256*$4 ))";;
*.png) set -- $(od -An -tu1 -j16 -N8 "$out"); echo "$out $(( $1*16777216+$2*65536+$3*256+$4 )) $(( $5*16777216+$6*65536+$7*256+$8 ))";;
*) echo "$out 16 9";;
esac`;
  try {
    // A file of a repo (github.com/<owner>/<repo>/raw|blob/<branch>/<path>, a picture committed with the work) is
    // fetched through the GitHub API with the person's own gh login, so it also works for a private repo.
    const repoFile = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:raw|blob)\/([^/]+)\/([^?#]+)/.exec(url);
    const api = repoFile ? `repos/${repoFile[1]}/${repoFile[2]}/contents/${repoFile[4]}?ref=${repoFile[3]}` : "";
    const r = await exec("sh", ["-c", script, "sh", dir, name, url, github(url) ? "1" : "0", api], { timeout: 30000 });
    const [file, w, h] = r.stdout.trim().split("\n").pop().split(" ");
    if (r.code !== 0 || !file) return null;
    const ext = file.split(".").pop();
    const ratio = Number(w) > 0 && Number(h) > 0 ? Number(w) / Number(h) : 16 / 9; // as recorded
    return { path: `${CACHE}/${name}.${ext}`, gif: ext === "gif", ratio };
  } catch { return null; }
}

// The repo for a folder: its own git root, else the one repo one level below it (a project folder
// that holds the repo), else the folder itself.
async function repoDir(cwd) {
  const top = await exec("git", ["-C", cwd, "rev-parse", "--show-toplevel"], { timeout: 8000 }).catch(() => null);
  if (top && top.code === 0 && top.stdout.trim()) return { dir: top.stdout.trim() };
  const r = await exec("sh", ["-c", 'for d in "$1"/*/; do [ -d "${d}.git" ] && echo "${d%/}"; done', "sh", cwd], { timeout: 8000 }).catch(() => null);
  const list = (r?.stdout ?? "").split("\n").filter(Boolean);
  if (list.length === 1) return { dir: list[0] };
  if (list.length > 1) return { error: `Há ${list.length} repositórios dentro desta pasta. Abra um terminal dentro de um deles.` };
  return { dir: cwd };
}

// What `gh` says about a folder's repo: { repo, issues, prs } or { error }.
async function read(start) {
  const loc = await repoDir(start);
  if (loc.error) return { error: loc.error };
  const cwd = loc.dir;
  const gh = (args) => exec("gh", args, { cwd, timeout: 25000 });
  let repo, issues, prs, opened;
  try {
    [repo, issues, prs, opened] = await Promise.all([
      gh(["repo", "view", "--json", "name,nameWithOwner,url"]),
      gh(["issue", "list", "--state", "open", "--limit", "60", "--json", "number,title,body,labels,url,updatedAt"]),
      gh(["pr", "list", "--state", "merged", "--limit", String(MAX), "--json", "number,title,body,url,mergedAt"]),
      gh(["pr", "list", "--state", "open", "--limit", "20", "--json", "number,title,body,url,updatedAt,isDraft"]),
    ]);
  } catch (e) {
    return { error: /ENOENT|not found|spawn/i.test(String(e?.message ?? e)) ? "O gh (GitHub CLI) não está instalado." : String(e?.message ?? e) };
  }
  for (const r of [repo, issues, prs, opened]) {
    if (r.code !== 0) {
      const why = (r.stderr || r.stdout || "").trim();
      if (/not a git repository/i.test(why)) return { error: "Esta pasta não é um repositório git." };
      if (/no git remotes|none of the git remotes|Could not resolve to a Repository/i.test(why)) return { error: "Este repo não tem um remote do GitHub." };
      if (/auth login|not logged in|gh auth/i.test(why)) return { error: "O gh não está logado. Rode: gh auth login" };
      return { error: why.split("\n")[0] || `gh falhou (${r.code})` };
    }
  }
  try {
    return { repo: JSON.parse(repo.stdout), issues: JSON.parse(issues.stdout), prs: JSON.parse(prs.stdout), open: JSON.parse(opened.stdout) };
  } catch { return { error: "Não consegui ler a resposta do gh." }; }
}

// The same shape, made up, to see the panel before any repo uses it.
function demo() {
  const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
  return {
    repo: { name: "coffee-time", nameWithOwner: "voce/coffee-time", url: "https://github.com" },
    issues: [
      { number: 31, title: "Instant search on name, transcript and date", url: "https://github.com", updatedAt: ago(17), labels: [{ name: LABEL }],
        body: "## What\nPanel search today is `transcript LIKE ?` only, case and accent sensitive and only after submitting. Make it instant and broader.\n\n## Done when\n- [ ] the list filters as you type (debounced, no full page reload)\n- [ ] it matches the sender's name, the transcript and the date\n- [ ] accents and case are ignored" },
      { number: 32, title: "Photos shown large in the submission page", url: "https://github.com", updatedAt: ago(300), labels: [], body: "## What\nPhotos open tiny today.\nShow them large, with a close button.\n\n## Done when\n- [ ] click opens a large view\n- [x] Esc closes it\n- [ ] works on mobile\nExtra line that should not show" },
      { number: 33, title: "Instant feedback and animations in the form", url: "https://github.com", updatedAt: ago(400), labels: [], body: "" },
      { number: 34, title: "Animations on the start page", url: "https://github.com", updatedAt: ago(500), labels: [], body: "" },
      { number: 41, title: "Hide the example clip while the first episode is out", url: "https://github.com", updatedAt: ago(900), labels: [], body: "" },
    ],
    prs: [
      { number: 42, title: "Panel: the whole row opens a submission", url: "https://github.com", mergedAt: ago(17), body: "## Demo\n![demo](https://github.githubassets.com/images/spinners/octocat-spinner-128.gif)" },
      { number: 38, title: "Deploy: credential failures return a clear error", url: "https://github.com", mergedAt: ago(40), body: "![print](https://avatars.githubusercontent.com/u/9919?v=4)" },
      { number: 40, title: "Notice that the first vlog episode is out", url: "https://github.com", mergedAt: ago(4320), body: "![demo](https://github.githubassets.com/images/spinners/octocat-spinner-128.gif)" },
      { number: 35, title: "Show the video's first frame in the list", url: "https://github.com", mergedAt: ago(4500), body: "<img src=\"https://avatars.githubusercontent.com/u/9919?v=4\">" },
      { number: 30, title: "Audio recorder works on Safari", url: "https://github.com", mergedAt: ago(9000), body: "" },
    ],
  };
}

function ago(iso) {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (!Number.isFinite(m) || m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

// The first lines of an issue's body as plain text, for the hover tip (markdown marks removed).
export function preview(body, lines = 6) {
  return String(body ?? "").split("\n")
    .map((l) => l.trim().replace(/^#{1,6}\s*/, "").replace(/^[-*]\s+\[[xX]\]\s*/, "☑ ").replace(/^[-*]\s+\[ \]\s*/, "☐ ").replace(/^[-*]\s+/, "• ").replace(/[*_`]/g, ""))
    .filter(Boolean).slice(0, lines).map((l) => (l.length > 90 ? `${l.slice(0, 89)}…` : l)).join("\n");
}

const RANK = { blocked: 3, done: 2, working: 1, idle: 0 };

export default class Esteira extends View {
  init(_props, cx) {
    this.cache = new Map(); this.inflight = new Set(); this.tick = 0;
    this.key = null; this.width = 320; this.more = false; this.openKey = undefined; this.closed = new Set(); this.thumbs = {}; this.fetching = new Set();
    try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(LSKEY) ?? "{}"))) this.cache.set(k, v); } catch { /* no cache yet */ }
    if (checking()) return;
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "demo") setShared("esteira.demo", shared("esteira.demo") !== true);
        cx.notify();
      }
    });
    cx.timer.every(POLL, (cx) => {
      if (window()?.active === false) return;
      this.refresh(cx);
      // Every fourth tick the other folders open in Herdr are read too, so switching to one is instant.
      if (++this.tick % 4 === 0) this.prefetch(cx);
    });
    cx.spawn(async (cx) => { await null; this.prefetch(cx); });
  }

  // Reads one folder's repo and keeps the result. A failed read keeps the data that was there.
  async load(cwd, cx) {
    if (this.inflight.has(cwd)) return;
    this.inflight.add(cwd);
    cx.notify();
    const got = await read(cwd);
    const old = this.cache.get(cwd);
    this.cache.set(cwd, got.error ? { data: old?.data ?? null, error: got.error, at: Date.now() } : { data: got, error: null, at: Date.now() });
    this.inflight.delete(cwd);
    this.save();
    cx.notify();
  }

  save() {
    const newest = [...this.cache.entries()].sort((a, b) => b[1].at - a[1].at).slice(0, 12);
    try { localStorage.setItem(LSKEY, JSON.stringify(Object.fromEntries(newest))); } catch { /* too big: nothing kept */ }
  }

  // The shown folder, asked again now.
  refresh(cx) {
    const { cwd, on } = location();
    if (shared("esteira.demo") === true || props()?.demo === true || !cwd || on) return;
    cx.spawn(async (cx) => { await this.load(cwd, cx); });
  }

  // The folders of every pane (other spaces too), one after the other, at most six.
  prefetch(cx) {
    const here = location().cwd;
    const list = [...new Set(panes().map((p) => p.cwd).filter((c) => c && c.startsWith("/") && c !== here))].slice(0, 6);
    if (!list.length) return;
    cx.spawn(async (cx) => { for (const c of list) await this.load(c, cx); });
  }

  // Thumbnails of the delivered items shown, downloaded once.
  fetchThumbs(list, cx) {
    for (const pr of list) {
      const url = firstImage(pr.body);
      if (!url || url in this.thumbs || this.fetching.has(url)) continue;
      this.fetching.add(url);
      cx.spawn(async (cx) => {
        this.thumbs[url] = await thumbnail(url);
        this.fetching.delete(url);
        cx.notify();
      });
    }
  }

  // A section title: a bar, the name and the count. Clicking it folds the section.
  section(t, id, label, count) {
    return h_flex().id(`sec-${id}`).items_center().gap(8).px(4).py(10).flex_none().cursor_pointer().rounded(6)
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => { if (this.closed.has(id)) this.closed.delete(id); else this.closed.add(id); cx.notify(); })
      .child(div().w(10).flex_none().text_size(10).text_color(t.dim).child(this.closed.has(id) ? "▸" : "▾"))
      .child(div().text_size(11).font_medium().text_color(t.foreground).child(label))
      .when(count !== undefined, (el) => el.child(div().text_size(11).text_color(t.muted).child(String(count))));
  }

  // The agent working in the shown space, as the card's status line.
  working(space) {
    const mine = agents().filter((a) => a.space === space);
    return mine.reduce((m, a) => (!m || (RANK[a.status] ?? 0) > (RANK[m.status] ?? 0) ? a : m), null);
  }

  render(cx) {
    const t = theme();
    const hidden = shared("names.hidden") === true;
    const isDemo = shared("esteira.demo") === true || props()?.demo === true;
    const { cwd, on, space } = location();
    const key = JSON.stringify([cwd, on, isDemo]);
    const entry = isDemo || !cwd ? null : this.cache.get(cwd);
    if (key !== this.key) {
      // Switching shows what was kept for this folder at once, and asks GitHub again only when it is old.
      this.key = key; this.more = false;
      const ttl = entry && entry.error && !entry.data ? STALE_ERROR : STALE;
      if (!isDemo && cwd && !on && (!entry || Date.now() - entry.at > ttl)) cx.spawn(async (cx) => { await null; this.refresh(cx); });
    }
    const data = isDemo ? demo() : entry?.data;
    const loading = Boolean(cwd) && this.inflight.has(cwd);
    const shell = (...children) => v_flex().id("esteira-root").on_size_change((size, cx) => { if (Math.abs(size.width - this.width) > 1) { this.width = size.width; cx.notify(); } }).size_full().min_h(0).bg(t.background).rounded(10).border(1).border_color(t.border).overflow_hidden().text_size(13).children(children);
    const head = (name) => h_flex().h(46).flex_none().px(16).items_center().justify_between().border_b(1).border_color(t.border)
      .child(div().flex_1().min_w(0).truncate().font_semibold().text_size(14).text_color(t.foreground).child(name))
      .child(div().id("esteira-refresh").size(26).flex_none().flex().items_center().justify_center().rounded(6).text_color(t.dim)
        .hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip("Atualizar")
        .on_click((_e, cx) => this.refresh(cx)).child(loading ? "…" : "↻"));
    const note = (text) => div().px(16).pt(16).text_size(12.5).text_color(t.dim).child(text);

    if (on) return shell(head("Esteira"), note("A esteira lê o GitHub desta máquina. Este Space está em outra máquina."));
    if (!cwd && !isDemo) return shell(head("Esteira"), note("Abra um Space para ver a fila do repositório."));
    if (!data) return shell(head("Esteira"), note(entry?.error ?? "Carregando…"));

    const name = hidden ? alias.project(data.repo.name) : data.repo.name;
    const label = (s) => (hidden ? alias.title(s) : s);
    // An issue a pull request in review points at (Closes, Fixes, Resolves or Refs #n) is in review, not waiting.
    const inReview = new Set((data.open ?? []).flatMap((pr) => [...`${pr.title}\n${pr.body ?? ""}`.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?)\s+#(\d+)/gi)].map((m) => Number(m[1]))));
    const live = data.issues.filter((i) => !inReview.has(i.number));
    const now = live.filter((i) => i.labels?.some((l) => l.name === LABEL)).sort((a, b) => a.number - b.number);
    const queue = live.filter((i) => !i.labels?.some((l) => l.name === LABEL)).sort((a, b) => a.number - b.number);
    const done = [...data.prs].sort((a, b) => Date.parse(b.mergedAt) - Date.parse(a.mergedAt));
    const shownDone = this.more ? done : done.slice(0, SHOWN);
    const review = [...(data.open ?? [])].sort((a, b) => a.number - b.number);
    this.fetchThumbs([...review, ...shownDone], cx);
    const open = (url) => (_e, cx) => { cx.stop_propagation(); cx.open_url(url); };
    const arrow = (id) => div().id(id).flex_none().text_size(13).text_color(t.dim).child("↗");

    const agent = this.working(space);
    const stateText = { blocked: "precisa de você", done: "terminou", working: "construindo", idle: "parado" }[agent?.status ?? "idle"];
    const stateColor = t[agent?.status] ?? t.dim;
    const tip = (el, issue) => (!hidden && issue.body?.trim() ? el.tooltip(preview(issue.body)) : el);
    // How far the issue's "Done when" list is: checked boxes over all boxes.
    const progress = (body) => {
      const boxes = String(body ?? "").match(/^\s*[-*]\s+\[[ xX]\]/gm) ?? [];
      return { done: boxes.filter((b) => /[xX]/.test(b)).length, total: boxes.length };
    };
    const segments = (done, total, color) => {
      const n = Math.min(total, 8), on = Math.round((done / total) * n);
      return h_flex().gap(3).flex_none().children(Array.from({ length: n }, (_, k) => div().w(14).h(4).rounded(2).bg(k < on ? color : t.border)));
    };

    const card = (issue) => {
      const prog = progress(issue.body);
      const finished = prog.total > 0 && prog.done === prog.total && agent?.status !== "working";
      const text = finished ? "critérios prontos" : stateText;
      const color = finished ? t.done : stateColor;
      return tip(v_flex().id(`now-${issue.number}`).flex_none().mb(8).p(12).gap(10).rounded(10).border(1).border_color(t.border).bg(t.chrome)
        .child(h_flex().gap(8).items_center()
          .child(agent?.program?.icon
            ? (agent.program.tint ? svg(agent.program.icon).size(16).flex_none().text_color(t.foreground) : image(agent.program.icon).w(16).h(16).flex_none())
            : div().size(8).rounded(4).flex_none().bg(stateColor))
          .child(div().flex_1().min_w(0).truncate().font_semibold().text_color(agent?.status === "working" ? t.working : t.foreground).child(`#${issue.number} ${label(issue.title)}`))
          .child(div().id(`open-${issue.number}`).flex_none().text_size(13).text_color(t.muted).cursor_pointer().hover((s) => s.text_color(t.foreground))
            .on_click(open(issue.url)).child("↗")))
        .child(h_flex().gap(8).items_center().pl(24)
          .child(prog.total > 0
            ? segments(prog.done, prog.total, finished ? t.done : t.working)
            : agent?.status === "working"
              ? svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)
              : div().size(7).rounded(4).flex_none().bg(stateColor))
          .child(div().text_size(12).text_color(color).child(prog.total > 0 ? `${text} · ${prog.done}/${prog.total}` : text))
          .child(div().flex_1())
          .child(div().text_size(11).text_color(t.muted).child(ago(issue.updatedAt))))
        .when(Boolean(issue.body?.trim()), (el) => el.child(
          div().id(`body-scroll-${issue.number}`).max_h(260).overflow_y_scrollbar().pr(6).text_size(12.5).text_color(t.muted)
            .child(hidden ? "(texto da issue oculto)" : TextView.markdown(`body-${issue.number}`, issue.body).raw_html(false)))), issue);
    };

    const row = (issue) => tip(h_flex().id(`q-${issue.number}`).h(34).px(4).gap(12).flex_none().items_center().rounded(7).cursor_pointer()
      .hover((s) => s.bg(t.hover)).on_click(open(issue.url))
      .child(div().w(34).flex_none().text_color(t.muted).text_size(12).child(`#${issue.number}`))
      .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(label(issue.title)))
      .child(arrow(`qa-${issue.number}`)), issue);

    const delivered = (pr, waiting = false) => {
      const url = firstImage(pr.body);
      const thumb = url && !hidden ? this.thumbs[url] : null;
      // The recorded ratio, in a small box beside the title: 104px wide, at most 64px tall (then narrower).
      const h = thumb ? Math.min(64, Math.round(104 / thumb.ratio)) : 0;
      const w = thumb ? Math.round(h * thumb.ratio) : 0;
      return h_flex().id(`pr-${pr.number}`).px(4).py(8).gap(12).flex_none().items_center().rounded(8).cursor_pointer()
        .hover((s) => s.bg(t.hover)).on_click(open(pr.url))
        .when(Boolean(thumb), (el) => el.child(div().relative().w(w).h(h).flex_none().rounded(6).overflow_hidden().bg(t.chrome).border(1).border_color(t.border)
          .child(image(thumb.path).size_full())
          .when(thumb.gif, (g) => g.child(div().absolute().bottom(3).right(3).px(4).rounded(3).bg("#000000b0").text_size(9.5).font_semibold().text_color("#ffffff").child("▶ GIF")))))
        .child(v_flex().flex_1().min_w(0).gap(2)
          .child(div().truncate().text_color(t.foreground).child(label(pr.title)))
          .child(div().text_size(11.5).text_color(waiting ? t.working : t.muted).child(waiting ? `pr-${pr.number} · aguardando merge · ${ago(pr.updatedAt)}` : `pr-${pr.number} · ${ago(pr.mergedAt)}`)))
        .child(arrow(`pa-${pr.number}`));
    };

    return shell(
      head(name),
      v_flex().id("esteira-list").flex_1().min_h(0).px(12).pb(10).overflow_y_scrollbar().mode("always")
        .child(this.section(t, "now", "AGORA", now.length))
        .children(this.closed.has("now") ? [] : now.length ? now.map(card) : [div().px(4).pb(6).text_size(12).text_color(t.dim).child(`Nada em andamento. Marque uma issue com a label ${LABEL}.`)])
        .when(review.length > 0, (el) => el.child(this.section(t, "review", "EM REVISÃO", review.length))
          .children(this.closed.has("review") ? [] : review.map((pr) => delivered(pr, true))))
        .child(this.section(t, "queue", "FILA", queue.length))
        .child(this.closed.has("queue") ? div()
          : queue.length <= 8
            // Short or empty: just the rows, no scroll box, so nothing reserves height.
            ? v_flex().flex_none().children(queue.length ? queue.map(row) : [div().px(4).pb(6).text_size(12).text_color(t.dim).child("Fila vazia.")])
          // The box has a set height and the list fills it with a plain overflow scroll, like CSS `overflow: auto`.
          // (overflow_y_scrollbar() wraps the element and never passed its max height on, so nothing scrolled.)
          // The wheel stops at the box, so the panel behind it stays still.
          : div().id("queue-box").relative().flex_none().h(272).on_scroll_wheel((_e, cx) => cx.stop_propagation())
            .child(div().id("queue-scroll").absolute().inset_0().overflow_y_scroll().pr(10).children(queue.map(row)))
            // No gradient background exists, so the fade is ten strips, each a little more opaque.
            .child(v_flex().absolute().left_0().right(10).bottom_0().h(40).children(
              Array.from({ length: 10 }, (_v, i) => div().h(4).w_full().bg(`${t.background}${Math.round((i / 9) * 235).toString(16).padStart(2, "0")}`))))
            .child(Scrollbar.vertical("queue-scroll").mode("always").absolute().inset_0()))
        .child(this.section(t, "done", "ENTREGUE", done.length))
        .children(this.closed.has("done") ? [] : done.length ? shownDone.map(delivered) : [div().px(4).pb(6).text_size(12).text_color(t.dim).child("Nenhum PR mergeado ainda.")])
        .when(done.length > SHOWN && !this.closed.has("done"), (el) => el.child(div().id("esteira-more").py(8).text_center().text_size(11.5).text_color(t.dim).cursor_pointer()
          .hover((s) => s.text_color(t.foreground)).on_click((_e, cx) => { this.more = !this.more; cx.notify(); })
          .child(this.more ? "ver menos" : "ver mais"))),
    );
  }
}
