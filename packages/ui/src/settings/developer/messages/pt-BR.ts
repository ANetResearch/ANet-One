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

  "settings.developer.prompts.exchange.export": "Exportar",
  "settings.developer.prompts.exchange.import": "Importar",
  "settings.developer.prompts.exchange.exportNone":
    "A exportação fica disponível quando pelo menos um prompt difere do padrão.",
  "settings.developer.prompts.exchange.selected": "{selected} de {total} selecionados",
  "settings.developer.prompts.exchange.selectAll": "Selecionar tudo",
  "settings.developer.prompts.exchange.selectNone": "Limpar seleção",
  "settings.developer.prompts.exchange.cancel": "Cancelar",
  "settings.developer.prompts.exchange.close": "Fechar",
  "settings.developer.prompts.exchange.developerModeOff":
    "A exportação e a importação ficam disponíveis apenas enquanto o modo de desenvolvedor está ativado.",
  "settings.developer.prompts.exchange.notDesktop":
    "A exportação e a importação ficam disponíveis apenas em uma janela de desktop do ANet One.",
  "settings.developer.prompts.exchange.invalidRequest":
    "Não foi possível processar a solicitação. Abra novamente a página Prompts e tente outra vez.",
  "settings.developer.prompts.export.title": "Exportar substituições de prompts",
  "settings.developer.prompts.export.description":
    "Somente os prompts cujo texto salvo difere do padrão são listados. O arquivo contém o texto de cada substituição selecionada e identifica o padrão com base no qual ela foi escrita. Nada mais é gravado.",
  "settings.developer.prompts.export.notApplied":
    "{count, plural, one {# substituição não é listada porque seus espaços reservados não correspondem ao prompt.} other {# substituições não são listadas porque seus espaços reservados não correspondem aos prompts.}}",
  "settings.developer.prompts.export.action": "Exportar",
  "settings.developer.prompts.export.done":
    "{count, plural, one {# substituição de prompt exportada} other {# substituições de prompts exportadas}} para {path}.",
  "settings.developer.prompts.export.nothing":
    "Nenhum dos prompts selecionados difere mais do padrão. Nada foi exportado.",
  "settings.developer.prompts.export.failed":
    "Não foi possível exportar as substituições de prompts.",
  "settings.developer.prompts.import.title": "Importar substituições de prompts",
  "settings.developer.prompts.import.description":
    "Cada entrada do arquivo é listada com o seu efeito. As entradas selecionadas substituem o texto salvo dos respectivos prompts e se aplicam a partir da próxima solicitação. Entradas que não podem ser aplicadas não podem ser selecionadas.",
  "settings.developer.prompts.import.risk":
    "Prompts importados mudam o que é dito aos agentes e podem remover suas salvaguardas. Aplique somente arquivos de uma fonte confiável.",
  "settings.developer.prompts.import.file": "Arquivo: {name}",
  "settings.developer.prompts.import.application": "Exportado pelo ANet One {version}.",
  "settings.developer.prompts.import.exported": "Exportado em {date}.",
  "settings.developer.prompts.import.none": "Nenhuma entrada deste arquivo pode ser aplicada.",
  "settings.developer.prompts.import.state.change": "Altera o prompt atual",
  "settings.developer.prompts.import.state.default": "Igual ao padrão",
  "settings.developer.prompts.import.state.earlierDefault": "Escrito para outro padrão",
  "settings.developer.prompts.import.state.same": "Igual ao texto atual",
  "settings.developer.prompts.import.state.unknownId": "Identificador desconhecido",
  "settings.developer.prompts.import.state.duplicate": "Identificador duplicado",
  "settings.developer.prompts.import.state.placeholders": "Espaços reservados inválidos",
  "settings.developer.prompts.import.detail.default":
    "Aplicar esta entrada remove a substituição salva, e o texto padrão passa a valer.",
  "settings.developer.prompts.import.detail.earlierDefault":
    "O padrão deste prompt mudou desde que este texto foi escrito. Compare as versões antes de aplicá-lo.",
  "settings.developer.prompts.import.detail.same":
    "O texto salvo já é igual a esta entrada. Não há nada a aplicar.",
  "settings.developer.prompts.import.detail.unknownId":
    "Nenhum prompt desta versão tem este identificador. A entrada não pode ser aplicada.",
  "settings.developer.prompts.import.detail.duplicate":
    "O arquivo contém mais de uma entrada com este identificador. Nenhuma delas pode ser aplicada.",
  "settings.developer.prompts.import.compare": "Comparar",
  "settings.developer.prompts.import.compareHide": "Ocultar comparação",
  "settings.developer.prompts.import.compare.current":
    "Texto atual comparado com o texto importado",
  "settings.developer.prompts.import.action": "Aplicar selecionadas",
  "settings.developer.prompts.import.failed": "Não foi possível aplicar as entradas selecionadas.",
  "settings.developer.prompts.import.summary.title": "Resultado da importação",
  "settings.developer.prompts.import.summary.written":
    "{count, plural, one {# substituição de prompt foi salva.} other {# substituições de prompts foram salvas.}}",
  "settings.developer.prompts.import.summary.removed":
    "{count, plural, one {# substituição foi removida porque o texto importado é igual ao padrão.} other {# substituições foram removidas porque o texto importado é igual ao padrão.}}",
  "settings.developer.prompts.import.summary.failed":
    "{count, plural, one {# entrada não pôde ser aplicada. O prompt correspondente não foi alterado.} other {# entradas não puderam ser aplicadas. Os prompts correspondentes não foram alterados.}}",
  "settings.developer.prompts.import.summary.next":
    "As alterações se aplicam a partir da próxima solicitação. Prompts não selecionados não foram alterados.",
  "settings.developer.prompts.import.failure.unknown-prompt":
    "Nenhum prompt tem este identificador.",
  "settings.developer.prompts.import.failure.duplicate":
    "O identificador aparece mais de uma vez na solicitação.",
  "settings.developer.prompts.import.failure.placeholders":
    "Os espaços reservados não correspondem ao prompt.",
  "settings.developer.prompts.import.failure.too-large":
    "O texto excede o limite de tamanho de um arquivo de substituição.",
  "settings.developer.prompts.import.failure.write-failed":
    "Não foi possível gravar o arquivo de substituição.",
  "settings.developer.prompts.import.error.title": "Não é possível importar o arquivo",
  "settings.developer.prompts.import.error.not-a-file":
    "O item selecionado não é um arquivo comum.",
  "settings.developer.prompts.import.error.read-failed": "Não foi possível ler o arquivo.",
  "settings.developer.prompts.import.error.too-large": "O arquivo é maior que {limit}.",
  "settings.developer.prompts.import.error.encoding": "O arquivo não é texto UTF-8.",
  "settings.developer.prompts.import.error.not-json": "O arquivo não é um JSON válido.",
  "settings.developer.prompts.import.error.not-an-export":
    "O arquivo não é uma exportação de substituições de prompts do ANet One.",
  "settings.developer.prompts.import.error.unsupported-version":
    "O arquivo usa a versão de formato {version}, que esta versão do ANet One não lê.",
  "settings.developer.prompts.import.error.empty": "O arquivo não contém prompts.",
  "settings.developer.prompts.import.error.too-many-entries":
    "O arquivo contém mais de {limit} entradas.",
  "settings.developer.prompts.import.error.malformed":
    "O membro {member} está ausente ou não é válido.",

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
