// Better Alerts: a system notification when an agent needs you, or finishes while you aren't
// looking at it, saying what it asked or how its reply began. Clicking one opens that agent and
// brings Herdr forward. On Linux it hands the notification to notify-send; on macOS to its own
// HerdrAlerts.app, or osascript until that's built. It draws nothing, so a layout runs it as an
// empty floating block, and it never runs a program from render.
import { View, div } from "gpui-kit";
import { agents, appHome, checking, exec, focused, hc, layout, notify, setBadge, setShared, terminals, window } from "herdr";
import { loadSettings } from "./settings.js";
import { alert, agentName, escapeMarkup } from "./words.js";
import config from "./config.js";

// Preferences a person may change in the installed mod.json under `settings`.
const DEFAULT_SETTINGS = { alerts: { blocked: true, done: true } };

const BUSY = new Set(["working", "blocked"]);
const CHECK_MS = 500;
// How much of an agent's screen and history is read for its question or reply.
const SCREEN_LINES = 80;

// Linux. Detached, with its output closed, so exec answers at once and a click still works
// after exec's 30-second limit.
const DETACH = `setsid -f sh -c "$1" sh "$2" "$3" "$4" >/dev/null 2>&1 </dev/null`;

// $1 the title, $2 the body, $3 the agent.focus arguments. Hyprland 0.56's Lua config takes
// only the first focus form, older Hyprland only the second.
const SCRIPT = `
action=$(notify-send -a Herdr -i herdr-app -A default=Open -- "$1" "$2")
[ "$action" = default ] || exit 0
herdr-app do agent.focus "$3"
command -v hyprctl >/dev/null || exit 0
hyprctl dispatch 'hl.dsp.focus({ window = "class:^(herdr-app)$" })' >/dev/null 2>&1 ||
  hyprctl dispatch focuswindow 'class:^(herdr-app)$' >/dev/null 2>&1
`;

// macOS. $1 HerdrAlerts.app, $2 the title, $3 the tab, $4 the message, $5 the agent.focus
// arguments. open returns once the app is launched, and macOS lets only an app it launched ask
// to post. Without the app, osascript posts the same words, with no icon and no click.
const MAC_SCRIPT = `
herdr=$(command -v herdr-app || true)
[ -d "$1" ] && exec open -g -n "$1" --args post "$2" "$3" "$4" "$5" "$herdr"
exec osascript -e 'on run argv' -e 'display notification (item 3 of argv) with title (item 1 of argv) subtitle (item 2 of argv)' -e 'end run' "$2" "$3" "$4"
`;

// In a layout with a Home screen (factory), Home covers the shown tab while it stays the selected one.
function atHome() {
  const seek = (n) => (n?.id === "main-stack" ? n : (n?.children ?? []).map(seek).find(Boolean));
  return (seek(layout())?.active ?? "main") !== "main";
}

// You're looking at an agent when Herdr is the active window and its tab is the shown one.
function looking(agent) {
  if (!window()?.active || atHome()) return false;
  return focused()?.tab === agent.tab;
}

// A picture for a space, by its name (files in ~/.config/herdr-app/space-icons/), as the sidebar does.
// Ícones dos Spaces: `spaceIcons` em template.config.json, por nome do Space (minúsculas) ->
// "arquivo" em space-icons/ ou { file, bg } (bg = fundo, para logos escuros).
const ICON_CFG = config.spaceIcons ?? {};
const SPACE_ICONS = Object.fromEntries(Object.entries(ICON_CFG).map(([k, v]) => [k.trim().toLowerCase(), typeof v === "string" ? v : v.file]));
const SPACE_ICON_BG = Object.fromEntries(Object.entries(ICON_CFG).filter(([, v]) => v && typeof v === "object" && v.bg).map(([k, v]) => [k.trim().toLowerCase(), v.bg]));

