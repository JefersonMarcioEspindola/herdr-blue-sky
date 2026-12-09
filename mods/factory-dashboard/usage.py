# Quanto cada projeto e cada modelo gastou de tokens, por dia, lendo as conversas do Claude Code
# (<conta>/projects/**/*.jsonl). Só soma números: o texto das conversas não é guardado nem impresso.
# Uso: usage.py <arquivo de cache> <pasta da conta> [<pasta da conta> ...]   (vazio = ~/.claude)
# Imprime { at, days: { "AAAA-MM-DD": { projeto: { modelo: tokens } } } } dos últimos 95 dias.
# O resumo de cada arquivo fica no cache e só é refeito quando o arquivo muda.
import json, os, sys, time
from datetime import datetime, timedelta

KEEP = 95
cache_path, dirs = sys.argv[1], sys.argv[2:] or [""]
try:
    with open(cache_path) as f:
        cache = json.load(f)
except (OSError, ValueError):
    cache = {}
since = time.time() - KEEP * 86400
cutoff = (datetime.now() - timedelta(days=KEEP)).strftime("%Y-%m-%d")


def summarize(path):
    seen = {}  # a resposta aparece várias vezes enquanto chega: vale a última de cada message.id
    with open(path, "rb") as f:
        for raw in f:
            if b'"output_tokens"' not in raw:
                continue
            try:
                o = json.loads(raw)
            except ValueError:
                continue
            m = o.get("message")
            u = m.get("usage") if isinstance(m, dict) else None
            ts = o.get("timestamp")
            if not isinstance(u, dict) or not ts:
                continue
            model = m.get("model") or "?"
            if model.startswith("<"):
                continue
            n = sum(int(u.get(k) or 0) for k in ("input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
            try:
                day = datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone().strftime("%Y-%m-%d")
            except ValueError:
                continue
            project = os.path.basename((o.get("cwd") or "").rstrip("/")) or "?"
            seen[m.get("id") or o.get("uuid") or id(o)] = (day, project, model, n)
    out = {}
    for day, project, model, n in seen.values():
        k = f"{day}|{project}|{model}"
        out[k] = out.get(k, 0) + n
    return out


keep, changed = {}, 0
for d in dirs:
    root = os.path.join(os.path.expanduser("~"), d if d else ".claude", "projects")
    for base, _dirs, files in os.walk(root):
        for name in files:
            if not name.endswith(".jsonl"):
                continue
            path = os.path.join(base, name)
            try:
                st = os.stat(path)
            except OSError:
                continue
            if st.st_mtime < since:
                continue
            old = cache.get(path)
            if old and old[0] == st.st_size and old[1] == int(st.st_mtime):
                keep[path] = old
                continue
            try:
                keep[path] = [st.st_size, int(st.st_mtime), summarize(path)]
            except OSError:
                continue
            changed += 1
# O Claude apaga as conversas com mais de 30 dias: o resumo delas fica, para a comparação com o período anterior.
for path, old in cache.items():
    if path not in keep and not os.path.exists(path) and old[1] >= since:
        keep[path] = old
if changed or len(keep) != len(cache):
    tmp = f"{cache_path}.{os.getpid()}"
    os.makedirs(os.path.dirname(cache_path), exist_ok=True)
    with open(tmp, "w") as f:
        json.dump(keep, f)
    os.replace(tmp, cache_path)

days = {}
for _size, _mtime, summary in keep.values():
    for k, n in summary.items():
        day, project, model = k.split("|", 2)
        if day >= cutoff:
            slot = days.setdefault(day, {}).setdefault(project, {})
            slot[model] = slot.get(model, 0) + n
print(json.dumps({"at": int(time.time() * 1000), "days": days}))
