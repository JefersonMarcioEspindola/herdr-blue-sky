# Herdr Blue Sky

A blue window for people who run several coding agents at once, in a dark theme and a light one. On the left: navigation, agents and spaces. In the middle: the conversation, or a **Home** with a dotted blue gradient and a box to start work. On the right: a panel that switches between Files, Changes, Branch, Backlog and Worklog. On first launch a welcome assistant sets up the machine. The whole interface is in English, with Portuguese one switch away.

![Herdr Blue Sky](preview.png)

## What you see

No system title bar (`"titlebar": "none"`, macOS buttons at `[12, 16]`). Two themes, picked by the system appearance: `blue-sky` (dark: `canvas` `#050505`, `chrome` `#0a0a0a`) and `blue-sky-light` (light: `canvas` `#eef2f8`, `chrome` `#f4f6fa`, text `#111827`, same `accent` `#266ff7`). 1px dividers in the `border` color, terminal padding `[14, 12]`.

**Left column, 331px** (`chrome` background), top to bottom:
- Herdr brand, 46px (factory mod `workspace-chrome`); dragging it moves the window.
- Navigation (`factory-sidebar`, `part: "nav"`): New session, Overview, Agents, History.
- Space list (`spaces-sidebar`), taking the rest.
- Footer (`workspace-chrome`, `footer: true`): Blue Sky (a settings popup) and Settings.

**Work area:**
- Floating top bar (`tabs-names`): a capsule with the space's tabs and a capsule with the + button and icon-only panel buttons (Files, Changes, Branch, Backlog, Worklog), each with a tooltip. It is hidden on New session, Overview, History and Blue Sky, where only the left column shows.
- Body with 8px margin and 8px between parts: the main stack (`main-stack`) and, on the right, the 325px `panel` (min 280, max 900).
- Status row, 28px: `hide-names` on the left and, on the right, 104px of `worklog` with `part: "status"`.

**Main stack**, one screen at a time, all with radius 10 and a 1px `border` outline (each mod draws its own):
- `main`: the active tab's terminals (`{ "tab": "active" }`), 30px pane header (`pane-names`), 1px `border`, focus 1px `#d97757`.
- `home`: the dotted sky, drawn by the mod itself (`halftone-blue-soft.png` in dark, `halftone-light.png` in light), cropped "cover" and pinned bottom-right; a large title "What are we working on?", a text box that grows up to 600px and then scrolls, agent/account, folder and space pickers, a round blue send button; a "Settings" button at the top right.
- `history`: conversation history.
- `dashboard`: one card per account with the 5-hour and weekly limits (the week bar has an even-pace marker and, below it, the forecast: "it will last" or when it runs out); a "Where the usage went" section with total tokens, per-day bars and project and model lists (7, 30 or 90 days); then stats, a calendar and pull requests.
- `bluesky`: the settings screen (below).

**Right panel** (`panel-body`, active `worklog`): `files` (factory), `changes` (`changes-plus`), `branch`, `esteira` (Backlog) and `worklog`.

**Type and color:** `accent` `#266ff7`; in dark, text `#f2f2f2`, muted `#a49d9a`, surfaces `#0e0e0e`/`#121212`/`#1a1a1a`. Section labels uppercase, 10.5px, `dim`. Pill buttons (full radius), 28px high.

## How it behaves

**Agent status** (theme colors): `working` `#d8b64a`, a dot that pulses (opacity 0.35 to 1, 1300ms period); `blocked` `#e2695a`; `done` `#8fd18f`; `idle` `#8a8380`. `blocked` and `done` count as "needs you": the Agents item shows "N need attention" in `accent`; with agents working it shows "Agents · N working".

**Clicks and keys:**
- Home, Dashboard, History and the Home "Settings" button switch the main stack (`layout.select`, `stack: "main-stack"`, `child`: `home`, `dashboard`, `history`, `bluesky`, `main`).
- `cmd-shift-o` opens Home and `cmd-shift-j` returns to the terminal (the `layout:blue-sky` section of `keys.json`).
- The tab-bar buttons choose the right panel (`panel-body`).
- On Home, Enter sends and Shift+Enter adds a line. The tab it creates is left unnamed: it follows the title the agent gives the conversation.
- The **Settings** screen (`blue-sky`): Checks (Git, Python, `gh`, Claude Code, with a command to copy), General (provider, projects folder), Claude accounts, Day summary (model choice; the default is the lightest of Claude or Antigravity), What to show (switch Dashboard, History, Changes, Branch, Backlog, Worklog on and off, applied at once) and Appearance (language, hide names). A Save/Discard bar is pinned while there are changes; nothing is written before.
- **Language:** English by default; Portuguese through `shared("bluesky.lang")`, set from Settings → Appearance → Language or the welcome screen. Every mod reads it through its own small `i18n.js` (English strings in the code, a Portuguese table beside them). It applies at once, and also sets the language of the generated day summary.
- **Welcome assistant** (`setup`, floating block): opens by itself 1.5s after start while `shared("setup.done")` is not `true`. A welcome with the gradient, then Your machine, Projects, Accounts and What to turn on (with a picture of each tool). It only writes on Finish. It reopens with `setup.open`, from the palette ("Configure Herdr: setup assistant") or from the Setup assistant button in Settings. Asking again swaps the window rather than stacking.

## Built from

