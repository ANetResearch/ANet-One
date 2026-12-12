/** Modo de desarrollador y Configuración > Desarrollador > Prompts (docs/anet/developer-mode.rst). Mismas claves que en-US.ts. */
export const developerMessagesEsES: Record<string, string> = {
  "settings.sidebar.group.developer": "Desarrollador",
  "settings.developer.indicator": "Modo de desarrollador",

  "settings.developer.mode.heading": "Modo de desarrollador",
  "settings.developer.mode.title": "Modo de desarrollador",
  "settings.developer.mode.description":
    "Muestra Configuración > Desarrollador > Prompts, donde se pueden consultar y modificar todos los prompts que ANet One envía a un modelo. Un cambio guardado se aplica a partir de la siguiente solicitud.",
  "settings.developer.mode.off":
    "Cuando está desactivado, la página Prompts se oculta. Las sustituciones de prompts guardadas siguen vigentes hasta que se restablezcan sus valores predeterminados.",
  "settings.developer.mode.openPrompts": "Abrir Prompts",
  "settings.developer.mode.saveFailed":
    "No se pudo cambiar el modo de desarrollador. Inténtelo de nuevo.",

  "settings.developer.enable.title": "¿Activar el modo de desarrollador?",
  "settings.developer.enable.intro":
    "El modo de desarrollador permite modificar los prompts que dirigen a los agentes. Tenga en cuenta los siguientes efectos antes de continuar.",
  "settings.developer.enable.risk.safeguards":
    "Los prompts editados cambian lo que hacen los agentes y pueden eliminar sus salvaguardas, incluidas las indicaciones sobre permisos y el tratamiento del contenido no confiable.",
  "settings.developer.enable.risk.files":
    "Las sustituciones de prompts se guardan como archivos de texto sin formato en el perfil de esta cuenta de usuario. Cualquier programa que se ejecute con este usuario puede modificarlas, y los agentes las siguen.",
  "settings.developer.enable.risk.providers":
    "Los prompts se envían a los proveedores de modelos configurados con cada solicitud.",
  "settings.developer.enable.risk.audience":
    "El modo de desarrollador está pensado para personas que comprenden estos efectos.",
  "settings.developer.enable.confirm": "Comprendo estos efectos.",
  "settings.developer.enable.action": "Activar el modo de desarrollador",
  "settings.developer.enable.cancel": "Cancelar",

  "settings.developer.disable.title": "¿Desactivar el modo de desarrollador?",
  "settings.developer.disable.description":
    "La página Prompts se ocultará. Las sustituciones de prompts guardadas siguen vigentes, salvo que se restablezcan todos los valores predeterminados.",
  "settings.developer.disable.count":
    "{count, plural, one {Hay # sustitución de prompt guardada.} other {Hay # sustituciones de prompts guardadas.}}",
  "settings.developer.disable.restoreAll": "Restablecer todos los valores predeterminados",
  "settings.developer.disable.restoreAllHint":
    "Elimina todas las sustituciones de prompts guardadas. Los agentes usan los prompts predeterminados a partir de la siguiente solicitud.",
  "settings.developer.disable.action": "Desactivar el modo de desarrollador",
  "settings.developer.disable.cancel": "Cancelar",
  "settings.developer.disable.restoreFailed":
    "El modo de desarrollador se desactivó, pero no se pudieron restablecer los valores predeterminados. Las sustituciones siguen guardadas.",

  "settings.developer.prompts.title": "Prompts",
  "settings.developer.prompts.intro":
    "Aquí se enumeran todos los prompts que ANet One envía a un modelo o escribe en el contexto de un modelo. Un cambio guardado se almacena como archivo de sustitución y se aplica a partir de la siguiente solicitud. Las sesiones vuelven a generar su prompt de sistema almacenado cuando cambia el conjunto de sustituciones.",
  "settings.developer.prompts.directory": "Los archivos de sustitución se guardan en {path}.",
  "settings.developer.prompts.search": "Buscar prompts",
  "settings.developer.prompts.empty": "Ningún prompt coincide con la búsqueda.",
  "settings.developer.prompts.loading": "Cargando los prompts.",
  "settings.developer.prompts.loadFailed": "No se pudieron leer los prompts.",
  "settings.developer.prompts.retry": "Reintentar",
  "settings.developer.prompts.select": "Seleccione un prompt para verlo.",
  "settings.developer.prompts.summary":
    "{count, plural, one {# prompt} other {# prompts}}, {overrides, plural, one {# sustitución} other {# sustituciones}}",

  "settings.developer.prompts.component.system": "Prompt de sistema",
  "settings.developer.prompts.component.context": "Avisos de contexto",
  "settings.developer.prompts.component.reminders": "Recordatorios y avisos",
  "settings.developer.prompts.component.subagents": "Subagentes",
  "settings.developer.prompts.component.workflows": "Flujos de trabajo",
  "settings.developer.prompts.component.tools": "Descripciones de herramientas",
  "settings.developer.prompts.component.compaction": "Compactación y resúmenes",
  "settings.developer.prompts.component.memory": "Memoria",
  "settings.developer.prompts.component.utility": "Títulos y texto generado",
  "settings.developer.prompts.component.desktop": "Escritorio y servicios",
  "settings.developer.prompts.component.skills": "Habilidades incluidas",

  "settings.developer.prompts.state.default": "Predeterminado",
  "settings.developer.prompts.state.overridden": "Sustituido",
  "settings.developer.prompts.state.earlier": "Basado en un valor predeterminado anterior",
  "settings.developer.prompts.state.unknownBase": "Sustituido, base no registrada",
  "settings.developer.prompts.state.notApplied": "No aplicado",
  "settings.developer.prompts.state.unsaved": "Cambios sin guardar",
  "settings.developer.prompts.state.readOnly": "Solo lectura",

  "settings.developer.prompts.id": "Identificador",
  "settings.developer.prompts.usedIn": "Se usa en",
  "settings.developer.prompts.placeholders": "Marcadores de posición",
  "settings.developer.prompts.placeholdersNone": "Este prompt no tiene marcadores de posición.",
  "settings.developer.prompts.placeholdersHint":
    "Un marcador de posición se escribe como {example} y se sustituye por su valor al generar el prompt. Una sustitución debe contener todos los marcadores de posición del prompt y ningún otro.",

  "settings.developer.prompts.notice.earlier":
    "Esta sustitución se guardó sobre un valor predeterminado anterior, y el valor predeterminado ha cambiado desde entonces. Compare las versiones antes de conservar la sustitución.",
  "settings.developer.prompts.notice.unknownBase":
    "Este archivo de sustitución no tiene encabezado, por lo que se desconoce el valor predeterminado en el que se basó.",
  "settings.developer.prompts.notice.notApplied":
    "Esta sustitución no se aplica porque sus marcadores de posición no coinciden con el prompt. Se usa el texto predeterminado hasta que se corrija.",

  "settings.developer.prompts.view.edit": "Editar",
  "settings.developer.prompts.view.diff": "Cambios respecto al valor predeterminado",
  "settings.developer.prompts.view.default": "Texto predeterminado",
  "settings.developer.prompts.view.threeWay": "Comparación a tres bandas",
  "settings.developer.prompts.threeWay.defaultChanges":
    "Valor predeterminado al editar comparado con el valor predeterminado actual",
  "settings.developer.prompts.threeWay.overrideChanges":
    "Valor predeterminado al editar comparado con la sustitución",
  "settings.developer.prompts.threeWay.current":
    "Valor predeterminado actual comparado con la sustitución",
  "settings.developer.prompts.threeWay.unavailable":
    "No se conservó el valor predeterminado del momento de la edición, por lo que solo pueden compararse el valor predeterminado actual y la sustitución.",
  "settings.developer.prompts.noChanges": "El texto es idéntico al valor predeterminado.",
  "settings.developer.prompts.editor": "Texto del prompt",

  "settings.developer.prompts.missing": "Marcadores de posición que faltan: {names}.",
  "settings.developer.prompts.unknown": "Marcadores de posición desconocidos: {names}.",
  "settings.developer.prompts.invalid":
    "La sustitución no se guardó porque sus marcadores de posición no coinciden con el prompt.",

  "settings.developer.prompts.save": "Guardar",
  "settings.developer.prompts.discard": "Descartar cambios",
  "settings.developer.prompts.restore": "Restablecer valor predeterminado",
  "settings.developer.prompts.saved":
    "Guardado. El cambio se aplica a partir de la siguiente solicitud.",
  "settings.developer.prompts.savedDefault":
    "Guardado. El texto coincide con el valor predeterminado, por lo que no se conserva ninguna sustitución.",
  "settings.developer.prompts.restored":
    "Valor predeterminado restablecido. Se aplica a partir de la siguiente solicitud.",
  "settings.developer.prompts.saveFailed": "No se pudo guardar la sustitución.",
  "settings.developer.prompts.restoreFailed": "No se pudo restablecer el valor predeterminado.",
  "settings.developer.prompts.restoreConfirm.title": "¿Restablecer el texto predeterminado?",
  "settings.developer.prompts.restoreConfirm.description":
    "Se elimina la sustitución guardada de este prompt. El texto predeterminado se aplica a partir de la siguiente solicitud.",
  "settings.developer.prompts.restoreConfirm.action": "Restablecer valor predeterminado",
  "settings.developer.prompts.restoreConfirm.cancel": "Cancelar",

  "settings.developer.prompts.exchange.export": "Exportar",
  "settings.developer.prompts.exchange.import": "Importar",
  "settings.developer.prompts.exchange.exportNone":
    "La exportación está disponible cuando al menos un prompt difiere de su valor predeterminado.",
  "settings.developer.prompts.exchange.selected": "{selected} de {total} seleccionados",
  "settings.developer.prompts.exchange.selectAll": "Seleccionar todo",
  "settings.developer.prompts.exchange.selectNone": "Borrar selección",
  "settings.developer.prompts.exchange.cancel": "Cancelar",
  "settings.developer.prompts.exchange.close": "Cerrar",
  "settings.developer.prompts.exchange.developerModeOff":
    "La exportación y la importación solo están disponibles mientras el modo de desarrollador está activado.",
  "settings.developer.prompts.exchange.notDesktop":
    "La exportación y la importación solo están disponibles en una ventana de escritorio de ANet One.",
  "settings.developer.prompts.exchange.invalidRequest":
    "No se pudo procesar la solicitud. Vuelva a abrir la página Prompts e inténtelo de nuevo.",
  "settings.developer.prompts.export.title": "Exportar sustituciones de prompts",
  "settings.developer.prompts.export.description":
    "Solo se muestran los prompts cuyo texto guardado difiere del valor predeterminado. El archivo contiene el texto de cada sustitución seleccionada e identifica el valor predeterminado sobre el que se escribió. No se escribe nada más.",
  "settings.developer.prompts.export.notApplied":
    "{count, plural, one {# sustitución no se muestra porque sus marcadores de posición no coinciden con el prompt.} other {# sustituciones no se muestran porque sus marcadores de posición no coinciden con los prompts.}}",
  "settings.developer.prompts.export.action": "Exportar",
  "settings.developer.prompts.export.done":
    "Se {count, plural, one {exportó # sustitución de prompt} other {exportaron # sustituciones de prompts}} a {path}.",
  "settings.developer.prompts.export.nothing":
    "Ninguno de los prompts seleccionados difiere ya de su valor predeterminado. No se exportó nada.",
  "settings.developer.prompts.export.failed":
    "No se pudieron exportar las sustituciones de prompts.",
  "settings.developer.prompts.import.title": "Importar sustituciones de prompts",
  "settings.developer.prompts.import.description":
    "Cada entrada del archivo se muestra con su efecto. Las entradas seleccionadas reemplazan el texto guardado de sus prompts y se aplican a partir de la siguiente solicitud. Las entradas que no se pueden aplicar no se pueden seleccionar.",
  "settings.developer.prompts.import.risk":
    "Los prompts importados cambian lo que se indica a los agentes y pueden eliminar sus salvaguardas. Aplique solo archivos de una fuente de confianza.",
  "settings.developer.prompts.import.file": "Archivo: {name}",
  "settings.developer.prompts.import.application": "Exportado por ANet One {version}.",
  "settings.developer.prompts.import.exported": "Exportado el {date}.",
  "settings.developer.prompts.import.none": "Ninguna entrada de este archivo se puede aplicar.",
  "settings.developer.prompts.import.state.change": "Cambia el prompt actual",
  "settings.developer.prompts.import.state.default": "Igual al valor predeterminado",
  "settings.developer.prompts.import.state.earlierDefault":
    "Escrito para otro valor predeterminado",
  "settings.developer.prompts.import.state.same": "Igual al texto actual",
  "settings.developer.prompts.import.state.unknownId": "Identificador desconocido",
  "settings.developer.prompts.import.state.duplicate": "Identificador duplicado",
  "settings.developer.prompts.import.state.placeholders": "Marcadores de posición no válidos",
  "settings.developer.prompts.import.detail.default":
    "Al aplicar esta entrada se elimina la sustitución guardada y se aplica el texto predeterminado.",
  "settings.developer.prompts.import.detail.earlierDefault":
    "El valor predeterminado de este prompt ha cambiado desde que se escribió este texto. Compare las versiones antes de aplicarlo.",
  "settings.developer.prompts.import.detail.same":
    "El texto guardado ya es igual a esta entrada. No hay nada que aplicar.",
  "settings.developer.prompts.import.detail.unknownId":
    "Ningún prompt de esta versión tiene este identificador. La entrada no se puede aplicar.",
  "settings.developer.prompts.import.detail.duplicate":
    "El archivo contiene más de una entrada con este identificador. No se puede aplicar ninguna de ellas.",
  "settings.developer.prompts.import.compare": "Comparar",
  "settings.developer.prompts.import.compareHide": "Ocultar comparación",
  "settings.developer.prompts.import.compare.current":
    "Texto actual comparado con el texto importado",
  "settings.developer.prompts.import.action": "Aplicar selección",
  "settings.developer.prompts.import.failed": "No se pudieron aplicar las entradas seleccionadas.",
  "settings.developer.prompts.import.summary.title": "Resultado de la importación",
  "settings.developer.prompts.import.summary.written":
    "{count, plural, one {Se guardó # sustitución de prompt.} other {Se guardaron # sustituciones de prompts.}}",
  "settings.developer.prompts.import.summary.removed":
    "{count, plural, one {Se eliminó # sustitución porque el texto importado es igual al valor predeterminado.} other {Se eliminaron # sustituciones porque el texto importado es igual al valor predeterminado.}}",
  "settings.developer.prompts.import.summary.failed":
    "{count, plural, one {No se pudo aplicar # entrada. Su prompt no se modificó.} other {No se pudieron aplicar # entradas. Sus prompts no se modificaron.}}",
  "settings.developer.prompts.import.summary.next":
    "Los cambios se aplican a partir de la siguiente solicitud. Los prompts no seleccionados no se modificaron.",
  "settings.developer.prompts.import.failure.unknown-prompt":
    "Ningún prompt tiene este identificador.",
  "settings.developer.prompts.import.failure.duplicate":
    "El identificador aparece más de una vez en la solicitud.",
  "settings.developer.prompts.import.failure.placeholders":
    "Los marcadores de posición no coinciden con el prompt.",
  "settings.developer.prompts.import.failure.too-large":
    "El texto supera el límite de tamaño de un archivo de sustitución.",
  "settings.developer.prompts.import.failure.write-failed":
    "No se pudo escribir el archivo de sustitución.",
  "settings.developer.prompts.import.error.title": "No se puede importar el archivo",
  "settings.developer.prompts.import.error.not-a-file":
    "El elemento seleccionado no es un archivo normal.",
  "settings.developer.prompts.import.error.read-failed": "No se pudo leer el archivo.",
  "settings.developer.prompts.import.error.too-large": "El archivo supera {limit}.",
  "settings.developer.prompts.import.error.encoding": "El archivo no es texto UTF-8.",
  "settings.developer.prompts.import.error.not-json": "El archivo no es JSON válido.",
  "settings.developer.prompts.import.error.not-an-export":
    "El archivo no es una exportación de sustituciones de prompts de ANet One.",
  "settings.developer.prompts.import.error.unsupported-version":
    "El archivo usa la versión de formato {version}, que esta versión de ANet One no puede leer.",
  "settings.developer.prompts.import.error.empty": "El archivo no contiene prompts.",
  "settings.developer.prompts.import.error.too-many-entries":
    "El archivo contiene más de {limit} entradas.",
  "settings.developer.prompts.import.error.malformed": "El miembro {member} falta o no es válido.",

  "settings.developer.prompts.skills.intro":
    "Las habilidades incluidas son instrucciones que los agentes cargan cuando una tarea las requiere. Aquí se muestran en modo de solo lectura y las sustituciones de prompts no las modifican.",
  "settings.developer.prompts.skills.overrideNote":
    "Una habilidad con el mismo nombre ubicada en {path} se encuentra antes que la habilidad incluida cuando un agente la solicita por su nombre. La habilidad incluida sigue disponible con su nombre completo.",
  "settings.developer.prompts.skills.openFolder": "Abrir en la carpeta",
  "settings.developer.prompts.skills.openFailed": "No se pudo abrir la carpeta.",
  "settings.developer.prompts.skills.noWorkspace":
    "Las habilidades incluidas se enumeran para el espacio de trabajo actual. Abra un espacio de trabajo para verlas.",
  "settings.developer.prompts.skills.empty": "No se encontraron habilidades incluidas.",
  "settings.developer.prompts.skills.plugin": "Complemento",
  "settings.developer.prompts.skills.path": "Archivo",
  "settings.developer.prompts.skills.text": "Texto de la habilidad",
};
