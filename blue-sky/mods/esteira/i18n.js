// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Refresh": "Atualizar",
  "Backlog": "Backlog",
  "Backlog reads GitHub from this machine. This Space is on another one.": "O Backlog lê o GitHub desta máquina. Este Space está em outra.",
  "Open a Space to see the repository's queue.": "Abra um Space para ver a fila do repositório.",
  "Loading…": "Carregando…",
  "Done when": "Pronto quando",
  "Open on GitHub": "Abrir no GitHub",
  "IN REVIEW": "EM REVISÃO",
  "QUEUE": "FILA",
  "Queue is empty.": "A fila está vazia.",
  "SHIPPED": "ENTREGUE",
  "No merged PRs yet.": "Nenhum PR integrado ainda.",
  "This folder holds {n} repositories. Open a terminal inside one of them.": "Esta pasta tem {n} repositórios. Abra um terminal dentro de um deles.",
  "Nothing in progress. Add the {label} label to an issue.": "Nada em andamento. Coloque o rótulo {label} numa issue."
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
