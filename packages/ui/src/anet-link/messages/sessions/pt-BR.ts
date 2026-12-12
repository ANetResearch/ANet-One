/** Brazilian Portuguese copy of the ANet page's sessions (keys as in en-US.ts). */
export const anetLinkSessionsMessagesPtBR: Record<string, string> = {
  "anetLink.answer.form.sessionScope": "Permitir nesta sessão",
  "anetLink.answer.form.sessionScopeHint":
    "O ANet Inbox passará a permitir esta ferramenta pelo restante da sessão sem perguntar novamente; para um comando de shell, somente o mesmo comando.",
  "anetLink.sessions.status.working": "Em andamento",
  "anetLink.sessions.status.waiting": "Aguardando você",
  "anetLink.sessions.status.idle": "Ociosa",
  "anetLink.sessions.status.ended": "Encerrada",
  "anetLink.sessions.status.unreachable": "{computer} inacessível desde {time}",
  "anetLink.sessions.status.unreachableNever": "{computer} inacessível",
  "anetLink.sessions.thisComputer": "Este computador",
  "anetLink.sessions.currentTool": "Ferramenta em execução",
  "anetLink.sessions.lastReply": "Última resposta",
  "anetLink.sessions.loading": "Carregando a sessão",
  "anetLink.sessions.missing": "O ANet Inbox não mantém mais esta sessão.",
  "anetLink.sessions.offline": "O ANet Inbox não está disponível. Não é possível ler a sessão.",
  "anetLink.sessions.unreachable":
    "Não é possível acessar {computer} no momento. Não é possível ler a sessão.",
  "anetLink.sessions.unsupported": "O ANet Inbox de {computer} não fornece detalhes das sessões.",
  "anetLink.sessions.asOf": "Dados de {time}",
  "anetLink.sessions.turnCount": "Turnos: {count}",
  "anetLink.sessions.tab.turns": "Turnos",
  "anetLink.sessions.tab.conversation": "Conversa",
  "anetLink.sessions.turn": "Turno {n}",
  "anetLink.sessions.turn.system": "Iniciado pelo ambiente do agente",
  "anetLink.sessions.turn.prompt": "Instrução",
  "anetLink.sessions.turn.details": "Detalhes",
  "anetLink.sessions.turns.empty": "Nenhum turno registrado nesta sessão.",
  "anetLink.sessions.turns.older": "Mostrar turnos anteriores",
  "anetLink.sessions.ask.forSession": "para esta sessão",
  "anetLink.sessions.transcript.loading": "Carregando a conversa",
  "anetLink.sessions.transcript.empty": "A conversa ainda não tem entradas.",
  "anetLink.sessions.transcript.older": "Mostrar entradas anteriores",
  "anetLink.sessions.transcript.off":
    "A transcrição compacta está desativada no ANet Inbox de {computer}. Para ativá-la, execute {command} nesse computador.",
  "anetLink.sessions.transcript.offHint":
    "A transcrição compacta mostra as instruções, as respostas e as chamadas de ferramentas de uma sessão. O ANet Inbox a lê sob demanda do arquivo de transcrição do próprio agente, mascara segredos e não mantém cópia.",
  "anetLink.sessions.transcript.gone":
    "O arquivo de transcrição desta sessão não existe mais em {computer}.",
  "anetLink.sessions.transcript.missing": "O ANet Inbox de {computer} não mantém mais esta sessão.",
  "anetLink.sessions.transcript.unsupported":
    "O ANet Inbox de {computer} não fornece transcrições.",
  "anetLink.sessions.transcript.cut": "Abreviado",
  "anetLink.sessions.transcript.subagent": "Trabalho do subagente ({count} entradas)",
  "anetLink.sessions.transcript.tool.running": "Em execução",
  "anetLink.sessions.transcript.tool.done": "Concluída",
  "anetLink.sessions.transcript.tool.error": "Falhou",
  "anetLink.sessions.transcript.tool.denied": "Recusada",
  "anetLink.sessions.transcript.entry.loading": "Carregando os detalhes",
  "anetLink.sessions.transcript.entry.failed": "Não foi possível ler os detalhes.",
  "anetLink.sessions.transcript.entry.input": "Entrada",
  "anetLink.sessions.transcript.entry.inputCut": "A entrada está abreviada.",
  "anetLink.sessions.transcript.entry.diff": "Alterações",
  "anetLink.sessions.transcript.entry.output": "Saída",
  "anetLink.sessions.transcript.entry.outputHidden": "Saída não compartilhada",
  "anetLink.sessions.transcript.entry.outputHiddenHint":
    "O ANet Inbox compartilha a saída das ferramentas somente quando a chave transcripts_tool_output está ativada.",
  "anetLink.sessions.message.label": "Mensagem para a sessão",
  "anetLink.sessions.message.placeholderIdle": "Escreva uma mensagem para a sessão",
  "anetLink.sessions.message.placeholderResume": "Escreva a próxima instrução",
  "anetLink.sessions.message.idleNote": "A sessão não está executando nenhum turno.",
  "anetLink.sessions.message.idleHint":
    "O ANet Inbox entrega a mensagem quando a sessão executar o próximo turno em {computer}. Para continuar a sessão a partir deste computador, a chave resume do ANet Inbox precisa estar ativada em {computer}.",
  "anetLink.sessions.resume.action": "Continuar em {computer}",
  "anetLink.sessions.resume.note": "A instrução inicia o próximo turno desta sessão.",
  "anetLink.sessions.resume.hint":
    "O ANet Inbox de {computer} continua a sessão em segundo plano com esta instrução. As solicitações dessa execução são enviadas aos dispositivos do proprietário.",
  "anetLink.sessions.resume.resumed": "A sessão continua em {computer}.",
  "anetLink.sessions.resume.input": "O texto foi entregue ao turno em andamento.",
  "anetLink.sessions.resume.sent":
    "A instrução foi colocada na fila para {computer}. A sessão continuará lá quando o ANet Inbox a aceitar.",
  "anetLink.sessions.resume.off":
    "O ANet Inbox de {computer} não continua sessões sob solicitação. A chave resume da política de roteamento habilita esse recurso.",
  "anetLink.sessions.resume.busy":
    "A sessão está em uso em um terminal de {computer}. Continue-a lá.",
  "anetLink.sessions.resume.unknown": "O ANet Inbox de {computer} não mantém mais esta sessão.",
  "anetLink.sessions.resume.refused": "O ANet Inbox não aceitou a instrução ({reason}).",
};
