"""Saves the Blue Sky settings: merges them into template.config.json and copies the result into
every mod's config.js, as the installer does. Usage: apply.py <app home> <JSON with the changes>."""
import json, os, re, shutil, sys
from pathlib import Path

PROVIDERS = {"github", "gitlab", "bitbucket", "none"}
TOOLS = {"claude", "codex", "agy"}
# What an Antigravity account (a separate HOME) borrows from the real home, so git, ssh and the shell keep working.
SHARED = [".ssh", ".gitconfig", ".config", ".npmrc"]


def check(cfg):
    if cfg.get("provider", "github") not in PROVIDERS:
        raise ValueError("provedor desconhecido")
    model = cfg.get("worklog", {}).get("model", "auto")
    if not re.fullmatch(r"auto|off|(claude|agy):[A-Za-z0-9._-]+", model):
        raise ValueError("modelo desconhecido")
    accounts = cfg.get("accounts")
    if accounts is None:
        return
    if not accounts:
        raise ValueError("at least one account is needed")
    ids = [a.get("id") for a in accounts]
    if len(set(ids)) != len(ids) or not all(ids):
        raise ValueError("duplicate accounts or accounts without an id")
    for a in accounts:
        if not str(a.get("name", "")).strip():
            raise ValueError("toda conta precisa de um nome")
        if a.get("dir") is not None and not re.fullmatch(r"[^/\\]+", a["dir"]):
            raise ValueError("the account folder is just a name, inside the home folder")
        if a.get("tool", "claude") not in TOOLS:
            raise ValueError("unknown tool for an account")
        if a.get("tool", "claude") != "claude" and a.get("dir") is None:
            raise ValueError("an extra account needs its own folder")


def write(path, text):
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def prepare(cfg):
    """Creates each extra account's folder. For Antigravity it is a stand-in home, with links to what git and ssh need."""
    home = Path.home()
    for a in cfg.get("accounts") or []:
        tool = a.get("tool", "claude")
        if tool == "claude" or not a.get("dir"):
            continue
        folder = home / a["dir"]
        folder.mkdir(exist_ok=True)
        if tool == "agy":
            for name in SHARED:
                link, real = folder / name, home / name
                if real.exists() and not link.exists() and not link.is_symlink():
                    link.symlink_to(real)


def main(app, changes):
    app = Path(app)
    source = app / "template.config.json"
    # A broken file stops here: nothing is overwritten.
    cfg = json.loads(source.read_text(encoding="utf-8")) if source.exists() else {}
    cfg.update(json.loads(changes))  # keys the screen does not know stay as they are
    check(cfg)
    prepare(cfg)
    text = json.dumps(cfg, ensure_ascii=False, indent=2) + "\n"
    if source.exists():
        shutil.copyfile(source, source.with_name(source.name + ".bak"))
    write(source, text)
    for target in app.glob("mods/*/config.js"):
        out = "export default " + text.rstrip("\n") + ";\n"
        if target.read_text(encoding="utf-8") != out:
            write(target, out)


if __name__ == "__main__":
    try:
        main(sys.argv[1], sys.argv[2])
    except (ValueError, OSError) as e:
        sys.exit(str(e))
