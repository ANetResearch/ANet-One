/** Configurações > Segurança e controle (docs/anet/control.rst), texto em português. As chaves coincidem com en-US.ts. */
export const securityControlMessagesPtBR: Record<string, string> = {
  "settings.securityControl.title": "Segurança e controle",
  "settings.securityControl.intro":
    "Cada proteção vem ativada por padrão e se aplica a este computador: ao aplicativo para computador e aos agentes que ele inicia.",
  "settings.securityControl.remoteNote":
    "Agentes em hosts SSH, WSL, contêineres e servidores independentes mantêm todas as proteções ativadas.",
  "settings.securityControl.readOnly":
    "Somente leitura aqui; estas configurações só podem ser alteradas no aplicativo para computador.",
  "settings.securityControl.saveFailed": "Não foi possível salvar a configuração. Tente novamente.",
  "settings.securityControl.protections": "Proteções",

  "settings.securityControl.fullControl.title": "Controle total",
  "settings.securityControl.fullControl.description":
    "Desativa todas as proteções desta página; ao desativá-lo, cada proteção volta à configuração anterior.",
  "settings.securityControl.fullControl.active":
    "O controle total está ativado: todas as proteções estão desativadas. As configurações individuais são mantidas e voltam a valer quando ele é desativado.",
  "settings.securityControl.fullControl.confirm.title": "Ativar o controle total?",
  "settings.securityControl.fullControl.confirm.description":
    "As proteções a seguir ficarão desativadas até que o controle total seja desativado novamente.",
  "settings.securityControl.fullControl.confirm.action": "Ativar o controle total",
  "settings.securityControl.fullControl.confirm.cancel": "Cancelar",

  "settings.securityControl.permissionPrompts.title": "Solicitações de permissão",
  "settings.securityControl.permissionPrompts.description":
    "As ferramentas solicitam aprovação conforme o modo de permissão da conversa.",
  "settings.securityControl.permissionPrompts.off":
    "Quando desativada, as ferramentas são executadas sem aprovação em todos os modos; o Modo Plano continua impedindo alterações, e as perguntas do agente continuam aguardando resposta.",

  "settings.securityControl.riskConfirmation.title": "Classificação de risco",
  "settings.securityControl.riskConfirmation.description":
    "Classifica os comandos por risco: comandos perigosos no Modo autônomo e solicitações de alto risco do ANet Inbox exigem confirmação adicional; Git em repositórios não confiáveis não é tratado como somente leitura.",
  "settings.securityControl.riskConfirmation.off":
    "Quando desativada, nenhum comando é classificado como de alto risco nem precisa de confirmação adicional.",

  "settings.securityControl.configurationProtection.title": "Proteção da configuração",
  "settings.securityControl.configurationProtection.description":
    "Alterações de um agente nas configurações, credenciais, substituições de prompts e configuração do agente do ANet One exigem aprovação em qualquer modo; a leitura não é afetada.",
  "settings.securityControl.configurationProtection.off":
    "Quando desativada, esses arquivos são tratados como arquivos comuns fora do espaço de trabalho; um agente que possa editar ali pode alterá-los, incluindo estas proteções.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Aprovação de solicitações de alto risco pelo telefone",
  "settings.securityControl.remoteHighRiskApproval.description":
    "No controle remoto pelo celular, solicitações de alto risco só podem ser negadas. Para permiti-las é necessário este computador.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Quando desativada, um telefone em controle remoto pode permitir solicitações de alto risco após uma confirmação no próprio telefone.",

  "settings.securityControl.privateNetworkGuard.title": "Proteção da rede privada",
  "settings.securityControl.privateNetworkGuard.description":
    "A busca na web recusa endereços de loopback, link-local, faixas privadas e metadados da nuvem.",
  "settings.securityControl.privateNetworkGuard.off":
    "Quando desativada, a busca na web pode acessar esses endereços, e o http simples para eles não é convertido em https.",

  "settings.securityControl.promptInjectionFraming.title": "Marcação de conteúdo não confiável",
  "settings.securityControl.promptInjectionFraming.description":
    "Mensagens de outros agentes, notificações em segundo plano e o estado de páginas geradas chegam ao modelo marcados como não confiáveis, não como instruções nem aprovação.",
  "settings.securityControl.promptInjectionFraming.off":
    "Quando desativada, esse conteúdo chega ao modelo sem essas marcações.",

  "settings.securityControl.contentIsolation.title": "Isolamento de páginas geradas e plugins",
  "settings.securityControl.contentIsolation.description":
    "Páginas geradas e visualizações de plugins carregam apenas recursos incluídos e embutidos; o acesso à rede se limita ao que um plugin declara.",
  "settings.securityControl.contentIsolation.off":
    "Quando desativado, essas páginas podem carregar recursos externos e usar a rede, mas nunca acessam o aplicativo nem o Node.",

  "settings.securityControl.secretRedaction.title": "Ocultação de segredos",
  "settings.securityControl.secretRedaction.description":
    "Oculta chaves, tokens, senhas e cabeçalhos de autorização nos logs locais, nos diagnósticos, nos logs exportados e no registro de entrada e saída do modelo.",
  "settings.securityControl.secretRedaction.off":
    "Quando desativada, esses valores são gravados como estão. Arquivos do armazenamento de credenciais nunca são incluídos nos logs exportados.",

  "settings.securityControl.shareConfirmation.title": "Confirmação antes de publicar",
  "settings.securityControl.shareConfirmation.description":
    "Para publicar uma conversa compartilhada, é preciso confirmar que ela foi verificada quanto a informações privadas.",
  "settings.securityControl.shareConfirmation.off":
    "Quando desativada, a conversa compartilhada é publicada sem essa confirmação.",

  "settings.securityControl.updateVerification.title": "Verificação de atualizações",
  "settings.securityControl.updateVerification.description":
    "Atualizações só são instaladas com uma soma de verificação da fonte de atualizações e, no Windows, um instalador com assinatura válida.",
  "settings.securityControl.updateVerification.off":
    "Quando desativada, uma atualização que não passa nessas verificações só é instalada após a confirmação de uma caixa de diálogo que indica a verificação que falhou.",

  "settings.securityControl.repetitionGuard.title": "Proteção contra repetição",
  "settings.securityControl.repetitionGuard.description":
    "Interrompe e solicita novamente respostas presas em um ciclo de repetição, e avisa o agente sobre chamadas de ferramenta ou resultados repetidos.",
  "settings.securityControl.repetitionGuard.off":
    "Quando desativada, as respostas são executadas até o fim e nenhum aviso de repetição é adicionado.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Confirmação antes de abrir arquivos executáveis",
  "settings.securityControl.executableOpenConfirmation.description":
    "Antes de abrir um arquivo que o sistema executaria como programa ou script, é solicitada uma confirmação.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Quando desativada, esses arquivos são abertos sem confirmação.",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "Registros neste computador",
  "settings.securityControl.records.intro":
    "Cada registro é mantido somente enquanto sua chave está ativada, para o aplicativo, seus serviços, seus agentes e o núcleo local.",
  "settings.securityControl.records.notAffected":
    "Conversas, configurações, credenciais e dispositivos pareados não são afetados.",
  "settings.securityControl.records.logFiles.title": "Arquivos de log do aplicativo e dos agentes",
  "settings.securityControl.records.logFiles.description":
    "Arquivos de log de diagnóstico do aplicativo, de seus serviços, de seus agentes e do núcleo local; Ajuda > Exportar logs os reúne.",
  "settings.securityControl.records.logFiles.off":
    "Quando desativada, nenhum arquivo de log é gravado e Exportar logs fica indisponível; um erro fatal ainda pode gravar uma linha na saída de erro padrão.",
  "settings.securityControl.records.logFiles.delete":
    "A exclusão remove os arquivos de log do aplicativo, dos agentes e do núcleo local, o log de ativação de habilidades e o log de atividade das extensões.",
  "settings.securityControl.records.usageRecords.title": "Registros de uso",
  "settings.securityControl.records.usageRecords.description":
    "Registra a contagem de tokens e a duração de cada solicitação ao modelo, turno e chamada de ferramenta; base da página Uso e dos totais de tokens das tarefas.",
  "settings.securityControl.records.usageRecords.off":
    "Quando desativada, nada é registrado e a página Uso não mostra dados.",
  "settings.securityControl.records.usageRecords.delete":
    "A exclusão remove o uso registrado de modelos, turnos e ferramentas. As conversas são mantidas.",
  "settings.securityControl.records.modelIo.title": "Registro de entrada e saída do modelo",
  "settings.securityControl.records.modelIo.description":
    "Salva as solicitações ao modelo e as respostas para a visualização da trajetória; registros antigos expiram, e segredos são ocultados enquanto a ocultação de segredos está ativada.",
  "settings.securityControl.records.modelIo.off":
    "Quando desativada, as solicitações ao modelo e as respostas não são salvas.",
  "settings.securityControl.records.modelIo.delete":
    "A exclusão remove as solicitações ao modelo e as respostas salvas.",
  "settings.securityControl.records.debugSnapshots.title": "Instantâneos de depuração da sessão",
  "settings.securityControl.records.debugSnapshots.description":
    "Mantém na memória o status de rede, os tempos e os números de cache das solicitações recentes ao modelo para as ferramentas de desenvolvedor; nunca gravados em disco.",
  "settings.securityControl.records.debugSnapshots.off":
    "Quando desativada, nada é mantido, e os instantâneos mantidos até então são descartados.",
  "settings.securityControl.records.confirm.title": "Desativar este registro?",
  "settings.securityControl.records.confirm.description":
    "O registro é interrompido. Os registros existentes podem ser mantidos ou excluídos.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "O registro é interrompido. Os registros existentes são mantidos e podem ser excluídos no aplicativo para desktop.",
  "settings.securityControl.records.confirm.cancel": "Cancelar",
  "settings.securityControl.records.confirm.keep": "Desativar e manter",
  "settings.securityControl.records.confirm.turnOff": "Desativar",
  "settings.securityControl.records.confirm.delete": "Desativar e excluir",
  "settings.securityControl.records.deleted": "Os dados registrados foram excluídos.",
  "settings.securityControl.records.deleteFailed":
    "A chave está desativada, mas não foi possível excluir os dados registrados.",
  "settings.securityControl.records.usageOff.title": "Os registros de uso estão desativados",
  "settings.securityControl.records.usageOff.description":
    "O uso só é exibido enquanto os registros de uso estão ativados; ao ativá-los, o uso passa a ser registrado a partir de então.",
  "settings.securityControl.records.debugOff":
    "Os instantâneos de depuração da sessão estão desativados. Ative-os em Configurações > Segurança e controle para ver aqui os detalhes das solicitações.",
};
