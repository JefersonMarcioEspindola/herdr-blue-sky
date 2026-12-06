# Lista as conversas do Claude Code das contas desta máquina, como JSON, da mais nova para a mais
# antiga. Só lê: título, pasta, branch e data de cada uma, e se ainda está aberta num terminal.
# O que já foi lido fica em ~/.cache/herdr-factory/history.json até o arquivo mudar.
import glob, json, os, re, subprocess

HOME = os.path.expanduser("~")
def _accounts():
    # As contas vêm de template.config.json (pasta do app); sem ele, só a conta padrão.
    home = os.environ.get("HERDR_APP_HOME") or os.path.expanduser("~/.config/herdr-app")
    try:
        with open(os.path.join(home, "template.config.json")) as f:
            lst = json.load(f).get("accounts") or []
    except (OSError, ValueError):
        lst = []
    out = {(a.get("dir") or ".claude"): a["id"] for a in lst if isinstance(a, dict) and a.get("id")}
    return out or {".claude": "default"}


DIRS = _accounts()
CACHE = f"{HOME}/.cache/herdr-factory/history.json"
CHUNK = 384 * 1024


def lines(path, size):
    with open(path, "rb") as f:
        if size <= 2 * CHUNK:
            return f.read().split(b"\n")
        head = f.read(CHUNK).split(b"\n")[:-1]
        f.seek(size - CHUNK)
        return head + f.read().split(b"\n")[1:]


def prompt_text(o):
    c = (o.get("message") or {}).get("content")
    if isinstance(c, list):
        c = " ".join(p.get("text", "") for p in c if isinstance(p, dict) and p.get("type") == "text")
    if not isinstance(c, str):
        return None
    c = c.strip()
    if not c or c.startswith(("<", "Caveat:", "[Request", "This session is being continued")):
        return None
    return " ".join(c.split())


def read(path, size):
    cwd = branch = custom = ai = first = entry = None
    for raw in lines(path, size):
        try:
            o = json.loads(raw)
        except ValueError:
            continue
        if not isinstance(o, dict):
            continue
        kind = o.get("type")
        if kind == "custom-title":
            custom = o.get("customTitle") or custom
        elif kind == "ai-title":
            ai = o.get("aiTitle") or ai
        elif kind in ("user", "assistant"):
            entry = entry or o.get("entrypoint")
            cwd = cwd or o.get("cwd")
            branch = o.get("gitBranch") or branch
            if kind == "user" and not first and not o.get("isMeta") and not o.get("isSidechain"):
                first = prompt_text(o)
    # Execuções sem pessoa (SDK, `claude -p`) não são conversas para retomar.
    if (entry or "").startswith("sdk") or not cwd or not (custom or ai or first):
        return None
    return {"title": (custom or ai or first)[:110], "cwd": cwd, "branch": branch if branch != "HEAD" else None}


def open_sessions():
    found = {}
    for d in DIRS:
        for f in glob.glob(f"{HOME}/{d}/sessions/*.json"):
            try:
                o = json.load(open(f))
                pid, sid = int(o["pid"]), o["sessionId"]
                os.kill(pid, 0)
            except (OSError, ValueError, KeyError, TypeError):
                continue
            env = subprocess.run(["ps", "eww", "-p", str(pid), "-o", "command="], capture_output=True, text=True, errors="ignore").stdout
            term = re.findall(r"(?:^|\s)HC_TERMINAL_ID=(\S+)", env)
            found[sid] = term[-1] if term else ""
    return found


def main():
    try:
        cache = json.load(open(CACHE))
    except (OSError, ValueError):
        cache = {}
    kept, out = {}, []
    for d, account in DIRS.items():
        for path in glob.glob(f"{HOME}/{d}/projects/*/*.jsonl"):
            try:
                st = os.stat(path)
                key = [st.st_mtime, st.st_size]
                hit = cache.get(path)
                info = hit["info"] if hit and hit["key"] == key else read(path, st.st_size)
            except OSError:
                continue
            kept[path] = {"key": key, "info": info}
            if info:
                out.append({**info, "id": os.path.basename(path)[:-6], "account": account, "at": int(st.st_mtime * 1000)})
    os.makedirs(os.path.dirname(CACHE), mode=0o700, exist_ok=True)
    with open(os.open(CACHE + ".tmp", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
        json.dump(kept, f)
    os.replace(CACHE + ".tmp", CACHE)
    running = open_sessions()
    out.sort(key=lambda s: -s["at"])
    for s in out:
        s["open"] = s["id"] in running
        s["terminal"] = running.get(s["id"]) or None
        s["gone"] = not os.path.isdir(s["cwd"])
    # Sem a pasta não dá para retomar.
    print(json.dumps([s for s in out if not s["gone"]][:300], ensure_ascii=False))


main()
