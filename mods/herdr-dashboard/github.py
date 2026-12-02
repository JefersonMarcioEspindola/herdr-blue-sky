# Junta pelo `gh` já logado o que o Dashboard mostra: dias trabalhados, pull requests e todos os
# repositórios que a conta enxerga. Imprime JSON e guarda em ~/.cache/herdr-dashboard/github.json.
# `--cache` só devolve o que está guardado.
import datetime, json, os, shutil, subprocess, sys, time

CACHE = os.path.expanduser("~/.cache/herdr-dashboard/github.json")
GH = shutil.which("gh") or "/opt/homebrew/bin/gh"


def gql(query, **vars):
    args = [GH, "api", "graphql", "-f", f"query={query}"]
    for k, v in vars.items():
        if v is not None:
            args += ["-f", f"{k}={v}"]
    r = subprocess.run(args, capture_output=True, text=True, timeout=60)
    if r.returncode:
        raise RuntimeError(r.stderr.strip().split("\n")[0] or "gh falhou")
    return json.loads(r.stdout)["data"]


PR = """... on PullRequest { number title url isDraft updatedAt mergedAt reviewDecision
  repository { nameWithOwner }
  commits(last: 1) { nodes { commit { statusCheckRollup { state } } } } }"""

MAIN = """query($open: String!, $review: String!, $merged: String!) {
  viewer { login contributionsCollection { contributionCalendar { totalContributions
    weeks { contributionDays { date contributionCount } } } } }
  open: search(query: $open, type: ISSUE, first: 30) { issueCount nodes { %s } }
  review: search(query: $review, type: ISSUE, first: 20) { issueCount nodes { %s } }
  merged: search(query: $merged, type: ISSUE, first: 20) { issueCount nodes { %s } }
}""" % (PR, PR, PR)

REPOS = """query($after: String) { viewer { repositories(first: 100, after: $after,
  affiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER],
  ownerAffiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER],
  orderBy: {field: PUSHED_AT, direction: DESC}) {
  pageInfo { hasNextPage endCursor }
  nodes { nameWithOwner url isPrivate isArchived pushedAt owner { login } primaryLanguage { name color } } } } }"""


def pr(n):
    commits = n["commits"]["nodes"]
    roll = commits[0]["commit"]["statusCheckRollup"] if commits else None
    return {"number": n["number"], "title": n["title"], "url": n["url"], "draft": n["isDraft"],
            "at": n["mergedAt"] or n["updatedAt"], "review": n["reviewDecision"],
            "repo": n["repository"]["nameWithOwner"], "checks": roll["state"] if roll else None}


def fetch():
    week = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
    d = gql(MAIN, open="is:pr is:open author:@me sort:updated", review="is:pr is:open review-requested:@me sort:updated",
            merged=f"is:pr is:merged author:@me merged:>={week} sort:updated")
    cal = d["viewer"]["contributionsCollection"]["contributionCalendar"]
    out = {"at": int(time.time() * 1000), "login": d["viewer"]["login"], "total": cal["totalContributions"],
           "weeks": [[[x["date"], x["contributionCount"]] for x in w["contributionDays"]] for w in cal["weeks"]]}
    for key in ("open", "review", "merged"):
        out[key] = {"count": d[key]["issueCount"], "items": [pr(n) for n in d[key]["nodes"] if n]}
    repos, after = [], None
    for _ in range(10):
        page = gql(REPOS, after=after)["viewer"]["repositories"]
        repos += [{"name": n["nameWithOwner"], "owner": n["owner"]["login"], "url": n["url"], "private": n["isPrivate"],
                   "archived": n["isArchived"], "pushed": n["pushedAt"],
                   "lang": (n["primaryLanguage"] or {}).get("name"), "color": (n["primaryLanguage"] or {}).get("color")}
                  for n in page["nodes"] if n]
        if not page["pageInfo"]["hasNextPage"]:
            break
        after = page["pageInfo"]["endCursor"]
    out["repos"] = repos
    os.makedirs(os.path.dirname(CACHE), mode=0o700, exist_ok=True)
    with open(os.open(CACHE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
        json.dump(out, f)
    return out


try:
    if "--cache" in sys.argv:
        print(open(CACHE).read() if os.path.exists(CACHE) else "null")
    else:
        print(json.dumps(fetch()))
except Exception as e:
    print(json.dumps({"error": str(e)[:200]}))
