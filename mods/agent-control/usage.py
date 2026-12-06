# Reads the newest Claude Code session log of a folder and prints its usage as JSON.
import json, os, sys, glob
cwd = sys.argv[1]
base = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else "~/.claude"
d = os.path.expanduser(base + "/projects/" + cwd.replace("/", "-").replace(".", "-"))
files = sorted(glob.glob(d + "/*.jsonl"), key=os.path.getmtime, reverse=True)
if not files:
    print(json.dumps({"none": True})); sys.exit()
tot = {"input": 0, "output": 0, "cache_read": 0, "cache_write": 0}
last = None; model = None; turns = 0; first = None
for line in open(files[0], errors="ignore"):
    try: o = json.loads(line)
    except Exception: continue
    first = first or o.get("timestamp")
    m = o.get("message")
    if not isinstance(m, dict) or not m.get("usage") or o.get("type") != "assistant": continue
    u = m["usage"]; turns += 1
    tot["input"] += u.get("input_tokens", 0); tot["output"] += u.get("output_tokens", 0)
    tot["cache_read"] += u.get("cache_read_input_tokens", 0); tot["cache_write"] += u.get("cache_creation_input_tokens", 0)
    if m.get("model") and not m["model"].startswith("<"): model = m["model"]
    last = u
ctx = (last.get("input_tokens", 0) + last.get("cache_read_input_tokens", 0) + last.get("cache_creation_input_tokens", 0)) if last else 0
print(json.dumps({"model": model, "context": ctx, "turns": turns, "total": tot, "since": first}))
