// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "Open sidebar": "Abrir a barra lateral",
  "Model, effort and usage": "Modelo, esforço e uso"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
