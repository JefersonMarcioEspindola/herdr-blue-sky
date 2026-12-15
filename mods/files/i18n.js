// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Files": "Arquivos",
  "Loading files…": "Carregando arquivos…",
  "No files": "Nenhum arquivo",
  "No folder": "Sem pasta",
  "Loading file…": "Carregando arquivo…",
  "Cannot list this folder": "Não consigo listar esta pasta",
  "This file is no longer available": "Este arquivo não está mais disponível",
  "Binary file · no text preview": "Arquivo binário · sem prévia de texto",
  "Cannot preview this file (binary, too large, or unreadable)": "Não consigo mostrar este arquivo (binário, grande demais ou ilegível)",
  "File list limited to 500 entries per folder and 5,000 total": "Lista limitada a 500 itens por pasta e 5.000 no total"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
