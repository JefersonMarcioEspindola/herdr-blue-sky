// Provedores de repositório: de onde vêm as issues e os pull requests. O resto do mod só conhece o
// formato abaixo; para usar GitLab, Bitbucket ou outro, só este arquivo muda (veja docs/PROVEDORES.md).
//
// A mesma cópia fica em esteira e em branch (um mod só importa da própria pasta): mantenha iguais.
//
// Formato que cada provedor devolve:
//   readRepo -> { repo: { name, nameWithOwner, url },
//                 issues: [{ number, title, body, url, updatedAt, labels: [{ name }] }],   // abertas
//                 open:   [{ number, title, body, url, updatedAt, isDraft }],              // PRs abertos
//                 prs:    [{ number, title, body, url, mergedAt }] }                       // PRs mergeados
//             ou { error: "texto para a pessoa" }
//   currentPr -> { pr: { number, title, url, state: "OPEN"|"MERGED"|"CLOSED", isDraft, reviewDecision,
//                        statusCheckRollup: [{ conclusion | status | state }] } | null, note?: string }
//
// Estado de cada um: github = testado; gitlab e bitbucket = escritos pela documentação das ferramentas,
// ainda não testados com uma conta real. Se algo vier diferente, o ajuste é neste arquivo.

export const PROVIDERS = ["github", "gitlab", "bitbucket", "none"];

const MISSING = /ENOENT|not found|spawn/i;
const json = (r) => JSON.parse(r.stdout);
const first = (s) => String(s ?? "").trim().split("\n")[0];

// ---------- GitHub (gh) ----------
const github = {
  cli: "gh",
  async readRepo(exec, cwd, max) {
    const gh = (args) => exec("gh", args, { cwd, timeout: 25000 });
    let r;
    try {
      r = await Promise.all([
        gh(["repo", "view", "--json", "name,nameWithOwner,url"]),
        gh(["issue", "list", "--state", "open", "--limit", "60", "--json", "number,title,body,labels,url,updatedAt"]),
        gh(["pr", "list", "--state", "merged", "--limit", String(max), "--json", "number,title,body,url,mergedAt"]),
        gh(["pr", "list", "--state", "open", "--limit", "20", "--json", "number,title,body,url,updatedAt,isDraft"]),
      ]);
    } catch (e) {
      return { error: MISSING.test(String(e?.message ?? e)) ? "O gh (GitHub CLI) não está instalado." : String(e?.message ?? e) };
    }
    for (const x of r) {
      if (x.code === 0) continue;
      const why = (x.stderr || x.stdout || "").trim();
      if (/not a git repository/i.test(why)) return { error: "Esta pasta não é um repositório git." };
      if (/no git remotes|none of the git remotes|Could not resolve to a Repository/i.test(why)) return { error: "Este repo não tem um remote do GitHub." };
      if (/auth login|not logged in|gh auth/i.test(why)) return { error: "O gh não está logado. Rode: gh auth login" };
      return { error: first(why) || `gh falhou (${x.code})` };
    }
    try { return { repo: json(r[0]), issues: json(r[1]), prs: json(r[2]), open: json(r[3]) }; }
    catch { return { error: "Não consegui ler a resposta do gh." }; }
  },
  async currentPr(exec, cwd) {
    try {
      const r = await exec("gh", ["pr", "view", "--json", "number,title,url,state,isDraft,reviewDecision,statusCheckRollup"], { cwd, timeout: 30000 });
      if (!r.code) return { pr: json(r) };
      return { pr: null, note: /no pull requests found/i.test(r.stderr) ? "Esta branch não tem pull request." : "Sem GitHub conectado: o grafo abaixo funciona normalmente." };
    } catch { return { pr: null, note: "Sem GitHub conectado: o grafo abaixo funciona normalmente." }; }
  },
};

