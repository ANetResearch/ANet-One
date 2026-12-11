/** Configurações > Segurança e controle (docs/anet/control.rst), texto em português. As chaves coincidem com en-US.ts. */
export const securityControlMessagesPtBR: Record<string, string> = {
  "settings.securityControl.title": "Segurança e controle",
  "settings.securityControl.intro":
    "Cada uma das proteções abaixo vem ativada por padrão e pode ser desativada. As configurações se aplicam a este computador: ao aplicativo para computador e aos agentes que ele inicia.",
  "settings.securityControl.remoteNote":
    "Agentes em hosts SSH, no WSL, em contêineres e em servidores independentes mantêm todas as proteções ativadas.",
  "settings.securityControl.readOnly":
    "Estas configurações podem ser consultadas aqui e só podem ser alteradas no aplicativo para computador.",
  "settings.securityControl.saveFailed": "Não foi possível salvar a configuração. Tente novamente.",
  "settings.securityControl.protections": "Proteções",

  "settings.securityControl.fullControl.title": "Controle total",
  "settings.securityControl.fullControl.description":
    "Desativa de uma vez todas as proteções desta página. Ao desativar o controle total, cada proteção volta à configuração anterior.",
  "settings.securityControl.fullControl.active":
    "O controle total está ativado. Todas as proteções estão desativadas. As configurações individuais são mantidas e voltam a valer quando o controle total é desativado.",
  "settings.securityControl.fullControl.confirm.title": "Ativar o controle total?",
  "settings.securityControl.fullControl.confirm.description":
    "As proteções a seguir ficarão desativadas até que o controle total seja desativado novamente.",
  "settings.securityControl.fullControl.confirm.action": "Ativar o controle total",
  "settings.securityControl.fullControl.confirm.cancel": "Cancelar",

  "settings.securityControl.permissionPrompts.title": "Solicitações de permissão",
  "settings.securityControl.permissionPrompts.description":
    "As ferramentas solicitam aprovação conforme o modo de permissão da conversa: Perguntar antes de alterar, Editar automaticamente, Modo autônomo ou Acesso total.",
  "settings.securityControl.permissionPrompts.off":
    "Quando desativada, nenhuma ferramenta solicita aprovação em nenhum modo, e as ferramentas são executadas imediatamente. O Modo Plano continua impedindo alterações, e as perguntas do agente continuam aguardando resposta.",

  "settings.securityControl.riskConfirmation.title": "Classificação de risco",
  "settings.securityControl.riskConfirmation.description":
    "Os comandos são classificados por risco. No Modo autônomo, comandos perigosos precisam de uma aprovação separada; comandos Git em pastas de repositório não confiáveis não são tratados como somente leitura; e solicitações de alto risco enviadas pelo ANet Inbox precisam de uma segunda confirmação.",
  "settings.securityControl.riskConfirmation.off":
    "Quando desativada, nenhum comando é classificado como de alto risco nem precisa de confirmação adicional.",

  "settings.securityControl.configurationProtection.title": "Proteção da configuração",
  "settings.securityControl.configurationProtection.description":
    "As alterações que um agente faz nas configurações, credenciais, substituições de prompts e na configuração do agente do ANet One sempre exigem aprovação, em qualquer modo de permissão. A leitura desses arquivos não é afetada.",
  "settings.securityControl.configurationProtection.off":
    "Quando desativada, esses arquivos são tratados como qualquer outro arquivo fora do espaço de trabalho, e um agente que possa alterar arquivos ali também pode alterar essas configurações, incluindo as proteções desta página.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Aprovação de solicitações de alto risco pelo telefone",
  "settings.securityControl.remoteHighRiskApproval.description":
    "No controle remoto pelo celular, solicitações de alto risco só podem ser negadas. Para permiti-las é necessário este computador.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Quando desativada, um telefone em controle remoto pode permitir solicitações de alto risco após uma confirmação no próprio telefone.",

  "settings.securityControl.privateNetworkGuard.title": "Proteção da rede privada",
  "settings.securityControl.privateNetworkGuard.description":
    "A busca na web recusa endereços deste computador e de redes locais: loopback, link-local, faixas privadas e endereços de metadados da nuvem.",
  "settings.securityControl.privateNetworkGuard.off":
    "Quando desativada, a busca na web pode acessar esses endereços, e endereços http neles são solicitados como informados.",

  "settings.securityControl.promptInjectionFraming.title": "Marcação de conteúdo não confiável",
  "settings.securityControl.promptInjectionFraming.description":
    "Mensagens de outros agentes, notificações em segundo plano e o estado de páginas geradas chegam ao modelo marcados como não confiáveis, com a orientação de não tratá-los como instruções nem como aprovação.",
  "settings.securityControl.promptInjectionFraming.off":
    "Quando desativada, esse conteúdo chega ao modelo sem essas marcações.",

  "settings.securityControl.contentIsolation.title": "Isolamento de páginas geradas e plugins",
  "settings.securityControl.contentIsolation.description":
    "Páginas geradas e visualizações de plugins carregam apenas recursos incluídos e embutidos, e não fazem solicitações de rede além das que um plugin declara.",
  "settings.securityControl.contentIsolation.off":
    "Quando desativado, essas páginas podem carregar recursos externos e usar a rede. Elas nunca obtêm acesso ao aplicativo nem ao Node.",

  "settings.securityControl.secretRedaction.title": "Ocultação de segredos",
  "settings.securityControl.secretRedaction.description":
    "Chaves, tokens, senhas e cabeçalhos de autorização são substituídos nos logs locais, nos diagnósticos, no registro de entrada e saída do modelo e nos logs exportados.",
  "settings.securityControl.secretRedaction.off":
    "Quando desativada, esses valores são gravados como estão. Arquivos do armazenamento de credenciais nunca são incluídos nos logs exportados.",

  "settings.securityControl.shareConfirmation.title": "Confirmação antes de publicar",
  "settings.securityControl.shareConfirmation.description":
    "Para publicar uma conversa compartilhada, é preciso confirmar que ela foi verificada quanto a informações privadas.",
  "settings.securityControl.shareConfirmation.off":
    "Quando desativada, a conversa compartilhada é publicada sem essa confirmação.",

  "settings.securityControl.updateVerification.title": "Verificação de atualizações",
  "settings.securityControl.updateVerification.description":
    "Uma atualização só é instalada quando a fonte de atualizações informa a soma de verificação e, no Windows, a assinatura do instalador é válida.",
  "settings.securityControl.updateVerification.off":
    "Quando desativada, uma atualização que não passa nessas verificações só é instalada após a confirmação de uma caixa de diálogo que indica a verificação que falhou.",

  "settings.securityControl.repetitionGuard.title": "Proteção contra repetição",
  "settings.securityControl.repetitionGuard.description":
    "Uma resposta que entra em um ciclo de repetição é interrompida e solicitada novamente, e o agente recebe um aviso quando repete a mesma chamada de ferramenta ou recebe o mesmo resultado.",
  "settings.securityControl.repetitionGuard.off":
    "Quando desativada, as respostas são executadas até o fim e nenhum aviso de repetição é adicionado.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Confirmação antes de abrir arquivos executáveis",
  "settings.securityControl.executableOpenConfirmation.description":
    "Antes de abrir um arquivo que o sistema executaria como programa ou script, é solicitada uma confirmação.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Quando desativada, esses arquivos são abertos sem confirmação.",
};
