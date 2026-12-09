# Usage of the Claude Code chat running in one Herdr terminal, as JSON. Read only.
# argv[1]: the terminal's address (t12). The terminal says which process it runs, and Claude Code keeps
# <account>/sessions/<pid>.json with that process's session id: that names the exact chat and account,
# even with several agents in one folder.
import glob, json, os, subprocess, sys

def none():
    print(json.dumps({"none": True})); sys.exit()

HOME = os.path.expanduser("~")
try:
    term = json.loads(subprocess.run(["hc", "get", sys.argv[1], "--json"], capture_output=True, text=True, timeout=8).stdout)
    pid = int(term["foreground"]["pid"])
except Exception:
    none()

account = sid = None
for path in glob.glob(f"{HOME}/.claude*/sessions/{pid}.json"):
    try:
        sid = json.load(open(path))["sessionId"]
        account = os.path.dirname(os.path.dirname(path))
        break
    except Exception:
        pass
if not sid:
    none()

def settings():
    try: return json.load(open(f"{account}/settings.json"))
    except Exception: return {}

# effortless (a Claude Code plugin that picks the effort of every prompt), when this account has it on.
effortless = None
if any(k.startswith("effortless@") and v for k, v in (settings().get("enabledPlugins") or {}).items()):
    effortless = {"auto": None}
    for path in glob.glob(f"{account}/plugins/store/effortless_*.json"):
        try: effortless["auto"] = bool(json.load(open(path)).get("isAuto"))
        except Exception: pass

out = {"account": os.path.basename(account), "effortless": effortless}
files = glob.glob(f"{account}/projects/*/{sid}.jsonl")
if not files:  # a chat with no message yet
    print(json.dumps({**out, "empty": True})); sys.exit()

tot = {"input": 0, "output": 0, "cache_read": 0, "cache_write": 0}
last = model = effort = first = None
turns = 0
for line in open(files[0], errors="ignore"):
    try: o = json.loads(line)
    except Exception: continue
    first = first or o.get("timestamp")
    m = o.get("message")
    if o.get("isSidechain") or o.get("type") != "assistant" or not isinstance(m, dict) or not m.get("usage"):
        continue
    u = m["usage"]; turns += 1
    tot["input"] += u.get("input_tokens", 0); tot["output"] += u.get("output_tokens", 0)
    tot["cache_read"] += u.get("cache_read_input_tokens", 0); tot["cache_write"] += u.get("cache_creation_input_tokens", 0)
    if m.get("model") and not m["model"].startswith("<"):
        model = m["model"]
        effort = o.get("effort")  # what this reply really ran with, whoever picked it
    last = u
ctx = sum(last.get(k, 0) for k in ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")) if last else 0
print(json.dumps({**out, "model": model, "effort": effort, "context": ctx, "turns": turns, "total": tot, "since": first}))