// ---------- GitLab (glab) ----------
const STATE = { opened: "OPEN", merged: "MERGED", closed: "CLOSED", locked: "CLOSED" };
const PIPE = { success: "SUCCESS", failed: "FAILURE", canceled: "CANCELLED", running: "IN_PROGRESS", pending: "PENDING", created: "PENDING" };
const gitlab = {
  cli: "glab",
  async readRepo(exec, cwd, max) {
    const gl = (args) => exec("glab", args, { cwd, timeout: 25000 });
    let r;
    try {
      r = await Promise.all([
        gl(["repo", "view", "-F", "json"]),
        gl(["issue", "list", "-F", "json", "-P", "60"]),
        gl(["mr", "list", "--merged", "-F", "json", "-P", String(max)]),
        gl(["mr", "list", "-F", "json", "-P", "20"]),
      ]);
    } catch (e) {
      return { error: MISSING.test(String(e?.message ?? e)) ? "O glab (GitLab CLI) não está instalado." : String(e?.message ?? e) };
    }
    for (const x of r) {
      if (x.code === 0) continue;
      const why = (x.stderr || x.stdout || "").trim();
      if (/not a git repository/i.test(why)) return { error: "Esta pasta não é um repositório git." };
      if (/auth login|not logged in|401/i.test(why)) return { error: "O glab não está logado. Rode: glab auth login" };
      return { error: first(why) || `glab falhou (${x.code})` };
    }
    try {
      const repo = json(r[0]);
      const lab = (l) => ({ name: typeof l === "string" ? l : l?.name });
      return {
        repo: { name: repo.name, nameWithOwner: repo.path_with_namespace, url: repo.web_url },
        issues: json(r[1]).map((i) => ({ number: i.iid, title: i.title, body: i.description ?? "", url: i.web_url, updatedAt: i.updated_at, labels: (i.labels ?? []).map(lab) })),
        prs: json(r[2]).map((m) => ({ number: m.iid, title: m.title, body: m.description ?? "", url: m.web_url, mergedAt: m.merged_at })),
        open: json(r[3]).map((m) => ({ number: m.iid, title: m.title, body: m.description ?? "", url: m.web_url, updatedAt: m.updated_at, isDraft: Boolean(m.draft) })),
      };
    } catch { return { error: "Não consegui ler a resposta do glab." }; }
  },
  async currentPr(exec, cwd) {
    try {
      const r = await exec("glab", ["mr", "view", "-F", "json"], { cwd, timeout: 30000 });
      if (r.code) return { pr: null, note: /no merge request|not found/i.test(r.stderr) ? "Esta branch não tem merge request." : "Sem GitLab conectado: o grafo abaixo funciona normalmente." };
      const m = json(r);
      const status = m.head_pipeline?.status ?? m.pipeline?.status;
      return { pr: {
        number: m.iid, title: m.title, url: m.web_url, state: STATE[m.state] ?? "OPEN", isDraft: Boolean(m.draft),
        reviewDecision: null,
        statusCheckRollup: status ? [PIPE[status] === "IN_PROGRESS" || PIPE[status] === "PENDING" ? { status: PIPE[status] } : { conclusion: PIPE[status] ?? "SUCCESS" }] : [],
      } };
    } catch { return { pr: null, note: "Sem GitLab conectado: o grafo abaixo funciona normalmente." }; }
  },
};