Layout tree (`layouts/blue-sky.json`): `row root` → `column sidebar` (`brand`, `factory-nav`, `column sidebar-lists` with `spaces`, `sidebar-footer`) and `column work` (`tabs`, `row work-body` with `stack main-stack` and `column panel` with `stack panel-body`, `row status-row`). Floating at the bottom edge, end-aligned: `better-alerts` and `setup`. Root: `theme: { light: "blue-sky-light", dark: "blue-sky" }`, `toast: "toast-names"`, `preview: "layouts/blue-sky.svg"`.

**Mods in this pack** (`mods/`, all `place: "none"`): `factory-sidebar`, `factory-home`, `factory-history`, `factory-dashboard`, `factory-agents`, `factory-folders`, `blue-sky`, `setup`, `spaces-sidebar`, `tabs-names`, `pane-names`, `hide-names`, `changes-plus`, `branch`, `esteira`, `worklog`, `agent-control`, `better-alerts`, `toast-names`.

**Herdr factory mods, used and not included:** `files`, `workspace-chrome`.

**Shared state** (`shared`): `bluesky.features` (what was hidden), `bluesky.lang`, `names.hidden`, `setup.done`, `setup.projectsRoot`, `setup.github`, `factory.agent`. **Configuration:** `template.config.json` in the Herdr folder (provider, projects folder, accounts, summary model). Each mod that reads it has a `config.js` copy, and `mods/blue-sky/apply.py` rewrites both.

**`herdr` functions and commands used:** `shared`/`setShared`, `openOverlay`/`closeOverlay`, `nextCommand`, `run` (`layout.select`, `pane.split`, `space.new`, `tab.new`), `pickFolder`, `notify`, `exec`, `readTextFile`, `appHome`, `theme`, `spaces()`, `tabs()`, `agents()`, `panes()`.

**Programs that run (`exec`):** `git`, `gh`, `glab`, `python3`, `hc`, `claude`, `agy`, `curl`, `sh`, `open`, `osascript`, `xdg-mime`, `gdbus`, `test`, `find`, `env`, `ddev`. Network: `curl` against the Bitbucket API (only when the provider is Bitbucket) and whatever `gh`/`glab` do. Reads outside its own folder: the Claude Code account folders `~/.claude*`, the chosen projects folder and the Worklog data. Writes outside its own folder: `template.config.json` and the other mods' `config.js` (only when you press Save or Finish, always with a `.bak`).

**Art:** `mods/factory-home/halftone-blue-soft.png` (dark) and `halftone-light.png` (light), 2400x1400, a dotted blue gradient strong at the bottom-right corner; SVG icons inside each mod and `layouts/blue-sky.svg` for the layout picker. The welcome picture is a 1400x1080 crop of the same gradient, `mods/setup/img/ceu.png`.

## Watch out

- Copy `themes/blue-sky.json` and `themes/blue-sky-light.json` too: the layout points at them, and without the files the colors fall back to the default.
- The factory mods `files` and `workspace-chrome` must exist in Herdr (they have since 0.1.x). Do not overwrite them.
- A mod only imports from its own folder. That is why `provider.js`, `accounts.js`, `alias.js`, `models.js` and `i18n.js` appear repeated in several mods; keep the copies identical (the `i18n.js` tables differ per mod, by design).
- Without a GitHub/GitLab/Bitbucket provider, Backlog and the PR card are hidden; Python 3 is needed for Dashboard, History and Settings.
- Run `herdr-app check` on every mod; `check` does not catch what only appears later (lists, async states), so open all five screens.
- The Home box only grows with `set_auto_grow` and `max_h(600)`; a fixed height stops it growing.
- The layout has no `options`: what is switched on and off lives on the Settings screen.
- Only macOS was tested. Windows, Linux, GitLab and Bitbucket were not.
- The name "Blue Sky" recalls the social network Bluesky; it is only this layout's name.

## Done when

1. `herdr-app check mods/<name>` passes for each of the 19 mods, and `layouts/blue-sky.json` raises no `layout.error`.
2. With `appearance` set to `light` and then `dark`, the layout uses `blue-sky-light` and `blue-sky`, and the Home swaps its image. `layout.switch {name: "blue-sky"}` shows the 331px left column, the 42px tab bar and the 28px status row.
3. `layout.select` with `child` set to `home`, `history`, `dashboard`, `bluesky` and `main` shows each screen of the stack.
4. Typing several paragraphs on Home grows the box up to 600px and then scrolls inside it; Shift+Enter adds a line and Enter sends.
5. With `setup.done` false, the assistant opens by itself; `setup.open` three times in a row leaves one window; Finish writes `setup.done` and closes it.
6. In Settings, switching Branch off makes the Branch button disappear from the tab bar at once.
7. Saving with a changed projects folder updates `template.config.json` (with a `.bak`) and the `config.js` files; a broken `template.config.json` is not overwritten.
8. On the Dashboard, with Claude conversations in `~/.claude/projects`, "Where the usage went" adds up tokens per project and model, and the comparison with the previous period only shows when there is history from the start of it.
9. An agent in `working` shows the pulsing yellow dot, and one in `blocked` or `done` makes Agents show "N need attention".
10. Setting `shared("bluesky.lang")` to `pt` (Settings → Appearance → Language) turns every label into Portuguese at once, and back to `en` restores English.
