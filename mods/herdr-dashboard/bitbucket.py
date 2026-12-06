# Versão Bitbucket Cloud do github.py: junta pela API 2.0 os pull requests e os repositórios da sua conta.
# Imprime o mesmo JSON do github.py e guarda em ~/.cache/herdr-dashboard/bitbucket.json.
# `--cache` só devolve o que está guardado.
#
# Login: um app password no ~/.netrc (ou ~/_netrc no Windows), com leitura de repositórios e pull requests:
#   machine api.bitbucket.org login SEU_USUARIO password SEU_APP_PASSWORD
# (ou as variáveis BITBUCKET_USER e BITBUCKET_APP_PASSWORD). A senha nunca é guardada em arquivo do projeto.
#
# ESTADO: escrito a partir da documentação da API 2.0; ainda NÃO testado com uma conta real.
# Diferenças para o GitHub: o Bitbucket não tem calendário de contribuições (a seção some), nem lista de
# "esperando seu review" fora de um repositório (fica vazia), nem checks na listagem de PRs.
import base64, datetime, json, netrc, os, sys, time, urllib.error, urllib.parse, urllib.request

CACHE = os.path.expanduser("~/.cache/herdr-dashboard/bitbucket.json")
API = "https://api.bitbucket.org/2.0"
PAGES = 10


def credentials():
    user, pw = os.environ.get("BITBUCKET_USER"), os.environ.get("BITBUCKET_APP_PASSWORD")
    if user and pw:
        return user, pw
    for name in (".netrc", "_netrc"):
        path = os.path.expanduser(f"~/{name}")
        if os.path.exists(path):
            auth = netrc.netrc(path).authenticators("api.bitbucket.org")
            if auth:
                return auth[0], auth[2]
    raise RuntimeError("Sem login do Bitbucket: ponha o app password no ~/.netrc (veja docs/PROVEDORES.md)")


def get(url):
    user, pw = credentials()
    req = urllib.request.Request(url, headers={"Authorization": "Basic " + base64.b64encode(f"{user}:{pw}".encode()).decode()})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise RuntimeError("O Bitbucket recusou o login: confira o app password" if e.code in (401, 403) else f"Bitbucket respondeu {e.code}")


def api(path):
    return get(path if path.startswith("http") else API + path)


def values(path, limit=PAGES):
    out, url = [], API + path
    for _ in range(limit):
        page = api(url)
        out += page.get("values", [])
        url = page.get("next")
        if not url:
            break
    return out


def pr(p):
    return {"number": p["id"], "title": p["title"], "url": p["links"]["html"]["href"], "draft": bool(p.get("draft")),
            "at": p["updated_on"], "review": None,
            "repo": (p.get("destination", {}).get("repository") or {}).get("full_name", ""), "checks": None}


def fetch():
    me = api("/user")
    uuid = urllib.parse.quote(me["uuid"], safe="")
    week_ago = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
    out = {"at": int(time.time() * 1000), "login": me.get("nickname") or me.get("display_name", ""),
           "total": 0, "weeks": [], "noCalendar": True}
    mine = f"/pullrequests/{uuid}?pagelen=30&sort=-updated_on"
    for key, path in (("open", f"{mine}&state=OPEN"),
                      ("merged", f"{mine}&state=MERGED&q={urllib.parse.quote(f'updated_on>={week_ago}')}")):
        rows = values(path, 1)
        out[key] = {"count": len(rows), "items": [pr(p) for p in rows]}
    out["review"] = {"count": 0, "items": []}
    repos = values("/repositories?role=member&pagelen=100&sort=-updated_on")
    out["repos"] = [{"name": r["full_name"], "owner": (r.get("workspace") or {}).get("slug") or r["full_name"].split("/")[0],
                     "url": r["links"]["html"]["href"], "private": bool(r.get("is_private")), "archived": False,
                     "pushed": r.get("updated_on"), "lang": r.get("language") or None, "color": None} for r in repos]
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
