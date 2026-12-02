# `accounts`: as pastas de configuração do Claude Code na home (~/.claude e ~/.claude-*).
# `usage <pasta>`: os limites daquela conta, perguntados ao próprio `claude` pelo pedido de
# controle `get_usage` (sem prompt, sem turno, sem hooks). Abordagem vista em
# jmalicki/herdr-mod-ai-usage (MIT).
import json, os, select, shutil, subprocess, sys, time

HOME = os.path.expanduser("~")


def accounts():
    found = [{"dir": "", "name": "Padrão"}]
    for name in sorted(os.listdir(HOME)):
        if name.startswith(".claude-") and os.path.isdir(os.path.join(HOME, name, "projects")):
            found.append({"dir": name, "name": name[len(".claude-"):]})
    return found


def usage(folder):
    env = dict(os.environ)
    if folder:
        env["CLAUDE_CONFIG_DIR"] = os.path.join(HOME, folder)
    else:
        env.pop("CLAUDE_CONFIG_DIR", None)
    exe = shutil.which("claude")
    if not exe:
        return {"error": "claude not found"}
    args = [exe, "-p", "--safe-mode", "--no-session-persistence", "--input-format", "stream-json",
            "--output-format", "stream-json", "--verbose"]
    p = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, env=env)
    try:
        request = {"type": "control_request", "request_id": "dashboard", "request": {"subtype": "get_usage", "skip_behaviors": True}}
        p.stdin.write(json.dumps(request) + "\n")
        p.stdin.flush()
        end = time.time() + 15
        while time.time() < end:
            if select.select([p.stdout], [], [], 0.3)[0]:
                line = p.stdout.readline()
                if not line:
                    break
                if '"control_response"' in line:
                    r = json.loads(line)["response"]["response"]
                    limits = r.get("rate_limits") or {}
                    window = lambda w: {"pct": w.get("utilization_precise", w.get("utilization")), "resets": w.get("resets_at")} if w else None
                    return {"plan": r.get("subscription_type"), "five_hour": window(limits.get("five_hour")), "seven_day": window(limits.get("seven_day"))}
        return {"error": "no reply"}
    finally:
        p.kill()


print(json.dumps(accounts() if sys.argv[1] == "accounts" else usage(sys.argv[2] if len(sys.argv) > 2 else "")))
