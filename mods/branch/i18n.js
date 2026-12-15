// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Open on GitHub": "Abrir no GitHub",
  "No repository provider connected. The graph still works.": "Nenhum provedor de repositório conectado. O gráfico continua funcionando.",
  "No pull request.": "Nenhum pull request.",
  "Reading the repository…": "Lendo o repositório…",
  "The focused terminal's folder is not a Git repository.": "A pasta do terminal em foco não é um repositório Git.",
  "GRAPH": "GRÁFICO",
  "Branch": "Branch",
  "no branch": "sem branch"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
