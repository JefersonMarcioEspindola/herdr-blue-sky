// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Describe a task or ask a question": "Descreva uma tarefa ou faça uma pergunta",
  "Choose the session folder": "Escolha a pasta da sessão",
  "Open in Space": "Abrir no Space",
  "Space {n}": "Space {n}",
  "New space": "Novo space",
  "Space": "Space",
  "Choose what to start": "Escolher o que iniciar",
  "Loading the machine…": "Carregando a máquina…",
  "Machine unavailable": "Máquina indisponível",
  "Looking for agents…": "Procurando agentes…",
  "Couldn't look for agents": "Não consegui procurar agentes",
  "Account": "Conta",
  "The machine's home folder": "Pasta inicial da máquina",
  "Choose a folder": "Escolher uma pasta",
  "The space the session will appear in": "Space em que a sessão vai aparecer",
  "Start a session with an agent": "Iniciar sessão com agente",
  "Start a terminal": "Iniciar terminal",
  "Blue Sky settings": "Configurações do Blue Sky",
  "Settings": "Configurações",
  "What are we working on?": "No que vamos trabalhar?",
  "in": "em"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
