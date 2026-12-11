/** Textos en español de las secciones «Servicios» y «Modelos» de la página ANet. */
export const anetServicesMessagesEsES: Record<string, string> = {
  "anetLink.section.overview": "Resumen",
  "anetServices.section.services": "Servicios",
  "anetServices.section.devices": "Dispositivos",
  "anetServices.section.models": "Modelos",
  "anetServices.section.data": "Datos",
  "anetServices.section.diagnostics": "Diagnóstico",

  "anetServices.checking": "Conectando con el núcleo local",
  "anetServices.loading": "Cargando",

  "anetServices.change.failed": "No se pudo enviar el cambio al núcleo local. Inténtelo de nuevo.",

  "anetServices.offline.notInstalled.title": "Los servicios locales no están en ejecución",
  "anetServices.offline.notInstalled.description":
    "El núcleo local de ANet One no está en ejecución en este equipo. Su estado y las acciones para iniciarlo se encuentran en Componentes.",
  "anetServices.offline.unsupported.title":
    "Los servicios locales no están disponibles en este sistema",
  "anetServices.offline.unsupported.description":
    "Los servicios locales de ANet One funcionan en macOS. En este sistema, ANet One no incluye el núcleo local, por lo que los dispositivos, los modelos locales, los datos y el diagnóstico se gestionan en un Mac.",
  "anetServices.offline.unavailable.title": "El núcleo local no responde",
  "anetServices.offline.unavailable.description":
    "El núcleo local está presente, pero no ha respondido. Es posible que se esté iniciando o reiniciando.",
  "anetServices.offline.reason": "Motivo: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "error de conexión",
  "anetServices.offline.failure.timeout": "sin respuesta a tiempo",
  "anetServices.offline.failure.bad-response": "respuesta inesperada",
  "anetServices.offline.failure.core-error": "el núcleo local notificó un error",
  "anetServices.offline.recheck": "Volver a comprobar",
  "anetServices.offline.openComponents": "Abrir Componentes",

  "anetServices.older.notice":
    "El núcleo local en uso ({version}) es anterior a la interfaz de núcleo local 1.0. Los usuarios autorizados, los límites, el uso por llamante y la configuración del nodo estarán disponibles cuando el núcleo local se actualice con ANet One.",
  "anetServices.older.unknownVersion": "versión desconocida",

  "anetServices.readOnly":
    "La configuración de los servicios locales solo se puede cambiar en el propio equipo.",

  "anetServices.older.action":
    "El núcleo local en uso no admite este cambio. Estará disponible cuando el núcleo local se actualice con ANet One.",

  "anetServices.confirm.cancel": "Cancelar",
  "anetServices.confirm.public.title": "Ofrecer {service} a todos",
  "anetServices.confirm.public.consequence":
    "Cualquier usuario de ANet podrá llamar a este servicio en este equipo, dentro de los límites para otros usuarios de ANet.",
  "anetServices.confirm.public.action": "Ofrecer a todos",
  "anetServices.confirm.revoke.title": "Revocar el acceso de {name}",
  "anetServices.confirm.revoke.consequence":
    "{name} ya no podrá llamar a {service} en este equipo.",
  "anetServices.confirm.revoke.action": "Revocar",
  "anetServices.confirm.select.title": "Cambiar a {model}",
  "anetServices.confirm.select.consequence":
    "El modelo local en ejecución se detiene; las llamadas que lo usan esperan a que se inicie el nuevo modelo.",
  "anetServices.confirm.select.action": "Cambiar de modelo",
  "anetServices.confirm.revokeDevice.title": "Quitar {name}",
  "anetServices.confirm.revokeDevice.consequence":
    "El dispositivo ya no podrá usar los servicios locales de este equipo. Para volver a usarlo, emparéjelo de nuevo.",
  "anetServices.confirm.revokeDevice.action": "Quitar dispositivo",
  "anetServices.confirm.clearKey.title": "Quitar la clave de {name}",
  "anetServices.confirm.clearKey.consequence":
    "Los servicios que usan este proveedor dejarán de funcionar hasta que se vuelva a introducir una clave.",
  "anetServices.confirm.clearKey.action": "Quitar clave",
  "anetServices.confirm.deleteMemory.title": "Eliminar esta entrada",
  "anetServices.confirm.deleteMemory.consequence":
    "La entrada se elimina de la memoria personal de este equipo. Esta acción no se puede deshacer.",
  "anetServices.confirm.deleteRecording.title": "Eliminar {name}",
  "anetServices.confirm.deleteRecording.consequence":
    "El archivo se elimina de este equipo. Esta acción no se puede deshacer.",
  "anetServices.confirm.delete.action": "Eliminar",
  "anetServices.confirm.stopNode.title": "Detener el nodo anet",
  "anetServices.confirm.stopNode.consequence":
    "Los servicios compartidos con usuarios autorizados o con todos no estarán accesibles en ANet hasta que el nodo se vuelva a iniciar.",
  "anetServices.confirm.stopNode.action": "Detener nodo",

  "anetServices.inference.title": "Inferencia local",
  "anetServices.inference.description":
    "El modelo de lenguaje grande que el núcleo local ejecuta en este equipo. La elección y la descarga de modelos están en Modelos.",
  "anetServices.inference.state.absent": "No instalado",
  "anetServices.inference.state.installing": "Instalando",
  "anetServices.inference.state.installed": "Detenido",
  "anetServices.inference.state.starting": "Iniciando",
  "anetServices.inference.state.running": "En ejecución",
  "anetServices.inference.state.failed": "Error",
  "anetServices.inference.phase.environment": "Creando el entorno de ejecución",
  "anetServices.inference.phase.runtime": "Instalando el entorno MLX",
  "anetServices.inference.phase.download": "Descargando el modelo",
  "anetServices.inference.phase.loading": "Cargando el modelo",
  "anetServices.inference.model": "Modelo: {model} ({size})",
  "anetServices.inference.noModel": "Ningún modelo seleccionado",
  "anetServices.inference.start": "Iniciar",
  "anetServices.inference.stop": "Detener",
  "anetServices.inference.install": "Instalar",
  "anetServices.inference.failure": "Motivo notificado por el núcleo local: {detail}",
  "anetServices.inference.autostart": "Cargar el modelo al iniciarse el núcleo local",
  "anetServices.inference.autostart.description":
    "Carga el modelo seleccionado cada vez que se inicia el núcleo local, también al iniciar sesión.",
  "anetServices.inference.chatUsesLocal": "Usar el modelo local para el servicio de chat",
  "anetServices.inference.chatUsesLocal.description":
    "Define el motor del servicio de chat. Al desactivarlo se selecciona el primer otro motor que esté listo.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "El servicio de chat de este núcleo local no ofrece el modelo local.",

  "anetServices.node.title": "Ofrecer en ANet",
  "anetServices.node.description":
    "El nodo anet de este equipo. Los servicios compartidos con usuarios autorizados o con todos se ofrecen a través de él.",
  "anetServices.node.state": "Nodo",
  "anetServices.node.state.online": "En ejecución, registrado",
  "anetServices.node.state.connecting": "En ejecución, conectando con el hub",
  "anetServices.node.state.running": "En ejecución, sin registrar",
  "anetServices.node.state.stopped": "No está en ejecución",
  "anetServices.node.aid": "AID del nodo",
  "anetServices.node.noAid": "Aún sin identidad",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "Registrado",
  "anetServices.node.hub.connecting": "Conectando",
  "anetServices.node.hub.unregistered": "Sin registrar",
  "anetServices.node.hub.none": "Ningún hub configurado",
  "anetServices.node.offered": "Capacidades ofrecidas",
  "anetServices.node.setup": "Configurar y conectar",
  "anetServices.node.setupRunning": "Configurando",
  "anetServices.node.setupAgain": "Volver a configurar",
  "anetServices.node.setupComplete":
    "Todos los pasos se han completado. El nodo está conectado a ANet.",
  "anetServices.node.setupIncomplete":
    "Algunos pasos no se han completado. Cada paso indica a continuación lo que necesita.",
  "anetServices.node.copyCommand": "Copiar orden",
  "anetServices.node.commandCopied": "Orden copiada",
  "anetServices.node.setupOlder":
    "Configurar el nodo desde ANet One requiere una versión más reciente del núcleo local.",
  "anetServices.node.outcome.ok": "ya preparado",
  "anetServices.node.outcome.done": "hecho",
  "anetServices.node.outcome.needs_action": "requiere acción",
  "anetServices.node.outcome.failed": "error",
  "anetServices.node.outcome.skipped": "omitido",
  "anetServices.node.step.installed": "anet instalado",
  "anetServices.node.step.identity": "Identidad",
  "anetServices.node.step.hub": "Registro en el hub",
  "anetServices.node.step.running": "Nodo en ejecución",
  "anetServices.node.step.capabilities": "Capacidades declaradas",
  "anetServices.node.reason.anet_not_installed": "La orden anet no está instalada en este equipo.",
  "anetServices.node.reason.hub_required":
    "Este nodo no se ha unido a ningún hub. Introduzca a continuación un nombre para el nodo y la dirección del hub.",
  "anetServices.node.reason.name_required":
    "Introduzca a continuación un nombre para este nodo para unirse al hub.",
  "anetServices.node.reason.bad_hub": "La dirección del hub debe ser una dirección https.",
  "anetServices.node.reason.bad_name": "El nombre del nodo debe tener de 1 a 64 caracteres.",
  "anetServices.node.reason.hub_pending":
    "El nodo se ha unido al hub y espera su admisión. La unión finaliza automáticamente.",
  "anetServices.node.reason.hub_admission_pending":
    "Este hub admite nodos por AID. Envíe la línea siguiente al operador del hub; la unión finaliza automáticamente después.",
  "anetServices.node.reason.node_not_running": "No se pudo iniciar el nodo anet.",
  "anetServices.node.hubForm.description":
    "Al unirse a un hub, este nodo pasa a ser accesible en ANet. Introduzca un nombre para este nodo y la dirección del hub.",
  "anetServices.node.hubForm.name": "Nombre del nodo",
  "anetServices.node.hubForm.hub": "Dirección del hub",
  "anetServices.node.hubForm.hint":
    "El nombre tiene de 1 a 64 caracteres; la dirección del hub es una dirección https.",
  "anetServices.node.hubForm.nameInvalid":
    "El nombre del nodo debe tener de 1 a 64 caracteres y ningún carácter de control.",
  "anetServices.node.hubForm.hubInvalid": "La dirección del hub debe ser una dirección https.",
  "anetServices.node.hubForm.submit": "Unirse al hub y continuar",

  "anetServices.list.title": "Servicios",
  "anetServices.list.description":
    "Cada servicio se ejecuta en el núcleo local. Los cambios se envían al núcleo local y los valores mostrados se vuelven a leer de él.",
  "anetServices.list.empty": "El núcleo local no informa de ningún servicio.",

  "anetServices.service.off": "Desactivado",
  "anetServices.service.ready": "Listo",
  "anetServices.service.notReady": "No está listo",
  "anetServices.service.enable": "Ofrecer {service}",
  "anetServices.service.expand": "Mostrar la configuración de {service}",
  "anetServices.service.collapse": "Ocultar la configuración de {service}",
  "anetServices.service.note": "El núcleo local informa: {note}",
  "anetServices.service.engine": "Motor",
  "anetServices.service.engineNotReady": "{engine} (no está listo)",
  "anetServices.service.scope": "Compartir",
  "anetServices.service.voice.title": "Conversación por voz",
  "anetServices.service.voice.summary":
    "Un turno hablado: reconocimiento, intención, respuesta y lectura frase a frase.",
  "anetServices.service.chat.title": "Modelo de chat",
  "anetServices.service.chat.summary":
    "Responde preguntas y mantiene conversaciones con el modelo de lenguaje configurado.",
  "anetServices.service.summarize.title": "Resúmenes y tareas",
  "anetServices.service.summarize.summary":
    "Convierte transcripciones o textos largos en un título, un resumen y tareas.",
  "anetServices.service.vision.title": "Comprensión de imágenes",
  "anetServices.service.vision.summary":
    "Un modelo multimodal describe imágenes y responde preguntas sobre ellas.",
  "anetServices.service.asr.title": "Reconocimiento de voz",
  "anetServices.service.asr.summary":
    "Convierte audio en texto. El reconocimiento en este equipo no usa la red.",
  "anetServices.service.tts.title": "Síntesis de voz",
  "anetServices.service.tts.summary":
    "Convierte texto en voz a 16 kHz. La síntesis en este equipo no usa la red.",
  "anetServices.service.intent.title": "Reconocimiento de intención",
  "anetServices.service.intent.summary":
    "Clasifica una frase como nota, recordatorio, consulta de memoria, chat, tarea, respuesta u orden.",
  "anetServices.service.embed.title": "Vectores de texto",
  "anetServices.service.embed.summary":
    "Vectores de frases calculados en este equipo, para búsqueda y agrupación.",
  "anetServices.service.memory.title": "Memoria personal",
  "anetServices.service.memory.summary":
    "Guarda notas y eventos y los recupera mediante preguntas. Los datos permanecen en este equipo.",
  "anetServices.service.recordings.title": "Almacenamiento de grabaciones",
  "anetServices.service.recordings.summary":
    "Guarda las grabaciones y los adjuntos de la tarjeta por dirección de contenido. Los datos permanecen en este equipo.",

  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "Modelo local (MLX)",
  "anetServices.engine.openai": "Interfaz compatible con OpenAI",
  "anetServices.engine.apple": "En este equipo (Apple)",
  "anetServices.engine.local": "Modelo local",
  "anetServices.engine.network": "Red ANet",
  "anetServices.engine.pipeline": "Proceso local",

  "anetServices.scope.mine": "Solo mis tarjetas",
  "anetServices.scope.mine.description":
    "Solo las ANet Card emparejadas del propietario pueden llamar a este servicio.",
  "anetServices.scope.people": "Usuarios autorizados",
  "anetServices.scope.people.description":
    "Las tarjetas del propietario y los usuarios de ANet de la lista de usuarios autorizados.",
  "anetServices.scope.public": "Todos",
  "anetServices.scope.public.description":
    "Cualquier usuario de ANet, dentro de los límites para otros usuarios de ANet.",
  "anetServices.scope.personalData":
    "Este servicio contiene datos personales. El núcleo local no lo ofrece a todos.",

  "anetServices.grants.title": "Usuarios autorizados",
  "anetServices.grants.older":
    "Gestionar usuarios autorizados requiere una versión más reciente del núcleo local.",
  "anetServices.grants.scopeHint":
    "Los usuarios autorizados solo pueden llamar a este servicio cuando la opción de compartir es Usuarios autorizados.",
  "anetServices.grants.empty": "No hay usuarios autorizados.",
  "anetServices.grants.status.active": "Activo",
  "anetServices.grants.status.disabled": "Desactivado",
  "anetServices.grants.status.expired": "Caducó el {date}",
  "anetServices.grants.status.active.short": "autorización activa",
  "anetServices.grants.status.disabled.short": "autorización desactivada",
  "anetServices.grants.status.expired.short": "autorización caducada",
  "anetServices.grants.noExpiry": "{state}, sin caducidad",
  "anetServices.grants.expires": "{state}, caduca el {date}",
  "anetServices.grants.ownLimits": "límites propios",
  "anetServices.grants.enable": "Permitir a {name}",
  "anetServices.grants.limits": "Límites",
  "anetServices.grants.revoke": "Revocar",
  "anetServices.grants.ownLimits.on": "Este usuario tiene límites propios.",
  "anetServices.grants.ownLimits.off":
    "Este usuario sigue los límites para otros usuarios de ANet. Al guardar se establecen límites propios.",
  "anetServices.grants.ownLimits.save": "Guardar límites propios",
  "anetServices.grants.ownLimits.clear": "Usar los límites para otros usuarios de ANet",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "Etiqueta",
  "anetServices.grants.expiry": "Caducidad",
  "anetServices.grants.expiry.never": "Sin caducidad",
  "anetServices.grants.expiry.day": "1 día",
  "anetServices.grants.expiry.days": "{days} días",
  "anetServices.grants.add": "Añadir",
  "anetServices.grants.invalidAid": "Un AID empieza por bafy y tiene de 41 a 128 letras y dígitos.",
  "anetServices.grants.duplicate": "Este usuario ya está en la lista.",
  "anetServices.grants.labelTooLong": "La etiqueta supera los 60 caracteres.",

  "anetServices.limits.title": "Límites",
  "anetServices.limits.older": "Los límites requieren una versión más reciente del núcleo local.",
  "anetServices.limits.class.card": "Mis tarjetas",
  "anetServices.limits.class.peer": "Otros usuarios de ANet",
  "anetServices.limits.perCallerPerMinute": "Por llamante, últimos 60 segundos",
  "anetServices.limits.perCallerPerDay": "Por llamante, últimas 24 horas",
  "anetServices.limits.totalPerMinute": "Todos los llamantes en conjunto, últimos 60 segundos",
  "anetServices.limits.concurrent": "Llamadas simultáneas, todos los llamantes en conjunto",
  "anetServices.limits.hint":
    "0 significa sin límite. Cada período es móvil: cuenta las llamadas de los últimos 60 segundos o de las últimas 24 horas.",
  "anetServices.limits.invalid": "Cada límite es un número entero de 0 a 1.000.000.",
  "anetServices.limits.save": "Guardar",
  "anetServices.limits.reset": "Restablecer valores predeterminados",

  "anetServices.usage.title": "Últimas 24 horas",
  "anetServices.usage.older":
    "El uso por llamante requiere una versión más reciente del núcleo local.",
  "anetServices.usage.calls24h": "Llamadas: {count}",
  "anetServices.usage.empty": "No hubo llamadas en las últimas 24 horas.",
  "anetServices.usage.totals":
    "Llamadas: {calls} · Con error: {failures} · Rechazadas: {refused} · Limitadas: {limited}",
  "anetServices.usage.caller": "Llamante",
  "anetServices.usage.calls": "Llamadas",
  "anetServices.usage.failures": "Con error",
  "anetServices.usage.refused": "Rechazadas",
  "anetServices.usage.limited": "Limitadas",
  "anetServices.usage.avgMs": "Media (ms)",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "Usuario de ANet",
  "anetServices.usage.kind.local": "Este equipo",

  "anetServices.try.title": "Probar en este equipo",
  "anetServices.try.input": "Texto que se enviará",
  "anetServices.try.placeholder": "Escriba un texto",
  "anetServices.try.run": "Ejecutar",
  "anetServices.try.hint": "Se ejecuta una vez como este equipo. El resultado no se guarda.",
  "anetServices.try.tooLong": "El texto supera los {max} caracteres.",
  "anetServices.try.duration": "{ms} ms",
  "anetServices.try.intent": "Intención: {mode} (confianza {confidence})",
  "anetServices.try.embedding": "Vectores: {count}, dimensión {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "El núcleo local no ofrece a todos los servicios con datos personales.",
  "anetServices.refusal.bad_scope": "El núcleo local no aceptó esta opción de compartir.",
  "anetServices.refusal.bad_engine": "Este motor no está disponible para el servicio.",
  "anetServices.refusal.bad_limits":
    "El núcleo local no aceptó estos límites. Cada límite es un número entero de 0 a 1.000.000.",
  "anetServices.refusal.bad_model": "El núcleo local no conoce este modelo.",
  "anetServices.refusal.not_installed": "El modelo local no está instalado.",
  "anetServices.refusal.no_such_grant":
    "Este usuario ya no está en la lista. La lista se ha vuelto a leer.",
  "anetServices.refusal.bad_grants": "El núcleo local no aceptó la lista de usuarios autorizados.",
  "anetServices.refusal.duplicate_grant": "Este usuario ya está en la lista.",
  "anetServices.refusal.too_many_grants":
    "Un servicio puede tener como máximo 500 usuarios autorizados.",
  "anetServices.refusal.aid_required": "Se requiere un AID.",
  "anetServices.refusal.bad_aid":
    "El núcleo local no aceptó este AID. Un AID empieza por bafy y tiene de 41 a 128 letras y dígitos.",
  "anetServices.refusal.bad_label":
    "El núcleo local no aceptó esta etiqueta. Una etiqueta tiene como máximo 60 caracteres.",
  "anetServices.refusal.bad_expires_at": "El núcleo local no aceptó esta fecha de caducidad.",
  "anetServices.refusal.bad_enabled":
    "El núcleo local no aceptó este cambio de estado del usuario.",
  "anetServices.refusal.no_such_service": "El núcleo local ya no ofrece este servicio.",
  "anetServices.refusal.provider_not_configured":
    "El proveedor de modelos de este motor no está configurado. Las claves se introducen en Modelos.",
  "anetServices.refusal.engine_unavailable": "El motor no está disponible en este momento.",
  "anetServices.refusal.engine_failed": "El motor notificó un error.",
  "anetServices.refusal.no_such_action": "El núcleo local no admite esta acción en su modo actual.",
  "anetServices.refusal.node_not_running": "El nodo anet no está en ejecución.",
  "anetServices.refusal.not_allowed":
    "La opción de compartir de este servicio no permite la llamada.",
  "anetServices.refusal.grant_expired": "La autorización de este llamante ha caducado.",
  "anetServices.refusal.rate_limited":
    "Se ha alcanzado el límite de este servicio. Podrá llamarse de nuevo dentro de {seconds} s.",
  "anetServices.refusal.rate_limited.later":
    "Se ha alcanzado el límite de este servicio. Podrá llamarse de nuevo más tarde.",
  "anetServices.refusal.no_such_card":
    "Este dispositivo ya no está emparejado. La lista se ha vuelto a leer.",
  "anetServices.refusal.no_such_session": "Esta solicitud de emparejamiento ya no está abierta.",
  "anetServices.refusal.no_such_offer": "Este código de emparejamiento ya no existe.",
  "anetServices.refusal.no_such_provider": "El núcleo local no conoce este proveedor.",
  "anetServices.refusal.bad_name": "El núcleo local no aceptó este nombre.",
  "anetServices.refusal.bad_settings": "El núcleo local no aceptó esta configuración.",
  "anetServices.refusal.bad_key": "El núcleo local no aceptó esta clave.",
  "anetServices.refusal.unsafe_qr":
    "El código de emparejamiento no se puede mostrar de forma segura. Retírelo y cree uno nuevo.",
  "anetServices.refusal.text_required": "Introduzca primero un texto.",
  "anetServices.refusal.bad_cid": "El núcleo local no aceptó esta referencia de archivo.",
  "anetServices.refusal.unexpected_result":
    "El núcleo local devolvió un resultado con un formato inesperado.",
  "anetServices.refusal.other": "El núcleo local no aceptó el cambio ({code}).",

  "anetServices.models.title": "Modelo local",
  "anetServices.models.description":
    "Modelos que el núcleo local puede ejecutar en este equipo. El núcleo local realiza las descargas y la selección.",
  "anetServices.models.source": "Origen de descarga",
  "anetServices.models.sourceUnknown": "Sin definir",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Réplica de Hugging Face",
  "anetServices.models.verify":
    "Cada archivo descargado se comprueba con la suma SHA-256 publicada por el origen, cuando este la proporciona. ModelScope proporciona sumas de comprobación.",
  "anetServices.models.empty": "El núcleo local no incluye ningún modelo.",
  "anetServices.models.selected": "Seleccionado",
  "anetServices.models.meta": "Descarga de {size} · unos {memory} GB de memoria",
  "anetServices.models.state.installed": "Instalado",
  "anetServices.models.state.notInstalled": "No instalado",
  "anetServices.models.state.downloading": "Descargando",
  "anetServices.models.download": "Descargar",
  "anetServices.models.select": "Seleccionar",

  "anetServices.providers.title": "Proveedores de modelos",
  "anetServices.providers.description":
    "Las claves se envían una sola vez al núcleo local, que las almacena en este equipo. Las claves nunca se vuelven a leer ni se muestran; solo se indica si un proveedor está configurado.",
  "anetServices.providers.configured": "Configurado",
  "anetServices.providers.notConfigured": "Sin configurar",
  "anetServices.providers.key": "Clave",
  "anetServices.providers.keyPlaceholder": "Introduzca la clave",
  "anetServices.providers.keyReplacePlaceholder":
    "Hay una clave establecida. Introduzca una clave nueva para reemplazarla",
  "anetServices.providers.keySet": "Guardar clave",
  "anetServices.providers.keyReplace": "Reemplazar clave",
  "anetServices.providers.keyClear": "Quitar clave",
  "anetServices.providers.keyHint":
    "La clave se envía al núcleo local al guardarla y no se vuelve a mostrar.",
  "anetServices.providers.keyInvalid.empty": "Introduzca la clave.",
  "anetServices.providers.keyInvalid.tooLong": "La clave supera los 512 caracteres.",
  "anetServices.providers.keyInvalid.invalid":
    "La clave no debe contener espacios ni caracteres de control.",
  "anetServices.providers.keySaved": "La clave de {name} se ha guardado.",
  "anetServices.providers.chatModel": "Modelo de chat",
  "anetServices.providers.voice": "Voz",
  "anetServices.providers.baseUrl": "Dirección de la interfaz",
  "anetServices.providers.baseUrlInvalid":
    "La dirección de la interfaz debe ser una dirección http o https.",
  "anetServices.providers.model": "Modelo",
  "anetServices.providers.detected": "Servicios compatibles con OpenAI encontrados en este equipo",
  "anetServices.providers.inUse": "En uso",
  "anetServices.providers.use": "Usar",
  "anetServices.providers.appleVoice": "Voz para la síntesis de voz en este equipo",
  "anetServices.providers.appleVoiceDefault": "Predeterminada del sistema",
  "anetServices.providers.test": "Probar",
  "anetServices.providers.testDone": "El proveedor respondió en {ms} ms: {reply}",

  "anetServices.engines.title": "Otros motores",
  "anetServices.engines.description":
    "Motores que el núcleo local ejecuta en este equipo además del modelo de lenguaje grande.",
  "anetServices.engines.loaded": "Cargado",
  "anetServices.engines.notLoaded": "Sin cargar",
  "anetServices.engines.load": "Cargar",
  "anetServices.engines.unload": "Descargar de la memoria",
  "anetServices.engines.installed": "Instalado",
  "anetServices.engines.notInstalled": "No instalado",
  "anetServices.engines.install": "Instalar",
  "anetServices.engines.dimension": "Dimensión {dimension}",
  "anetServices.engines.asr": "Reconocimiento de voz en este equipo",
  "anetServices.engines.asrUnsupported": "No compatible con esta versión de macOS.",
  "anetServices.engines.voices": "Voces: {count}",

  "anetServices.devices.title": "Dispositivos",
  "anetServices.devices.description":
    "Las ANet Card y los teléfonos emparejados con el núcleo local de este equipo.",
  "anetServices.devices.empty": "No hay dispositivos emparejados.",
  "anetServices.devices.kind.card": "ANet Card",
  "anetServices.devices.kind.phone": "Teléfono",
  "anetServices.devices.kind.other": "Dispositivo",
  "anetServices.devices.state.online": "Conectado",
  "anetServices.devices.state.offline": "No conectado",
  "anetServices.devices.state.never": "Nunca conectado",
  "anetServices.devices.lastSeen": "Última conexión: {time}",
  "anetServices.devices.pendingSync": "Cambios pendientes para el dispositivo",
  "anetServices.devices.displayName": "Se muestra en la tarjeta como {name}",
  "anetServices.devices.settings": "Configuración",
  "anetServices.devices.rename": "Cambiar nombre",
  "anetServices.devices.revoke": "Quitar",
  "anetServices.devices.renameTitle": "Cambiar el nombre del dispositivo",
  "anetServices.devices.renameDescription":
    "El nombre se muestra en ANet One y en la lista de dispositivos del núcleo local.",
  "anetServices.devices.name": "Nombre",
  "anetServices.devices.nameInvalid":
    "Un nombre tiene como máximo {max} caracteres y ningún carácter de control.",
  "anetServices.devices.save": "Guardar",
  "anetServices.devices.wakeCards": "Despertar las tarjetas a través de la red local",
  "anetServices.devices.wakeCards.description":
    "Las tarjetas emparejadas de la misma red se despiertan cuando hay una respuesta o un aviso pendiente para ellas.",
  "anetServices.devices.gateway": "Pasarela de tarjetas",

  "anetServices.pairing.title": "Emparejar una tarjeta",
  "anetServices.pairing.description":
    "Abra la ventana de emparejamiento y, a continuación, inicie el emparejamiento en la tarjeta. Confirme solo cuando el código de la tarjeta coincida con el código que se muestra aquí.",
  "anetServices.pairing.open": "Ventana de emparejamiento abierta",
  "anetServices.pairing.openFor": "Ventana de emparejamiento abierta, tiempo restante: {time}",
  "anetServices.pairing.closed": "Ventana de emparejamiento cerrada",
  "anetServices.pairing.close": "Cerrar ventana",
  "anetServices.pairing.openAction": "Abrir durante {minutes} minutos",
  "anetServices.pairing.request": "Solicitud de emparejamiento de {card}",
  "anetServices.pairing.waitingForCard": "Confirmado. Esperando a la tarjeta.",
  "anetServices.pairing.confirm": "Los códigos coinciden",
  "anetServices.pairing.reject": "Rechazar",
  "anetServices.pairing.waiting": "Esperando a que una tarjeta inicie el emparejamiento.",

  "anetServices.offer.title": "Emparejar un teléfono",
  "anetServices.offer.description":
    "Crea un código de emparejamiento para un teléfono. El código es válido durante {minutes} minutos y se puede usar una sola vez.",
  "anetServices.offer.qrAlt": "Código de emparejamiento para un teléfono",
  "anetServices.offer.state.open": "Esperando al teléfono",
  "anetServices.offer.state.openFor": "Esperando al teléfono, tiempo restante: {time}",
  "anetServices.offer.state.used": "Usado",
  "anetServices.offer.state.withdrawn": "Retirado",
  "anetServices.offer.state.expired": "Caducado",
  "anetServices.offer.scanHint": "Escanee este código con el teléfono para emparejarlo.",
  "anetServices.offer.for": "Para: {name}",
  "anetServices.offer.withdraw": "Retirar",
  "anetServices.offer.done": "Cerrar",
  "anetServices.offer.name": "Nombre del teléfono (opcional)",
  "anetServices.offer.namePlaceholder": "Por ejemplo, teléfono del trabajo",
  "anetServices.offer.create": "Crear código de emparejamiento",
  "anetServices.offer.unnamed": "Teléfono sin nombre",

  "anetServices.cardSettings.title": "Configuración de {name}",
  "anetServices.cardSettings.description":
    "Los cambios se entregan a la tarjeta la próxima vez que se conecte.",
  "anetServices.cardSettings.missing": "El núcleo local no tiene configuración para esta tarjeta.",
  "anetServices.cardSettings.saved": "La configuración de la tarjeta se ha guardado.",
  "anetServices.cardSettings.name": "Nombre en la tarjeta",
  "anetServices.cardSettings.readout": "Leer las respuestas en voz alta",
  "anetServices.cardSettings.readout.always": "Siempre",
  "anetServices.cardSettings.readout.screen_off": "Con la pantalla apagada",
  "anetServices.cardSettings.readout.never": "Nunca",
  "anetServices.cardSettings.network": "Uso de la red",
  "anetServices.cardSettings.network.ask": "Preguntar cada vez",
  "anetServices.cardSettings.network.allow": "Permitir",
  "anetServices.cardSettings.network.deny": "No permitir",
  "anetServices.cardSettings.screenOffBattery": "Apagado de la pantalla con batería",
  "anetServices.cardSettings.screenOffPower": "Apagado de la pantalla durante la carga",
  "anetServices.cardSettings.autoLock": "Bloquear tras",
  "anetServices.cardSettings.volume": "Volumen",
  "anetServices.cardSettings.never": "Nunca",
  "anetServices.cardSettings.hours": "{count} h",
  "anetServices.cardSettings.minutes": "{count} min",
  "anetServices.cardSettings.seconds": "{count} s",
  "anetServices.cardSettings.pending": "Parte de la configuración aún no ha llegado a la tarjeta.",

  "anetServices.data.storage.title": "Almacenamiento",
  "anetServices.data.storage.description": "Datos que el núcleo local conserva en este equipo.",
  "anetServices.data.memory": "Memoria personal",
  "anetServices.data.memoryCount": "{count} entradas, {chars} caracteres",
  "anetServices.data.files": "Grabaciones y adjuntos",
  "anetServices.data.filesCount": "{count} archivos, {size}",
  "anetServices.data.database": "Base de datos",
  "anetServices.data.models": "Modelos locales",
  "anetServices.data.path": "Ubicación",
  "anetServices.data.memory.title": "Memoria personal",
  "anetServices.data.memory.description":
    "Notas y eventos guardados para su recuperación. Las entradas permanecen en este equipo.",
  "anetServices.data.memory.add": "Nueva entrada",
  "anetServices.data.memory.addAction": "Añadir",
  "anetServices.data.memory.search": "Buscar",
  "anetServices.data.memory.searchPlaceholder": "Introduzca una pregunta o palabras clave",
  "anetServices.data.memory.searchAction": "Buscar",
  "anetServices.data.memory.searchHint":
    "Realiza una búsqueda en este equipo. Las coincidencias no se guardan.",
  "anetServices.data.memory.noMatches": "No hay entradas coincidentes.",
  "anetServices.data.memory.empty": "No hay entradas.",
  "anetServices.data.delete": "Eliminar",
  "anetServices.data.recordings.title": "Grabaciones y adjuntos",
  "anetServices.data.recordings.description":
    "Archivos que las tarjetas han almacenado en este equipo, por dirección de contenido.",
  "anetServices.data.recordings.empty": "No hay archivos.",

  "anetServices.diagnostics.run.title": "Estado de ejecución",
  "anetServices.diagnostics.run.description":
    "El nodo anet, la pasarela de tarjetas, la sincronización de la configuración y la interfaz de capacidades del núcleo local.",
  "anetServices.diagnostics.node.running": "En ejecución",
  "anetServices.diagnostics.node.start": "Iniciar nodo",
  "anetServices.diagnostics.node.stop": "Detener nodo",
  "anetServices.diagnostics.node.restart": "Reiniciar nodo",
  "anetServices.diagnostics.node.sync": "Sincronizar configuración",
  "anetServices.diagnostics.gateway": "Pasarela de tarjetas",
  "anetServices.diagnostics.capabilityInterface": "Interfaz de capacidades",
  "anetServices.diagnostics.sync": "Sincronización de la configuración",
  "anetServices.diagnostics.gateway.listening": "Escuchando en el puerto {port}",
  "anetServices.diagnostics.gateway.notListening": "No está escuchando",
  "anetServices.diagnostics.capability.ok": "Disponible",
  "anetServices.diagnostics.capability.failed": "No disponible",
  "anetServices.diagnostics.sync.failed": "Error",
  "anetServices.diagnostics.sync.never": "Aún sin sincronizar",
  "anetServices.diagnostics.sync.done": "Última sincronización: {time}",
  "anetServices.diagnostics.uptime": "Tiempo en ejecución",
  "anetServices.diagnostics.uptime.days": "{days} d {hours} h",
  "anetServices.diagnostics.uptime.hours": "{hours} h {minutes} min",
  "anetServices.diagnostics.uptime.minutes": "{minutes} min",
  "anetServices.diagnostics.addresses": "Direcciones",
  "anetServices.diagnostics.usage.title": "Uso",
  "anetServices.diagnostics.usage.description":
    "Llamadas a los servicios locales de todos los llamantes.",
  "anetServices.diagnostics.usage.period": "Período",
  "anetServices.diagnostics.usage.hours.24": "Últimas 24 horas",
  "anetServices.diagnostics.usage.hours.168": "Últimos 7 días",
  "anetServices.diagnostics.usage.empty": "No hubo llamadas en este período.",
  "anetServices.diagnostics.usage.totals":
    "Llamadas: {calls} · Con error: {failures} · Media: {avg} ms",
  "anetServices.diagnostics.usage.capability": "Capacidad",
  "anetServices.diagnostics.usage.last": "Última llamada",
  "anetServices.diagnostics.policy.title": "Política de acceso",
  "anetServices.diagnostics.policy.description":
    "Cómo admite el núcleo local a los llamantes. Se muestra a título informativo; la opción de compartir de cada servicio se define en Servicios.",
  "anetServices.diagnostics.policy.none": "Ninguno",
  "anetServices.diagnostics.policy.mode": "Modo",
  "anetServices.diagnostics.policy.public": "Capacidades públicas",
  "anetServices.diagnostics.policy.allowOnly": "{id} (limitado a {count} usuarios)",
  "anetServices.diagnostics.policy.allow": "Llamantes permitidos",
  "anetServices.diagnostics.policy.managed": "Pares gestionados",
  "anetServices.diagnostics.files.title": "Ubicaciones de archivos",
  "anetServices.diagnostics.files.dataDir": "Carpeta de datos",
  "anetServices.diagnostics.files.log": "Registro",
  "anetServices.diagnostics.files.apiSocket": "Interfaz local",
  "anetServices.diagnostics.files.capabilitySocket": "Interfaz de capacidades",
  "anetServices.diagnostics.files.nodeBinary": "Orden anet",
  "anetServices.diagnostics.files.nodeDataDir": "Datos del nodo",
  "anetServices.diagnostics.files.secrets": "Claves y secretos",
  "anetServices.diagnostics.files.secrets.keychain": "Llavero de macOS",
  "anetServices.diagnostics.files.secrets.file": "Archivo en la carpeta de datos",
  "anetServices.diagnostics.permissions.title": "Permisos del sistema",
  "anetServices.diagnostics.permissions.description":
    "Permisos del núcleo local en este Mac. Solo requiere acción un permiso que sea necesario y falte.",
  "anetServices.diagnostics.permissions.unknown": "El núcleo local no informó de sus permisos.",

  "anetServices.permission.local-network": "Red local",
  "anetServices.permission.speech-recognition": "Reconocimiento de voz",
  "anetServices.permission.keychain": "Llavero",
  "anetServices.permission.local-network.action":
    "Las tarjetas de esta red no pueden acceder al núcleo local. Active ANet One Core en Ajustes del Sistema > Privacidad y seguridad > Red local.",
  "anetServices.permission.speech-recognition.action":
    "Active ANet One Core en Ajustes del Sistema > Privacidad y seguridad > Reconocimiento de voz.",
  "anetServices.permission.keychain.action":
    "El llavero está bloqueado. El núcleo local podrá leer las claves almacenadas cuando inicie sesión en este Mac.",
  "anetServices.permission.state.granted": "Permitido",
  "anetServices.permission.state.denied": "No permitido",
  "anetServices.permission.state.not-determined": "Aún no solicitado",
  "anetServices.permission.state.restricted": "Restringido",
  "anetServices.permission.state.unknown": "Desconocido",
  "anetServices.permission.state.notNeeded": "No necesario",

  "anetServices.attention.pairing_request":
    "Una tarjeta solicita emparejarse. Compare los códigos en Dispositivos.",
  "anetServices.attention.local_network_denied":
    "Las tarjetas no pueden acceder a este equipo: el acceso a la red local no está permitido.",
  "anetServices.attention.node_not_running": "El nodo anet no está en ejecución.",
  "anetServices.attention.sync_failed": "La sincronización de la configuración ha fallado.",
  "anetServices.attention.gateway_not_listening": "La pasarela de tarjetas no está escuchando.",
  "anetServices.attention.capability_socket_failed":
    "La interfaz de capacidades no está disponible.",
  "anetServices.attention.service_not_ready": "El servicio {service} no está listo.",
  "anetServices.attention.service_not_ready.any": "Hay un servicio que no está listo.",
};
