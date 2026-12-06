# Diz em qual conta cada terminal do Herdr está rodando o Claude Code, como JSON {terminal: conta}.
# Lê o ambiente dos processos `claude` do próprio usuário e usa só HC_TERMINAL_ID e
# CLAUDE_CONFIG_DIR; nada mais do ambiente é impresso ou guardado.
import json, os, re, subprocess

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


IDS = _accounts()

out = subprocess.run(["ps", "eww", "-U", str(os.getuid()), "-o", "pid=,command="], capture_output=True, text=True, errors="ignore").stdout
rows = []
for line in out.splitlines():
    parts = line.split()
    if len(parts) < 2:
        continue
    pid, exe = parts[0], parts[1]
    if os.path.basename(exe) != "claude" and "/claude/versions/" not in exe:
        continue
    term = re.findall(r"(?:^|\s)HC_TERMINAL_ID=(\S+)", line)
    if not term:
        continue
    conf = re.findall(r"(?:^|\s)CLAUDE_CONFIG_DIR=(\S+)", line)
    name = os.path.basename(conf[-1].rstrip("/")) if conf else ".claude"
    rows.append((int(pid), term[-1], IDS.get(name, IDS.get(".claude") or next(iter(IDS.values())))))

found = {}
for _pid, term, acc in sorted(rows):
    found.setdefault(term, acc)
print(json.dumps(found))
