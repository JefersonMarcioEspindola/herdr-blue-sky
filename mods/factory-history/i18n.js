// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "{n}min ago": "há {n}min",
  "{n}h ago": "há {n}h",
  "yesterday": "ontem",
  "{n} days ago": "há {n} dias",
  "Search by title, folder or branch…": "Buscar pelo título, pasta ou branch…",
  "That session is already open": "Essa sessão já está aberta",
  "It is running outside Herdr's tabs, so I didn't open another one on top.": "Ela está rodando fora das abas do Herdr, então não abri outra por cima.",
  "Go to this session's tab": "Ir para a aba desta sessão",
  "Resume in a new tab": "Retomar numa aba nova",
  "go to tab": "ir pra aba",
  "resume": "retomar",
  "Open now": "Abertas agora",
  "Today": "Hoje",
  "Last 7 days": "Últimos 7 dias",
  "Earlier": "Antes",
  "This project": "Este projeto",
  "Couldn't read the history: {err}": "Não consegui ler o histórico: {err}",
  "Reading your conversations…": "Lendo as conversas…",
  "No conversations found.": "Nenhuma conversa encontrada.",
  "No conversations in this project. See All.": "Nenhuma conversa neste projeto. Veja em Todos.",
  "History": "Histórico",
  "All": "Todos",
  "Show more ({n})": "Mostrar mais ({n})"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
