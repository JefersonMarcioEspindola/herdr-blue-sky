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

export const account = (id) => ACCOUNTS.find((a) => a.id === id) ?? ACCOUNTS[0];

// O comando que abre um agente do Claude naquela conta. A pessoal é a padrão do `claude`,
// então a variável é retirada em vez de apontada para ~/.claude.
export function argvFor(acc, run, homeDir) {
  return acc.dir
    ? ["env", `CLAUDE_CONFIG_DIR=${homeDir}/${acc.dir}`, ...run]
    : ["env", "-u", "CLAUDE_CONFIG_DIR", ...run];
}

// A marca da conta ao lado de uma sessão: só a letra, em cinza; o nome aparece ao passar o mouse.
export function mark(acc, t, hidden, id) {
  return div().id(id).w(14).h(14).flex_none().flex().items_center().justify_center()
    .text_size(10.5).font_semibold().text_color(t.dim)
    .hover((s) => s.text_color(t.foreground))
    .tooltip(hidden ? "Account hidden" : `Claude / ${acc.name}`)
    .child(hidden ? "•" : acc.letter);
}
