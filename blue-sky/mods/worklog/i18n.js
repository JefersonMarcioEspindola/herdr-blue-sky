// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Worklog": "Worklog",
  "Projects": "Projetos", "Time": "Horário", "More": "Mais",
  "All projects": "Todos os projetos", "Clear filters": "Limpar filtros", "Agent": "Agente", "Type": "Tipo", "Session": "Sessão",
  "Only session {id}": "Só a sessão {id}",
  "Any time": "Qualquer hora", "Last hour": "Última hora", "This hour": "Esta hora", "Morning": "Manhã", "Afternoon": "Tarde", "Evening": "Noite", "Night": "Madrugada",
  "Mon": "Seg", "Tue": "Ter", "Wed": "Qua", "Thu": "Qui", "Fri": "Sex", "Sat": "Sáb", "Sun": "Dom",
  "M": "S", "T": "T", "W": "Q", "F": "S", "S": "S",
  "Jan": "jan", "Feb": "fev", "Mar": "mar", "Apr": "abr", "May": "mai", "Jun": "jun", "Jul": "jul", "Aug": "ago", "Sep": "set", "Oct": "out", "Nov": "nov", "Dec": "dez",
  "January": "Janeiro", "February": "Fevereiro", "March": "Março", "April": "Abril", "June": "Junho", "July": "Julho", "August": "Agosto", "September": "Setembro", "October": "Outubro", "November": "Novembro", "December": "Dezembro",
  "working…": "trabalhando…", "done": "feito", "partial": "parcial", "waiting": "aguardando", "failed": "falhou", "stopped": "parou",
  "feature": "recurso", "fix": "correção", "refactor": "refatoração", "docs": "docs", "test": "teste", "chore": "tarefa", "research": "pesquisa", "review": "revisão",
  "TODAY": "HOJE", "entry": "entrada", "entries": "entradas", "project": "projeto", "projects": "projetos", "active": "ativo",
  "Summarize": "Resumir", "Summarizing…": "Resumindo…", "Regenerate": "Gerar de novo", "Copied": "Copiado", "Copy MD": "Copiar MD",
  "Day summary": "Resumo do dia", "Summarizes the day with {model}. Uses a bit of the account limit.": "Resume o dia com {model}. Gasta um pouco do limite da conta.",
  "the lightest model available": "o modelo mais leve disponível",
  "todo": "falta", "{n} working": "{n} trabalhando", "{n} today": "{n} hoje", "now": "agora",
  "now · {d}": "agora · {d}", "Nothing matches these filters": "Nada combina com esses filtros", "Nothing on this day": "Nada neste dia",
  "Agent work shows up here.": "O trabalho dos agentes aparece aqui.",
  "session {id}": "sessão {id}", "label": "etiqueta", "Report": "Relato", "To do": "A fazer", "Links": "Links",
  "Commits ({n})": "Commits ({n})", "Files in commits ({n})": "Arquivos nos commits ({n})", "Uncommitted at the end ({n})": "Sem commit no fim ({n})",
  "Folder": "Pasta", "Go to agent": "Ir para o agente", "Show only this session": "Mostrar só esta sessão",
  "Move to project (Enter saves)": "Mover para o projeto (Enter salva)", "Move to another project": "Mover para outro projeto",
  "Click to rename; Enter saves": "Clique para renomear; Enter salva", "Name": "Nome",
  "Calendar": "Calendário", "Previous day (←)": "Dia anterior (←)", "Next day (→)": "Próximo dia (→)", "Previous month": "Mês anterior", "Next month": "Próximo mês",
  "Guide": "Guia", "Back (Esc)": "Voltar (Esc)",
  "Worklog: what the agents did today": "Worklog: o que os agentes fizeram hoje",
  "Worklog is not in this layout": "O Worklog não está neste layout", "This layout has no Worklog panel.": "Este layout não tem o painel do Worklog.",
  "Couldn't summarize the day": "Não consegui resumir o dia",
  "Day summary · {label}": "Resumo do dia · {label}",
  "### Where entries come from": "### De onde vêm as entradas",
  "- **Captured:** each stretch of agent work in Herdr becomes an entry, with git commits and files.": "- **Capturada:** cada trecho de trabalho de um agente no Herdr vira uma entrada, com os commits e arquivos do git.",
  "- **Reported:** the agent says what it did and what is left, with the `report` tool.": "- **Relatada:** o agente diz o que fez e o que falta, com a ferramenta `report`.",
  "### Finding work": "### Achar um trabalho",
  "- Pick a day in the week, or click the date for the calendar.": "- Escolha um dia da semana, ou clique na data para abrir o calendário.",
  "- Filter by project and time and, under More, by agent, type or session.": "- Filtre por projeto e horário e, em Mais, por agente, tipo ou sessão.",
  "- Click an entry for details; click its title to rename it.": "- Clique numa entrada para ver os detalhes; clique no título para renomear.",
  "### Keys": "### Teclas", "← → previous and next day · T today · Esc back": "← → dia anterior e próximo · T hoje · Esc volta",
  "### Turn on reports (once)": "### Ligar os relatos (uma vez)",
  "To have agents report on their own, paste `AGENTS.md` (in this mod's folder) into your CLAUDE.md.": "Para os agentes relatarem sozinhos, cole o `AGENTS.md` (na pasta deste mod) no seu CLAUDE.md."
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
