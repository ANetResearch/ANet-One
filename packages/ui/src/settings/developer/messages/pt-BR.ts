/** Modo de desenvolvedor e Configurações > Desenvolvedor > Prompts (docs/anet/developer-mode.rst). Mesmas chaves de en-US.ts. */
export const developerMessagesPtBR: Record<string, string> = {
  "settings.sidebar.group.developer": "Desenvolvedor",
  "settings.developer.indicator": "Modo de desenvolvedor",

  "settings.developer.mode.heading": "Modo de desenvolvedor",
  "settings.developer.mode.title": "Modo de desenvolvedor",
  "settings.developer.mode.description":
    "Exibe Configurações > Desenvolvedor > Prompts, onde é possível visualizar e alterar todos os prompts que o ANet One envia a um modelo. Uma alteração salva passa a valer a partir da próxima solicitação.",
  "settings.developer.mode.off":
    "Quando desativado, a página Prompts fica oculta. As substituições de prompts salvas continuam em vigor até que seus padrões sejam restaurados.",
  "settings.developer.mode.openPrompts": "Abrir Prompts",
  "settings.developer.mode.saveFailed":
    "Não foi possível alterar o modo de desenvolvedor. Tente novamente.",

  "settings.developer.enable.title": "Ativar o modo de desenvolvedor?",
  "settings.developer.enable.intro":
    "O modo de desenvolvedor permite alterar os prompts que orientam os agentes. Considere os efeitos a seguir antes de continuar.",
  "settings.developer.enable.risk.safeguards":
    "Prompts editados mudam o que os agentes fazem e podem remover suas salvaguardas, incluindo a linguagem sobre permissões e a sinalização de conteúdo não confiável.",
  "settings.developer.enable.risk.files":
    "As substituições de prompts são armazenadas como arquivos de texto simples no perfil desta conta de usuário. Qualquer programa executado como este usuário pode alterá-las, e os agentes as seguem.",
  "settings.developer.enable.risk.providers":
    "Os prompts são enviados aos provedores de modelos configurados a cada solicitação.",
  "settings.developer.enable.risk.audience":
    "O modo de desenvolvedor destina-se a pessoas que compreendem esses efeitos.",
  "settings.developer.enable.confirm": "Compreendo esses efeitos.",
  "settings.developer.enable.action": "Ativar o modo de desenvolvedor",
  "settings.developer.enable.cancel": "Cancelar",

  "settings.developer.disable.title": "Desativar o modo de desenvolvedor?",
  "settings.developer.disable.description":
    "A página Prompts ficará oculta. As substituições de prompts salvas continuam em vigor, a menos que todos os padrões sejam restaurados.",
  "settings.developer.disable.count":
    "{count, plural, one {# substituição de prompt está salva.} other {# substituições de prompts estão salvas.}}",
  "settings.developer.disable.restoreAll": "Restaurar todos os padrões",
  "settings.developer.disable.restoreAllHint":
    "Exclui todas as substituições de prompts salvas. Os agentes usam os prompts padrão a partir da próxima solicitação.",
  "settings.developer.disable.action": "Desativar o modo de desenvolvedor",
  "settings.developer.disable.cancel": "Cancelar",
  "settings.developer.disable.restoreFailed":
    "O modo de desenvolvedor foi desativado, mas não foi possível restaurar os padrões. As substituições continuam salvas.",

  "settings.developer.prompts.title": "Prompts",
  "settings.developer.prompts.intro":
    "Todos os prompts que o ANet One envia a um modelo ou grava no contexto de um modelo estão listados aqui. Uma alteração salva é armazenada como arquivo de substituição e passa a valer a partir da próxima solicitação. As sessões recriam o prompt de sistema armazenado quando o conjunto de substituições muda.",
  "settings.developer.prompts.directory": "Os arquivos de substituição ficam em {path}.",
  "settings.developer.prompts.search": "Pesquisar prompts",
  "settings.developer.prompts.empty": "Nenhum prompt corresponde à pesquisa.",
  "settings.developer.prompts.loading": "Carregando os prompts.",
  "settings.developer.prompts.loadFailed": "Não foi possível ler os prompts.",
  "settings.developer.prompts.retry": "Tentar novamente",
  "settings.developer.prompts.select": "Selecione um prompt para visualizá-lo.",
  "settings.developer.prompts.summary":
    "{count, plural, one {# prompt} other {# prompts}}, {overrides, plural, one {# substituição} other {# substituições}}",

  "settings.developer.prompts.component.system": "Prompt de sistema",
  "settings.developer.prompts.component.context": "Avisos de contexto",
  "settings.developer.prompts.component.reminders": "Lembretes e avisos",
  "settings.developer.prompts.component.subagents": "Subagentes",
  "settings.developer.prompts.component.workflows": "Fluxos de trabalho",
  "settings.developer.prompts.component.tools": "Descrições de ferramentas",
  "settings.developer.prompts.component.compaction": "Compactação e resumos",
  "settings.developer.prompts.component.memory": "Memória",
  "settings.developer.prompts.component.utility": "Títulos e texto gerado",
  "settings.developer.prompts.component.desktop": "Desktop e serviços",
  "settings.developer.prompts.component.skills": "Habilidades incluídas",

  "settings.developer.prompts.state.default": "Padrão",
  "settings.developer.prompts.state.overridden": "Substituído",
  "settings.developer.prompts.state.earlier": "Baseado em um padrão anterior",
  "settings.developer.prompts.state.unknownBase": "Substituído, base não registrada",
  "settings.developer.prompts.state.notApplied": "Não aplicado",
  "settings.developer.prompts.state.unsaved": "Alterações não salvas",
  "settings.developer.prompts.state.readOnly": "Somente leitura",

  "settings.developer.prompts.id": "Identificador",
  "settings.developer.prompts.usedIn": "Usado em",
  "settings.developer.prompts.placeholders": "Espaços reservados",
  "settings.developer.prompts.placeholdersNone": "Este prompt não tem espaços reservados.",
  "settings.developer.prompts.placeholdersHint":
    "Um espaço reservado é escrito como {example} e substituído pelo seu valor quando o prompt é gerado. Uma substituição deve conter todos os espaços reservados do prompt e nenhum outro.",

  "settings.developer.prompts.notice.earlier":
    "Esta substituição foi salva com base em um padrão anterior, e o padrão mudou desde então. Compare as versões antes de manter a substituição.",
  "settings.developer.prompts.notice.unknownBase":
    "Este arquivo de substituição não tem cabeçalho, portanto o padrão em que se baseou é desconhecido.",
  "settings.developer.prompts.notice.notApplied":
    "Esta substituição não é aplicada porque seus espaços reservados não correspondem ao prompt. O texto padrão é usado até que ela seja corrigida.",

  "settings.developer.prompts.view.edit": "Editar",
  "settings.developer.prompts.view.diff": "Alterações em relação ao padrão",
  "settings.developer.prompts.view.default": "Texto padrão",
  "settings.developer.prompts.view.threeWay": "Comparação de três vias",
  "settings.developer.prompts.threeWay.defaultChanges":
    "Padrão no momento da edição comparado com o padrão atual",
  "settings.developer.prompts.threeWay.overrideChanges":
    "Padrão no momento da edição comparado com a substituição",
  "settings.developer.prompts.threeWay.current": "Padrão atual comparado com a substituição",
  "settings.developer.prompts.threeWay.unavailable":
    "O padrão do momento da edição não foi mantido; portanto, só é possível comparar o padrão atual com a substituição.",
  "settings.developer.prompts.noChanges": "O texto é idêntico ao padrão.",
  "settings.developer.prompts.editor": "Texto do prompt",

  "settings.developer.prompts.missing": "Espaços reservados ausentes: {names}.",
  "settings.developer.prompts.unknown": "Espaços reservados desconhecidos: {names}.",
  "settings.developer.prompts.invalid":
    "A substituição não foi salva porque seus espaços reservados não correspondem ao prompt.",

  "settings.developer.prompts.save": "Salvar",
  "settings.developer.prompts.discard": "Descartar alterações",
  "settings.developer.prompts.restore": "Restaurar padrão",
  "settings.developer.prompts.saved":
    "Salvo. A alteração passa a valer a partir da próxima solicitação.",
  "settings.developer.prompts.savedDefault":
    "Salvo. O texto é igual ao padrão; portanto, nenhuma substituição é mantida.",
  "settings.developer.prompts.restored":
    "Padrão restaurado. Passa a valer a partir da próxima solicitação.",
  "settings.developer.prompts.saveFailed": "Não foi possível salvar a substituição.",
  "settings.developer.prompts.restoreFailed": "Não foi possível restaurar o padrão.",
  "settings.developer.prompts.restoreConfirm.title": "Restaurar o texto padrão?",
  "settings.developer.prompts.restoreConfirm.description":
    "A substituição salva deste prompt é excluída. O texto padrão passa a valer a partir da próxima solicitação.",
  "settings.developer.prompts.restoreConfirm.action": "Restaurar padrão",
  "settings.developer.prompts.restoreConfirm.cancel": "Cancelar",

  "settings.developer.prompts.skills.intro":
    "Habilidades incluídas são instruções que os agentes carregam quando uma tarefa as exige. Elas são exibidas aqui somente para leitura e não são alteradas por substituições de prompts.",
  "settings.developer.prompts.skills.overrideNote":
    "Uma habilidade com o mesmo nome colocada em {path} é encontrada antes da habilidade incluída quando um agente a solicita pelo nome. A habilidade incluída continua disponível pelo nome qualificado.",
  "settings.developer.prompts.skills.openFolder": "Abrir na pasta",
  "settings.developer.prompts.skills.openFailed": "Não foi possível abrir a pasta.",
  "settings.developer.prompts.skills.noWorkspace":
    "As habilidades incluídas são listadas para o espaço de trabalho atual. Abra um espaço de trabalho para listá-las.",
  "settings.developer.prompts.skills.empty": "Nenhuma habilidade incluída foi encontrada.",
  "settings.developer.prompts.skills.plugin": "Plugin",
  "settings.developer.prompts.skills.path": "Arquivo",
  "settings.developer.prompts.skills.text": "Texto da habilidade",
};
