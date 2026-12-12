/** Brazilian Portuguese copy of the Agent connections card (specs/anet-components.md, "Agent connections"). Keys match en-US.ts. */
export const anetAgentConnectionsMessagesPtBR: Record<string, string> = {
  "anetComponents.agents.title": "Conexões de agentes",
  "anetComponents.agents.description":
    "Conecta o Claude Code deste computador ao ANet Inbox. Nada é instalado automaticamente: cada alteração é exibida por completo e só é feita após confirmação.",
  "anetComponents.agents.loading": "Lendo as conexões de agentes",
  "anetComponents.agents.planning": "Preparando a alteração",
  "anetComponents.agents.availability.inbox-missing":
    "O ANet Inbox não está instalado. Para conectar agentes, é necessário instalá-lo na seção Componentes.",
  "anetComponents.agents.availability.inbox-too-old":
    "O ANet Inbox instalado não oferece conexões de agentes. É necessário atualizar o ANet Inbox para a versão 0.2.0 ou posterior.",
  "anetComponents.agents.availability.failed":
    "Não foi possível ler as conexões de agentes. {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}, em {path}.",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code, em {path}.",
  "anetComponents.agents.claude.missing":
    "O Claude Code não foi encontrado neste computador. Ainda assim, é possível preparar as configurações para ele.",
  "anetComponents.agents.settings.error":
    "Não foi possível ler o arquivo de configurações {path}: {detail}",
  "anetComponents.agents.binaryMissing":
    "Os hooks instalados chamam um programa que não existe mais. Para repará-los, é necessário atualizá-los.",
  "anetComponents.agents.inboxStopped":
    "O ANet Inbox não está em execução. Até que ele seja iniciado, o Claude Code pergunta no terminal.",
  "anetComponents.agents.switch.decisions": "Decisões nos dispositivos pareados",
  "anetComponents.agents.switch.decisions.description":
    "Solicitações de permissão, perguntas e aprovações de plano do Claude Code são enviadas aos dispositivos pareados. Sem resposta, o Claude Code pergunta no terminal.",
  "anetComponents.agents.switch.progress": "Progresso e mensagens",
  "anetComponents.agents.switch.progress.description":
    "Cada turno de uma sessão do Claude Code se torna uma tarefa com seus marcos e resultado, e as mensagens do proprietário chegam à sessão.",
  "anetComponents.agents.switch.tools": "Ferramentas para o agente",
  "anetComponents.agents.switch.tools.description":
    "Registra o servidor MCP do ANet Inbox para o Claude Code, para que o próprio agente possa enviar avisos, fazer perguntas e relatar suas tarefas.",
  "anetComponents.agents.partial": "Parcialmente instalado",
  "anetComponents.agents.update.description":
    "As conexões instaladas diferem das desta versão do ANet Inbox.",
  "anetComponents.agents.update.hooks": "Atualizar hooks",
  "anetComponents.agents.update.mcp": "Atualizar registro MCP",
  "anetComponents.agents.confirm.title.hooksInstall": "Instalar os hooks do ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUninstall": "Remover os hooks do ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUpdate": "Atualizar os hooks do ANet Inbox",
  "anetComponents.agents.confirm.title.mcpInstall": "Registrar o servidor MCP do ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUninstall": "Remover o servidor MCP do ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUpdate": "Atualizar o servidor MCP do ANet Inbox",
  "anetComponents.agents.confirm.description":
    "O ANet Inbox informa exatamente a alteração a seguir. Todas as demais entradas e configurações são mantidas.",
  "anetComponents.agents.confirm.replanned":
    "Os arquivos mudaram depois que a alteração foi preparada, e nada foi aplicado. Esta é a nova alteração.",
  "anetComponents.agents.confirm.apply": "Aplicar alteração",
  "anetComponents.agents.change.file": "Arquivo",
  "anetComponents.agents.change.profiles": "Perfis",
  "anetComponents.agents.change.scope": "Escopo",
  "anetComponents.agents.change.backup": "Uma cópia do arquivo atual é mantida ao lado dele.",
  "anetComponents.agents.change.nothing":
    "Nenhuma alteração: a configuração já está conforme solicitado.",
  "anetComponents.agents.change.remove": "Entradas a remover: {count}",
  "anetComponents.agents.change.add": "Entradas a adicionar: {count}",
  "anetComponents.agents.change.run": "Comandos a executar: {count}",
  "anetComponents.agents.change.entry": "perfil {profile}, tempo limite {timeout} s",
  "anetComponents.agents.change.async": "executado em segundo plano",
  "anetComponents.agents.outcome.done": "A alteração foi aplicada.",
  "anetComponents.agents.outcome.failed": "A alteração não foi aplicada. {detail}",
  "anetComponents.agents.outcome.unavailable":
    "O ANet Inbox não pode fazer esta alteração. {detail}",
  "anetComponents.agents.outcome.busy":
    "Outra alteração está em andamento. Tente novamente quando ela terminar.",
};
