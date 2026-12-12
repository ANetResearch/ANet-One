/** Spanish copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesEsES: Record<string, string> = {
  "anetLink.section.computers": "Ordenadores",

  "anetLink.computers.title": "Otros ordenadores",
  "anetLink.computers.description":
    "Ordenadores a cuyo ANet Inbox se ha unido este ordenador. Las tareas de sus agentes aparecen en Tareas y sus solicitudes en Aprobaciones pendientes; el ANet Inbox de cada ordenador decide sus propias solicitudes.",
  "anetLink.computers.loading": "Cargando los otros ordenadores",
  "anetLink.computers.offline":
    "ANet Inbox no está disponible. No se pueden leer los otros ordenadores.",
  "anetLink.computers.unsupported":
    "Los otros ordenadores requieren ANet Inbox 0.3.0 o posterior. La versión instalada no los ofrece.",
  "anetLink.computers.empty": "Este ordenador no se ha unido a otro ordenador.",
  "anetLink.computers.readOnly":
    "Los ordenadores se añaden, comprueban y quitan en el propio ordenador. La lista se muestra como referencia.",
  "anetLink.computers.add": "Añadir un ordenador",
  "anetLink.computers.kind.own": "Mi ordenador",
  "anetLink.computers.kind.peer": "Ordenador de otra persona",
  "anetLink.computers.openTasks": "Tareas abiertas: {count}",
  "anetLink.computers.waiting": "En espera de una decisión: {count}",
  "anetLink.computers.joinedAt": "Unido {time}",
  "anetLink.computers.ownAid": "AID de este ordenador",
  "anetLink.computers.copyAid": "Copiar AID",
  "anetLink.computers.aidCopied": "AID copiado",
  "anetLink.computers.copyCommands": "Copiar comandos",
  "anetLink.computers.commandsCopied": "Comandos copiados",
  "anetLink.computers.check": "Comprobar",
  "anetLink.computers.checkHint":
    "Contacta con el ordenador y le declara este ordenador como ordenador del contrato 1.1.",
  "anetLink.computers.checking": "Contactando con el ordenador. Puede tardar hasta 20 segundos.",
  "anetLink.computers.checked": "Accesible: ANet Inbox {version}, contrato {contract}.",
  "anetLink.computers.registered":
    "Este ordenador está registrado allí con el contrato {contract}.",
  "anetLink.computers.unknownValue": "no indicado",
  "anetLink.computers.refresh": "Actualizar tareas",
  "anetLink.computers.refreshing":
    "Leyendo las tareas del ordenador. Puede tardar hasta 20 segundos.",
  "anetLink.computers.refreshed": "Tareas leídas: {count}.",
  "anetLink.computers.remove": "Quitar",
  "anetLink.computers.removeConfirm.title": "¿Quitar {name}?",
  "anetLink.computers.removeConfirm.description":
    "Este ordenador abandona el grupo de dispositivos de {name}. Se elimina su copia de las tareas y conversaciones de {name}, y se retiran las respuestas y los mensajes aún no entregados. {name} mantiene este ordenador en su grupo hasta que se quite también allí.",
  "anetLink.computers.removeConfirm.keep": "Conservar",
  "anetLink.computers.removeConfirm.action": "Quitar ordenador",
  "anetLink.computers.removed": "Se ha quitado {name}.",
  "anetLink.computers.actionFailed": "No se ha podido completar la acción. Inténtelo de nuevo.",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox no ha aceptado el texto de emparejamiento. Tiene un formato incorrecto o pertenece a este ordenador.",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox no ha aceptado el AID. Tiene un formato incorrecto o pertenece a este ordenador.",
  "anetLink.computers.refusal.no_window":
    "La ventana de emparejamiento se ha cerrado. Ejecute de nuevo anet-inbox pair en el otro ordenador.",
  "anetLink.computers.refusal.node_unavailable":
    "El nodo anet de este ordenador no está en ejecución.",
  "anetLink.computers.refusal.node_refused":
    "El nodo anet de este ordenador no ha aceptado el otro ordenador.",
  "anetLink.computers.refusal.timeout":
    "El otro ordenador no ha respondido en 20 segundos. Compruebe que su nodo anet y ANet Inbox están en ejecución.",
  "anetLink.computers.refusal.unreachable":
    "No se puede acceder al otro ordenador. Compruebe que su nodo anet y ANet Inbox están en ejecución.",
  "anetLink.computers.refusal.refused":
    "El otro ordenador lo ha rechazado. Un texto de emparejamiento solo se acepta mientras su ventana de emparejamiento está abierta.",
  "anetLink.computers.refusal.unknown_request": "Este ordenador ya no pertenece a ese ordenador.",
  "anetLink.computers.refusal.unsupported": "El ANet Inbox instalado no ofrece esta función.",
  "anetLink.computers.refusal.remote_read_only": "Esto se puede cambiar en el propio ordenador.",
  "anetLink.computers.refusal.other": "ANet Inbox ha rechazado la solicitud ({reason}).",

  "anetLink.computers.addDialog.description":
    "Este ordenador se une al ANet Inbox de otro ordenador y después muestra las tareas y solicitudes de sus agentes.",
  "anetLink.computers.addDialog.own": "Mi ordenador",
  "anetLink.computers.addDialog.peer": "Ordenador de otra persona",
  "anetLink.computers.addDialog.install.title": "1. Instalar ANet Inbox en el otro ordenador",
  "anetLink.computers.addDialog.install.text":
    "En un ordenador Linux sin ANet One, estos comandos descargan el script de instalación y el archivo de sumas de comprobación de la versión, comprueban el script con ellas, lo muestran para su lectura y lo ejecutan. Continúe solo si la comprobación indica OK. El script verifica del mismo modo el programa que descarga y pide confirmación antes de instalar nada. El ordenador necesita un nodo anet, versión 0.3.9 o posterior, inicializado y en ejecución.",
  "anetLink.computers.addDialog.install.setup":
    "Después, declare ANet Inbox en el nodo e inícielo al iniciar sesión:",
  "anetLink.computers.addDialog.install.withANetOne":
    "En un ordenador con ANet One, ANet Inbox se instala desde la sección Componentes de la página ANet.",
  "anetLink.computers.addDialog.pair.title":
    "2. Mostrar el texto de emparejamiento en el otro ordenador",
  "anetLink.computers.addDialog.pair.text":
    "El comando abre una ventana de emparejamiento durante tres minutos e imprime el texto de emparejamiento. Con --minutes 10 la ventana permanece abierta diez minutos.",
  "anetLink.computers.addDialog.paste.title": "3. Pegar el texto de emparejamiento",
  "anetLink.computers.addDialog.paste.label": "Texto de emparejamiento",
  "anetLink.computers.addDialog.problem.format": "No es un texto de emparejamiento de ANet Inbox.",
  "anetLink.computers.addDialog.problem.expired":
    "La ventana de emparejamiento se ha cerrado. Ejecute de nuevo anet-inbox pair en el otro ordenador.",
  "anetLink.computers.addDialog.problem.own": "Es el texto de emparejamiento de este ordenador.",
  "anetLink.computers.addDialog.confirm.title": "Ordenador al que unirse",
  "anetLink.computers.addDialog.confirm.name": "Nombre",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "Sin nombre",
  "anetLink.computers.addDialog.confirm.remaining":
    "La ventana de emparejamiento se cierra {time}.",
  "anetLink.computers.addDialog.confirm.compare":
    "Antes de unirse, compare el nombre y el AID con los que muestra el otro ordenador.",
  "anetLink.computers.addDialog.confirm.already":
    "Este ordenador ya pertenece a {name}. Unirse de nuevo renueva la pertenencia.",
  "anetLink.computers.addDialog.join": "Unirse",
  "anetLink.computers.addDialog.joining": "Uniéndose",
  "anetLink.computers.joined": "Este ordenador se ha unido a {name}.",
  "anetLink.computers.addDialog.peer.text":
    "Otra persona puede permitir que este ordenador trabaje con los agentes de determinados hilos de su ordenador mediante una autorización de colaborador. Facilite a esa persona el AID de este ordenador. Una vez hecha la autorización, introduzca el AID de su ordenador y un nombre para él.",
  "anetLink.computers.addDialog.peer.aid": "AID del otro ordenador",
  "anetLink.computers.addDialog.peer.aidInvalid": "Un AID tiene 59 caracteres y empieza por bafy.",
  "anetLink.computers.addDialog.peer.aidOwn": "Es el AID de este ordenador.",
  "anetLink.computers.addDialog.peer.aidAlready": "Este ordenador ya incluye {name} con este AID.",
  "anetLink.computers.addDialog.peer.name": "Nombre",
  "anetLink.computers.addDialog.peer.nameInvalid": "Un nombre tiene de 1 a 32 bytes.",
  "anetLink.computers.addDialog.peer.limits":
    "Las solicitudes del ordenador de otra persona solo pueden permitirse aquí si son de riesgo bajo y solo una vez. El ANet Inbox de esa persona decide lo que este ordenador ve y puede hacer.",
  "anetLink.computers.addDialog.peer.add": "Añadir ordenador",
  "anetLink.computers.addDialog.peer.added": "Se ha añadido {name}.",

  "anetLink.approvals.peerLowRiskOnly":
    "Esta solicitud procede del ordenador de otra persona. Solo pueden permitirse sus solicitudes de riesgo bajo, y solo una vez.",
  "anetLink.remoteTasks.filter.label": "Ordenador",
  "anetLink.remoteTasks.filter.all": "Todos los ordenadores",
  "anetLink.remoteTasks.filter.this": "Este ordenador",
  "anetLink.remoteTasks.unsupported":
    "Las tareas de otros ordenadores requieren ANet Inbox 0.3.0 o posterior. La versión instalada no las ofrece.",
  "anetLink.remoteTasks.newTask": "Nueva tarea",
  "anetLink.remoteTasks.newTask.title": "Nueva tarea en otro ordenador",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox entrega la tarea al ordenador elegido, cuyos agentes del hilo la asumen. La tarea aparece en esta lista cuando ese ordenador la notifica.",
  "anetLink.remoteTasks.newTask.computer": "Ordenador",
  "anetLink.remoteTasks.newTask.peerNote":
    "El ordenador de otra persona solo acepta tareas nuevas en los hilos en los que su propietario permite a este ordenador enviar tareas.",
  "anetLink.remoteTasks.newTask.thread": "Hilo",
  "anetLink.remoteTasks.newTask.threadHint":
    "Déjelo vacío para usar el hilo predeterminado de ese ordenador.",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "Un nombre de hilo tiene de 1 a 32 caracteres: letras, dígitos y . _ : -",
  "anetLink.remoteTasks.newTask.text": "Tarea",
  "anetLink.remoteTasks.newTask.submit": "Enviar tarea",
  "anetLink.remoteTasks.newTask.sending": "Enviando",
  "anetLink.remoteTasks.newTask.sent": "La tarea se ha puesto en cola para {computer}.",
  "anetLink.remoteTasks.detail.reading":
    "Leyendo la tarea desde {computer}. Puede tardar hasta 20 segundos.",
  "anetLink.remoteTasks.detail.readAgain": "Volver a leer desde {computer}",
  "anetLink.remoteTasks.detail.copyShown": "La copia mostrada es la última recibida.",
  "anetLink.remoteTasks.detail.noCopy": "Este ordenador no tiene ninguna copia de la tarea.",
  "anetLink.remoteTasks.detail.missing":
    "Este ordenador no tiene ninguna copia de la tarea y el otro ordenador no la incluye.",
  "anetLink.remoteTasks.ask.answering":
    "Respuesta enviada. En espera de la confirmación de {computer}.",
  "anetLink.remoteTasks.ask.answered": "{computer} ha aceptado la respuesta.",
  "anetLink.remoteTasks.ask.expired": "La solicitud ha caducado.",
  "anetLink.remoteTasks.ask.refused": "{computer} ya no acepta respuestas de este ordenador.",
  "anetLink.remoteTasks.ask.closed": "Decidida o retirada en otro lugar.",
  "anetLink.remoteTasks.ask.closedBy": "Decidida en {device}.",
  "anetLink.remoteTasks.ownerElsewhere": "Enviado desde otro dispositivo del propietario",
  "anetLink.remoteTasks.sent.sent": "En cola para {computer}",
  "anetLink.remoteTasks.sent.delivered": "Entregado a {computer}",
  "anetLink.remoteTasks.sent.refused": "Rechazado por {computer}",
  "anetLink.remoteTasks.sent.failed": "No entregado a {computer}",
  "anetLink.remoteTasks.sent.cancel": "Cancelación solicitada",
  "anetLink.remoteTasks.message.queued": "El mensaje se ha puesto en cola para {computer}.",
  "anetLink.remoteTasks.cancel.queued":
    "La solicitud de cancelación se ha puesto en cola para {computer}.",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox pide a {computer} que cancele la tarea. El agente de ese ordenador se detiene cuando este acepta la solicitud.",
  "anetLink.remoteTasks.refusal.unknown_request":
    "ANet Inbox no conoce esta tarea o este ordenador.",
  "anetLink.remoteTasks.refusal.not_owner":
    "El otro ordenador no acepta esta acción de este ordenador.",
  "anetLink.remoteTasks.refusal.task_ended":
    "La tarea ha finalizado y el otro ordenador no inicia tareas de seguimiento.",
  "anetLink.remoteTasks.refusal.timeout": "El otro ordenador no ha respondido en 20 segundos.",
  "anetLink.remoteTasks.refusal.unreachable": "No se puede acceder al otro ordenador.",
  "anetLink.remoteTasks.refusal.refused": "El otro ordenador ha rechazado la solicitud.",
  "anetLink.remoteTasks.refusal.node_unavailable":
    "El nodo anet de este ordenador no está en ejecución.",
  "anetLink.remoteTasks.refusal.bad_text": "El texto está vacío.",
  "anetLink.remoteTasks.refusal.unsupported": "El ANet Inbox instalado no ofrece esta función.",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox ha rechazado la solicitud ({reason}).",
};