class BetterAlerts extends View {
  init(_props, cx) {
    if (checking()) return;
    this.settings = DEFAULT_SETTINGS;
    this.warned = false;
    this.platform = window()?.platform;
    if (this.platform !== "linux" && this.platform !== "macos") return;
    const current = agents();
    this.seen = new Map(current.map((a) => [a.address, a.status]));
    this.updateBadge(current, new Set(terminals().filter((t) => t?.parent).map((t) => t.address)));
    this.helper = `${appHome()}/mods/better-alerts/bin/HerdrAlerts.app`;
    cx.spawn(async (cx) => {
      const { settings, problems } = await loadSettings("better-alerts", DEFAULT_SETTINGS);
      this.settings = settings;
      for (const problem of problems) console.warn(`better-alerts mod.json settings: ${problem}`);
      cx.notify();
    });
    cx.timer.every(CHECK_MS, () => this.check());
  }

  // Posts for each agent whose status changed since the last look, including a new agent's
  // first one. Agents already there when it starts count as seen, and a sub-agent posts
  // nothing, since its parent speaks for it.
  check() {
    const current = agents();
    const subAgents = new Set(terminals().filter((t) => t?.parent).map((t) => t.address));
    this.updateBadge(current, subAgents);
    const live = new Set();
    for (const a of current) {
      live.add(a.address);
      const before = this.seen.get(a.address);
      this.seen.set(a.address, a.status);
      if (before === a.status || subAgents.has(a.address)) continue;
      // Behind Home, Herdr may report the selected tab's agent as seen (idle) the moment it finishes.
      const hidden = a.status === "idle" && BUSY.has(before) && atHome() && focused()?.tab === a.tab;
      const status = hidden ? "done" : a.status;
      // Only needs-you and finished have a setting, so this also skips every other status.
      if (!this.settings.alerts[status]) continue;
      if (status === "done" && (!BUSY.has(before) || looking(a))) continue;
      this.post(hidden ? { ...a, status } : a);
    }
    for (const address of this.seen.keys()) if (!live.has(address)) this.seen.delete(address);
  }

  updateBadge(current, subAgents) {
    if (this.platform !== "macos") return;
    const blocked = current.filter((a) => a.status === "blocked" && !subAgents.has(a.address)).length;
    const badge = blocked ? String(blocked) : null;
    if (badge === this.badge) return;
    this.badge = badge;
    setBadge(badge);
  }

  // The agent's screen and recent history, or nothing when it can't be read.
  async screen(address) {
    try {
      const read = await hc(["read", address, "--lines", String(SCREEN_LINES)]);
      return read?.code === 0 ? read.stdout : "";
    } catch {
      return "";
    }
  }

  async post(agent) {
    const said = alert(agent, await this.screen(agent.address));
    const target = JSON.stringify({ terminal: agent.address });
    // In-app card: who (agent and project), what it asks or did, kept on screen long enough to read.
    // A question stays until you click or dismiss it; a finished agent stays 12 seconds.
    {
      const space = (agent.space_name ?? "").trim();
      const blocked = agent.status === "blocked";
      const body = said.message ? (blocked ? `Precisa de você: ${said.message}` : `Terminou: ${said.message}`) : (blocked ? "Precisa de você" : "Terminou");
      try {
        const title = [agentName(agent), [space, said.tab].filter(Boolean).join(" / ")].filter(Boolean).join(" · ");
        const pic = SPACE_ICONS[space.toLowerCase()];
        // The card draws the project's picture with the agent's icon on it; it reads this by title.
        setShared(`toast.meta.${title}`, { space: pic ? `space-icons/${pic}.png` : null, letter: (space || "?")[0].toUpperCase(), agent: agent.program?.icon ?? null, tint: Boolean(agent.program?.tint) });
        notify({
          title,
          body,
          level: blocked ? "warning" : "success",
          timeout: blocked ? null : 12000,
          action: { name: "agent.focus", args: { terminal: agent.address } },
        });
      } catch (error) { console.warn(`better-alerts: in-app card failed: ${error}`); }
    }
    const args = this.platform === "macos"
      ? ["-c", MAC_SCRIPT, "sh", this.helper, said.title, said.tab, said.message, target]
      : ["-c", DETACH, "sh", SCRIPT, said.title, escapeMarkup(said.body), target];
    try {
      await exec("sh", args);
    } catch (error) {
      if (this.warned) return;
      this.warned = true;
      console.warn(`better-alerts: couldn't post a notification: ${error}`);
    }
  }

  render() {
    return div();
  }
}

export default BetterAlerts;
