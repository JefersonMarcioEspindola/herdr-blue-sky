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
  "History": "Histórico"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
