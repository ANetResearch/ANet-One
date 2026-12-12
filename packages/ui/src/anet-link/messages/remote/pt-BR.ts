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
};
