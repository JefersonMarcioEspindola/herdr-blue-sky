<h1 align="center">Herdr Blue Sky</h1>

<p align="center"><b>Your coding agents, with a control panel.</b><br>
A ready-made pack for <a href="https://herdr.dev">Herdr</a>: a home screen, a usage dashboard, session history, diff review, a commit graph, a backlog and a daily worklog of what your agents did.</p>

<p align="center">
  <a href="https://github.com/JefersonMarcioEspindola/herdr-blue-sky/releases/latest"><img src="https://img.shields.io/github/v/release/JefersonMarcioEspindola/herdr-blue-sky?label=version&color=266ff7" alt="Version"></a>
  <img src="https://img.shields.io/badge/license-MIT%20%2B%20Apache--2.0-266ff7" alt="License">
  <img src="https://img.shields.io/badge/tested%20on-macOS-266ff7" alt="Tested on macOS">
  <img src="https://img.shields.io/badge/language-English%20%7C%20Portugu%C3%AAs-266ff7" alt="English and Portuguese">
</p>

<p align="center"><a href="README.pt-BR.md">Português</a> · <b>English</b></p>

<p align="center"><img src="docs/preview-2-0.png" alt="Blue Sky: Dashboard, History, Changes, Branch, Backlog and Worklog, in dark and light themes"></p>

## Why

When you run several agents at once you lose the thread: what each one changed, how much of the limit is left, which conversation was which. Blue Sky puts those answers inside the Herdr window.

| You want to know | Look at |
| --- | --- |
| What the agent changed in the code | **Changes** |
| How the branch and its pull request are doing | **Branch** |
| What is queued and in progress | **Backlog** |
| What got done today | **Worklog** |
| How much of each account's limit is left | **Dashboard** |
| Where that conversation stopped | **History** |

## Install

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-blue-sky
cd herdr-blue-sky
./install.sh --perfil completo
```

Restart Herdr and pick the `blue-sky` layout. The welcome assistant opens by itself.

No `git`? Use **Code → Download ZIP**. Windows and other options: [INSTALAR](docs/INSTALAR.md) (Portuguese).

| | `essencial` | `completo` |
| --- | --- | --- |
| Panels, Changes, setup assistant, notifications | yes | yes |
| Home, Dashboard, History, Backlog, Worklog, Settings | no | yes |
| Ready-made layout | `main` | `blue-sky` |
| Needs | `git` | Python 3, and `gh`, `glab` or a Bitbucket app password |

## First run

![Welcome to Blue Sky](docs/setup.png)

Under a minute, and every step can be skipped:

1. **Your machine**: checks Git, Python, the `gh` login and an installed agent, and gives the command for whatever is missing.
2. **Projects**: where they live, and where your issues and pull requests are.
3. **Accounts**: finds your Claude Code accounts so you can name them.
4. **What to turn on**: every tool with a screenshot and an on/off switch.

Nothing is written until **Finish**. To redo it: Home → **Settings** → **Setup assistant**. The `essencial` profile only has the first two steps.

## Tour

### Home

Describe the task, pick the agent, account, folder and Space. **Enter** sends, **Shift+Enter** adds a line, and the box grows with the text. The tab takes the title the agent gives the conversation.

### Dashboard

The 5-hour and weekly limit of each Claude Code account, **with a forecast of whether it will last until it resets**; where the tokens went (by project, model and day); and what you did on your provider: days worked and pull requests.

![Dashboard](docs/dashboard-2-0.png)

### History

Claude Code conversations from all your accounts. One click resumes one.

![History](docs/historico-2-0.png)

### Sidebar tools

| Changes | Branch | Backlog | Worklog |
| :---: | :---: | :---: | :---: |
| ![Changes](docs/changes.png) | ![Branch](docs/branch.png) | ![Backlog](docs/backlog.png) | ![Worklog](docs/worklog.png) |

- **Changes:** files by folder, diff with line wrap, filter, a "seen" mark and copy path.
- **Branch:** the commit graph and the pull request card.
- **Backlog:** issues and pull requests in progress, in review, queued and delivered.
- **Worklog:** what the agents did each day, with a summary generated when you ask for it.

### Light and dark

Blue Sky ships as a pair, **Blue Sky** (dark) and **Blue Sky Light**. The layout follows your system appearance; to pin one, use Herdr's theme picker or set `"appearance"` in `settings.json`. The Home sky changes with the theme.

![Blue Sky in the light theme](docs/home-claro-2-0.png)

### Several accounts, several tools

Beyond Claude Code, Settings → Accounts can add **Codex** and **Antigravity** accounts, each with its own login folder, so you can run more than one of each at once. They show up on Home and in the new-agent menu. *Experimental: written from the docs, not yet tested with real logins.* History and the Dashboard limits still cover Claude accounts only.

### English and Portuguese

The whole panel is in English, with Portuguese one switch away: Settings → Appearance → **Language**, or the corner of the welcome screen. It applies instantly, including the language of the day summary.

## Settings

On Home, the **Settings** button at the top right. No file editing and no reinstall.

![Settings](docs/configuracoes.png)

| Section | What you can do |
| --- | --- |
| **Checks** | See whether Git, Python, GitHub CLI and Claude Code are ready, and copy the command for what is missing |
| **General** | Provider (GitHub, GitLab, Bitbucket or none), projects folder and the "in progress" label |
| **Claude accounts** | Name your accounts and add the `~/.claude-*` folders it finds |
| **Day summary** | Automatic (the lightest model you have), any Claude Code or Antigravity model, or off |
| **What to show** | Switch Dashboard, History, Changes, Branch, Backlog and Worklog on and off |
| **Appearance** | Language, and hiding real names to record your screen |

**What to show**, **Language** and **Hide names** apply immediately; the rest applies when you press **Save**. It all lives in `template.config.json`, which you can also edit by hand ([PERSONALIZAR](docs/PERSONALIZAR.md), Portuguese).

## Privacy

- Blue Sky has no server of its own and collects no data.
- The Dashboard, Backlog and Branch query your provider with the login you already have.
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

## Versions

The version number is on the Settings screen. What changed in each one is in the [CHANGELOG](CHANGELOG.md) (Portuguese). To update: `git pull` and run the installer again; what existed goes to `backups/` and your configuration stays.

## Guides

[Install](docs/INSTALAR.md) · [Customize](docs/PERSONALIZAR.md) · [Providers](docs/PROVEDORES.md) · [Mods](docs/MODS.md) · [Dashboard](docs/DASHBOARD.md) · [Make your own](docs/FORK.md) · [Contribute](CONTRIBUTING.md) · [Agent queue guide](esteira-guia.md). The guides are in Portuguese for now.

## License and credits

Own code under [MIT](LICENSE). Part of the mods derives from Herdr's own mods and from [munza/herdr-mods](https://github.com/munza/herdr-mods), under [Apache-2.0](LICENSE-Apache-2.0): see [NOTICE](NOTICE). The icons in `icons/` carry their licenses in their own folder. The week forecast and the per-project usage view in the Dashboard are inspired by Agent Usage from [herdr-powertools](https://github.com/stefanoginella/herdr-powertools) (Stefano Ginella, Apache-2.0); the code is original, written from scratch.

An independent project, with no official link to Herdr, Anthropic or Google.
