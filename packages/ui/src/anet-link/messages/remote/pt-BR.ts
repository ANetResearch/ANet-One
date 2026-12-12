/** Brazilian Portuguese copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesPtBR: Record<string, string> = {
  "anetLink.section.computers": "Computadores",

  "anetLink.computers.title": "Outros computadores",
  "anetLink.computers.description":
    "Computadores a cujo ANet Inbox este computador se juntou. As tarefas dos agentes deles aparecem em Tarefas e as solicitações em Aprovações pendentes; o ANet Inbox de cada computador decide as próprias solicitações.",
  "anetLink.computers.loading": "Carregando os outros computadores",
  "anetLink.computers.offline":
    "O ANet Inbox não está disponível. Não é possível ler os outros computadores.",
  "anetLink.computers.unsupported":
    "Outros computadores exigem o ANet Inbox 0.3.0 ou posterior. A versão instalada não os oferece.",
  "anetLink.computers.empty": "Este computador não se juntou a outro computador.",
  "anetLink.computers.readOnly":
    "Computadores são adicionados, verificados e removidos no próprio computador. A lista é exibida para referência.",
  "anetLink.computers.add": "Adicionar um computador",
  "anetLink.computers.kind.own": "Meu computador",
  "anetLink.computers.kind.peer": "Computador de outra pessoa",
  "anetLink.computers.openTasks": "Tarefas abertas: {count}",
  "anetLink.computers.waiting": "Aguardando decisão: {count}",
  "anetLink.computers.joinedAt": "Associado {time}",
  "anetLink.computers.ownAid": "AID deste computador",
  "anetLink.computers.copyAid": "Copiar AID",
  "anetLink.computers.aidCopied": "AID copiado",
  "anetLink.computers.copyCommands": "Copiar comandos",
  "anetLink.computers.commandsCopied": "Comandos copiados",
  "anetLink.computers.check": "Verificar",
  "anetLink.computers.checkHint":
    "Contata o computador e declara este computador a ele como computador do contrato 1.1.",
  "anetLink.computers.checking": "Contatando o computador. Isso pode levar até 20 segundos.",
  "anetLink.computers.checked": "Acessível: ANet Inbox {version}, contrato {contract}.",
  "anetLink.computers.registered": "Este computador está registrado lá com o contrato {contract}.",
  "anetLink.computers.unknownValue": "não informado",
  "anetLink.computers.refresh": "Atualizar tarefas",
  "anetLink.computers.refreshing":
    "Lendo as tarefas do computador. Isso pode levar até 20 segundos.",
  "anetLink.computers.refreshed": "Tarefas lidas: {count}.",
  "anetLink.computers.remove": "Remover",
  "anetLink.computers.removeConfirm.title": "Remover {name}?",
  "anetLink.computers.removeConfirm.description":
    "Este computador sai do grupo de dispositivos de {name}. A cópia das tarefas e conversas de {name} é excluída, e as respostas e mensagens ainda não entregues são retiradas. {name} mantém este computador no grupo até que ele seja removido lá também.",
  "anetLink.computers.removeConfirm.keep": "Manter",
  "anetLink.computers.removeConfirm.action": "Remover computador",
  "anetLink.computers.removed": "{name} foi removido.",
  "anetLink.computers.actionFailed": "Não foi possível concluir a ação. Tente novamente.",

  "anetLink.computers.refusal.bad_pair":
    "O ANet Inbox não aceitou o texto de pareamento. O formato está incorreto ou ele pertence a este computador.",
  "anetLink.computers.refusal.bad_aid":
    "O ANet Inbox não aceitou o AID. O formato está incorreto ou ele pertence a este computador.",
  "anetLink.computers.refusal.no_window":
    "A janela de pareamento foi fechada. Execute anet-inbox pair novamente no outro computador.",
  "anetLink.computers.refusal.node_unavailable": "O nó anet deste computador não está em execução.",
  "anetLink.computers.refusal.node_refused":
    "O nó anet deste computador não aceitou o outro computador.",
  "anetLink.computers.refusal.timeout":
    "O outro computador não respondeu em 20 segundos. Verifique se o nó anet e o ANet Inbox dele estão em execução.",
  "anetLink.computers.refusal.unreachable":
    "Não é possível acessar o outro computador. Verifique se o nó anet e o ANet Inbox dele estão em execução.",
  "anetLink.computers.refusal.refused":
    "O outro computador recusou. Um texto de pareamento só é aceito enquanto a janela de pareamento estiver aberta.",
  "anetLink.computers.refusal.unknown_request":
    "Este computador não pertence mais àquele computador.",
  "anetLink.computers.refusal.unsupported": "O ANet Inbox instalado não oferece este recurso.",
  "anetLink.computers.refusal.remote_read_only": "Isso pode ser alterado no próprio computador.",
  "anetLink.computers.refusal.other": "O ANet Inbox recusou a solicitação ({reason}).",

  "anetLink.computers.addDialog.description":
    "Este computador se junta ao ANet Inbox de outro computador e passa a mostrar as tarefas e solicitações dos agentes dele.",
  "anetLink.computers.addDialog.own": "Meu computador",
  "anetLink.computers.addDialog.peer": "Computador de outra pessoa",
  "anetLink.computers.addDialog.install.title": "1. Instalar o ANet Inbox no outro computador",
  "anetLink.computers.addDialog.install.text":
    "Em um computador Linux sem o ANet One, estes comandos baixam o script de instalação e o arquivo de somas de verificação da versão, verificam o script com elas, exibem o script para leitura e o executam. Continue somente se a verificação indicar OK. O script verifica da mesma forma o programa que baixa e pede confirmação antes de instalar qualquer coisa. O computador precisa de um nó anet, versão 0.3.9 ou posterior, inicializado e em execução.",
  "anetLink.computers.addDialog.install.setup":
    "Em seguida, declare o ANet Inbox no nó e inicie-o no login:",
  "anetLink.computers.addDialog.install.withANetOne":
    "Em um computador com o ANet One, o ANet Inbox é instalado pela seção Componentes da página ANet.",
  "anetLink.computers.addDialog.pair.title": "2. Exibir o texto de pareamento no outro computador",
  "anetLink.computers.addDialog.pair.text":
    "O comando abre uma janela de pareamento por três minutos e imprime o texto de pareamento. Com --minutes 10 a janela fica aberta por dez minutos.",
  "anetLink.computers.addDialog.paste.title": "3. Colar o texto de pareamento",
  "anetLink.computers.addDialog.paste.label": "Texto de pareamento",
  "anetLink.computers.addDialog.problem.format": "Este não é um texto de pareamento do ANet Inbox.",
  "anetLink.computers.addDialog.problem.expired":
    "A janela de pareamento foi fechada. Execute anet-inbox pair novamente no outro computador.",
  "anetLink.computers.addDialog.problem.own": "Este é o texto de pareamento deste computador.",
  "anetLink.computers.addDialog.confirm.title": "Computador ao qual se juntar",
  "anetLink.computers.addDialog.confirm.name": "Nome",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "Sem nome",
  "anetLink.computers.addDialog.confirm.remaining": "A janela de pareamento fecha {time}.",
  "anetLink.computers.addDialog.confirm.compare":
    "Antes de se juntar, compare o nome e o AID com os exibidos no outro computador.",
  "anetLink.computers.addDialog.confirm.already":
    "Este computador já pertence a {name}. Juntar-se novamente renova a associação.",
  "anetLink.computers.addDialog.join": "Juntar-se",
  "anetLink.computers.addDialog.joining": "Juntando-se",
  "anetLink.computers.joined": "Este computador se juntou a {name}.",
  "anetLink.computers.addDialog.peer.text":
    "Outra pessoa pode permitir, por meio de uma autorização de colaborador, que este computador trabalhe com os agentes de determinadas threads no computador dela. Informe a essa pessoa o AID deste computador. Depois que a autorização for feita, digite o AID do computador dela e um nome para ele.",
  "anetLink.computers.addDialog.peer.aid": "AID do outro computador",
  "anetLink.computers.addDialog.peer.aidInvalid": "Um AID tem 59 caracteres e começa com bafy.",
  "anetLink.computers.addDialog.peer.aidOwn": "Este é o AID deste computador.",
  "anetLink.computers.addDialog.peer.aidAlready": "Este computador já lista {name} com este AID.",
  "anetLink.computers.addDialog.peer.name": "Nome",
  "anetLink.computers.addDialog.peer.nameInvalid": "Um nome tem de 1 a 32 bytes.",
  "anetLink.computers.addDialog.peer.limits":
    "Solicitações do computador de outra pessoa só podem ser permitidas aqui se forem de baixo risco e apenas uma vez. O ANet Inbox dessa pessoa decide o que este computador vê e pode fazer.",
  "anetLink.computers.addDialog.peer.add": "Adicionar computador",
  "anetLink.computers.addDialog.peer.added": "{name} foi adicionado.",

  "anetLink.approvals.peerLowRiskOnly":
    "Esta solicitação vem do computador de outra pessoa. Somente as solicitações de baixo risco dele podem ser permitidas, e apenas uma vez.",
  "anetLink.remoteTasks.filter.label": "Computador",
  "anetLink.remoteTasks.filter.all": "Todos os computadores",
  "anetLink.remoteTasks.filter.this": "Este computador",
  "anetLink.remoteTasks.unsupported":
    "As tarefas de outros computadores exigem o ANet Inbox 0.3.0 ou posterior. A versão instalada não as oferece.",
  "anetLink.remoteTasks.newTask": "Nova tarefa",
  "anetLink.remoteTasks.newTask.title": "Nova tarefa em outro computador",
  "anetLink.remoteTasks.newTask.description":
    "O ANet Inbox entrega a tarefa ao computador escolhido, cujos agentes do thread a assumem. A tarefa aparece nesta lista quando esse computador a informa.",
  "anetLink.remoteTasks.newTask.computer": "Computador",
  "anetLink.remoteTasks.newTask.peerNote":
    "O computador de outra pessoa só aceita novas tarefas nos threads em que o proprietário permite que este computador envie tarefas.",
  "anetLink.remoteTasks.newTask.thread": "Thread",
  "anetLink.remoteTasks.newTask.threadHint":
    "Deixe em branco para usar o thread padrão desse computador.",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "Um nome de thread tem de 1 a 32 caracteres: letras, dígitos e . _ : -",
  "anetLink.remoteTasks.newTask.text": "Tarefa",
  "anetLink.remoteTasks.newTask.submit": "Enviar tarefa",
  "anetLink.remoteTasks.newTask.sending": "Enviando",
  "anetLink.remoteTasks.newTask.sent": "A tarefa foi colocada na fila para {computer}.",
  "anetLink.remoteTasks.detail.reading":
    "Lendo a tarefa de {computer}. Isso pode levar até 20 segundos.",
  "anetLink.remoteTasks.detail.readAgain": "Ler novamente de {computer}",
  "anetLink.remoteTasks.detail.copyShown": "A cópia exibida é a última recebida.",
  "anetLink.remoteTasks.detail.noCopy": "Este computador não tem cópia da tarefa.",
  "anetLink.remoteTasks.detail.missing":
    "Este computador não tem cópia da tarefa, e o outro computador não a lista.",
  "anetLink.remoteTasks.ask.answering": "Resposta enviada. Aguardando a confirmação de {computer}.",
  "anetLink.remoteTasks.ask.answered": "{computer} aceitou a resposta.",
  "anetLink.remoteTasks.ask.expired": "A solicitação expirou.",
  "anetLink.remoteTasks.ask.refused": "{computer} não aceita mais respostas deste computador.",
  "anetLink.remoteTasks.ask.closed": "Decidida ou retirada em outro lugar.",
  "anetLink.remoteTasks.ask.closedBy": "Decidida em {device}.",
  "anetLink.remoteTasks.ownerElsewhere": "Enviado de outro dispositivo do proprietário",
  "anetLink.remoteTasks.sent.sent": "Na fila para {computer}",
  "anetLink.remoteTasks.sent.delivered": "Entregue a {computer}",
  "anetLink.remoteTasks.sent.refused": "Recusado por {computer}",
  "anetLink.remoteTasks.sent.failed": "Não entregue a {computer}",
  "anetLink.remoteTasks.sent.cancel": "Cancelamento solicitado",
  "anetLink.remoteTasks.message.queued": "A mensagem foi colocada na fila para {computer}.",
  "anetLink.remoteTasks.cancel.queued":
    "A solicitação de cancelamento foi colocada na fila para {computer}.",
  "anetLink.remoteTasks.cancelConfirm.description":
    "O ANet Inbox pede a {computer} que cancele a tarefa. O agente desse computador para quando ele aceita a solicitação.",
  "anetLink.remoteTasks.refusal.unknown_request":
    "O ANet Inbox não conhece esta tarefa ou este computador.",
  "anetLink.remoteTasks.refusal.not_owner":
    "O outro computador não aceita esta ação deste computador.",
  "anetLink.remoteTasks.refusal.task_ended":
    "A tarefa terminou, e o outro computador não inicia tarefas de acompanhamento.",
  "anetLink.remoteTasks.refusal.timeout": "O outro computador não respondeu em 20 segundos.",
  "anetLink.remoteTasks.refusal.unreachable": "Não é possível acessar o outro computador.",
  "anetLink.remoteTasks.refusal.refused": "O outro computador recusou a solicitação.",
  "anetLink.remoteTasks.refusal.node_unavailable":
    "O nó anet deste computador não está em execução.",
  "anetLink.remoteTasks.refusal.bad_text": "O texto está vazio.",
  "anetLink.remoteTasks.refusal.unsupported": "O ANet Inbox instalado não oferece este recurso.",
  "anetLink.remoteTasks.refusal.other": "O ANet Inbox recusou a solicitação ({reason}).",

  "anetLink.section.collaborators": "Colaboradores",
  "anetLink.collaborators.title": "Colaboradores",
  "anetLink.collaborators.description":
    "Uma autorização de colaborador permite que o computador de outra pessoa trabalhe com os agentes de threads determinados deste computador: ver suas tarefas, responder uma vez às suas solicitações de baixo risco, enviar mensagens às suas tarefas ou dar a eles novas tarefas. Uma autorização termina em no máximo 30 dias e pode ser revogada a qualquer momento.",
  "anetLink.collaborators.unsupported":
    "Os colaboradores exigem o ANet Inbox 0.3.0 ou posterior. A versão instalada não os oferece.",
  "anetLink.collaborators.offline":
    "O ANet Inbox não está disponível. Não é possível ler os colaboradores.",
  "anetLink.collaborators.loading": "Carregando os colaboradores",
  "anetLink.collaborators.readOnly":
    "As autorizações são criadas e revogadas no próprio computador. A lista é exibida para referência.",
  "anetLink.collaborators.theirSide.title": "No computador do colaborador",
  "anetLink.collaborators.theirSide.text":
    "O colaborador adiciona este computador como computador de outra pessoa: no ANet One, em ANet > Computadores > Adicionar um computador, com o AID deste computador, ou, apenas com o ANet Inbox, executando este comando.",
  "anetLink.collaborators.add": "Adicionar um colaborador",
  "anetLink.collaborators.showAll": "Mostrar tudo",
  "anetLink.collaborators.empty": "Nenhuma autorização de colaborador está em vigor.",
  "anetLink.collaborators.emptyAll":
    "Este computador não criou nenhuma autorização de colaborador.",
  "anetLink.collaborators.threads": "Threads",
  "anetLink.collaborators.mayList": "Permitido: {may}",
  "anetLink.collaborators.may.view": "Ver tarefas",
  "anetLink.collaborators.may.answer": "Responder solicitações",
  "anetLink.collaborators.may.message": "Enviar mensagens",
  "anetLink.collaborators.may.submit": "Dar novas tarefas",
  "anetLink.collaborators.may.other": "Outro",
  "anetLink.collaborators.mayHint.view":
    "As tarefas, solicitações pendentes e mensagens destes threads.",
  "anetLink.collaborators.mayHint.answer": "Somente solicitações de baixo risco, uma vez cada.",
  "anetLink.collaborators.mayHint.message":
    "Mensagens às suas tarefas; o agente as recebe marcadas como palavras de um colaborador.",
  "anetLink.collaborators.mayHint.submit":
    "Novas tarefas nestes threads, que o colaborador também pode cancelar.",
  "anetLink.collaborators.state.active": "Em vigor até {time}",
  "anetLink.collaborators.state.expired": "Expirou em {time}",
  "anetLink.collaborators.state.revoked": "Revogada em {time}",
  "anetLink.collaborators.revoke": "Revogar",
  "anetLink.collaborators.revokeConfirm.title": "Revogar a autorização de {name}?",
  "anetLink.collaborators.revokeConfirm.description":
    "{name} não poderá mais ver nem agir nestes threads. As entregas ainda pendentes para {name} são retiradas, e o computador de {name} sai da lista de permissões do nó anet quando nenhuma outra autorização precisar dele.",
  "anetLink.collaborators.revokeConfirm.keep": "Manter",
  "anetLink.collaborators.revokeConfirm.action": "Revogar autorização",
  "anetLink.collaborators.revoked": "A autorização de {name} foi revogada.",
  "anetLink.collaborators.created": "A autorização de {name} está em vigor.",
  "anetLink.collaborators.actionFailed": "Não foi possível concluir a ação. Tente novamente.",
  "anetLink.collaborators.form.title": "Adicionar um colaborador",
  "anetLink.collaborators.form.description":
    "A autorização se aplica somente aos threads indicados. Enquanto estiver em vigor, o computador do colaborador fica na lista de permissões do nó anet deste computador.",
  "anetLink.collaborators.form.aid": "AID do computador do colaborador",
  "anetLink.collaborators.form.label": "Nome do colaborador",
  "anetLink.collaborators.form.threads": "Threads",
  "anetLink.collaborators.form.threadsHint":
    "De 1 a 16 nomes de thread, separados por vírgulas ou espaços, como claude:anet-card. Cada nome tem de 1 a 32 caracteres: letras, dígitos e . _ : -",
  "anetLink.collaborators.form.may": "Permissões",
  "anetLink.collaborators.form.days": "Duração",
  "anetLink.collaborators.form.duration.1": "1 dia",
  "anetLink.collaborators.form.duration.7": "7 dias",
  "anetLink.collaborators.form.duration.14": "14 dias",
  "anetLink.collaborators.form.duration.30": "30 dias",
  "anetLink.collaborators.form.limits":
    "Um colaborador só pode permitir solicitações de baixo risco, e apenas uma vez. As solicitações de risco maior continuam cabendo ao proprietário.",
  "anetLink.collaborators.form.create": "Criar autorização",
  "anetLink.collaborators.form.creating": "Criando",
  "anetLink.collaborators.problem.aid": "Um AID tem 59 caracteres e começa com bafy.",
  "anetLink.collaborators.problem.aid_own": "Este é o AID deste computador.",
  "anetLink.collaborators.problem.aid_device":
    "Este AID pertence a um dispositivo do grupo do proprietário, que não precisa de autorização.",
  "anetLink.collaborators.problem.label": "O nome é obrigatório.",
  "anetLink.collaborators.problem.thread":
    "{thread} não é um nome de thread. Um nome de thread tem de 1 a 32 caracteres: letras, dígitos e . _ : -",
  "anetLink.collaborators.problem.threads": "Uma autorização indica de 1 a 16 threads.",
  "anetLink.collaborators.problem.may": "É necessária pelo menos uma permissão.",
  "anetLink.collaborators.problem.duration": "Uma autorização dura de 1 a 30 dias.",
  "anetLink.collaborators.refusal.bad_grant": "O ANet Inbox não aceitou a autorização.",
  "anetLink.collaborators.refusal.node_unavailable":
    "O nó anet deste computador não está em execução.",
  "anetLink.collaborators.refusal.node_refused":
    "O nó anet deste computador não aceitou o computador do colaborador.",
  "anetLink.collaborators.refusal.unknown_request": "A autorização não está mais em vigor.",
  "anetLink.collaborators.refusal.unsupported": "O ANet Inbox instalado não oferece colaboradores.",
  "anetLink.collaborators.refusal.remote_read_only":
    "As autorizações são criadas e revogadas no próprio computador.",
  "anetLink.collaborators.refusal.other": "O ANet Inbox recusou a solicitação ({reason}).",
};
