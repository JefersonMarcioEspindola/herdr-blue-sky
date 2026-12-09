// Idioma do painel: inglês é o padrão; "pt" vem de shared("bluesky.lang"), escolhido em Blue Sky > Idioma.
// Os textos do código são em inglês; PT traz a tradução. `{nome}` é trocado pelos valores de `vars`.
import { shared } from "herdr";

export const lang = () => (shared("bluesky.lang") === "pt" ? "pt" : "en");
const PT = {
  "None": "Nenhum",
  "Account limits and pull requests.": "Limite das contas e pull requests.",
  "Pick up past conversations.": "Retome conversas anteriores.",
  "What changed in your files.": "O que mudou nos arquivos.",
  "Commit graph and the PR.": "Grafo de commits e o PR.",
  "Issues in the queue and in progress.": "Issues na fila e em andamento.",
  "What the agents did during the day.": "O que os agentes fizeram no dia.",
  "History": "Histórico",
  "Personal": "Pessoal",
  "Changes and Branch need it.": "Changes e Branch precisam dele.",
  "Dashboard, History and Settings need it.": "Dashboard, Histórico e Configurações precisam dele.",
  "Installed, but not logged in.": "Instalado, mas sem login.",
  "GitHub pull requests and Backlog.": "Pull requests e Backlog do GitHub.",
  "Claude Code or Antigravity": "Claude Code ou Antigravity",
  "Install at least one agent.": "Instale pelo menos um agente.",
  "Your machine": "Sua máquina",
  "Projects": "Projetos",
  "Accounts": "Contas",
  "What to turn on": "O que ligar",
  "All set": "Tudo pronto",
  "To change later: Home > Settings.": "Para mudar depois: Home > Configurações.",
  "To change later: Configure Herdr, in the palette.": "Para mudar depois: Configurar Herdr, na paleta.",
  "Couldn't save: {err}": "Não salvei: {err}",
  "Checking…": "Verificando…",
  "Can't check on this system. You can continue.": "Não consigo verificar neste sistema. Pode continuar.",
  "Ready": "Pronto",
  "Copy command": "Copiar comando",
  "Command copied": "Comando copiado",
  "Anything missing can be installed later.": "O que faltar pode ser instalado depois.",
  "Check again": "Verificar de novo",
  "Where are your projects?": "Onde ficam seus projetos?",
  "Choose another…": "Escolher outra…",
  "Use this folder": "Usar esta pasta",
  "The number is how many Git projects are in each folder.": "O número é a quantidade de projetos com Git em cada pasta.",
  "Where are your issues and pull requests?": "Onde ficam suas issues e pull requests?",
  "I found these Claude Code accounts. Turn on the ones you want and give each a name.": "Achei estas contas do Claude Code. Ligue as que quer usar e dê um nome.",
  "I only found the default Claude Code account. You can add others later.": "Só achei a conta padrão do Claude Code. Dá para adicionar outras depois.",
  "Account {n}": "Conta {n}",
  "~/.claude (default)": "~/.claude (padrão)",
  "Day summary": "Resumo do dia",
  "Automatic": "Automático",
  "Off": "Desligado",
  "Welcome to": "Bem-vindo ao",
  "Your coding agents, with a control panel. Let's set it up your way in under a minute.": "Seus agentes de código, com painel de controle. Vamos deixar do seu jeito em menos de um minuto.",
  "Get started": "Começar",
  "Not now": "Agora não",
  "Reading…": "Lendo…",
  "Step {n} of {total}": "Passo {n} de {total}",
  "Skip setup": "Pular configuração",
  "Every account that's on needs a name.": "Toda conta ligada precisa de um nome.",
  "Back": "Voltar",
  "Continue": "Continuar",
  "Saving…": "Salvando…",
  "Finish": "Concluir"
};

export function tr(en, vars) {
  let s = lang() === "pt" ? (PT[en] ?? en) : en;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
