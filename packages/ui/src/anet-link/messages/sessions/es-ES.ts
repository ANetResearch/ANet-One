/** Spanish copy of the ANet page's sessions (keys as in en-US.ts). */
export const anetLinkSessionsMessagesEsES: Record<string, string> = {
  "anetLink.answer.form.sessionScope": "Permitir en esta sesión",
  "anetLink.answer.form.sessionScopeHint":
    "ANet Inbox permitirá esta herramienta durante el resto de la sesión sin volver a preguntar; en el caso de un comando de shell, solo el mismo comando.",
  "anetLink.sessions.status.working": "En curso",
  "anetLink.sessions.status.waiting": "Pendiente de usted",
  "anetLink.sessions.status.idle": "Inactiva",
  "anetLink.sessions.status.ended": "Finalizada",
  "anetLink.sessions.status.unreachable": "{computer} no accesible desde {time}",
  "anetLink.sessions.status.unreachableNever": "{computer} no accesible",
  "anetLink.sessions.thisComputer": "Este ordenador",
  "anetLink.sessions.currentTool": "Herramienta en ejecución",
  "anetLink.sessions.lastReply": "Última respuesta",
  "anetLink.sessions.loading": "Cargando la sesión",
  "anetLink.sessions.missing": "ANet Inbox ya no conserva esta sesión.",
  "anetLink.sessions.offline": "ANet Inbox no está disponible. No se puede leer la sesión.",
  "anetLink.sessions.unreachable":
    "No se puede acceder a {computer} en este momento. No se puede leer la sesión.",
  "anetLink.sessions.unsupported":
    "ANet Inbox de {computer} no proporciona detalles de las sesiones.",
  "anetLink.sessions.asOf": "Datos de {time}",
  "anetLink.sessions.turnCount": "Turnos: {count}",
  "anetLink.sessions.turn": "Turno {n}",
  "anetLink.sessions.turn.system": "Iniciado por el entorno del agente",
  "anetLink.sessions.turn.prompt": "Instrucción",
  "anetLink.sessions.turn.details": "Detalles",
  "anetLink.sessions.turns.empty": "No hay turnos registrados en esta sesión.",
  "anetLink.sessions.turns.older": "Mostrar turnos anteriores",
  "anetLink.sessions.ask.forSession": "para esta sesión",
  "anetLink.sessions.transcript.loading": "Cargando la conversación",
  "anetLink.sessions.transcript.empty": "La conversación aún no tiene entradas.",
  "anetLink.sessions.transcript.older": "Mostrar entradas anteriores",
  "anetLink.sessions.transcript.off":
    "La transcripción compacta está desactivada en ANet Inbox de {computer}. Para activarla, ejecute {command} en ese ordenador.",
  "anetLink.sessions.transcript.offHint":
    "La transcripción compacta muestra las instrucciones, las respuestas y las llamadas a herramientas de una sesión. ANet Inbox la lee a petición del archivo de transcripción del propio agente, oculta los secretos y no conserva ninguna copia.",
  "anetLink.sessions.transcript.gone":
    "El archivo de transcripción de esta sesión ya no existe en {computer}.",
  "anetLink.sessions.transcript.missing": "ANet Inbox de {computer} ya no conserva esta sesión.",
  "anetLink.sessions.transcript.unsupported":
    "ANet Inbox de {computer} no proporciona transcripciones.",
  "anetLink.sessions.transcript.cut": "Abreviado",
  "anetLink.sessions.transcript.subagent": "Trabajo del subagente ({count} entradas)",
  "anetLink.sessions.transcript.tool.running": "En ejecución",
  "anetLink.sessions.transcript.tool.done": "Completada",
  "anetLink.sessions.transcript.tool.error": "Error",
  "anetLink.sessions.transcript.tool.denied": "Rechazada",
  "anetLink.sessions.transcript.entry.loading": "Cargando los detalles",
  "anetLink.sessions.transcript.entry.failed": "No se han podido leer los detalles.",
  "anetLink.sessions.transcript.entry.input": "Entrada",
  "anetLink.sessions.transcript.entry.inputCut": "La entrada está abreviada.",
  "anetLink.sessions.transcript.entry.diff": "Cambios",
  "anetLink.sessions.transcript.entry.output": "Salida",
  "anetLink.sessions.transcript.entry.outputHidden": "Salida no compartida",
  "anetLink.sessions.transcript.entry.outputHiddenHint":
    "ANet Inbox solo comparte la salida de las herramientas cuando su conmutador transcripts_tool_output está activado.",
  "anetLink.sessions.message.label": "Mensaje para la sesión",
  "anetLink.sessions.message.placeholderIdle": "Escriba un mensaje para la sesión",
  "anetLink.sessions.message.placeholderResume": "Escriba la siguiente instrucción",
  "anetLink.sessions.message.idleNote": "La sesión no está ejecutando ningún turno.",
  "anetLink.sessions.message.idleHint":
    "ANet Inbox entrega el mensaje cuando la sesión ejecuta su siguiente turno en {computer}. Para continuar la sesión desde este ordenador, el conmutador resume de ANet Inbox debe estar activado en {computer}.",
  "anetLink.sessions.resume.action": "Continuar en {computer}",
  "anetLink.sessions.resume.note": "La instrucción inicia el siguiente turno de esta sesión.",
  "anetLink.sessions.resume.hint":
    "ANet Inbox de {computer} continúa la sesión en segundo plano con esta instrucción. Las solicitudes de esa ejecución se envían a los dispositivos del propietario.",
  "anetLink.sessions.resume.resumed": "La sesión continúa en {computer}.",
  "anetLink.sessions.resume.input": "El texto se ha entregado al turno en curso.",
  "anetLink.sessions.resume.sent":
    "La instrucción se ha puesto en cola para {computer}. La sesión continuará allí cuando ANet Inbox la acepte.",
  "anetLink.sessions.resume.off":
    "ANet Inbox de {computer} no continúa sesiones a petición. El conmutador resume de su política de enrutamiento lo habilita.",
  "anetLink.sessions.resume.busy":
    "La sesión está en uso en un terminal de {computer}. Continúela allí.",
  "anetLink.sessions.resume.unknown": "ANet Inbox de {computer} ya no conserva esta sesión.",
  "anetLink.sessions.resume.refused": "ANet Inbox no ha aceptado la instrucción ({reason}).",
  "anetLink.tasks.nav": "Tareas",
  "anetLink.tasksPage.description":
    "Sesiones, tareas y solicitudes de los agentes de este ordenador y de los demás ordenadores del propietario, según ANet Inbox. Al seleccionar una entrada se muestra su conversación, donde se pueden responder sus solicitudes pendientes.",
  "anetLink.tasksPage.linkDescription":
    "Las sesiones, tareas y solicitudes de cada agente figuran en Tareas, en la navegación, junto con la conversación de la sesión seleccionada.",
  "anetLink.tasksPage.open": "Abrir Tareas",
  "anetLink.tasksPage.waitingBadge": "Solicitudes pendientes: {count}",
  "anetLink.tasksPage.offline":
    "ANet Inbox no está disponible. Se muestran los registros de conversación almacenados.",
  "anetLink.tasksPage.listLabel": "Sesiones y tareas",
  "anetLink.tasksPage.group.waiting": "Pendiente de usted",
  "anetLink.tasksPage.group.working": "En curso",
  "anetLink.tasksPage.group.recent": "Recientes",
  "anetLink.tasksPage.back": "Todas las tareas",
  "anetLink.tasksPage.backToSession": "Volver a la sesión",
  "anetLink.tasksPage.noSelection": "No hay ninguna sesión, tarea ni solicitud seleccionada.",
  "anetLink.tasksPage.askClosed":
    "Esta solicitud ya se ha respondido o ha dejado de estar pendiente.",
  "anetLink.logStore.title": "Almacenamiento de registros de conversación",
  "anetLink.logStore.hint":
    "ANet One conserva una copia local de los registros de conversación de este ordenador y de los demás ordenadores del propietario: sesiones, turnos, transcripciones compactas y los detalles de herramientas ya consultados. Así, las sesiones se abren al instante y siguen siendo legibles mientras un ordenador no está accesible. La copia se sincroniza en segundo plano, se guarda en el directorio de datos de ANet One y nunca sale de este ordenador. El interruptor de transcripciones de cada ANet Inbox sigue aplicándose: los registros de un ordenador que no comparte transcripciones no se almacenan ni se conservan. Al alcanzar el límite, se eliminan primero las sesiones actualizadas hace más tiempo. Desactivado detiene el almacenamiento y la sincronización y elimina los registros almacenados.",
  "anetLink.logStore.file": "Archivo: {path}",
  "anetLink.logStore.limit": "Límite de almacenamiento",
  "anetLink.logStore.limitOff": "Desactivado",
  "anetLink.logStore.off":
    "El almacenamiento y la sincronización en segundo plano están desactivados.",
  "anetLink.logStore.unavailable":
    "El almacén de registros de conversación no está disponible en esta conexión.",
  "anetLink.logStore.failed": "No se pudo abrir el almacén de registros de conversación.",
  "anetLink.logStore.usage": "Almacenado: {used} de {limit} · Sesiones: {sessions}",
  "anetLink.logStore.clear": "Borrar registros almacenados",
  "anetLink.logStore.clearTitle": "Borrar los registros de conversación almacenados",
  "anetLink.logStore.clearDescription":
    "Se eliminan todos los registros de conversación almacenados en este ordenador. Mientras el almacenamiento siga activado, se volverán a sincronizar desde ANet Inbox.",
  "anetLink.logStore.clearConfirm": "Borrar",
  "anetLink.logStore.cancel": "Cancelar",
  "anetLink.logStore.cleared": "Se han borrado los registros de conversación almacenados.",
  "anetLink.logStore.clearRefused":
    "Los registros almacenados solo se pueden borrar en el ordenador que los conserva.",
  "anetLink.logStore.clearFailed": "No se pudieron borrar los registros almacenados.",
  "anetLink.logStore.readOnly":
    "El límite de almacenamiento solo se puede cambiar, y los registros almacenados solo se pueden borrar, en el ordenador que los conserva.",
  "anetLink.approvals.invisibleCharacters":
    "El comando contiene caracteres invisibles o que cambian la dirección del texto, mostrados como códigos enmarcados. Revíselo antes de responder.",
};
