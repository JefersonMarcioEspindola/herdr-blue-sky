// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Spaces": "Spaces",
  "New folder": "Nova pasta",
  "No spaces": "Nenhum space",
  "This computer": "Este computador",
  "this computer": "este computador",
  "Loading…": "Carregando…",
  "Connecting…": "Conectando…",
  "Connect": "Conectar",
  "Copied": "Copiado",
  "Copy": "Copiar",
  "Needs you": "Precisa de você",
  "No folder": "Sem pasta",
  "Couldn't connect.": "Não consegui conectar.",
  "New space failed": "Não consegui criar o space",
  "needs a login: run": "precisa de login: rode",
  "Agents stop when you disconnect. Click for the fix.": "Os agentes param quando você desconecta. Clique para ver a solução.",
  "This machine was rebuilt or replaced. Click to connect to the new one.": "Esta máquina foi refeita ou trocada. Clique para conectar à nova.",
  "New space on {m}": "Novo space em {m}",
  "New space there": "Novo space lá",
  "New space in {label}": "Novo space em {label}",
  "New space in {label}, on {m}": "Novo space em {label}, em {m}",
  "New agent in {label}": "Novo agente em {label}"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
