// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "5h window": "Janela de 5h",
  "Agent": "Agente",
  "Focus a terminal running an agent (Claude Code or Antigravity).": "Foque um terminal com um agente (Claude Code ou Antigravity).",
  "This terminal runs no known agent.": "Este terminal não roda nenhum agente conhecido.",
  "Account hidden": "Conta oculta",
  "MODEL": "MODELO",
  "EFFORT": "ESFORÇO",
  "Picks the effort for each prompt": "Escolhe o esforço de cada pedido",
  "Off: the effort is yours": "Desligado: o esforço é seu",
  "Auto on": "Auto ligado",
  "Auto off": "Auto desligado",
  "Antigravity: shows the current model and effort only. To change them, type /model inside it.": "Antigravity: só mostra o modelo e o esforço atuais. Para mudar, digite /model dentro dele.",
  "Working… the buttons come back when it is idle.": "Trabalhando… os botões voltam quando ele ficar livre.",
  "Week": "Semana",
  "SESSION USAGE": "USO DA SESSÃO",
  "No session usage yet for this terminal.": "Ainda sem uso de sessão neste terminal.",
  "Context": "Contexto",
  "Model in use": "Modelo em uso",
  "Replies": "Respostas",
  "Input": "Entrada",
  "Output": "Saída",
  "Cache read": "Leitura de cache",
  "Cache write": "Escrita de cache",
  "Model calls": "Chamadas ao modelo",
  "LAST REPLY": "ÚLTIMA RESPOSTA",
  "No reply in this session yet.": "Ainda sem resposta nesta sessão.",
  "Thinking": "Raciocínio",
  "Antigravity only shows the last turn's usage, not the session total.": "O Antigravity só mostra o uso do último turno, não o total da sessão.",
  "Couldn't send: the agent is busy or the terminal did not answer.": "Não consegui enviar: o agente está ocupado ou o terminal não respondeu.",
  "{n}% left": "{n}% restante",
  "{n}% · resets in {t}": "{n}% · renova em {t}"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
