<p align="center"><img src="docs/capa.png" alt="Herdr Blue Sky" width="100%"></p>

<h1 align="center">Herdr Blue Sky</h1>

<p align="center"><b>Your coding agents, with a control panel.</b><br>
A ready-made look and set of tools for <a href="https://herdr.dev">Herdr</a>: a clean sidebar, a usage Overview, session History, diff review, a commit graph, a backlog, a daily worklog, and a button to switch the model of the agent in front of you.</p>

<p align="center">
  <a href="https://github.com/JefersonMarcioEspindola/herdr-blue-sky/releases/latest"><img src="https://img.shields.io/github/v/release/JefersonMarcioEspindola/herdr-blue-sky?label=version&color=266ff7" alt="Version"></a>
  <img src="https://img.shields.io/badge/license-MIT%20%2B%20Apache--2.0-266ff7" alt="License">
  <img src="https://img.shields.io/badge/tested%20on-macOS-266ff7" alt="Tested on macOS">
  <img src="https://img.shields.io/badge/language-English%20%7C%20Portugu%C3%AAs-266ff7" alt="English and Portuguese">
</p>

<p align="center"><a href="README.pt-BR.md">Português</a> · <b>English</b></p>

---

## In one minute

**Herdr** runs your terminals and AI agents (Claude Code, Antigravity, Codex) side by side. **Blue Sky** is a pack you drop on top of it. It does not replace Herdr: it gives it a calmer look and adds the screens you end up wishing for when three agents are working at once.

![Blue Sky: Overview, History, Changes, Branch, Backlog and Worklog, in dark and light themes](docs/preview-2-0.png)

- **See what each agent changed** (Changes), how the branch is doing (Branch), what is queued (Backlog) and what got done today (Worklog).
- **Know how much of your limit is left**, and whether it will last until it resets (Overview).
- **Resume any past conversation** in one click (History).
- **Switch the model, the effort and watch the usage** of the agent you are looking at, from one round button (Model button).
- **Record your screen safely**: one switch replaces every real name with a made-up one (Hide names).
- Dark and light themes, English and Portuguese, no server, no tracking.

## Contents

