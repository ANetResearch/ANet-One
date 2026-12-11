/** Textos em português das seções "Serviços" e "Modelos" da página ANet. */
export const anetServicesMessagesPtBR: Record<string, string> = {
  "anetLink.section.overview": "Visão geral",
  "anetServices.section.services": "Serviços",
  "anetServices.section.devices": "Dispositivos",
  "anetServices.section.models": "Modelos",
  "anetServices.section.data": "Dados",
  "anetServices.section.diagnostics": "Diagnóstico",

  "anetServices.checking": "Conectando ao núcleo local",
  "anetServices.loading": "Carregando",

  "anetServices.change.failed":
    "Não foi possível enviar a alteração ao núcleo local. Tente novamente.",

  "anetServices.offline.notInstalled.title": "Os serviços locais não estão em execução",
  "anetServices.offline.notInstalled.description":
    "O núcleo local do ANet One não está em execução neste computador. O estado dele e as ações para iniciá-lo estão em Componentes.",
  "anetServices.offline.unsupported.title":
    "Os serviços locais não estão disponíveis neste sistema",
  "anetServices.offline.unsupported.description":
    "Os serviços locais do ANet One são executados no macOS. Neste sistema, o ANet One não inclui o núcleo local; por isso, dispositivos, modelos locais, dados e diagnóstico são gerenciados em um Mac.",
  "anetServices.offline.unavailable.title": "O núcleo local não responde",
  "anetServices.offline.unavailable.description":
    "O núcleo local está presente, mas não respondeu. Ele pode estar iniciando ou reiniciando.",
  "anetServices.offline.reason": "Motivo: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "falha na conexão",
  "anetServices.offline.failure.timeout": "sem resposta a tempo",
  "anetServices.offline.failure.bad-response": "resposta inesperada",
  "anetServices.offline.failure.core-error": "o núcleo local informou um erro",
  "anetServices.offline.recheck": "Verificar novamente",
  "anetServices.offline.openComponents": "Abrir Componentes",

  "anetServices.older.notice":
    "O núcleo local em uso ({version}) é anterior à interface de núcleo local 1.0. Usuários autorizados, limites, uso por chamador e configuração do nó ficam disponíveis depois que o núcleo local for atualizado com o ANet One.",
  "anetServices.older.unknownVersion": "versão desconhecida",

  "anetServices.readOnly":
    "As configurações dos serviços locais só podem ser alteradas no próprio computador.",

  "anetServices.older.action":
    "O núcleo local em uso não oferece suporte a esta alteração. Ela fica disponível depois que o núcleo local for atualizado com o ANet One.",

  "anetServices.confirm.cancel": "Cancelar",
  "anetServices.confirm.public.title": "Oferecer {service} a todos",
  "anetServices.confirm.public.consequence":
    "Qualquer usuário da ANet poderá chamar este serviço neste computador, dentro dos limites para outros usuários da ANet.",
  "anetServices.confirm.public.action": "Oferecer a todos",
  "anetServices.confirm.revoke.title": "Revogar o acesso de {name}",
  "anetServices.confirm.revoke.consequence":
    "{name} não poderá mais chamar {service} neste computador.",
  "anetServices.confirm.revoke.action": "Revogar",
  "anetServices.confirm.select.title": "Mudar para {model}",
  "anetServices.confirm.select.consequence":
    "O modelo local em execução é interrompido; as chamadas que o usam aguardam até o novo modelo iniciar.",
  "anetServices.confirm.select.action": "Mudar de modelo",
  "anetServices.confirm.revokeDevice.title": "Remover {name}",
  "anetServices.confirm.revokeDevice.consequence":
    "O dispositivo não poderá mais usar os serviços locais deste computador. Para usá-lo novamente, pareie-o outra vez.",
  "anetServices.confirm.revokeDevice.action": "Remover dispositivo",
  "anetServices.confirm.clearKey.title": "Remover a chave de {name}",
  "anetServices.confirm.clearKey.consequence":
    "Os serviços que usam este provedor deixam de funcionar até que uma chave seja informada novamente.",
  "anetServices.confirm.clearKey.action": "Remover chave",
  "anetServices.confirm.deleteMemory.title": "Excluir esta entrada",
  "anetServices.confirm.deleteMemory.consequence":
    "A entrada é removida da memória pessoal deste computador. Esta ação não pode ser desfeita.",
  "anetServices.confirm.deleteRecording.title": "Excluir {name}",
  "anetServices.confirm.deleteRecording.consequence":
    "O arquivo é removido deste computador. Esta ação não pode ser desfeita.",
  "anetServices.confirm.delete.action": "Excluir",
  "anetServices.confirm.stopNode.title": "Parar o nó anet",
  "anetServices.confirm.stopNode.consequence":
    "Os serviços compartilhados com usuários autorizados ou com todos não podem ser acessados na ANet até que o nó seja iniciado novamente.",
  "anetServices.confirm.stopNode.action": "Parar nó",

  "anetServices.inference.title": "Inferência local",
  "anetServices.inference.description":
    "O modelo de linguagem grande que o núcleo local executa neste computador. A escolha e o download de modelos ficam em Modelos.",
  "anetServices.inference.state.absent": "Não instalado",
  "anetServices.inference.state.installing": "Instalando",
  "anetServices.inference.state.installed": "Parado",
  "anetServices.inference.state.starting": "Iniciando",
  "anetServices.inference.state.running": "Em execução",
  "anetServices.inference.state.failed": "Falhou",
  "anetServices.inference.phase.environment": "Criando o ambiente de execução",
  "anetServices.inference.phase.runtime": "Instalando o runtime MLX",
  "anetServices.inference.phase.download": "Baixando o modelo",
  "anetServices.inference.phase.loading": "Carregando o modelo",
  "anetServices.inference.model": "Modelo: {model} ({size})",
  "anetServices.inference.noModel": "Nenhum modelo selecionado",
  "anetServices.inference.start": "Iniciar",
  "anetServices.inference.stop": "Parar",
  "anetServices.inference.install": "Instalar",
  "anetServices.inference.failure": "Motivo informado pelo núcleo local: {detail}",
  "anetServices.inference.autostart": "Carregar o modelo quando o núcleo local iniciar",
  "anetServices.inference.autostart.description":
    "Carrega o modelo selecionado sempre que o núcleo local inicia, inclusive no login.",
  "anetServices.inference.chatUsesLocal": "Usar o modelo local no serviço de chat",
  "anetServices.inference.chatUsesLocal.description":
    "Define o mecanismo do serviço de chat. Ao desativar, é selecionado o primeiro outro mecanismo que estiver pronto.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "O serviço de chat deste núcleo local não oferece o modelo local.",

  "anetServices.node.title": "Oferecer na ANet",
  "anetServices.node.description":
    "O nó anet deste computador. Os serviços compartilhados com usuários autorizados ou com todos são oferecidos por meio dele.",
  "anetServices.node.state": "Nó",
  "anetServices.node.state.online": "Em execução, registrado",
  "anetServices.node.state.connecting": "Em execução, conectando ao hub",
  "anetServices.node.state.running": "Em execução, não registrado",
  "anetServices.node.state.stopped": "Não está em execução",
  "anetServices.node.aid": "AID do nó",
  "anetServices.node.noAid": "Ainda sem identidade",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "Registrado",
  "anetServices.node.hub.connecting": "Conectando",
  "anetServices.node.hub.unregistered": "Não registrado",
  "anetServices.node.hub.none": "Nenhum hub configurado",
  "anetServices.node.offered": "Recursos oferecidos",
  "anetServices.node.setup": "Configurar e ficar on-line",
  "anetServices.node.setupRunning": "Configurando",
  "anetServices.node.setupAgain": "Configurar novamente",
  "anetServices.node.setupComplete": "Todas as etapas foram concluídas. O nó está on-line na ANet.",
  "anetServices.node.setupIncomplete":
    "Algumas etapas não foram concluídas. Cada etapa abaixo informa o que é necessário.",
  "anetServices.node.copyCommand": "Copiar comando",
  "anetServices.node.commandCopied": "Comando copiado",
  "anetServices.node.setupOlder":
    "Configurar o nó pelo ANet One requer uma versão mais recente do núcleo local.",
  "anetServices.node.outcome.ok": "já pronto",
  "anetServices.node.outcome.done": "concluído",
  "anetServices.node.outcome.needs_action": "requer ação",
  "anetServices.node.outcome.failed": "falhou",
  "anetServices.node.outcome.skipped": "ignorado",
  "anetServices.node.step.installed": "anet instalado",
  "anetServices.node.step.identity": "Identidade",
  "anetServices.node.step.hub": "Registro no hub",
  "anetServices.node.step.running": "Nó em execução",
  "anetServices.node.step.capabilities": "Recursos declarados",
  "anetServices.node.reason.anet_not_installed":
    "O comando anet não está instalado neste computador.",
  "anetServices.node.reason.hub_required":
    "Este nó ainda não entrou em um hub. Informe abaixo um nome para o nó e o endereço do hub.",
  "anetServices.node.reason.name_required":
    "Informe abaixo um nome para este nó para entrar no hub.",
  "anetServices.node.reason.bad_hub": "O endereço do hub deve ser um endereço https.",
  "anetServices.node.reason.bad_name": "O nome do nó deve ter de 1 a 64 caracteres.",
  "anetServices.node.reason.hub_pending":
    "O nó entrou no hub e aguarda admissão. A entrada é concluída automaticamente.",
  "anetServices.node.reason.hub_admission_pending":
    "Este hub admite nós por AID. Envie a linha abaixo ao operador do hub; a entrada é concluída automaticamente em seguida.",
  "anetServices.node.reason.node_not_running": "Não foi possível iniciar o nó anet.",
  "anetServices.node.hubForm.description":
    "Ao entrar em um hub, este nó passa a ser acessível na ANet. Informe um nome para este nó e o endereço do hub.",
  "anetServices.node.hubForm.name": "Nome do nó",
  "anetServices.node.hubForm.hub": "Endereço do hub",
  "anetServices.node.hubForm.hint":
    "O nome tem de 1 a 64 caracteres; o endereço do hub é um endereço https.",
  "anetServices.node.hubForm.nameInvalid":
    "O nome do nó deve ter de 1 a 64 caracteres e nenhum caractere de controle.",
  "anetServices.node.hubForm.hubInvalid": "O endereço do hub deve ser um endereço https.",
  "anetServices.node.hubForm.submit": "Entrar no hub e continuar",

  "anetServices.list.title": "Serviços",
  "anetServices.list.description":
    "Cada serviço é executado no núcleo local. As alterações são enviadas ao núcleo local, e os valores mostrados são lidos novamente dele.",
  "anetServices.list.empty": "O núcleo local não informa nenhum serviço.",

  "anetServices.service.off": "Desativado",
  "anetServices.service.ready": "Pronto",
  "anetServices.service.notReady": "Não está pronto",
  "anetServices.service.enable": "Oferecer {service}",
  "anetServices.service.expand": "Mostrar as configurações de {service}",
  "anetServices.service.collapse": "Ocultar as configurações de {service}",
  "anetServices.service.note": "O núcleo local informa: {note}",
  "anetServices.service.engine": "Mecanismo",
  "anetServices.service.engineNotReady": "{engine} (não está pronto)",
  "anetServices.service.scope": "Compartilhamento",
  "anetServices.service.voice.title": "Conversa por voz",
  "anetServices.service.voice.summary":
    "Um turno falado: reconhecimento, intenção, resposta e leitura frase a frase.",
  "anetServices.service.chat.title": "Modelo de chat",
  "anetServices.service.chat.summary":
    "Responde a perguntas e conversa com o modelo de linguagem configurado.",
  "anetServices.service.summarize.title": "Resumos e tarefas",
  "anetServices.service.summarize.summary":
    "Transforma transcrições ou textos longos em título, resumo e tarefas.",
  "anetServices.service.vision.title": "Compreensão de imagens",
  "anetServices.service.vision.summary":
    "Um modelo multimodal descreve imagens e responde a perguntas sobre elas.",
  "anetServices.service.asr.title": "Reconhecimento de fala",
  "anetServices.service.asr.summary":
    "Converte áudio em texto. O reconhecimento neste computador não usa a rede.",
  "anetServices.service.tts.title": "Síntese de fala",
  "anetServices.service.tts.summary":
    "Converte texto em fala a 16 kHz. A síntese neste computador não usa a rede.",
  "anetServices.service.intent.title": "Reconhecimento de intenção",
  "anetServices.service.intent.summary":
    "Classifica uma frase como nota, lembrete, consulta à memória, chat, tarefa, resposta ou comando.",
  "anetServices.service.embed.title": "Vetores de texto",
  "anetServices.service.embed.summary":
    "Vetores de frases calculados neste computador, para busca e agrupamento.",
  "anetServices.service.memory.title": "Memória pessoal",
  "anetServices.service.memory.summary":
    "Guarda notas e eventos e os recupera por perguntas. Os dados ficam neste computador.",
  "anetServices.service.recordings.title": "Armazenamento de gravações",
  "anetServices.service.recordings.summary":
    "Guarda gravações e anexos do cartão por endereço de conteúdo. Os dados ficam neste computador.",

  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "Modelo local (MLX)",
  "anetServices.engine.openai": "Interface compatível com OpenAI",
  "anetServices.engine.apple": "Neste computador (Apple)",
  "anetServices.engine.local": "Modelo local",
  "anetServices.engine.network": "Rede ANet",
  "anetServices.engine.pipeline": "Processamento local",

  "anetServices.scope.mine": "Somente meus cartões",
  "anetServices.scope.mine.description":
    "Somente os ANet Card pareados do proprietário podem chamar este serviço.",
  "anetServices.scope.people": "Usuários autorizados",
  "anetServices.scope.people.description":
    "Os cartões do proprietário e os usuários da ANet listados em Usuários autorizados.",
  "anetServices.scope.public": "Todos",
  "anetServices.scope.public.description":
    "Qualquer usuário da ANet, dentro dos limites para outros usuários da ANet.",
  "anetServices.scope.personalData":
    "Este serviço contém dados pessoais. O núcleo local não o oferece a todos.",

  "anetServices.grants.title": "Usuários autorizados",
  "anetServices.grants.older":
    "Gerenciar usuários autorizados requer uma versão mais recente do núcleo local.",
  "anetServices.grants.scopeHint":
    "Os usuários autorizados só podem chamar este serviço quando o compartilhamento está definido como Usuários autorizados.",
  "anetServices.grants.empty": "Nenhum usuário autorizado.",
  "anetServices.grants.status.active": "Ativo",
  "anetServices.grants.status.disabled": "Desativado",
  "anetServices.grants.status.expired": "Expirou em {date}",
  "anetServices.grants.status.active.short": "autorização ativa",
  "anetServices.grants.status.disabled.short": "autorização desativada",
  "anetServices.grants.status.expired.short": "autorização expirada",
  "anetServices.grants.noExpiry": "{state}, sem validade",
  "anetServices.grants.expires": "{state}, expira em {date}",
  "anetServices.grants.ownLimits": "limites próprios",
  "anetServices.grants.enable": "Permitir {name}",
  "anetServices.grants.limits": "Limites",
  "anetServices.grants.revoke": "Revogar",
  "anetServices.grants.ownLimits.on": "Este usuário tem limites próprios.",
  "anetServices.grants.ownLimits.off":
    "Este usuário segue os limites para outros usuários da ANet. Ao salvar, são definidos limites próprios.",
  "anetServices.grants.ownLimits.save": "Salvar limites próprios",
  "anetServices.grants.ownLimits.clear": "Usar os limites para outros usuários da ANet",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "Rótulo",
  "anetServices.grants.expiry": "Validade",
  "anetServices.grants.expiry.never": "Sem validade",
  "anetServices.grants.expiry.day": "1 dia",
  "anetServices.grants.expiry.days": "{days} dias",
  "anetServices.grants.add": "Adicionar",
  "anetServices.grants.invalidAid": "Um AID começa com bafy e tem de 41 a 128 letras e dígitos.",
  "anetServices.grants.duplicate": "Este usuário já está na lista.",
  "anetServices.grants.labelTooLong": "O rótulo tem mais de 60 caracteres.",

  "anetServices.limits.title": "Limites",
  "anetServices.limits.older": "Os limites requerem uma versão mais recente do núcleo local.",
  "anetServices.limits.class.card": "Meus cartões",
  "anetServices.limits.class.peer": "Outros usuários da ANet",
  "anetServices.limits.perCallerPerMinute": "Por chamador, últimos 60 segundos",
  "anetServices.limits.perCallerPerDay": "Por chamador, últimas 24 horas",
  "anetServices.limits.totalPerMinute": "Todos os chamadores juntos, últimos 60 segundos",
  "anetServices.limits.concurrent": "Chamadas simultâneas, todos os chamadores juntos",
  "anetServices.limits.hint":
    "0 significa sem limite. Cada período é móvel: conta as chamadas dos últimos 60 segundos ou das últimas 24 horas.",
  "anetServices.limits.invalid": "Cada limite é um número inteiro de 0 a 1.000.000.",
  "anetServices.limits.save": "Salvar",
  "anetServices.limits.reset": "Restaurar padrões",

  "anetServices.usage.title": "Últimas 24 horas",
  "anetServices.usage.older": "O uso por chamador requer uma versão mais recente do núcleo local.",
  "anetServices.usage.calls24h": "Chamadas: {count}",
  "anetServices.usage.empty": "Nenhuma chamada nas últimas 24 horas.",
  "anetServices.usage.totals":
    "Chamadas: {calls} · Com erro: {failures} · Recusadas: {refused} · Limitadas: {limited}",
  "anetServices.usage.caller": "Chamador",
  "anetServices.usage.calls": "Chamadas",
  "anetServices.usage.failures": "Com erro",
  "anetServices.usage.refused": "Recusadas",
  "anetServices.usage.limited": "Limitadas",
  "anetServices.usage.avgMs": "Média (ms)",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "Usuário da ANet",
  "anetServices.usage.kind.local": "Este computador",

  "anetServices.try.title": "Testar neste computador",
  "anetServices.try.input": "Texto a enviar",
  "anetServices.try.placeholder": "Digite um texto",
  "anetServices.try.run": "Executar",
  "anetServices.try.hint": "Executa uma vez como este computador. O resultado não é salvo.",
  "anetServices.try.tooLong": "O texto tem mais de {max} caracteres.",
  "anetServices.try.duration": "{ms} ms",
  "anetServices.try.intent": "Intenção: {mode} (confiança {confidence})",
  "anetServices.try.embedding": "Vetores: {count}, dimensão {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "O núcleo local não oferece a todos os serviços com dados pessoais.",
  "anetServices.refusal.bad_scope": "O núcleo local não aceitou esta opção de compartilhamento.",
  "anetServices.refusal.bad_engine": "Este mecanismo não está disponível para o serviço.",
  "anetServices.refusal.bad_limits":
    "O núcleo local não aceitou estes limites. Cada limite é um número inteiro de 0 a 1.000.000.",
  "anetServices.refusal.bad_model": "O núcleo local não conhece este modelo.",
  "anetServices.refusal.not_installed": "O modelo local não está instalado.",
  "anetServices.refusal.no_such_grant":
    "Este usuário não está mais na lista. A lista foi lida novamente.",
  "anetServices.refusal.bad_grants": "O núcleo local não aceitou a lista de usuários autorizados.",
  "anetServices.refusal.duplicate_grant": "Este usuário já está na lista.",
  "anetServices.refusal.too_many_grants": "Um serviço pode ter no máximo 500 usuários autorizados.",
  "anetServices.refusal.aid_required": "É necessário informar um AID.",
  "anetServices.refusal.bad_aid":
    "O núcleo local não aceitou este AID. Um AID começa com bafy e tem de 41 a 128 letras e dígitos.",
  "anetServices.refusal.bad_label":
    "O núcleo local não aceitou este rótulo. Um rótulo tem no máximo 60 caracteres.",
  "anetServices.refusal.bad_expires_at": "O núcleo local não aceitou esta data de validade.",
  "anetServices.refusal.bad_enabled":
    "O núcleo local não aceitou esta alteração do status do usuário.",
  "anetServices.refusal.no_such_service": "O núcleo local não oferece mais este serviço.",
  "anetServices.refusal.provider_not_configured":
    "O provedor de modelos deste mecanismo não está configurado. As chaves são informadas em Modelos.",
  "anetServices.refusal.engine_unavailable": "O mecanismo não está disponível no momento.",
  "anetServices.refusal.engine_failed": "O mecanismo informou um erro.",
  "anetServices.refusal.no_such_action":
    "O núcleo local não oferece suporte a esta ação no modo atual.",
  "anetServices.refusal.node_not_running": "O nó anet não está em execução.",
  "anetServices.refusal.not_allowed":
    "A opção de compartilhamento deste serviço não permite a chamada.",
  "anetServices.refusal.grant_expired": "A autorização deste chamador expirou.",
  "anetServices.refusal.rate_limited":
    "O limite deste serviço foi atingido. Ele poderá ser chamado novamente em {seconds} s.",
  "anetServices.refusal.rate_limited.later":
    "O limite deste serviço foi atingido. Ele poderá ser chamado novamente mais tarde.",
  "anetServices.refusal.no_such_card":
    "Este dispositivo não está mais pareado. A lista foi lida novamente.",
  "anetServices.refusal.no_such_session": "Esta solicitação de pareamento não está mais aberta.",
  "anetServices.refusal.no_such_offer": "Este código de pareamento não existe mais.",
  "anetServices.refusal.no_such_provider": "O núcleo local não conhece este provedor.",
  "anetServices.refusal.bad_name": "O núcleo local não aceitou este nome.",
  "anetServices.refusal.bad_settings": "O núcleo local não aceitou estas configurações.",
  "anetServices.refusal.bad_key": "O núcleo local não aceitou esta chave.",
  "anetServices.refusal.unsafe_qr":
    "O código de pareamento não pode ser exibido com segurança. Retire-o e crie um novo.",
  "anetServices.refusal.text_required": "Digite um texto primeiro.",
  "anetServices.refusal.bad_cid": "O núcleo local não aceitou esta referência de arquivo.",
  "anetServices.refusal.unexpected_result":
    "O núcleo local retornou um resultado em formato inesperado.",
  "anetServices.refusal.other": "O núcleo local não aceitou a alteração ({code}).",

  "anetServices.models.title": "Modelo local",
  "anetServices.models.description":
    "Modelos que o núcleo local pode executar neste computador. O núcleo local realiza os downloads e a seleção.",
  "anetServices.models.source": "Origem do download",
  "anetServices.models.sourceUnknown": "Não definida",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Espelho do Hugging Face",
  "anetServices.models.verify":
    "Cada arquivo baixado é verificado com a soma SHA-256 publicada pela origem, quando ela a fornece. O ModelScope fornece somas de verificação.",
  "anetServices.models.empty": "O núcleo local não lista nenhum modelo.",
  "anetServices.models.selected": "Selecionado",
  "anetServices.models.meta": "Download de {size} · cerca de {memory} GB de memória",
  "anetServices.models.state.installed": "Instalado",
  "anetServices.models.state.notInstalled": "Não instalado",
  "anetServices.models.state.downloading": "Baixando",
  "anetServices.models.download": "Baixar",
  "anetServices.models.select": "Selecionar",

  "anetServices.providers.title": "Provedores de modelos",
  "anetServices.providers.description":
    "As chaves são enviadas uma única vez ao núcleo local, que as armazena neste computador. As chaves nunca são lidas de volta nem exibidas; apenas é mostrado se um provedor está configurado.",
  "anetServices.providers.configured": "Configurado",
  "anetServices.providers.notConfigured": "Não configurado",
  "anetServices.providers.key": "Chave",
  "anetServices.providers.keyPlaceholder": "Informe a chave",
  "anetServices.providers.keyReplacePlaceholder":
    "Há uma chave definida. Informe uma nova chave para substituí-la",
  "anetServices.providers.keySet": "Salvar chave",
  "anetServices.providers.keyReplace": "Substituir chave",
  "anetServices.providers.keyClear": "Remover chave",
  "anetServices.providers.keyHint":
    "A chave é enviada ao núcleo local ao ser salva e não é exibida novamente.",
  "anetServices.providers.keyInvalid.empty": "Informe a chave.",
  "anetServices.providers.keyInvalid.tooLong": "A chave tem mais de 512 caracteres.",
  "anetServices.providers.keyInvalid.invalid":
    "A chave não pode conter espaços nem caracteres de controle.",
  "anetServices.providers.keySaved": "A chave de {name} foi salva.",
  "anetServices.providers.chatModel": "Modelo de chat",
  "anetServices.providers.voice": "Voz",
  "anetServices.providers.baseUrl": "Endereço da interface",
  "anetServices.providers.baseUrlInvalid":
    "O endereço da interface deve ser um endereço http ou https.",
  "anetServices.providers.model": "Modelo",
  "anetServices.providers.detected": "Serviços compatíveis com OpenAI encontrados neste computador",
  "anetServices.providers.inUse": "Em uso",
  "anetServices.providers.use": "Usar",
  "anetServices.providers.appleVoice": "Voz para síntese de fala neste computador",
  "anetServices.providers.appleVoiceDefault": "Padrão do sistema",
  "anetServices.providers.test": "Testar",
  "anetServices.providers.testDone": "O provedor respondeu em {ms} ms: {reply}",

  "anetServices.engines.title": "Outros mecanismos",
  "anetServices.engines.description":
    "Mecanismos que o núcleo local executa neste computador além do modelo de linguagem grande.",
  "anetServices.engines.loaded": "Carregado",
  "anetServices.engines.notLoaded": "Não carregado",
  "anetServices.engines.load": "Carregar",
  "anetServices.engines.unload": "Descarregar",
  "anetServices.engines.installed": "Instalado",
  "anetServices.engines.notInstalled": "Não instalado",
  "anetServices.engines.install": "Instalar",
  "anetServices.engines.dimension": "Dimensão {dimension}",
  "anetServices.engines.asr": "Reconhecimento de fala neste computador",
  "anetServices.engines.asrUnsupported": "Sem suporte nesta versão do macOS.",
  "anetServices.engines.voices": "Vozes: {count}",

  "anetServices.devices.title": "Dispositivos",
  "anetServices.devices.description":
    "Os ANet Card e os telefones pareados com o núcleo local deste computador.",
  "anetServices.devices.empty": "Nenhum dispositivo está pareado.",
  "anetServices.devices.kind.card": "ANet Card",
  "anetServices.devices.kind.phone": "Telefone",
  "anetServices.devices.kind.other": "Dispositivo",
  "anetServices.devices.state.online": "Conectado",
  "anetServices.devices.state.offline": "Não conectado",
  "anetServices.devices.state.never": "Nunca conectado",
  "anetServices.devices.lastSeen": "Última conexão: {time}",
  "anetServices.devices.pendingSync": "Alterações aguardando o dispositivo",
  "anetServices.devices.displayName": "Exibido no cartão como {name}",
  "anetServices.devices.settings": "Configurações",
  "anetServices.devices.rename": "Renomear",
  "anetServices.devices.revoke": "Remover",
  "anetServices.devices.renameTitle": "Renomear dispositivo",
  "anetServices.devices.renameDescription":
    "O nome é exibido no ANet One e na lista de dispositivos do núcleo local.",
  "anetServices.devices.name": "Nome",
  "anetServices.devices.nameInvalid":
    "Um nome tem no máximo {max} caracteres e nenhum caractere de controle.",
  "anetServices.devices.save": "Salvar",
  "anetServices.devices.wakeCards": "Despertar os cartões pela rede local",
  "anetServices.devices.wakeCards.description":
    "Os cartões pareados na mesma rede são despertados quando há uma resposta ou um aviso aguardando por eles.",
  "anetServices.devices.gateway": "Gateway de cartões",

  "anetServices.pairing.title": "Parear um cartão",
  "anetServices.pairing.description":
    "Abra a janela de pareamento e, em seguida, inicie o pareamento no cartão. Confirme somente quando o código no cartão for igual ao código mostrado aqui.",
  "anetServices.pairing.open": "Janela de pareamento aberta",
  "anetServices.pairing.openFor": "Janela de pareamento aberta, tempo restante: {time}",
  "anetServices.pairing.closed": "Janela de pareamento fechada",
  "anetServices.pairing.close": "Fechar janela",
  "anetServices.pairing.openAction": "Abrir por {minutes} minutos",
  "anetServices.pairing.request": "Solicitação de pareamento de {card}",
  "anetServices.pairing.waitingForCard": "Confirmado. Aguardando o cartão.",
  "anetServices.pairing.confirm": "Os códigos conferem",
  "anetServices.pairing.reject": "Rejeitar",
  "anetServices.pairing.waiting": "Aguardando um cartão iniciar o pareamento.",

  "anetServices.offer.title": "Parear um telefone",
  "anetServices.offer.description":
    "Cria um código de pareamento para um telefone. O código é válido por {minutes} minutos e pode ser usado uma única vez.",
  "anetServices.offer.qrAlt": "Código de pareamento para um telefone",
  "anetServices.offer.state.open": "Aguardando o telefone",
  "anetServices.offer.state.openFor": "Aguardando o telefone, tempo restante: {time}",
  "anetServices.offer.state.used": "Usado",
  "anetServices.offer.state.withdrawn": "Retirado",
  "anetServices.offer.state.expired": "Expirado",
  "anetServices.offer.scanHint": "Escaneie este código com o telefone para pareá-lo.",
  "anetServices.offer.for": "Para: {name}",
  "anetServices.offer.withdraw": "Retirar",
  "anetServices.offer.done": "Fechar",
  "anetServices.offer.name": "Nome do telefone (opcional)",
  "anetServices.offer.namePlaceholder": "Por exemplo, telefone do trabalho",
  "anetServices.offer.create": "Criar código de pareamento",
  "anetServices.offer.unnamed": "Telefone sem nome",

  "anetServices.cardSettings.title": "Configurações de {name}",
  "anetServices.cardSettings.description":
    "As alterações são entregues ao cartão na próxima vez que ele se conectar.",
  "anetServices.cardSettings.missing": "O núcleo local não tem configurações para este cartão.",
  "anetServices.cardSettings.saved": "As configurações do cartão foram salvas.",
  "anetServices.cardSettings.name": "Nome no cartão",
  "anetServices.cardSettings.readout": "Ler respostas em voz alta",
  "anetServices.cardSettings.readout.always": "Sempre",
  "anetServices.cardSettings.readout.screen_off": "Com a tela desligada",
  "anetServices.cardSettings.readout.never": "Nunca",
  "anetServices.cardSettings.network": "Uso da rede",
  "anetServices.cardSettings.network.ask": "Perguntar a cada vez",
  "anetServices.cardSettings.network.allow": "Permitir",
  "anetServices.cardSettings.network.deny": "Não permitir",
  "anetServices.cardSettings.screenOffBattery": "Desligamento da tela na bateria",
  "anetServices.cardSettings.screenOffPower": "Desligamento da tela durante o carregamento",
  "anetServices.cardSettings.autoLock": "Bloquear após",
  "anetServices.cardSettings.volume": "Volume",
  "anetServices.cardSettings.never": "Nunca",
  "anetServices.cardSettings.hours": "{count} h",
  "anetServices.cardSettings.minutes": "{count} min",
  "anetServices.cardSettings.seconds": "{count} s",
  "anetServices.cardSettings.pending": "Algumas configurações ainda não chegaram ao cartão.",

  "anetServices.data.storage.title": "Armazenamento",
  "anetServices.data.storage.description": "Dados que o núcleo local mantém neste computador.",
  "anetServices.data.memory": "Memória pessoal",
  "anetServices.data.memoryCount": "{count} entradas, {chars} caracteres",
  "anetServices.data.files": "Gravações e anexos",
  "anetServices.data.filesCount": "{count} arquivos, {size}",
  "anetServices.data.database": "Banco de dados",
  "anetServices.data.models": "Modelos locais",
  "anetServices.data.path": "Local",
  "anetServices.data.memory.title": "Memória pessoal",
  "anetServices.data.memory.description":
    "Notas e eventos guardados para consulta posterior. As entradas ficam neste computador.",
  "anetServices.data.memory.add": "Nova entrada",
  "anetServices.data.memory.addAction": "Adicionar",
  "anetServices.data.memory.search": "Pesquisar",
  "anetServices.data.memory.searchPlaceholder": "Digite uma pergunta ou palavras-chave",
  "anetServices.data.memory.searchAction": "Pesquisar",
  "anetServices.data.memory.searchHint":
    "Executa uma pesquisa neste computador. Os resultados não são salvos.",
  "anetServices.data.memory.noMatches": "Nenhuma entrada correspondente.",
  "anetServices.data.memory.empty": "Nenhuma entrada.",
  "anetServices.data.delete": "Excluir",
  "anetServices.data.recordings.title": "Gravações e anexos",
  "anetServices.data.recordings.description":
    "Arquivos que os cartões armazenaram neste computador, por endereço de conteúdo.",
  "anetServices.data.recordings.empty": "Nenhum arquivo.",

  "anetServices.diagnostics.run.title": "Estado de execução",
  "anetServices.diagnostics.run.description":
    "O nó anet, o gateway de cartões, a sincronização da configuração e a interface de recursos do núcleo local.",
  "anetServices.diagnostics.node.running": "Em execução",
  "anetServices.diagnostics.node.start": "Iniciar nó",
  "anetServices.diagnostics.node.stop": "Parar nó",
  "anetServices.diagnostics.node.restart": "Reiniciar nó",
  "anetServices.diagnostics.node.sync": "Sincronizar configuração",
  "anetServices.diagnostics.gateway": "Gateway de cartões",
  "anetServices.diagnostics.capabilityInterface": "Interface de recursos",
  "anetServices.diagnostics.sync": "Sincronização da configuração",
  "anetServices.diagnostics.gateway.listening": "Escutando na porta {port}",
  "anetServices.diagnostics.gateway.notListening": "Não está escutando",
  "anetServices.diagnostics.capability.ok": "Disponível",
  "anetServices.diagnostics.capability.failed": "Não disponível",
  "anetServices.diagnostics.sync.failed": "Falhou",
  "anetServices.diagnostics.sync.never": "Ainda não sincronizado",
  "anetServices.diagnostics.sync.done": "Última sincronização: {time}",
  "anetServices.diagnostics.uptime": "Tempo em execução",
  "anetServices.diagnostics.uptime.days": "{days} d {hours} h",
  "anetServices.diagnostics.uptime.hours": "{hours} h {minutes} min",
  "anetServices.diagnostics.uptime.minutes": "{minutes} min",
  "anetServices.diagnostics.addresses": "Endereços",
  "anetServices.diagnostics.usage.title": "Uso",
  "anetServices.diagnostics.usage.description":
    "Chamadas aos serviços locais de todos os chamadores.",
  "anetServices.diagnostics.usage.period": "Período",
  "anetServices.diagnostics.usage.hours.24": "Últimas 24 horas",
  "anetServices.diagnostics.usage.hours.168": "Últimos 7 dias",
  "anetServices.diagnostics.usage.empty": "Nenhuma chamada neste período.",
  "anetServices.diagnostics.usage.totals":
    "Chamadas: {calls} · Com erro: {failures} · Média: {avg} ms",
  "anetServices.diagnostics.usage.capability": "Recurso",
  "anetServices.diagnostics.usage.last": "Última chamada",
  "anetServices.diagnostics.policy.title": "Política de acesso",
  "anetServices.diagnostics.policy.description":
    "Como o núcleo local admite chamadores. Exibido apenas para referência; o compartilhamento de cada serviço é definido em Serviços.",
  "anetServices.diagnostics.policy.none": "Nenhum",
  "anetServices.diagnostics.policy.mode": "Modo",
  "anetServices.diagnostics.policy.public": "Recursos públicos",
  "anetServices.diagnostics.policy.allowOnly": "{id} (limitado a {count} usuários)",
  "anetServices.diagnostics.policy.allow": "Chamadores permitidos",
  "anetServices.diagnostics.policy.managed": "Pares gerenciados",
  "anetServices.diagnostics.files.title": "Locais dos arquivos",
  "anetServices.diagnostics.files.dataDir": "Pasta de dados",
  "anetServices.diagnostics.files.log": "Registro",
  "anetServices.diagnostics.files.apiSocket": "Interface local",
  "anetServices.diagnostics.files.capabilitySocket": "Interface de recursos",
  "anetServices.diagnostics.files.nodeBinary": "Comando anet",
  "anetServices.diagnostics.files.nodeDataDir": "Dados do nó",
  "anetServices.diagnostics.files.secrets": "Chaves e segredos",
  "anetServices.diagnostics.files.secrets.keychain": "Chaveiro do macOS",
  "anetServices.diagnostics.files.secrets.file": "Arquivo na pasta de dados",
  "anetServices.diagnostics.permissions.title": "Permissões do sistema",
  "anetServices.diagnostics.permissions.description":
    "Permissões do núcleo local neste Mac. Somente uma permissão necessária e ausente requer ação.",
  "anetServices.diagnostics.permissions.unknown": "O núcleo local não informou suas permissões.",

  "anetServices.permission.local-network": "Rede local",
  "anetServices.permission.speech-recognition": "Reconhecimento de fala",
  "anetServices.permission.keychain": "Chaveiro",
  "anetServices.permission.local-network.action":
    "Os cartões nesta rede não conseguem acessar o núcleo local. Ative o ANet One Core em Ajustes do Sistema > Privacidade e Segurança > Rede Local.",
  "anetServices.permission.speech-recognition.action":
    "Ative o ANet One Core em Ajustes do Sistema > Privacidade e Segurança > Reconhecimento de Fala.",
  "anetServices.permission.keychain.action":
    "O chaveiro está bloqueado. O núcleo local poderá ler as chaves armazenadas depois que você fizer login neste Mac.",
  "anetServices.permission.state.granted": "Permitido",
  "anetServices.permission.state.denied": "Não permitido",
  "anetServices.permission.state.not-determined": "Ainda não solicitado",
  "anetServices.permission.state.restricted": "Restrito",
  "anetServices.permission.state.unknown": "Desconhecido",
  "anetServices.permission.state.notNeeded": "Não necessário",

  "anetServices.attention.pairing_request":
    "Um cartão solicita pareamento. Compare os códigos em Dispositivos.",
  "anetServices.attention.local_network_denied":
    "Os cartões não conseguem acessar este computador: o acesso à rede local não é permitido.",
  "anetServices.attention.node_not_running": "O nó anet não está em execução.",
  "anetServices.attention.sync_failed": "A sincronização da configuração falhou.",
  "anetServices.attention.gateway_not_listening": "O gateway de cartões não está escutando.",
  "anetServices.attention.capability_socket_failed": "A interface de recursos não está disponível.",
  "anetServices.attention.service_not_ready": "O serviço {service} não está pronto.",
  "anetServices.attention.service_not_ready.any": "Um serviço não está pronto.",
};
