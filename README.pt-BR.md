<h1 align="center">Herdr Blue Sky</h1>

<p align="center"><b>Seus agentes de código, com painel de controle.</b><br>
Um pacote pronto para o <a href="https://herdr.dev">Herdr</a>: Home, Dashboard, histórico, diff, grafo de commits, backlog e diário do que os agentes fizeram.</p>

<p align="center">
  <a href="https://github.com/JefersonMarcioEspindola/herdr-blue-sky/releases/latest"><img src="https://img.shields.io/github/v/release/JefersonMarcioEspindola/herdr-blue-sky?label=vers%C3%A3o&color=266ff7" alt="Versão"></a>
  <img src="https://img.shields.io/badge/licen%C3%A7a-MIT%20%2B%20Apache--2.0-266ff7" alt="Licença">
  <img src="https://img.shields.io/badge/testado%20em-macOS-266ff7" alt="Testado em macOS">
</p>

<p align="center"><a href="README.md">English</a> · <b>Português</b></p>

<p align="center"><img src="docs/preview-2-0.png" alt="Blue Sky: Dashboard, Histórico, Changes, Branch, Backlog e Worklog, em tema escuro e claro"></p>

## Por que usar

Quem roda vários agentes ao mesmo tempo perde o fio: o que cada um mudou, quanto falta do limite, qual conversa era qual. O Blue Sky junta essas respostas na própria janela do Herdr.

| Você quer saber | Onde olhar |
| --- | --- |
| O que o agente mudou no código | **Changes** |
| Como está a branch e o pull request | **Branch** |
| O que está na fila e em andamento | **Backlog** |
| O que foi feito hoje | **Worklog** |
| Quanto falta do limite de cada conta | **Dashboard** |
| Onde parou aquela conversa | **Histórico** |

## Instalar em 3 passos

```sh
git clone https://github.com/JefersonMarcioEspindola/herdr-blue-sky
cd herdr-blue-sky
./install.sh --perfil completo
```

Depois **reinicie o Herdr** e escolha o layout `blue-sky`. O assistente de boas-vindas abre sozinho.

## Primeiro uso

![Boas-vindas ao Blue Sky](docs/setup.png)

Em menos de um minuto, e tudo pode ser pulado:

1. **Sua máquina**: confere Git, Python, login do `gh` e o agente instalado, com o comando para o que faltar.
2. **Projetos**: a pasta onde eles ficam e onde estão suas issues e pull requests.
3. **Contas**: acha suas contas do Claude Code para você nomear.
4. **O que ligar**: cada ferramenta com foto e um botão de liga e desliga.

![Escolhendo o que ligar](docs/setup-ligar.png)

Nada é gravado antes de **Concluir**. Para refazer: Home → **Configurações** → **Assistente inicial**. No perfil `essencial` são só os dois primeiros passos.

Sem `git`, use **Code → Download ZIP**. No Windows e para outras opções, veja [INSTALAR](docs/INSTALAR.md).

| | `essencial` | `completo` |
| --- | --- | --- |
| Painéis, Changes, assistente inicial, notificações | sim | sim |
| Home, Dashboard, Histórico, Backlog, Worklog, Configurações | não | sim |
| Layout pronto | `main` | `blue-sky` |
| Precisa de | `git` | Python 3 e `gh`, `glab` ou app password do Bitbucket |

## Conheça

### Home

Descreva a tarefa, escolha agente, conta, pasta e Space. **Enter** envia, **Shift+Enter** quebra a linha, e a caixa cresce com o texto. A aba recebe o título que o próprio agente dá à conversa.

### Barra lateral

| Changes | Branch | Backlog | Worklog |
| :---: | :---: | :---: | :---: |
| ![Changes](docs/changes.png) | ![Branch](docs/branch.png) | ![Backlog](docs/backlog.png) | ![Worklog](docs/worklog.png) |

- **Changes:** arquivos por pasta, diff com quebra de linha, filtro, marca de "visto" e copiar caminho.
- **Branch:** grafo de commits e o cartão do pull request.
- **Backlog:** issues e pull requests em andamento, em revisão, na fila e entregues.
- **Worklog:** o que os agentes fizeram em cada dia, com um resumo gerado quando você pede.

### Várias contas, várias ferramentas

Além do Claude Code, em Configurações → Accounts dá para adicionar contas do **Codex** e do **Antigravity**, cada uma com a sua pasta de login, para rodar mais de uma de cada ao mesmo tempo. Elas aparecem na Home e no menu de novo agente. *Experimental: escrito pela documentação, ainda não testado com logins reais.* O Histórico e os limites do Dashboard continuam só com as contas do Claude.

### Idioma

O painel vem em inglês e tem português. Troque em Blue Sky > Appearance > Language (ou nas boas-vindas do assistente); vale na hora e vale também para o resumo do dia.

### Tema claro e escuro

