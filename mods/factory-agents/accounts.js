// As contas do Claude Code e a pasta de cada uma. A conta não é ligada a Space nem a
// projeto: vale a que a pessoa escolher. A mesma cópia fica em factory-sidebar, factory-home,
// factory-agents e spaces-sidebar (um mod só importa da própria pasta): mantenha iguais.

import { div } from "gpui-kit";

import config from "./config.js";

// Contas do Claude Code. Vêm de `accounts` em template.config.json; sem ele, só a conta padrão (~/.claude).
// `dir` é a pasta dentro da home (null = a padrão); `letter` é a marca ao lado da sessão.
export const ACCOUNTS = Array.isArray(config.accounts) && config.accounts.length
  ? config.accounts
  : [{ id: "pessoal", name: "Personal", dir: null, letter: "P" }];
// Aviso opcional no Dashboard (por exemplo, duas contas que dividem o mesmo limite).
export const NOTE = typeof config.dashboardNote === "string" ? config.dashboardNote : null;

export const TOOLS = { claude: "Claude", codex: "Codex", agy: "Antigravity" };
// Which tool an account belongs to; accounts saved before there were several tools are Claude's.
export const toolOf = (acc) => (acc?.tool in TOOLS ? acc.tool : "claude");
export const forTool = (tool) => ACCOUNTS.filter((a) => toolOf(a) === tool);
// Which tool a program belongs to, from the first word of its command.
export const toolOfRun = (first) => (/(^|\/)claude$/.test(first ?? "") ? "claude" : /(^|\/)codex$/.test(first ?? "") ? "codex" : /(^|\/)agy$/.test(first ?? "") ? "agy" : null);

export const account = (id, tool) => ACCOUNTS.find((a) => a.id === id && (!tool || toolOf(a) === tool)) ?? (tool ? forTool(tool)[0] : null) ?? ACCOUNTS[0];

// The command that opens an agent on that account. Each tool keeps its login in a folder: Claude Code in
// CLAUDE_CONFIG_DIR, Codex in CODEX_HOME, and the Antigravity CLI in the home folder itself. The default
// account is the tool's own, so the variable is removed (HOME is simply left alone).
export function argvFor(acc, run, homeDir) {
  const tool = toolOf(acc), path = `${homeDir}/${acc.dir}`;
  if (tool === "codex") return acc.dir ? ["env", `CODEX_HOME=${path}`, ...run] : ["env", "-u", "CODEX_HOME", ...run];
  if (tool === "agy") return acc.dir ? ["env", `HOME=${path}`, ...run] : run;
  return acc.dir ? ["env", `CLAUDE_CONFIG_DIR=${path}`, ...run] : ["env", "-u", "CLAUDE_CONFIG_DIR", ...run];
}

// A marca da conta ao lado de uma sessão: só a letra, em cinza; o nome aparece ao passar o mouse.
export function mark(acc, t, hidden, id) {
  return div().id(id).w(14).h(14).flex_none().flex().items_center().justify_center()
    .text_size(10.5).font_semibold().text_color(t.dim)
    .hover((s) => s.text_color(t.foreground))
    .tooltip(hidden ? "Account hidden" : `${TOOLS[toolOf(acc)]} / ${acc.name}`)
    .child(hidden ? "•" : acc.letter);
}
