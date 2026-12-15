// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Account": "Conta",
  "Agent": "Agente",
  "No agent in focus": "Sem agente em foco",
  "Claude account in the focused terminal": "Conta do Claude no terminal em foco",
  "No Claude Code in the focused terminal": "Nenhum Claude Code no terminal em foco",
  "History": "Histórico",
  "New session": "Nova sessão",
  "Overview": "Visão geral",
  "Agents": "Agentes",
  "Agents · {n} working": "Agentes · {n} trabalhando",
  "Spaces": "Spaces",
  "Sessions": "Sessões",
  "Settled · {n}": "Concluídas · {n}",
  "Today": "Hoje",
  "Last 7 days": "Últimos 7 dias",
  "Last 30 days": "Últimos 30 dias",
  "Older": "Mais antigas",
  "Collapse the sidebar": "Recolher a barra lateral",
  "Open sidebar": "Abrir a barra lateral",
  "Show the sidebar": "Mostrar a barra lateral",
  "Previous workstream": "Space anterior",
  "Next workstream": "Próximo space",
  "Minimize": "Minimizar",
  "Restore": "Restaurar",
  "Maximize": "Maximizar",
  "Close window": "Fechar a janela",
  "New workstream": "Novo space",
  "New session: a terminal or an agent": "Nova sessão: um terminal ou um agente",
  "Showing {name}: click for all": "Mostrando {name}: clique para ver todos",
  "Showing every workstream: click for this one": "Mostrando todos os spaces: clique para ver só este",
  "this workstream": "este space",
  "Restore this session": "Restaurar esta sessão",
  "Settle this session": "Concluir esta sessão",
  "Close this session": "Fechar esta sessão",
  "Settings": "Configurações"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
