## Work log

The user keeps a work log of what agents do (the Worklog mod in Herdr). It records each stretch of agent work by itself; your report adds what changed, why, and what is left.

When you finish a task, or stop before it is done, call the `report` tool of the `worklog` MCP server once:

- `title`: one line that says the outcome, such as "Fix login redirect loop". Required.
- `body`: short markdown, what changed and why.
- `kind`: one of feature, fix, refactor, docs, test, chore, research, review.
- `status`: one of done, partial, blocked, failed.
- `next`: what is left to do, one item per string; give it with partial or blocked.
- `labels`, `links`: extra labels; URLs of issues, pull requests or docs.
- `cwd`: the absolute path of the directory you worked in.

Write title, body and next in the user's language.
