# Prints which e-mail a Claude Code account folder is logged in with, as {"email": ...}.
# Reads only oauthAccount.emailAddress from its .claude.json; nothing else is printed or kept.
import json, os, sys
# argv[1]: the account folder (CLAUDE_CONFIG_DIR); empty is the default account.
base = sys.argv[1] if len(sys.argv) > 1 else ""
path = os.path.expanduser(base + "/.claude.json" if base else "~/.claude.json")
try:
    email = (json.load(open(path)).get("oauthAccount") or {}).get("emailAddress")
except Exception:
    email = None
print(json.dumps({"email": email}))