O Blue Sky vem em dois temas, **Blue Sky** (escuro) e **Blue Sky Light** (claro). O layout segue o modo do seu sistema; para fixar um deles, use o seletor de tema do Herdr em Settings > Look ou `"appearance"` no `settings.json`.

![Blue Sky no tema claro](docs/home-claro-2-0.png)

### Dashboard

Limite de 5 horas e da semana de cada conta do Claude Code, **com a previsão de se ele vai durar até renovar**, para onde foram os tokens (por projeto, modelo e dia) e o que você fez no provedor: dias trabalhados e pull requests.

![Dashboard](docs/dashboard-2-0.png)

### Histórico

Conversas do Claude Code de todas as suas contas. Um clique retoma.

![Histórico](docs/historico-2-0.png)

## Configurações

Na Home, botão **Configurações** no canto superior direito. Não precisa editar arquivo nem reinstalar.

![Tela de configurações](docs/configuracoes.png)

| Seção | O que dá para fazer |
| --- | --- |
| **Verificação** | Ver se Git, Python, GitHub CLI e Claude Code estão prontos, e copiar o comando do que falta |
| **Geral** | Provedor (GitHub, GitLab, Bitbucket ou nenhum), pasta dos projetos e a etiqueta de "em andamento" |
| **Contas do Claude** | Dar nome às contas e adicionar as pastas `~/.claude-*` que ele encontrar |
| **Resumo do dia** | Automático (o modelo mais leve que você tiver), qualquer modelo do Claude Code ou do Antigravity, ou desligado |
| **O que mostrar** | Ligar e desligar Dashboard, Histórico, Changes, Branch, Backlog e Worklog |
| **Aparência** | Ocultar nomes reais para gravar a tela |

As chaves de **O que mostrar** e **Ocultar nomes** valem na hora. O restante vale ao clicar em **Salvar**. Tudo fica em `template.config.json`, que também pode ser editado à mão ([PERSONALIZAR](docs/PERSONALIZAR.md)).

## Privacidade

- O Blue Sky não tem servidor próprio nem coleta dados.
- O Dashboard, o Backlog e a Branch consultam o seu provedor com o login que você já fez.
- A seção "Onde foi o uso" do Dashboard lê as conversas do Claude Code só para somar tokens. O texto delas não é guardado nem enviado a lugar nenhum.
- O **resumo do dia** só roda quando você clica, e envia os registros daquele dia ao modelo escolhido (Anthropic ou Google).
- As imagens deste repositório usam dados de demonstração.

## Compatibilidade

| Ambiente | Situação |
| --- | --- |
| macOS com GitHub | Testado |
| GitLab e Bitbucket | Escrito pela documentação, **ainda não testado** com conta real ([detalhes](docs/PROVEDORES.md#o-dashboard-em-cada-provedor)) |
| Linux | Deve funcionar, não foi testado |
| Windows | Só o perfil `essencial`. O `install.ps1` ainda não rodou em uma máquina Windows |
| Resumo pelo Antigravity | Testado no macOS pela linha de comando |

Algo falhou? [Abra uma issue](https://github.com/JefersonMarcioEspindola/herdr-blue-sky/issues).

## Layouts incluídos

| Layout | Para quem |
| --- | --- |
| `blue-sky` | Tudo o que está nesta página |
| `main` | O padrão do Herdr |
| `main-names` | O `main` com apelidos, para gravar a tela |
| `terminals` | Barra superior com Spaces e abas |
| `win98` | Brincadeira com visual Windows 98 |

Troque com `herdr-app do layout.switch --name NOME`.

## Versões

O número da versão aparece na tela de Configurações. O que mudou em cada uma está no [CHANGELOG](CHANGELOG.md). Para atualizar: `git pull` e rode o instalador de novo; o que existia vai para `backups/` e a sua configuração fica.

## Guias

[Instalar](docs/INSTALAR.md) · [Personalizar](docs/PERSONALIZAR.md) · [Provedores](docs/PROVEDORES.md) · [Mods](docs/MODS.md) · [Dashboard](docs/DASHBOARD.md) · [Fazer o seu](docs/FORK.md) · [Contribuir](CONTRIBUTING.md) · [Guia da esteira para agentes](esteira-guia.md)

## Licença e créditos

Código próprio sob [MIT](LICENSE). Parte dos mods deriva dos mods do Herdr e de [munza/herdr-mods](https://github.com/munza/herdr-mods), sob [Apache-2.0](LICENSE-Apache-2.0): veja [NOTICE](NOTICE). Os ícones em `icons/` trazem as licenças na própria pasta. A previsão da semana e a visão de uso por projeto do Dashboard se inspiram no Agent Usage do [herdr-powertools](https://github.com/stefanoginella/herdr-powertools) (Stefano Ginella, Apache-2.0); o código é próprio, escrito do zero.

Projeto independente, sem vínculo oficial com o Herdr, a Anthropic ou o Google.