1. [Install](#install) · 2. [First run](#first-run) · 3. [The tour](#the-tour) · 4. [Settings](#settings) · 5. [Small details](#small-details) · 6. [Privacy](#privacy) · 7. [Compatibility](#compatibility) · 8. [Layouts](#included-layouts) · 9. [Updating](#versions-and-updating) · 10. [Guides](#guides) · 11. [License](#license-and-credits)

## Install

You need [Herdr](https://herdr.dev) installed and opened at least once.

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-blue-sky
cd herdr-blue-sky
./install.sh --perfil completo
```

Then **restart Herdr** and pick the `blue-sky` layout. The welcome assistant opens by itself.

> No `git`? Use **Code → Download ZIP** on this page, unzip it, and run the same `install.sh`.
> Windows and other options: [INSTALAR](docs/INSTALAR.md) (Portuguese).

Two profiles, so you can start small:

| | `essencial` | `completo` |
| --- | --- | --- |
| Side panels, Changes, setup assistant, notifications | yes | yes |
| New session, Overview, History, Backlog, Worklog, Settings, Model button | no | yes |
| Ready-made layout | `main` | `blue-sky` |
| Needs | `git` | Python 3, and `gh`, `glab` or a Bitbucket app password |

Nothing you already have is lost: the installer moves what existed into `backups/` first.

## First run

A short assistant opens the first time. It takes under a minute and **every step can be skipped**.

![Welcome to Blue Sky](docs/setup-2-0.png)

| Step | What it does |
| --- | --- |
| **1. Your machine** | Checks Git, Python, the GitHub login and an installed agent, and shows the exact command for anything missing. |
| **2. Projects** | Asks where your projects live (it counts the Git projects in each folder) and where your issues and pull requests are: GitHub, GitLab, Bitbucket or none. |
| **3. Accounts** | Finds your Claude Code accounts so you can switch them on and give each a name. |
| **4. What to turn on** | Every tool with a preview picture and an on/off switch, plus the day summary (automatic or off). |

<table>
<tr>
<td width="50%"><img src="docs/setup-maquina-2-0.png" alt="Step 1: your machine"></td>
<td width="50%"><img src="docs/setup-projetos-2-0.png" alt="Step 2: projects"></td>
</tr>
<tr>
<td width="50%"><img src="docs/setup-contas-2-0.png" alt="Step 3: accounts"></td>
<td width="50%"><img src="docs/setup-ligar-2-0.png" alt="Step 4: what to turn on"></td>
</tr>
</table>

Nothing is written until you press **Finish**. To run it again: sidebar → **Blue Sky** → **Setup assistant → Open**. The `essencial` profile only has the first two steps.

## The tour

### The sidebar

The left side is kept deliberately simple, from top to bottom:

| Item | What it is |
| --- | --- |
| **New session** | The home screen: describe a task, pick an agent, an account, a folder and a Space, and start. |
| **Overview** | Your limits, usage and activity in one page. |
| **Agents** | Every agent and what it is doing right now (`2 working`, or a blue dot with the count). |
| **History** | Past conversations, to resume. |
| **Spaces** | Your projects, as a list. Each one has a folder icon, its branch and how many commits it is behind the remote (`↓4`). |
| **Blue Sky** and **Settings** | Blue Sky's own settings, and Herdr's. |

The whole sidebar can be hidden. A small button then appears in the top corner to bring it back.

Under each Space are its sessions, with a **colored dot for the AI** in it, so you know at a glance who is who:

| Dot | AI |
| --- | --- |
| 🟠 orange | Claude Code |
| 🔵 blue | Antigravity (Gemini) |
| 🟢 green | Codex |

To the right of each session you see how long ago it changed, and its state: a spinning ring while it works, a hollow dot when it is idle. **Hover a session to read its full title** when the name was cut short.

### The top bar

A floating bar with three groups, no boxes around the terminal:

1. **The Model button** (the round one on the left, with the logo of the agent in this tab). See below.
2. **The tabs**, in their own capsule. Click to switch, double-click to rename, drag to reorder, right-click for more. A ring shows an agent working; a dot shows it needs you or finished.
3. **The tools**: **+** for a new tab or agent, and one button for each side panel (Editor, Files, Changes, Branch, Backlog, Worklog). Hover any of them for its name.

### The Model button

The round button on the left of the tab bar shows the logo of the agent in the active tab (Claude Code or Antigravity). Click it and a small panel opens right under it:

![The Model button and its panel](docs/modelo-2-0.png)

- **Model:** switch between Opus, Sonnet and Haiku with one click (Claude Code). It types the `/model` command for you, and only when the agent is idle, so it never interrupts a reply.
- **Effort:** a bar from `low` to `max`. Click a step to set it.
- **Plan limits:** how much of the 5-hour window and of the week you have used, and when each resets.
- **Session usage:** how full the context is, the model in use, replies, and input, output and cache tokens.
- With **Antigravity** it shows the current model, effort, context and the limits of that model's group; to change them you still type `/model` inside it.

### New session

The home screen, with the blue sky behind the whole window. Describe the task, pick the agent, the account, the folder and the Space. **Enter** sends, **Shift+Enter** adds a line, and the box grows with the text. The tab takes the title the agent gives the conversation.

### Overview

Everything about your limits in one calm page. Nothing on it is clickable: it is for reading.

![Overview](docs/dashboard-2-0.png)

- **Account usage:** one card per Claude Code account with the **5-hour** and **weekly** limits, when each resets, and a **forecast**: at the current pace, will it last until the reset? A thin line on the week bar marks an even pace.
- **Antigravity card:** conversations in the last 7 days and saved ones. Antigravity shows no subscription limit, so this is what it keeps on your computer.
- **Where the usage went:** tokens by project, by model and by day, for 7, 30 or 90 days.
- **Recently pushed:** your latest pushes on the provider you chose, and the days you worked.

### History

Claude Code conversations from all your accounts, grouped by project. One click resumes one.

![History](docs/historico-2-0.png)

### The side panels

Open them from the top bar. Each one reads your repository live, and none of them writes anything except Changes (when you press **Commit**).

<table>
<tr>
<td align="center"><b>Changes</b></td>
<td align="center"><b>Branch</b></td>
<td align="center"><b>Backlog</b></td>
<td align="center"><b>Worklog</b></td>
</tr>
<tr>
<td valign="top"><img src="docs/changes-2-0.png" alt="Changes"></td>
<td valign="top"><img src="docs/branch-2-0.png" alt="Branch"></td>
<td valign="top"><img src="docs/backlog-2-0.png" alt="Backlog"></td>
<td valign="top"><img src="docs/worklog-2-0.png" alt="Worklog"></td>
</tr>
</table>

- **Changes:** the files you changed, grouped by folder, with the diff, line wrap, a filter, a "seen" mark and copy path. The tabs **Now**, **Branch** and **Last commit** change what is compared. Write a message and press **Commit**.
- **Branch:** the commit graph of the branch, one color per line of work, and the card of its pull request (or a note that there is none).
- **Backlog:** your issues and pull requests in four counters: **now** (labelled `em-andamento`, with what the agent in that Space is doing), **review**, **queue** and **shipped**. The arrow opens the item on the provider.
- **Worklog:** a timeline of what the agents did each day, with a week strip, filters by project and time, totals for the day (entries, projects, active time) and a **Summarize** button that writes a short summary of the day when you ask for it.

### Light and dark

Blue Sky ships as a pair: **Blue Sky** (dark) and **Blue Sky Light**. It follows your system appearance; to pin one, use **Blue Sky → Appearance** or Herdr's theme picker. The New session sky changes with the theme.

![Blue Sky in the light theme](docs/home-claro-2-0.png)

### Several accounts, several tools

Beyond Claude Code, **Blue Sky → Accounts** can add **Codex** and **Antigravity** accounts, each with its own login folder, so you can run more than one of each at once. They show up in New session and in the **+** menu, which lists only the agents you actually have installed, one line per account. *Experimental: written from the docs, not yet tested with real logins.* History and the Overview limits still cover Claude accounts only.

### English and Portuguese

The whole panel is in English, with Portuguese one switch away: **Blue Sky → Appearance → Language**, or the corner of the welcome screen. It applies instantly, including the language of the day summary.

## Settings

Click **Blue Sky** at the bottom of the sidebar. A popup opens with the sections on the left. No file editing, no reinstall.

![Settings: General](docs/config-geral-2-0.png)

| Section | What you can do |
| --- | --- |
| **General** | Re-open the setup assistant, see the **checks** (Git, Python, GitHub CLI, Claude Code: ready or not, and the command for what is missing), pick the **provider**, the **projects folder** and the **"in progress" label** the Backlog uses. |
| **Accounts** | Name your Claude Code accounts, add the `~/.claude-*` folders it finds, add Codex or Antigravity accounts, and write a note shown on the Overview. |
| **Worklog** | Choose the **summary model**: Automatic (the lightest you have), any Claude Code or Antigravity model, or off. |
| **What to show** | Switch Overview, History, Changes, Branch, Backlog and Worklog on and off. Takes effect right away. |
| **Appearance** | Light, dark or system; the dark and light theme in use; **Language**; and **Hide names**. |
| **About** | The version, a link to report a bug, and the changelog. |

<table>
<tr>
<td width="50%"><img src="docs/config-mostrar-2-0.png" alt="What to show"></td>
<td width="50%"><img src="docs/config-resumo-2-0.png" alt="Worklog: summary model"></td>
</tr>
<tr>
<td width="50%"><img src="docs/config-aparencia-2-0.png" alt="Appearance"></td>
<td width="50%"><img src="docs/config-sobre-2-0.png" alt="About"></td>
</tr>
</table>

Everything lives in `template.config.json`, which you can also edit by hand ([PERSONALIZAR](docs/PERSONALIZAR.md), Portuguese).

### Hide names, to record your screen

**Appearance → Hide names** (or the command palette: *Hide Names / Show Names*) swaps every real name on screen for a made-up one: Spaces, sessions, branches, tabs, issue titles and account names. The Overview and the panels stop showing issue text and the last conversation title. Use it before you record a video or take a screenshot; every picture in this README was taken with it on.

## Small details

The things you only notice after a week:

- **Hover** a session title to read it in full; hover a top-bar button to see its name.
- The tab and the Spaces list **take the title the agent gives the conversation**, so you rarely rename anything by hand.
- A sound and a dot tell you when an agent **needs you** or **finished**.
- The **Changes** panel remembers which files you already looked at.
- The **Backlog** is read-only: it never writes to your provider.
- The **day summary** only runs when you press **Summarize**.
- The sidebar, the right panel and the whole layout can be **hidden**; New session, Overview, History and Settings hide the right panel on their own.
- Every screen has a **light** version; the New session sky is redrawn for it.
- Nothing is written to your repositories by Blue Sky itself, apart from the commit you ask for in Changes.

## Privacy

- Blue Sky has no server of its own and collects no data.
- The Overview, Backlog and Branch query your provider with the login you already have.
- "Where the usage went" reads your Claude Code conversations only to add up tokens. Their text is never stored or sent anywhere.
- The **day summary** only runs when you click it, and sends that day's records to the model you chose (Anthropic or Google).
- Every image in this repository uses demo data.

## Compatibility

| Environment | Status |
| --- | --- |
| macOS with GitHub | Tested |
| GitLab and Bitbucket | Written from the docs, **not yet tested** with a real account ([details](docs/PROVEDORES.md#o-dashboard-em-cada-provedor)) |
| Linux | Should work, not tested |
| Windows | `essencial` profile only. `install.ps1` has not run on a Windows machine yet |
| Summary through Antigravity | Tested on macOS from the command line |

Something broke? [Open an issue](https://github.com/JefersonMarcioEspindola/herdr-blue-sky/issues).

## Included layouts

| Layout | For |
| --- | --- |
| `blue-sky` | Everything on this page |
| `main` | Herdr's default |
| `main-names` | `main` with aliases, for recording your screen |
| `terminals` | Top bar with Spaces and tabs |
| `win98` | A Windows 98 joke |

Switch with `herdr-app do layout.switch --name NAME`.

## Versions and updating

The version number is on **Blue Sky → About**. What changed in each one is in the [CHANGELOG](CHANGELOG.md) (Portuguese). To update: `git pull` and run the installer again. What existed goes to `backups/` and your configuration stays.

## Guides

[Install](docs/INSTALAR.md) · [Customize](docs/PERSONALIZAR.md) · [Providers](docs/PROVEDORES.md) · [Mods](docs/MODS.md) · [Overview internals](docs/DASHBOARD.md) · [Make your own](docs/FORK.md) · [Contribute](CONTRIBUTING.md) · [Agent queue guide](esteira-guia.md). The guides are in Portuguese for now.

## License and credits

Own code under [MIT](LICENSE). Part of the mods derives from Herdr's own mods and from [munza/herdr-mods](https://github.com/munza/herdr-mods), under [Apache-2.0](LICENSE-Apache-2.0): see [NOTICE](NOTICE). The icons in `icons/` carry their licenses in their own folder. The week forecast and the per-project usage view are inspired by Agent Usage from [herdr-powertools](https://github.com/stefanoginella/herdr-powertools) (Stefano Ginella, Apache-2.0); the code is original, written from scratch.

An independent project, with no official link to Herdr, Anthropic or Google.
