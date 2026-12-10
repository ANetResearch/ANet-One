/** Textos em português das seções "Serviços" e "Modelos" da página ANet. */
export const anetServicesMessagesPtBR: Record<string, string> = {
  "anetLink.section.overview": "Visão geral",
  "anetServices.section.services": "Serviços",
  "anetServices.section.models": "Modelos",
  "anetServices.checking": "Conectando ao ANet Local",
  "anetServices.loading": "Carregando",
  "anetServices.change.failed":
    "Não foi possível enviar a alteração ao ANet Local. Tente novamente.",

  "anetServices.offline.notInstalled.title": "O ANet Local não está disponível",
  "anetServices.offline.notInstalled.description":
    "O ANet Local não foi encontrado neste computador, ou a interface local está desativada. O ANet Local fornece os serviços e os modelos locais mostrados aqui; a partir da versão 0.2.0 a interface local fica ativada por padrão.",
  "anetServices.offline.unsupported.title": "O ANet Local não está disponível neste sistema",
  "anetServices.offline.unsupported.description":
    "O ANet Local é executado no macOS. Os serviços e os modelos locais são gerenciados em um Mac que executa o ANet Local.",
  "anetServices.offline.unavailable.title": "O ANet Local não responde",
  "anetServices.offline.unavailable.description":
    "A interface local do ANet Local existe, mas não respondeu. O ANet Local pode ter sido encerrado ou ainda estar iniciando.",
  "anetServices.offline.reason": "Motivo: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "falha na conexão",
  "anetServices.offline.failure.timeout": "sem resposta a tempo",
  "anetServices.offline.failure.bad-response": "resposta inesperada",
  "anetServices.offline.failure.core-error": "o ANet Local informou um erro",
  "anetServices.offline.recheck": "Verificar novamente",

  "anetServices.older.notice":
    "O ANet Local instalado ({version}) é anterior à interface de núcleo local 1.0. Usuários autorizados, limites, uso por chamador e configuração do nó ficam disponíveis depois que o ANet Local for atualizado.",
  "anetServices.older.unknownVersion": "versão desconhecida",
  "anetServices.readOnly":
    "As configurações do ANet Local só podem ser alteradas no próprio computador.",
  "anetServices.older.action":
    "O ANet Local instalado não oferece suporte a esta alteração. Ela fica disponível depois que o ANet Local for atualizado.",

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

  "anetServices.inference.title": "Inferência local",
  "anetServices.inference.description":
    "O modelo de linguagem que o ANet Local executa neste computador. A escolha e o download de modelos ficam em Modelos.",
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
  "anetServices.inference.failure": "Motivo informado pelo ANet Local: {detail}",
  "anetServices.inference.startAtLogin": "Iniciar ao entrar",
  "anetServices.inference.startAtLogin.description":
    "Carrega o modelo selecionado quando o ANet Local inicia. Ao ativar, o ANet Local também passa a abrir ao entrar na sessão.",
  "anetServices.inference.startAtLogin.headless":
    "Carrega o modelo selecionado quando o ANet Local inicia.",
  "anetServices.inference.chatUsesLocal": "Usar o modelo local no serviço de chat",
  "anetServices.inference.chatUsesLocal.description":
    "Define o mecanismo do serviço de chat. Ao desativar, é selecionado o primeiro outro mecanismo que estiver pronto.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "O serviço de chat deste ANet Local não oferece o modelo local.",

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
    "Configurar o nó pelo ANet One requer uma versão mais recente do ANet Local. O nó pode ser configurado no ANet Local.",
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
    "Cada serviço é executado no ANet Local. As alterações são enviadas ao ANet Local, e os valores mostrados são lidos novamente dele.",
  "anetServices.list.empty": "O ANet Local não informa nenhum serviço.",
  "anetServices.service.off": "Desativado",
  "anetServices.service.ready": "Pronto",
  "anetServices.service.notReady": "Não está pronto",
  "anetServices.service.enable": "Oferecer {service}",
  "anetServices.service.expand": "Mostrar as configurações de {service}",
  "anetServices.service.collapse": "Ocultar as configurações de {service}",
  "anetServices.service.note": "O ANet Local informa: {note}",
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
    "Este serviço contém dados pessoais. O ANet Local não o oferece a todos.",

  "anetServices.grants.title": "Usuários autorizados",
  "anetServices.grants.older":
    "Gerenciar usuários autorizados requer uma versão mais recente do ANet Local.",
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
  "anetServices.limits.older": "Os limites requerem uma versão mais recente do ANet Local.",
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
  "anetServices.usage.older": "O uso por chamador requer uma versão mais recente do ANet Local.",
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
    "O ANet Local não oferece a todos os serviços com dados pessoais.",
  "anetServices.refusal.bad_scope": "O ANet Local não aceitou esta opção de compartilhamento.",
  "anetServices.refusal.bad_engine": "Este mecanismo não está disponível para o serviço.",
  "anetServices.refusal.bad_limits":
    "O ANet Local não aceitou estes limites. Cada limite é um número inteiro de 0 a 1.000.000.",
  "anetServices.refusal.bad_model": "O ANet Local não conhece este modelo.",
  "anetServices.refusal.not_installed": "O modelo local não está instalado.",
  "anetServices.refusal.no_such_grant":
    "Este usuário não está mais na lista. A lista foi lida novamente.",
  "anetServices.refusal.bad_grants": "O ANet Local não aceitou a lista de usuários autorizados.",
  "anetServices.refusal.duplicate_grant": "Este usuário já está na lista.",
  "anetServices.refusal.too_many_grants": "Um serviço pode ter no máximo 500 usuários autorizados.",
  "anetServices.refusal.aid_required": "É necessário informar um AID.",
  "anetServices.refusal.bad_aid":
    "O ANet Local não aceitou este AID. Um AID começa com bafy e tem de 41 a 128 letras e dígitos.",
  "anetServices.refusal.bad_label":
    "O ANet Local não aceitou este rótulo. Um rótulo tem no máximo 60 caracteres.",
  "anetServices.refusal.bad_expires_at": "O ANet Local não aceitou esta data de validade.",
  "anetServices.refusal.bad_enabled":
    "O ANet Local não aceitou esta alteração do status do usuário.",
  "anetServices.refusal.no_such_service": "O ANet Local não oferece mais este serviço.",
  "anetServices.refusal.provider_not_configured":
    "O provedor de modelos deste mecanismo não está configurado no ANet Local.",
  "anetServices.refusal.engine_unavailable": "O mecanismo não está disponível no momento.",
  "anetServices.refusal.engine_failed": "O mecanismo informou um erro.",
  "anetServices.refusal.no_such_action":
    "O ANet Local não oferece suporte a esta ação no modo de execução atual.",
  "anetServices.refusal.node_not_running": "O nó anet não está em execução.",
  "anetServices.refusal.not_allowed":
    "A opção de compartilhamento deste serviço não permite a chamada.",
  "anetServices.refusal.grant_expired": "A autorização deste chamador expirou.",
  "anetServices.refusal.rate_limited":
    "O limite deste serviço foi atingido. Ele poderá ser chamado novamente em {seconds} s.",
  "anetServices.refusal.rate_limited.later":
    "O limite deste serviço foi atingido. Ele poderá ser chamado novamente mais tarde.",
  "anetServices.refusal.unexpected_result":
    "O ANet Local retornou um resultado em formato inesperado.",
  "anetServices.refusal.other": "O ANet Local não aceitou a alteração ({code}).",

  "anetServices.models.title": "Modelo local",
  "anetServices.models.description":
    "Modelos que o ANet Local pode executar neste computador. O ANet Local realiza os downloads e a seleção.",
  "anetServices.models.source": "Origem do download",
  "anetServices.models.sourceUnknown": "Não definida",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Espelho do Hugging Face",
  "anetServices.models.verify":
    "Cada arquivo baixado é verificado com a soma SHA-256 publicada pela origem, quando ela a fornece. O ModelScope fornece somas de verificação.",
  "anetServices.models.empty": "O ANet Local não lista nenhum modelo.",
  "anetServices.models.selected": "Selecionado",
  "anetServices.models.meta": "Download de {size} · cerca de {memory} GB de memória",
  "anetServices.models.state.installed": "Instalado",
  "anetServices.models.state.notInstalled": "Não instalado",
  "anetServices.models.state.downloading": "Baixando",
  "anetServices.models.download": "Baixar",
  "anetServices.models.select": "Selecionar",

  "anetServices.providers.title": "Provedores de modelos do ANet Local",
  "anetServices.providers.description":
    "O ANet One mostra apenas se um provedor está configurado. O ANet One não lê, não mostra nem envia as chaves dos provedores; elas são gerenciadas no ANet Local.",
  "anetServices.providers.empty": "O ANet Local não informa nenhum provedor.",
  "anetServices.providers.configured": "Configurado",
  "anetServices.providers.notConfigured": "Não configurado",
  "anetServices.providers.open": "Abrir Modelos no ANet Local",
  "anetServices.providers.openUnavailable":
    "O ANet Local não conseguiu abrir sua janela. Ele pode estar em execução sem janela.",
};
