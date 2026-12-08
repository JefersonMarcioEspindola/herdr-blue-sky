#!/usr/bin/env python3
"""Confere gitlab.py e bitbucket.py do Dashboard com respostas simuladas (sem rede e sem conta).

Não prova que a API real responde assim: prova que o JSON que a tela lê sai completo e no mesmo
formato do github.py. Uso: python3 scripts/test-dashboard-providers.py
"""
import datetime, importlib.util, json, os, sys, tempfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "mods", "factory-dashboard")
TMP = tempfile.mkdtemp()
today = datetime.date.today()
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, f"{name}.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.CACHE = os.path.join(TMP, f"{name}.json")
    return mod


PR_KEYS = {"number", "title", "url", "draft", "at", "review", "repo", "checks"}
REPO_KEYS = {"name", "owner", "url", "private", "archived", "pushed", "lang", "color"}


def check(out, calendar):
    assert {"at", "login", "total", "weeks", "open", "review", "merged", "repos"} <= set(out), set(out)
    for key in ("open", "review", "merged"):
        assert {"count", "items"} == set(out[key]), key
        for p in out[key]["items"]:
            assert PR_KEYS == set(p), (key, set(p) ^ PR_KEYS)
    for r in out["repos"]:
        assert REPO_KEYS == set(r), set(r) ^ REPO_KEYS
    if calendar:
        days = [d for w in out["weeks"] for d in w]
        assert len(out["weeks"]) in (53, 54) and days[-1][0] == today.isoformat(), (len(out["weeks"]), days[-1])
        assert all(len(w) <= 7 for w in out["weeks"]) and all(len(d) == 2 for d in days)
    else:
        assert out["weeks"] == [] and out["noCalendar"] is True
    json.dumps(out)


# ---------- GitLab ----------
gl = load("gitlab")
mr = lambda i, **kw: {"iid": i, "title": f"MR {i}", "web_url": f"https://gitlab.com/g/p/-/merge_requests/{i}", "updated_at": now,
                      "merged_at": now, "draft": False, "references": {"full": "g/p!%d" % i}, **kw}


def gl_api(path):
    if path == "user":
        return {"id": 7, "username": "eu"}
    if path.startswith("users/7/events"):
        return [{"created_at": f"{today.isoformat()}T10:00:00Z"}] * 3 if "page=1" in path else []
    if "reviewer_username=eu" in path:
        return [mr(2)]
    if "state=opened" in path:
        return [mr(1, head_pipeline={"status": "failed"}), mr(3, draft=True)]
    if "state=merged" in path:
        return [mr(4)]
    if path.startswith("projects"):
        return [{"path_with_namespace": "g/p", "web_url": "https://gitlab.com/g/p", "visibility": "private",
                 "archived": False, "last_activity_at": now, "namespace": {"full_path": "g"}}]
    raise AssertionError(path)


gl.api = gl_api
out = gl.fetch()
check(out, calendar=True)
assert out["total"] == 3 and out["open"]["count"] == 2 and out["open"]["items"][0]["checks"] == "FAILURE"
assert out["open"]["items"][1]["draft"] and out["open"]["items"][0]["repo"] == "g/p"
assert out["review"]["count"] == 1 and out["merged"]["count"] == 1 and out["repos"][0]["private"] is True
print("gitlab ok")

# ---------- Bitbucket ----------
bb = load("bitbucket")
bpr = lambda i: {"id": i, "title": f"PR {i}", "links": {"html": {"href": f"https://bitbucket.org/w/r/pull-requests/{i}"}},
                 "updated_on": now, "destination": {"repository": {"full_name": "w/r"}}}


def bb_api(path):
    if path == "/user":
        return {"uuid": "{abc-123}", "nickname": "eu"}
    raise AssertionError(path)


def bb_values(path, limit=1):
    if "state=OPEN" in path:
        assert "%7Babc-123%7D" in path, path
        return [bpr(1), {**bpr(2), "draft": True}]
    if "state=MERGED" in path:
        return [bpr(3)]
    if path.startswith("/repositories"):
        return [{"full_name": "w/r", "links": {"html": {"href": "https://bitbucket.org/w/r"}}, "is_private": True,
                 "updated_on": now, "workspace": {"slug": "w"}, "language": "python"}]
    raise AssertionError(path)


bb.api, bb.values = bb_api, bb_values
out = bb.fetch()
check(out, calendar=False)
assert out["open"]["count"] == 2 and out["open"]["items"][1]["draft"] and out["merged"]["count"] == 1
assert out["repos"][0]["owner"] == "w" and out["repos"][0]["lang"] == "python"
print("bitbucket ok")

# login: sem credencial, a mensagem manda para o guia em vez de quebrar
os.environ.pop("BITBUCKET_USER", None), os.environ.pop("BITBUCKET_APP_PASSWORD", None)
os.environ["HOME"] = TMP
try:
    load("bitbucket").credentials()
    sys.exit("devia ter falhado sem ~/.netrc")
except RuntimeError as e:
    assert "netrc" in str(e)
open(os.path.join(TMP, ".netrc"), "w").write("machine api.bitbucket.org login u password p\n")
os.chmod(os.path.join(TMP, ".netrc"), 0o600)
assert load("bitbucket").credentials() == ("u", "p")
print("netrc ok")
