# Asks your own `claude` CLI for its usage limits (the `get_usage` control request: no prompt, no
# turn, no hooks or MCP servers) and prints { plan, five_hour, seven_day } as JSON.
# Approach credit: jmalicki/herdr-mod-ai-usage (MIT); no code copied.
import json, os, shutil, subprocess, sys, time, select
# argv[1]: a pasta da conta (CLAUDE_CONFIG_DIR); vazio é a conta padrão.
env = dict(os.environ)
if len(sys.argv) > 1 and sys.argv[1]:
    env["CLAUDE_CONFIG_DIR"] = os.path.expanduser(sys.argv[1])
else:
    env.pop("CLAUDE_CONFIG_DIR", None)
exe = shutil.which("claude")
if not exe: print(json.dumps({"error": "claude not found"})); sys.exit()
p = subprocess.Popen([exe, "-p", "--safe-mode", "--no-session-persistence", "--input-format", "stream-json",
                      "--output-format", "stream-json", "--verbose"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, env=env)
p.stdin.write(json.dumps({"type": "control_request", "request_id": "agent-control", "request": {"subtype": "get_usage", "skip_behaviors": True}}) + "\n"); p.stdin.flush()
end = time.time() + 15; out = None
while time.time() < end and out is None:
    if select.select([p.stdout], [], [], 0.3)[0]:
        line = p.stdout.readline()
        if not line: break
        if '"control_response"' in line: out = json.loads(line)
p.kill()
if not out: print(json.dumps({"error": "no reply"})); sys.exit()
r = out["response"]["response"]; rl = r.get("rate_limits") or {}
pick = lambda w: {"pct": w.get("utilization_precise", w.get("utilization")), "resets": w.get("resets_at")} if w else None
print(json.dumps({"plan": r.get("subscription_type"), "five_hour": pick(rl.get("five_hour")), "seven_day": pick(rl.get("seven_day"))}))
