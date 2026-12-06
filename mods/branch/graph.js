// Grafo de commits desenhado como SVG (lanes, curvas, cores por branch, nós).
// Puro: não toca no app nem no disco, roda sob `node` (graph.test.mjs). A tela escreve o SVG
// numa pasta do app e mostra com image(); cada linha do grafo tem a mesma altura de uma linha de texto.

export const ROW = 26;
export const LANE = 14;
const PAD = 12;
const MAX_LANES = 10;
const PALETTE = ["#4d8dff", "#f0883e", "#3fb950", "#bc8cff", "#e5534b", "#39c5cf", "#d9b44a", "#f47fb4"];

// Lê a saída de: git log --all --date-order --pretty=format:%H%x1f%P%x1f%h%x1f%s%x1f%ct%x1f%D
export function parseLog(text) {
  return text.split("\n").filter(Boolean).map((line) => {
    const [hash, parents, short, subject, time, refs] = line.split("\x1f");
    return {
      hash,
      parents: (parents ?? "").split(" ").filter(Boolean),
      short,
      subject: subject ?? "",
      time: Number(time) || 0,
      refs: (refs ?? "").split(", ").filter(Boolean).map((r) => r.replace(/^HEAD -> /, "").replace(/^tag: /, "")),
      head: /(^|, )HEAD( ->|$)/.test(refs ?? ""),
    };
  });
}

// Decide a coluna (lane) de cada commit. Uma lane nunca muda de coluna: o fio continua reto até o pai.
export function layout(commits) {
  const lanes = [];
  let next = 0;
  const fresh = () => PALETTE[next++ % PALETTE.length];
  const free = () => { const i = lanes.findIndex((l) => !l); return i < 0 ? lanes.length : i; };
  let widest = 1;
  const rows = commits.map((c) => {
    const before = lanes.slice();
    let col = lanes.findIndex((l) => l && l.hash === c.hash);
    if (col < 0) { col = free(); lanes[col] = { hash: c.hash, color: fresh() }; }
    const color = lanes[col].color;
    const merges = [];
    lanes.forEach((l, i) => {
      if (l && l.hash === c.hash && i !== col) { merges.push({ from: i, color: l.color }); lanes[i] = null; }
    });
    const forks = [];
    if (!c.parents.length) lanes[col] = null;
    else {
      lanes[col] = { hash: c.parents[0], color };
      for (const p of c.parents.slice(1)) {
        let e = lanes.findIndex((l) => l && l.hash === p);
        if (e < 0) { e = free(); lanes[e] = { hash: p, color: fresh() }; }
        forks.push({ to: e, color: lanes[e].color });
      }
    }
    const through = [];
    before.forEach((l, i) => { if (l && l.hash !== c.hash && lanes[i] === l) through.push({ lane: i, color: l.color }); });
    const hadAbove = Boolean(before[col]);
    widest = Math.max(widest, lanes.length, before.length, col + 1);
    return { commit: c, col, color, merges, forks, through, hadAbove, hasBelow: Boolean(lanes[col]) };
  });
  return { rows, lanes: Math.min(widest, MAX_LANES) };
}

const X = (i) => PAD + Math.min(i, MAX_LANES - 1) * LANE;
const f = (n) => Math.round(n * 10) / 10;

// `bg` é a cor do fundo (para o furo dos commits de merge) e `ring` a do círculo do commit atual.
export function toSvg(rows, lanes, { bg = "#0b0b0b", ring = "#ffffff" } = {}) {
  const w = PAD * 2 + (lanes - 1) * LANE;
  const h = rows.length * ROW;
  const mid = ROW / 2;
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke-width="2" stroke-linecap="round">`];
  rows.forEach((r, n) => {
    const y = n * ROW;
    const x = X(r.col);
    const g = [];
    for (const t of r.through) g.push(`<path d="M${X(t.lane)} ${y}V${y + ROW}" stroke="${t.color}"/>`);
    if (r.hadAbove) g.push(`<path d="M${x} ${y}V${y + mid}" stroke="${r.color}"/>`);
    for (const m of r.merges) g.push(`<path d="M${X(m.from)} ${y}C${X(m.from)} ${f(y + 8)} ${x} ${f(y + 5)} ${x} ${y + mid}" stroke="${m.color}"/>`);
    if (r.hasBelow) g.push(`<path d="M${x} ${y + mid}V${y + ROW}" stroke="${r.color}"/>`);
    for (const k of r.forks) g.push(`<path d="M${x} ${y + mid}C${x} ${f(y + 19)} ${X(k.to)} ${f(y + 17)} ${X(k.to)} ${y + ROW}" stroke="${k.color}"/>`);
    const merge = r.commit.parents.length > 1;
    if (r.commit.head) g.push(`<circle cx="${x}" cy="${y + mid}" r="7" stroke="${ring}" stroke-width="1.5"/>`);
    g.push(merge
      ? `<circle cx="${x}" cy="${y + mid}" r="4" fill="${bg}" stroke="${r.color}"/>`
      : `<circle cx="${x}" cy="${y + mid}" r="4.5" fill="${r.color}" stroke="none"/>`);
    out.push(...g);
  });
  out.push("</svg>");
  return out.join("");
}
