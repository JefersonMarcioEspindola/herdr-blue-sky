# O Antigravity não põe título no terminal (o Claude Code põe), então a barra lateral e as abas ficavam
# só com "Antigravity". Aqui o título vem do próprio agy: o processo de cada terminal mantém aberta a
# pasta ~/.gemini/*/brain/<id da conversa>, e `agy conversations list` diz o título de cada id.
# Imprime { "t30": "Planejamento De Migração Para Flutter", ... } só dos terminais que já têm título.
# Não lê o conteúdo das conversas, só o id e o título que o agy já mostra.
import json, os, re, shutil, subprocess

EXTRA = [os.path.expanduser("~/.local/bin"), "/opt/homebrew/bin", "/usr/local/bin"]
PATH = os.pathsep.join(EXTRA + [os.environ.get("PATH", "")])


def run(args, timeout=15):
    exe = shutil.which(args[0], path=PATH)
    if not exe:
        return ""
    try:
        return subprocess.run([exe] + args[1:], capture_output=True, text=True, errors="ignore", timeout=timeout).stdout
    except (OSError, subprocess.TimeoutExpired):
        return ""


try:
    listed = json.loads(run(["hc", "ls", "--json"]) or "{}")
    terminals = [x["address"] for x in listed.get("terminals", []) if x.get("agent") == "antigravity"]
except (ValueError, KeyError, TypeError, AttributeError):
    terminals = []
if not terminals:
    print("{}")
    raise SystemExit

titles = {}
row = re.compile(r"^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\s+[\d.]+\s+\S+\s+\d{4}-\d\d-\d\d \d\d:\d\d\s+\S+\s+(.+)$")
for line in run(["agy", "conversations", "list", "--limit", "0"], 20).splitlines():
    m = row.match(line.strip())
    if m:
        titles[m.group(1)] = m.group(2).strip()

out = {}
for t in terminals:
    try:
        pid = json.loads(run(["hc", "get", t]))["foreground"]["pid"]
    except (ValueError, KeyError, TypeError):
        continue
    for name in run(["lsof", "-p", str(pid), "-Fn"]).splitlines():
        m = re.search(r"/brain/([0-9a-f-]{36})", name)
        if m and m.group(1) in titles:
            out[t] = titles[m.group(1)]
            break
print(json.dumps(out, ensure_ascii=False))
