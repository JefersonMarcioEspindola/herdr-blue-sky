#!/usr/bin/env python3
"""Worklog: a tiny MCP server (stdio, no dependencies) with one tool, `report`.

It only drops a JSON file in ~/.config/herdr-app/worklog/inbox/; the Worklog mod reads it,
joins it to the stretch of work it belongs to and deletes it. Nothing goes over the network.
"""
import json
import os
import random
import sys
import time

HOME = os.environ.get("HERDR_APP_HOME") or os.path.expanduser("~/.config/herdr-app")
INBOX = os.path.join(HOME, "worklog", "inbox")
KINDS = ["feature", "fix", "refactor", "docs", "test", "chore", "research", "review"]
STATUS = ["done", "partial", "blocked", "failed"]
STRINGS = {"type": "array", "items": {"type": "string"}}

TOOL = {
    "name": "report",
    "description": "Record in the user's work log what you did and what is left. Call once when you finish a task or stop before it is done.",
    "inputSchema": {
        "type": "object",
        "properties": {
            "title": {"type": "string", "description": "One line that says the outcome."},
            "body": {"type": "string", "description": "Short markdown: what changed and why."},
            "kind": {"type": "string", "enum": KINDS},
            "status": {"type": "string", "enum": STATUS},
            "next": dict(STRINGS, description="What is left to do, one item per string."),
            "labels": STRINGS,
            "links": STRINGS,
            "cwd": {"type": "string", "description": "Absolute path of the directory you worked in."},
        },
        "required": ["title"],
    },
}


def save(args):
    if not str(args.get("title", "")).strip():
        raise ValueError("title is required")
    message = {k: args[k] for k in TOOL["inputSchema"]["properties"] if k in args}
    message.update(type="report", at=int(time.time() * 1000))
    message.setdefault("cwd", os.getcwd())
    terminal = os.environ.get("HC_TERMINAL_ID")
    if terminal:
        message["terminal"] = terminal
    os.makedirs(INBOX, exist_ok=True)
    name = "%d-%06d" % (message["at"], random.randrange(10 ** 6))
    tmp = os.path.join(INBOX, name + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(message, f, ensure_ascii=False)
    os.replace(tmp, os.path.join(INBOX, name + ".json"))


def handle(method, params):
    if method == "initialize":
        return {
            "protocolVersion": params.get("protocolVersion", "2025-06-18"),
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "worklog", "version": "1.0.0"},
        }
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": [TOOL]}
    if method == "tools/call":
        if params.get("name") != "report":
            raise ValueError("unknown tool")
        try:
            save(params.get("arguments") or {})
        except (ValueError, OSError) as error:
            return {"content": [{"type": "text", "text": str(error)}], "isError": True}
        return {"content": [{"type": "text", "text": "Recorded in the work log."}]}
    raise LookupError(method)


def main():
    for line in sys.stdin:
        try:
            request = json.loads(line)
        except ValueError:
            continue
        if not isinstance(request, dict) or "id" not in request or "method" not in request:
            continue  # notifications and responses need no answer
        reply = {"jsonrpc": "2.0", "id": request["id"]}
        try:
            reply["result"] = handle(request["method"], request.get("params") or {})
        except LookupError:
            reply["error"] = {"code": -32601, "message": "method not found"}
        except ValueError as error:
            reply["error"] = {"code": -32602, "message": str(error)}
        sys.stdout.write(json.dumps(reply) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
