# Versão GitLab do github.py: junta pelo `glab` já logado os merge requests, os projetos e os dias de
# atividade. Imprime o mesmo JSON do github.py e guarda em ~/.cache/herdr-dashboard/gitlab.json.
# `--cache` só devolve o que está guardado.
#
# ESTADO: escrito a partir da documentação da API v4 do GitLab; ainda NÃO testado com uma conta real.
# Se algo vier diferente, o ajuste é aqui. Diferenças para o GitHub:
#  - o calendário vem dos eventos do usuário (push, MR, issue, comentário), no máximo ~1000 mais recentes;
#  - não há "decisão de review" nem linguagem principal na listagem: esses campos ficam vazios.
import datetime, json, os, shutil, subprocess, sys, time

CACHE = os.path.expanduser("~/.cache/herdr-dashboard/gitlab.json")
GLAB = shutil.which("glab") or "/opt/homebrew/bin/glab"
PAGES = 10


def api(path):
    r = subprocess.run([GLAB, "api", path], capture_output=True, text=True, timeout=60)
    if r.returncode:
        why = (r.stderr or r.stdout).strip().split("\n")[0]
        raise RuntimeError("O glab não está logado. Rode: glab auth login" if "401" in why or "auth" in why.lower() else why or "glab falhou")
    return json.loads(r.stdout)


def pages(path, limit=PAGES):
    out = []
    sep = "&" if "?" in path else "?"
    for n in range(1, limit + 1):
        rows = api(f"{path}{sep}per_page=100&page={n}")
        out += rows
        if len(rows) < 100:
            break
    return out


PIPE = {"success": "SUCCESS", "failed": "FAILURE", "canceled": "ERROR", "running": "PENDING", "pending": "PENDING", "created": "PENDING"}


def pr(m):
    pipe = m.get("head_pipeline") or {}
    repo = (m.get("references") or {}).get("full", "").split("!")[0]
    return {"number": m["iid"], "title": m["title"], "url": m["web_url"], "draft": bool(m.get("draft")),
            "at": m.get("merged_at") or m["updated_at"], "review": None,
            "repo": repo, "checks": PIPE.get(pipe.get("status"))}


def calendar(counts, today):
    """53 semanas terminando hoje, começando no domingo, como o calendário do GitHub."""
    start = today - datetime.timedelta(days=(today.weekday() + 1) % 7 + 52 * 7)
    weeks, day = [], start
    while day <= today:
        week = []
        for _ in range(7):
            if day <= today:
                week.append([day.isoformat(), counts.get(day.isoformat(), 0)])
            day += datetime.timedelta(days=1)
        weeks.append(week)
    return weeks


def fetch():
    today = datetime.date.today()
    me = api("user")
    user = me["username"]
    year_ago = (today - datetime.timedelta(days=365)).isoformat()
    week_ago = (today - datetime.timedelta(days=7)).isoformat() + "T00:00:00Z"
    counts = {}
    for e in pages(f"users/{me['id']}/events?after={year_ago}"):
        d = e["created_at"][:10]
        counts[d] = counts.get(d, 0) + 1
    weeks = calendar(counts, today)
    out = {"at": int(time.time() * 1000), "login": user, "total": sum(counts.values()), "weeks": weeks}
    queries = {
        "open": "merge_requests?scope=created_by_me&state=opened&order_by=updated_at",
        "review": f"merge_requests?scope=all&state=opened&reviewer_username={user}&order_by=updated_at",
        "merged": f"merge_requests?scope=created_by_me&state=merged&updated_after={week_ago}&order_by=updated_at",
    }
    for key, q in queries.items():
        rows = api(q + "&per_page=30")
        out[key] = {"count": len(rows), "items": [pr(m) for m in rows]}
    projects = pages("projects?membership=true&order_by=last_activity_at&simple=false")
    out["repos"] = [{"name": p["path_with_namespace"], "owner": (p.get("namespace") or {}).get("full_path", ""),
                     "url": p["web_url"], "private": p.get("visibility") != "public", "archived": bool(p.get("archived")),
                     "pushed": p.get("last_activity_at"), "lang": None, "color": None} for p in projects]
    os.makedirs(os.path.dirname(CACHE), mode=0o700, exist_ok=True)
    with open(os.open(CACHE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
        json.dump(out, f)
    return out


if __name__ == "__main__":
    try:
        if "--cache" in sys.argv:
            print(open(CACHE).read() if os.path.exists(CACHE) else "null")
        else:
            print(json.dumps(fetch()))
    except Exception as e:
        print(json.dumps({"error": str(e)[:200]}))
