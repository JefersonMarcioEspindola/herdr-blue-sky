# Herdr Dashboard

One screen with how much of each Claude Code account limit is used and what you did on GitHub. The interface is in Brazilian Portuguese.

![Herdr Dashboard](preview.png)

## What you see
A centered column, at most 920px wide, scrolling vertically. Title "Dashboard" (22px) with "Atualizar" at the right.
1. One card per Claude Code account: name, plan, two 5px bars ("5 horas", "Semana") with percentage and reset time. Bars use the accent color, `working` from 70% and `blocked` from 90%. An account with no subscription limits says so.
2. "GitHub" with range chips 7 dias / 30 dias / 1 ano; four number cards: contributions, days worked, current streak, your open pull requests.
3. The contribution calendar, filling the card width, in four strengths of the accent color; days outside the range are faded.
4. Three pull request columns: yours open, waiting for your review, merged in the last 7 days (6 rows each) with checks or review state.
5. The 6 most recently pushed repositories, then all repositories with owner chips and a search field (25 shown, then all).

## How it behaves
Click an account card: new tab running `claude` in that account. Click a pull request or repository: opens in the browser. Hover a calendar day: date and count. GitHub refreshes every 10 minutes and limits every 3 minutes while the window is visible; "Atualizar" does both at once. With the shared `names.hidden` set, account, repository, owner and pull request names are replaced. `cmd-shift-u` opens it in a new tab.

## Built from
One mod, `mods/herdr-dashboard/`: `main.js`, `github.py` (GraphQL through your logged-in `gh`; reaches github.com), `claude.py` (lists `~/.claude` and `~/.claude-*`; asks each `claude` for `get_usage`). `herdr` functions: `exec`, `run("tab.new")`, `theme`, `settings`, `window`, `shared`, `home`, `appHome`.

## Watch out
Needs `python3`, `gh` (logged in) and `claude`. The GitHub answer is cached in `~/.cache/herdr-dashboard/github.json`, which includes private repository names. Only what the active `gh` account can see appears. Contribution days are GitHub's own count. The usage request is an undocumented Claude Code control request and may change. Tried on macOS only.

## Done when
`herdr-app check mods/herdr-dashboard` passes; the calendar total matches your GitHub profile; each `.claude*` account has a card.