// ---------- Bitbucket Cloud (API REST com curl) ----------
// Não há CLI oficial: usa a API 2.0 com um app password guardado no ~/.netrc (o curl lê sozinho, a senha
// não fica em arquivo do projeto):
//   machine api.bitbucket.org login SEU_USUARIO password SEU_APP_PASSWORD
// O app password precisa de leitura de repositórios, issues e pull requests.
// Issues: o Bitbucket não tem labels; o estado "open" conta como "em andamento" e "new" como fila.
const API = "https://api.bitbucket.org/2.0";
async function bb(exec, cwd, path) {
  const r = await exec("curl", ["-fsS", "--netrc-optional", "--max-time", "20", `${API}${path}`], { cwd, timeout: 30000 });
  if (r.code) throw new Error(/40[13]/.test(r.stderr) ? "auth" : first(r.stderr) || "falhou");
  return JSON.parse(r.stdout);
}
async function bbRemote(exec, cwd) {
  const r = await exec("git", ["remote", "get-url", "origin"], { cwd, timeout: 8000 });
  const m = /bitbucket\.org[:/]([^/]+)\/([^/.]+)(?:\.git)?\s*$/.exec(r.stdout.trim());
  return m ? { ws: m[1], slug: m[2] } : null;
}
const bitbucket = {
  cli: "curl",
  async readRepo(exec, cwd, max) {
    try {
      const at = await bbRemote(exec, cwd);
      if (!at) return { error: "Este repo não tem um remote do Bitbucket Cloud." };
      const base = `/repositories/${at.ws}/${at.slug}`;
      const [repo, issues, merged, open] = await Promise.all([
        bb(exec, cwd, base),
        bb(exec, cwd, `${base}/issues?q=${encodeURIComponent('state="new" OR state="open"')}&pagelen=60`).catch(() => ({ values: [] })),
        bb(exec, cwd, `${base}/pullrequests?state=MERGED&pagelen=${max}&sort=-updated_on`),
        bb(exec, cwd, `${base}/pullrequests?state=OPEN&pagelen=20&sort=-updated_on`),
      ]);
      const link = (x) => x.links?.html?.href;
      return {
        repo: { name: repo.name, nameWithOwner: repo.full_name, url: link(repo) },
        issues: (issues.values ?? []).map((i) => ({ number: i.id, title: i.title, body: i.content?.raw ?? "", url: link(i), updatedAt: i.updated_on, labels: i.state === "open" ? [{ name: "em-andamento" }] : [] })),
        prs: (merged.values ?? []).map((p) => ({ number: p.id, title: p.title, body: p.description ?? "", url: link(p), mergedAt: p.updated_on })),
        open: (open.values ?? []).map((p) => ({ number: p.id, title: p.title, body: p.description ?? "", url: link(p), updatedAt: p.updated_on, isDraft: Boolean(p.draft) })),
      };
    } catch (e) {
      return { error: e?.message === "auth" ? "O Bitbucket pediu login: ponha seu usuário e app password no ~/.netrc (veja docs/PROVEDORES.md)." : `Bitbucket: ${first(e?.message)}` };
    }
  },
  async currentPr(exec, cwd) {
    try {
      const at = await bbRemote(exec, cwd);
      if (!at) return { pr: null, note: "Este repo não é do Bitbucket Cloud." };
      const b = (await exec("git", ["branch", "--show-current"], { cwd, timeout: 8000 })).stdout.trim();
      const q = encodeURIComponent(`source.branch.name="${b}"`);
      const list = await bb(exec, cwd, `/repositories/${at.ws}/${at.slug}/pullrequests?q=${q}&state=OPEN&pagelen=1`);
      const p = list.values?.[0];
      if (!p) return { pr: null, note: "Esta branch não tem pull request." };
      return { pr: { number: p.id, title: p.title, url: p.links?.html?.href, state: "OPEN", isDraft: Boolean(p.draft), reviewDecision: null, statusCheckRollup: [] } };
    } catch { return { pr: null, note: "Sem Bitbucket conectado: o grafo abaixo funciona normalmente." }; }
  },
};

const BY_NAME = { github, gitlab, bitbucket };

// O provedor escolhido em template.config.json (`provider`); "none" desliga tudo o que é de hospedagem.
export function pick(name) {
  return BY_NAME[String(name ?? "github").toLowerCase()] ?? null;
}

// Hosts onde o token da CLI pode ser enviado ao baixar uma imagem do corpo de um PR (só o do provedor).
export const IMAGE_HOSTS = {
  github: (h) => h === "github.com" || h.endsWith(".githubusercontent.com") || h.endsWith(".github.com"),
  gitlab: () => false,
  bitbucket: () => false,
};
