<p align="center"><img src="docs/capa.png" alt="Herdr Blue Sky" width="100%"></p>

<h1 align="center">Herdr Blue Sky</h1>

<p align="center"><b>Seus agentes de código, com painel de controle.</b><br>
Um visual e um conjunto de ferramentas prontos para o <a href="https://herdr.dev">Herdr</a>: lateral limpa, Overview de uso, Histórico de sessões, revisão de diff, grafo de commits, backlog, diário do que os agentes fizeram e um botão para trocar o modelo do agente que está na sua frente.</p>

<p align="center">
  <a href="https://github.com/JefersonMarcioEspindola/herdr-blue-sky/releases/latest"><img src="https://img.shields.io/github/v/release/JefersonMarcioEspindola/herdr-blue-sky?label=vers%C3%A3o&color=266ff7" alt="Versão"></a>
  <img src="https://img.shields.io/badge/licen%C3%A7a-MIT%20%2B%20Apache--2.0-266ff7" alt="Licença">
  <img src="https://img.shields.io/badge/testado%20em-macOS-266ff7" alt="Testado em macOS">
  <img src="https://img.shields.io/badge/idioma-English%20%7C%20Portugu%C3%AAs-266ff7" alt="Inglês e português">
</p>

<p align="center"><a href="README.md">English</a> · <b>Português</b></p>

---

## Em um minuto

O **Herdr** roda seus terminais e agentes de IA (Claude Code, Antigravity, Codex) lado a lado. O **Blue Sky** é um pacote que você coloca por cima. Ele não substitui o Herdr: dá um visual mais calmo e traz as telas que você passa a querer quando três agentes trabalham ao mesmo tempo.

![Blue Sky: Overview, Histórico, Changes, Branch, Backlog e Worklog, em tema escuro e claro](docs/preview-2-0.png)

- **Veja o que cada agente mudou** (Changes), como está a branch (Branch), o que está na fila (Backlog) e o que foi feito hoje (Worklog).
- **Saiba quanto falta do limite**, e se ele vai durar até renovar (Overview).
- **Retome qualquer conversa antiga** com um clique (Histórico).
- **Troque o modelo, o esforço e acompanhe o uso** do agente que você está olhando, num botão redondo (botão de Modelo).
- **Grave a tela com segurança**: um interruptor troca todo nome real por um inventado (Esconder nomes).
- Tema escuro e claro, inglês e português, sem servidor e sem rastreamento.

## Conteúdo

