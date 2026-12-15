// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Now": "Agora", "What is not committed yet": "O que ainda não foi commitado", "Last commit": "Último commit", "What the last commit changed": "O que o último commit mudou",
  "Everything this branch changed since its base (main, master or develop), committed": "Tudo o que esta branch mudou desde a base (main, master ou develop), já commitado",
  "The commit picked in the Branch graph": "O commit escolhido no gráfico de Branch", "Branch": "Branch",
  "Commit message": "Mensagem do commit",
  "Filter files": "Filtrar arquivos",
  "Changes": "Mudanças",
  "No file matches the filter": "Nenhum arquivo combina com o filtro",
  "Showing only the first 1,000 files": "Mostrando só os primeiros 1.000 arquivos",
  "Pick a file to see its diff": "Escolha um arquivo para ver as mudanças",
  "This folder is not a git repository": "Esta pasta não é um repositório git",
  "Couldn't show this diff (too large or unreadable)": "Não consegui mostrar estas mudanças (grande demais ou ilegível)",
  "Couldn't show this file (binary, too large or unreadable)": "Não consegui mostrar este arquivo (binário, grande demais ou ilegível)",
  "Binary file · no text diff": "Arquivo binário · sem diff de texto",
  "Binary file changed": "Arquivo binário alterado",
  "No text diff": "Sem diff de texto",
  "This repository has no commits yet.": "Este repositório ainda não tem commits.",
  "This commit is not in this repository. Pick another in the Branch graph.": "Este commit não está neste repositório. Escolha outro no gráfico de Branch.",
  "Couldn't find a base branch (main, master or develop).": "Não achei uma branch base (main, master ou develop).",
  "Couldn't mark this file as seen": "Não consegui marcar este arquivo como visto",
  "Repository root": "Raiz do repositório",
  "Loading…": "Carregando…",
  "Nothing to commit": "Nada para commitar",
  "Nothing to show": "Nada para mostrar",
  "No folder": "Sem pasta",
  "Previous file (↑)": "Arquivo anterior (↑)",
  "Next file (↓)": "Próximo arquivo (↓)",
  "Copied": "Copiado",
  "Copy path": "Copiar caminho",
  "Seen · click to unmark": "Visto · clique para desmarcar",
  "Mark as seen and go to the next": "Marcar como visto e ir ao próximo",
  "Show the file list": "Mostrar a lista de arquivos",
  "Hide the file list": "Esconder a lista de arquivos",
  "Committing…": "Commitando…",
  "Commit": "Commit",
  "Seen": "Visto"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
