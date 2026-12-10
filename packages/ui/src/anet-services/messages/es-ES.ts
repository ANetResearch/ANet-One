/** Textos en español de las secciones «Servicios» y «Modelos» de la página ANet. */
export const anetServicesMessagesEsES: Record<string, string> = {
  "anetLink.section.overview": "Resumen",
  "anetServices.section.services": "Servicios",
  "anetServices.section.models": "Modelos",
  "anetServices.checking": "Conectando con ANet Local",
  "anetServices.loading": "Cargando",
  "anetServices.change.failed": "No se pudo enviar el cambio a ANet Local. Inténtelo de nuevo.",

  "anetServices.offline.notInstalled.title": "ANet Local no está disponible",
  "anetServices.offline.notInstalled.description":
    "No se encontró ANet Local en este equipo, o su interfaz local está desactivada. ANet Local proporciona los servicios y los modelos locales que se muestran aquí; a partir de la versión 0.2.0 la interfaz local está activada de forma predeterminada.",
  "anetServices.offline.unsupported.title": "ANet Local no está disponible en este sistema",
  "anetServices.offline.unsupported.description":
    "ANet Local funciona en macOS. Los servicios y los modelos locales se gestionan en un Mac que ejecuta ANet Local.",
  "anetServices.offline.unavailable.title": "ANet Local no responde",
  "anetServices.offline.unavailable.description":
    "La interfaz local de ANet Local existe, pero no ha respondido. Es posible que ANet Local se haya cerrado o que aún se esté iniciando.",
  "anetServices.offline.reason": "Motivo: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "error de conexión",
  "anetServices.offline.failure.timeout": "sin respuesta a tiempo",
  "anetServices.offline.failure.bad-response": "respuesta inesperada",
  "anetServices.offline.failure.core-error": "ANet Local notificó un error",
  "anetServices.offline.recheck": "Volver a comprobar",

  "anetServices.older.notice":
    "El ANet Local instalado ({version}) es anterior a la interfaz de núcleo local 1.0. Los usuarios autorizados, los límites, el uso por llamante y la configuración del nodo estarán disponibles cuando se actualice ANet Local.",
  "anetServices.older.unknownVersion": "versión desconocida",
  "anetServices.readOnly":
    "La configuración de ANet Local solo se puede cambiar en el propio equipo.",
  "anetServices.older.action":
    "El ANet Local instalado no admite este cambio. Estará disponible cuando se actualice ANet Local.",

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

  "anetServices.inference.title": "Inferencia local",
  "anetServices.inference.description":
    "El modelo de lenguaje que ANet Local ejecuta en este equipo. La elección y la descarga de modelos están en Modelos.",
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
  "anetServices.inference.failure": "Motivo notificado por ANet Local: {detail}",
  "anetServices.inference.startAtLogin": "Iniciar al iniciar sesión",
  "anetServices.inference.startAtLogin.description":
    "Carga el modelo seleccionado cuando se inicia ANet Local. Al activarlo, ANet Local también se abre al iniciar sesión.",
  "anetServices.inference.startAtLogin.headless":
    "Carga el modelo seleccionado cuando se inicia ANet Local.",
  "anetServices.inference.chatUsesLocal": "Usar el modelo local para el servicio de chat",
  "anetServices.inference.chatUsesLocal.description":
    "Define el motor del servicio de chat. Al desactivarlo se selecciona el primer otro motor que esté listo.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "El servicio de chat de este ANet Local no ofrece el modelo local.",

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
    "Configurar el nodo desde ANet One requiere una versión más reciente de ANet Local. El nodo puede configurarse en ANet Local.",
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
    "Cada servicio se ejecuta en ANet Local. Los cambios se envían a ANet Local y los valores mostrados se vuelven a leer de él.",
  "anetServices.list.empty": "ANet Local no informa de ningún servicio.",
  "anetServices.service.off": "Desactivado",
  "anetServices.service.ready": "Listo",
  "anetServices.service.notReady": "No está listo",
  "anetServices.service.enable": "Ofrecer {service}",
  "anetServices.service.expand": "Mostrar la configuración de {service}",
  "anetServices.service.collapse": "Ocultar la configuración de {service}",
  "anetServices.service.note": "ANet Local informa: {note}",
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
    "Este servicio contiene datos personales. ANet Local no lo ofrece a todos.",

  "anetServices.grants.title": "Usuarios autorizados",
  "anetServices.grants.older":
    "Gestionar usuarios autorizados requiere una versión más reciente de ANet Local.",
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
  "anetServices.limits.older": "Los límites requieren una versión más reciente de ANet Local.",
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
    "El uso por llamante requiere una versión más reciente de ANet Local.",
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
    "ANet Local no ofrece a todos los servicios con datos personales.",
  "anetServices.refusal.bad_scope": "ANet Local no aceptó esta opción de compartir.",
  "anetServices.refusal.bad_engine": "Este motor no está disponible para el servicio.",
  "anetServices.refusal.bad_limits":
    "ANet Local no aceptó estos límites. Cada límite es un número entero de 0 a 1.000.000.",
  "anetServices.refusal.bad_model": "ANet Local no conoce este modelo.",
  "anetServices.refusal.not_installed": "El modelo local no está instalado.",
  "anetServices.refusal.no_such_grant":
    "Este usuario ya no está en la lista. La lista se ha vuelto a leer.",
  "anetServices.refusal.bad_grants": "ANet Local no aceptó la lista de usuarios autorizados.",
  "anetServices.refusal.duplicate_grant": "Este usuario ya está en la lista.",
  "anetServices.refusal.too_many_grants":
    "Un servicio puede tener como máximo 500 usuarios autorizados.",
  "anetServices.refusal.aid_required": "Se requiere un AID.",
  "anetServices.refusal.bad_aid":
    "ANet Local no aceptó este AID. Un AID empieza por bafy y tiene de 41 a 128 letras y dígitos.",
  "anetServices.refusal.bad_label":
    "ANet Local no aceptó esta etiqueta. Una etiqueta tiene como máximo 60 caracteres.",
  "anetServices.refusal.bad_expires_at": "ANet Local no aceptó esta fecha de caducidad.",
  "anetServices.refusal.bad_enabled": "ANet Local no aceptó este cambio de estado del usuario.",
  "anetServices.refusal.no_such_service": "ANet Local ya no ofrece este servicio.",
  "anetServices.refusal.provider_not_configured":
    "El proveedor de modelos de este motor no está configurado en ANet Local.",
  "anetServices.refusal.engine_unavailable": "El motor no está disponible en este momento.",
  "anetServices.refusal.engine_failed": "El motor notificó un error.",
  "anetServices.refusal.no_such_action":
    "ANet Local no admite esta acción en su modo de ejecución actual.",
  "anetServices.refusal.node_not_running": "El nodo anet no está en ejecución.",
  "anetServices.refusal.not_allowed":
    "La opción de compartir de este servicio no permite la llamada.",
  "anetServices.refusal.grant_expired": "La autorización de este llamante ha caducado.",
  "anetServices.refusal.rate_limited":
    "Se ha alcanzado el límite de este servicio. Podrá llamarse de nuevo dentro de {seconds} s.",
  "anetServices.refusal.rate_limited.later":
    "Se ha alcanzado el límite de este servicio. Podrá llamarse de nuevo más tarde.",
  "anetServices.refusal.unexpected_result":
    "ANet Local devolvió un resultado con un formato inesperado.",
  "anetServices.refusal.other": "ANet Local no aceptó el cambio ({code}).",

  "anetServices.models.title": "Modelo local",
  "anetServices.models.description":
    "Modelos que ANet Local puede ejecutar en este equipo. ANet Local realiza las descargas y la selección.",
  "anetServices.models.source": "Origen de descarga",
  "anetServices.models.sourceUnknown": "Sin definir",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Réplica de Hugging Face",
  "anetServices.models.verify":
    "Cada archivo descargado se comprueba con la suma SHA-256 publicada por el origen, cuando este la proporciona. ModelScope proporciona sumas de comprobación.",
  "anetServices.models.empty": "ANet Local no incluye ningún modelo.",
  "anetServices.models.selected": "Seleccionado",
  "anetServices.models.meta": "Descarga de {size} · unos {memory} GB de memoria",
  "anetServices.models.state.installed": "Instalado",
  "anetServices.models.state.notInstalled": "No instalado",
  "anetServices.models.state.downloading": "Descargando",
  "anetServices.models.download": "Descargar",
  "anetServices.models.select": "Seleccionar",

  "anetServices.providers.title": "Proveedores de modelos de ANet Local",
  "anetServices.providers.description":
    "ANet One solo muestra si un proveedor está configurado. ANet One no lee, muestra ni envía las claves de los proveedores; se gestionan en ANet Local.",
  "anetServices.providers.empty": "ANet Local no informa de ningún proveedor.",
  "anetServices.providers.configured": "Configurado",
  "anetServices.providers.notConfigured": "Sin configurar",
  "anetServices.providers.open": "Abrir Modelos en ANet Local",
  "anetServices.providers.openUnavailable":
    "ANet Local no pudo abrir su ventana. Es posible que se esté ejecutando sin ventana.",
};