1. [Instalar](#instalar) · 2. [Primeiro uso](#primeiro-uso) · 3. [O passeio](#o-passeio) · 4. [Configurações](#configurações) · 5. [Pequenos detalhes](#pequenos-detalhes) · 6. [Privacidade](#privacidade) · 7. [Compatibilidade](#compatibilidade) · 8. [Layouts](#layouts-incluídos) · 9. [Atualizar](#versões-e-atualização) · 10. [Guias](#guias) · 11. [Licença](#licença-e-créditos)

## Instalar

Você precisa do [Herdr](https://herdr.dev) instalado e aberto ao menos uma vez.

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-blue-sky
cd herdr-blue-sky
./install.sh --perfil completo
```

Depois **reinicie o Herdr** e escolha o layout `blue-sky`. O assistente de boas-vindas abre sozinho.

> Sem `git`? Use **Code → Download ZIP** nesta página, descompacte e rode o mesmo `install.sh`.
> Windows e outras opções: [INSTALAR](docs/INSTALAR.md).

Dois perfis, para você começar pequeno:

| | `essencial` | `completo` |
| --- | --- | --- |
| Painéis laterais, Changes, assistente, notificações | sim | sim |
| New session, Overview, Histórico, Backlog, Worklog, Configurações, botão de Modelo | não | sim |
| Layout pronto | `main` | `blue-sky` |
| Precisa de | `git` | Python 3, e `gh`, `glab` ou uma senha de app do Bitbucket |

Nada do que você já tem se perde: o instalador move o que existia para `backups/` antes.

## Primeiro uso

Um assistente curto abre na primeira vez. Leva menos de um minuto e **todo passo pode ser pulado**.

![Boas-vindas ao Blue Sky](docs/setup-2-0.png)

| Passo | O que faz |
| --- | --- |
| **1. Sua máquina** | Confere Git, Python, o login do GitHub e um agente instalado, e mostra o comando exato do que faltar. |
| **2. Projetos** | Pergunta onde seus projetos ficam (conta os projetos Git de cada pasta) e onde estão suas issues e pull requests: GitHub, GitLab, Bitbucket ou nenhum. |
| **3. Contas** | Encontra suas contas do Claude Code para você ligar e dar um nome a cada uma. |
| **4. O que ligar** | Cada ferramenta com uma imagem de prévia e um interruptor, mais o resumo do dia (automático ou desligado). |

<table>
<tr>
<td width="50%"><img src="docs/setup-maquina-2-0.png" alt="Passo 1: sua máquina"></td>
<td width="50%"><img src="docs/setup-projetos-2-0.png" alt="Passo 2: projetos"></td>
</tr>
<tr>
<td width="50%"><img src="docs/setup-contas-2-0.png" alt="Passo 3: contas"></td>
<td width="50%"><img src="docs/setup-ligar-2-0.png" alt="Passo 4: o que ligar"></td>
</tr>
</table>

Nada é gravado até você apertar **Finish**. Para refazer: lateral → **Blue Sky** → **Setup assistant → Open**. O perfil `essencial` só tem os dois primeiros passos.

## O passeio

### A lateral

O lado esquerdo é simples de propósito, de cima para baixo:

| Item | O que é |
| --- | --- |
| **New session** | A tela inicial: descreva uma tarefa, escolha agente, conta, pasta e Space, e comece. |
| **Overview** | Seus limites, uso e atividade numa página só. |
| **Agents** | Todos os agentes e o que cada um faz agora (`2 working`, ou uma bolinha azul com o número). |
| **History** | Conversas antigas, para retomar. |
| **Spaces** | Seus projetos, em lista. Cada um tem ícone de pasta, a branch e quantos commits está atrás do remoto (`↓4`). |
| **Blue Sky** e **Settings** | As configurações do Blue Sky, e as do Herdr. |

A lateral inteira pode ser escondida. Um botãozinho aparece no canto de cima para trazê-la de volta.

Embaixo de cada Space ficam as sessões, com uma **bolinha colorida da IA** que está nela, para você saber de relance quem é quem:

| Bolinha | IA |
| --- | --- |
| 🟠 laranja | Claude Code |
| 🔵 azul | Antigravity (Gemini) |
| 🟢 verde | Codex |

À direita de cada sessão aparece há quanto tempo ela mudou e o estado: um anel girando enquanto trabalha, uma bolinha vazia quando está parada. **Passe o mouse numa sessão para ler o título inteiro** quando o nome foi cortado.

### A barra de cima

Uma barra flutuante com três grupos, sem caixas em volta do terminal:

1. **O botão de Modelo** (o redondo à esquerda, com a logo do agente desta aba). Veja abaixo.
2. **As abas**, numa cápsula própria. Clique para trocar, clique duas vezes para renomear, arraste para reordenar, botão direito para mais opções. Um anel mostra o agente trabalhando; uma bolinha mostra que ele precisa de você ou terminou.
3. **As ferramentas**: **+** para nova aba ou agente, e um botão para cada painel lateral (Editor, Files, Changes, Branch, Backlog, Worklog). Passe o mouse em qualquer um para ver o nome.

### O botão de Modelo

O botão redondo à esquerda da barra de abas mostra a logo do agente da aba ativa (Claude Code ou Antigravity). Clique e um painel pequeno abre logo embaixo:

![O botão de Modelo e o painel dele](docs/modelo-2-0.png)

- **Modelo:** troque entre Opus, Sonnet e Haiku com um clique (Claude Code). Ele digita o comando `/model` por você, e só quando o agente está parado, para nunca interromper uma resposta.
- **Esforço:** uma barra de `low` a `max`. Clique num degrau para ajustar.
- **Limites do plano:** quanto da janela de 5 horas e da semana você já usou, e quando cada uma renova.
- **Uso da sessão:** quão cheio está o contexto, o modelo em uso, respostas, e tokens de entrada, saída e cache.
- No **Antigravity** ele mostra o modelo atual, o esforço, o contexto e os limites do grupo desse modelo; para mudar você ainda digita `/model` dentro dele.

### New session

A tela inicial, com o céu azul atrás da janela toda. Descreva a tarefa, escolha agente, conta, pasta e Space. **Enter** envia, **Shift+Enter** pula linha, e a caixa cresce com o texto. A aba recebe o título que o agente der à conversa.

### Overview

Tudo sobre seus limites numa página calma. Nada nela é clicável: é para ler.

![Overview](docs/dashboard-2-0.png)

- **Account usage:** um cartão por conta do Claude Code com os limites de **5 horas** e da **semana**, quando cada um renova, e uma **previsão**: no ritmo atual, vai durar até renovar? Uma linha fina na barra da semana marca o ritmo uniforme.
- **Cartão do Antigravity:** conversas dos últimos 7 dias e as salvas. O Antigravity não mostra limite de assinatura, então isto é o que ele guarda no seu computador.
- **Para onde foi o uso:** tokens por projeto, por modelo e por dia, em 7, 30 ou 90 dias.
- **Recently pushed:** seus últimos pushes no provedor escolhido, e os dias trabalhados.

### History

Conversas do Claude Code de todas as suas contas, agrupadas por projeto. Um clique retoma uma.

![History](docs/historico-2-0.png)

### Os painéis laterais

Abra pela barra de cima. Cada um lê seu repositório ao vivo, e nenhum escreve nada, exceto o Changes (quando você aperta **Commit**).

<table>
<tr>
<td align="center"><b>Changes</b></td>
<td align="center"><b>Branch</b></td>
<td align="center"><b>Backlog</b></td>
<td align="center"><b>Worklog</b></td>
</tr>
<tr>
<td valign="top"><img src="docs/changes-2-0.png" alt="Changes"></td>
<td valign="top"><img src="docs/branch-2-0.png" alt="Branch"></td>
<td valign="top"><img src="docs/backlog-2-0.png" alt="Backlog"></td>
<td valign="top"><img src="docs/worklog-2-0.png" alt="Worklog"></td>
</tr>
</table>

- **Changes:** os arquivos que você mudou, por pasta, com o diff, quebra de linha, filtro, marca de "visto" e copiar caminho. As abas **Now**, **Branch** e **Last commit** mudam o que é comparado. Escreva uma mensagem e aperte **Commit**.
- **Branch:** o grafo de commits da branch, uma cor por linha de trabalho, e o cartão do pull request (ou um aviso de que não há).
- **Backlog:** suas issues e pull requests em quatro contadores: **now** (com a label `em-andamento`, mostrando o que o agente daquele Space faz), **review**, **queue** e **shipped**. A seta abre o item no provedor.
- **Worklog:** uma linha do tempo do que os agentes fizeram em cada dia, com a faixa da semana, filtros por projeto e horário, totais do dia (entradas, projetos, tempo ativo) e um botão **Summarize** que escreve um resumo curto do dia quando você pede.

### Claro e escuro

O Blue Sky vem em par: **Blue Sky** (escuro) e **Blue Sky Light**. Ele segue a aparência do sistema; para fixar um, use **Blue Sky → Appearance** ou o seletor de tema do Herdr. O céu da New session muda com o tema.

![Blue Sky no tema claro](docs/home-claro-2-0.png)

### Várias contas, várias ferramentas

Além do Claude Code, **Blue Sky → Accounts** pode adicionar contas do **Codex** e do **Antigravity**, cada uma com a própria pasta de login, para rodar mais de uma de cada ao mesmo tempo. Elas aparecem na New session e no menu **+**, que lista só os agentes que você realmente tem instalados, uma linha por conta. *Experimental: escrito pela documentação, ainda não testado com logins reais.* O History e os limites da Overview ainda cobrem só contas do Claude.

### Inglês e português

O painel todo está em inglês, com o português a um interruptor: **Blue Sky → Appearance → Language**, ou o canto da tela de boas-vindas. Vale na hora, inclusive no idioma do resumo do dia.

## Configurações

Clique em **Blue Sky** no rodapé da lateral. Um popup abre com as seções à esquerda. Sem editar arquivo, sem reinstalar.

![Configurações: General](docs/config-geral-2-0.png)

| Seção | O que dá para fazer |
| --- | --- |
| **General** | Reabrir o assistente, ver as **verificações** (Git, Python, GitHub CLI, Claude Code: pronto ou não, e o comando do que faltar), escolher o **provedor**, a **pasta dos projetos** e a **label "em andamento"** que o Backlog usa. |
| **Accounts** | Dar nome às contas do Claude Code, adicionar as pastas `~/.claude-*` encontradas, adicionar contas do Codex ou do Antigravity e escrever uma nota exibida na Overview. |
| **Worklog** | Escolher o **modelo do resumo**: Automatic (o mais leve que você tem), qualquer modelo do Claude Code ou do Antigravity, ou desligado. |
| **What to show** | Ligar e desligar Overview, History, Changes, Branch, Backlog e Worklog. Vale na hora. |
| **Appearance** | Claro, escuro ou sistema; o tema escuro e o claro em uso; **Language**; e **Hide names**. |
| **About** | A versão, um link para reportar erro e o changelog. |

<table>
<tr>
<td width="50%"><img src="docs/config-mostrar-2-0.png" alt="What to show"></td>
<td width="50%"><img src="docs/config-resumo-2-0.png" alt="Worklog: modelo do resumo"></td>
</tr>
<tr>
<td width="50%"><img src="docs/config-aparencia-2-0.png" alt="Appearance"></td>
<td width="50%"><img src="docs/config-sobre-2-0.png" alt="About"></td>
</tr>
</table>

Tudo fica no `template.config.json`, que também dá para editar à mão ([PERSONALIZAR](docs/PERSONALIZAR.md)).

### Esconder nomes, para gravar a tela

**Appearance → Hide names** (ou a paleta de comandos: *Hide Names / Show Names*) troca todo nome real na tela por um inventado: Spaces, sessões, branches, abas, títulos de issue e nomes de conta. A Overview e os painéis deixam de mostrar o texto das issues e o título da última conversa. Use antes de gravar um vídeo ou tirar um print; todas as imagens deste README foram tiradas com ele ligado.

## Pequenos detalhes

As coisas que você só percebe depois de uma semana:

- **Passe o mouse** no título de uma sessão para ler inteiro; passe num botão da barra de cima para ver o nome.
- A aba e a lista de Spaces **pegam o título que o agente dá à conversa**, então você quase nunca renomeia nada à mão.
- Um som e uma bolinha avisam quando um agente **precisa de você** ou **terminou**.
- O painel **Changes** lembra quais arquivos você já olhou.
- O **Backlog** só lê: nunca escreve no seu provedor.
- O **resumo do dia** só roda quando você aperta **Summarize**.
- A lateral, o painel da direita e o layout todo podem ser **escondidos**; New session, Overview, History e Settings escondem o painel da direita sozinhos.
- Toda tela tem uma versão **clara**; o céu da New session é redesenhado para ela.
- O Blue Sky em si não escreve nada nos seus repositórios, além do commit que você pede no Changes.

## Privacidade

- O Blue Sky não tem servidor próprio e não coleta dados.
- A Overview, o Backlog e a Branch consultam o seu provedor com o login que você já tem.
- "Para onde foi o uso" lê suas conversas do Claude Code só para somar tokens. O texto delas nunca é guardado nem enviado.
- O **resumo do dia** só roda quando você clica, e envia os registros daquele dia ao modelo que você escolheu (Anthropic ou Google).
- Toda imagem deste repositório usa dados de demonstração.

## Compatibilidade

| Ambiente | Situação |
| --- | --- |
| macOS com GitHub | Testado |
| GitLab e Bitbucket | Escrito pela documentação, **ainda não testado** com conta real ([detalhes](docs/PROVEDORES.md#o-dashboard-em-cada-provedor)) |
| Linux | Deve funcionar, não testado |
| Windows | Só o perfil `essencial`. O `install.ps1` ainda não rodou numa máquina Windows |
| Resumo pelo Antigravity | Testado no macOS pela linha de comando |

Algo quebrou? [Abra uma issue](https://github.com/JefersonMarcioEspindola/herdr-blue-sky/issues).

## Layouts incluídos

| Layout | Para quê |
| --- | --- |
| `blue-sky` | Tudo desta página |
| `main` | O padrão do Herdr |
| `main-names` | O `main` com apelidos, para gravar a tela |
| `terminals` | Barra de cima com Spaces e abas |
| `win98` | Uma brincadeira de Windows 98 |

Troque com `herdr-app do layout.switch --name NOME`.

## Versões e atualização

O número da versão está em **Blue Sky → About**. O que mudou em cada uma está no [CHANGELOG](CHANGELOG.md). Para atualizar: `git pull` e rode o instalador de novo. O que existia vai para `backups/` e a sua configuração continua.

## Guias

[Instalar](docs/INSTALAR.md) · [Personalizar](docs/PERSONALIZAR.md) · [Provedores](docs/PROVEDORES.md) · [Mods](docs/MODS.md) · [Por dentro da Overview](docs/DASHBOARD.md) · [Faça o seu](docs/FORK.md) · [Contribuir](CONTRIBUTING.md) · [Guia da esteira](esteira-guia.md).

## Licença e créditos

Código próprio sob [MIT](LICENSE). Parte dos mods deriva dos mods do próprio Herdr e de [munza/herdr-mods](https://github.com/munza/herdr-mods), sob [Apache-2.0](LICENSE-Apache-2.0): veja o [NOTICE](NOTICE). Os ícones em `icons/` trazem as licenças na própria pasta. A previsão da semana e a visão de uso por projeto se inspiram no Agent Usage do [herdr-powertools](https://github.com/stefanoginella/herdr-powertools) (Stefano Ginella, Apache-2.0); o código é original, escrito do zero.

Projeto independente, sem ligação oficial com o Herdr, a Anthropic ou o Google.
