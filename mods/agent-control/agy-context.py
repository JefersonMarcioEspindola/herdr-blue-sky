# How full the Antigravity conversation in a terminal is. The agy process keeps ~/.gemini/*/brain/<id> open
# (that is how the conversation of a terminal is found), and ~/.gemini/*/conversations/<id>.db is a SQLite
# file with one row per model call. The latest row records the context size and its limit.
# Prints {"used": 336979, "limit": 512000, "calls": 44}, or {"none": true}. Reads numbers only, never text.
import json, os, re, shutil, sqlite3, subprocess, sys, tempfile

EXTRA = [os.path.expanduser("~/.local/bin"), "/opt/homebrew/bin", "/usr/local/bin"]
PATH = os.pathsep.join(EXTRA + [os.environ.get("PATH", "")])


def run(args):
    exe = shutil.which(args[0], path=PATH)
    if not exe:
        return ""
    try:
        return subprocess.run([exe] + args[1:], capture_output=True, text=True, errors="ignore", timeout=10).stdout
    except (OSError, subprocess.TimeoutExpired):
        return ""


def varint(b, i):
    v = shift = 0
    while True:
        x = b[i]
        i += 1
        v |= (x & 0x7F) << shift
        shift += 7
        if x < 0x80:
            return v, i


def fields(b):
    i, out = 0, []
    while i < len(b):
        k, i = varint(b, i)
        f, w = k >> 3, k & 7
        if w == 0:
            v, i = varint(b, i)
            out.append((f, v))
        elif w == 2:
            n, i = varint(b, i)
            out.append((f, b[i:i + n]))
            i += n
        elif w == 1:
            i += 8
        elif w == 5:
            i += 4
        else:
            raise ValueError("wire type")
    return out


def dig(b, *path):
    for p in path:
        found = [v for f, v in fields(b) if f == p]
        if not found:
            return None
        b = found[0]
        if isinstance(b, int):
            return b
    return b if isinstance(b, int) else None


def limits():
    # `agy usage --json`: weekly and five-hour limits left, per model group, with their reset times.
    try:
        data = json.loads(run(["agy", "usage", "--json"]) or "{}")
    except ValueError:
        return []
    out = []
    for line in str(data.get("response", "")).splitlines():
        parts = line.split("\t")
        m = re.match(r"(\d+)%", parts[2]) if len(parts) >= 3 else None
        if m:
            out.append({"group": parts[0], "kind": "week" if parts[1].startswith("Weekly") else "5h",
                        "left": int(m.group(1)), "reset": parts[3] if len(parts) > 3 else ""})
    return out


def main(term):
    try:
        pid = json.loads(run(["hc", "get", term]))["foreground"]["pid"]
    except (ValueError, KeyError, TypeError):
        return {"none": True}
    cid = next((m.group(1) for n in run(["lsof", "-p", str(pid), "-Fn"]).splitlines() for m in [re.search(r"/brain/([0-9a-f-]{36})", n)] if m), None)
    if not cid:
        return {"none": True}
    src = next((p for p in (os.path.expanduser(f"~/.gemini/{d}/conversations/{cid}.db") for d in ("antigravity-cli", "antigravity-acp")) if os.path.exists(p)), None)
    if not src:
        return {"none": True}
    # The file is being written to: a copy with its journal gives a consistent read.
    with tempfile.TemporaryDirectory() as tmp:
        dst = os.path.join(tmp, "c.db")
        for ext in ("", "-wal", "-shm"):
            if os.path.exists(src + ext):
                shutil.copyfile(src + ext, dst + ext)
        con = sqlite3.connect(f"file:{dst}?mode=ro", uri=True)
        rows = con.execute("select data from gen_metadata order by idx desc limit 40").fetchall()
        calls = con.execute("select count(*) from gen_metadata").fetchone()[0]
        con.close()
    for (data,) in rows:
        try:
            used, limit = dig(data, 1, 9, 10, 1), dig(data, 1, 9, 10, 4)
        except (ValueError, IndexError):
            continue
        if used and limit:
            return {"used": used, "limit": limit, "calls": calls}
    return {"none": True}


if __name__ == "__main__":
    try:
        r = main(sys.argv[1])
        r["limits"] = limits()
        print(json.dumps(r))
    except Exception:
        print(json.dumps({"none": True}))
