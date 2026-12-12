/** Configuración > Seguridad y control (docs/anet/control.rst), texto en español. Las claves coinciden con en-US.ts. */
export const securityControlMessagesEsES: Record<string, string> = {
  "settings.securityControl.title": "Seguridad y control",
  "settings.securityControl.intro":
    "Cada protección está activada de forma predeterminada y se aplica a este equipo: la aplicación de escritorio y los agentes que inicia.",
  "settings.securityControl.remoteNote":
    "Los agentes en hosts SSH, WSL, contenedores y servidores independientes mantienen todas las protecciones activadas.",
  "settings.securityControl.readOnly":
    "Solo lectura aquí; esta configuración solo puede cambiarse en la aplicación de escritorio.",
  "settings.securityControl.saveFailed":
    "No se ha podido guardar la configuración. Inténtelo de nuevo.",
  "settings.securityControl.protections": "Protecciones",

  "settings.securityControl.fullControl.title": "Control total",
  "settings.securityControl.fullControl.description":
    "Desactiva todas las protecciones de esta página; al desactivarlo, cada protección recupera su configuración anterior.",
  "settings.securityControl.fullControl.active":
    "El control total está activado: todas las protecciones están desactivadas. La configuración individual se conserva y vuelve a aplicarse al desactivarlo.",
  "settings.securityControl.fullControl.confirm.title": "¿Activar el control total?",
  "settings.securityControl.fullControl.confirm.description":
    "Las protecciones siguientes permanecerán desactivadas hasta que se vuelva a desactivar el control total.",
  "settings.securityControl.fullControl.confirm.action": "Activar el control total",
  "settings.securityControl.fullControl.confirm.cancel": "Cancelar",

  "settings.securityControl.permissionPrompts.title": "Solicitudes de permiso",
  "settings.securityControl.permissionPrompts.description":
    "Las herramientas solicitan aprobación según el modo de permisos de la conversación.",
  "settings.securityControl.permissionPrompts.off":
    "Si se desactiva, las herramientas se ejecutan sin aprobación en todos los modos; el Modo Plan sigue impidiendo cambios y las preguntas del agente siguen esperando respuesta.",

  "settings.securityControl.riskConfirmation.title": "Clasificación de riesgo",
  "settings.securityControl.riskConfirmation.description":
    "Clasifica los comandos por riesgo: los comandos peligrosos en el Modo autónomo y las solicitudes de alto riesgo de ANet Inbox requieren confirmación adicional; Git en repositorios no fiables no se trata como de solo lectura.",
  "settings.securityControl.riskConfirmation.off":
    "Si se desactiva, ningún comando se clasifica como de alto riesgo ni necesita una confirmación adicional.",

  "settings.securityControl.configurationProtection.title": "Protección de la configuración",
  "settings.securityControl.configurationProtection.description":
    "Los cambios de un agente en los ajustes, las credenciales, las sustituciones de instrucciones y la configuración del agente de ANet One requieren aprobación en cualquier modo; la lectura no se ve afectada.",
  "settings.securityControl.configurationProtection.off":
    "Si se desactiva, estos archivos se tratan como archivos normales fuera del espacio de trabajo; un agente que pueda editar allí puede cambiarlos, incluidas estas protecciones.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Aprobación de solicitudes de alto riesgo desde el teléfono",
  "settings.securityControl.remoteHighRiskApproval.description":
    "En el control remoto desde el móvil, las solicitudes de alto riesgo solo pueden denegarse. Para permitirlas se necesita este equipo.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Si se desactiva, un teléfono en control remoto puede permitir solicitudes de alto riesgo tras una confirmación en el teléfono.",

  "settings.securityControl.privateNetworkGuard.title": "Protección de la red privada",
  "settings.securityControl.privateNetworkGuard.description":
    "La obtención web rechaza direcciones de bucle invertido, de enlace local, de rangos privados y de metadatos de la nube.",
  "settings.securityControl.privateNetworkGuard.off":
    "Si se desactiva, la obtención web puede acceder a estas direcciones y el http sin cifrar hacia ellas no se convierte en https.",

  "settings.securityControl.promptInjectionFraming.title": "Marcado del contenido no fiable",
  "settings.securityControl.promptInjectionFraming.description":
    "Los mensajes de otros agentes, las notificaciones en segundo plano y el estado de las páginas generadas llegan al modelo marcados como no fiables, no como instrucciones ni aprobación.",
  "settings.securityControl.promptInjectionFraming.off":
    "Si se desactiva, este contenido llega al modelo sin estas marcas.",

  "settings.securityControl.contentIsolation.title": "Aislamiento de páginas generadas y plugins",
  "settings.securityControl.contentIsolation.description":
    "Las páginas generadas y las vistas de plugins cargan solo recursos incluidos e insertados; el acceso a la red se limita a lo que declara un plugin.",
  "settings.securityControl.contentIsolation.off":
    "Si se desactiva, estas páginas pueden cargar recursos externos y usar la red, pero nunca acceden a la aplicación ni a Node.",

  "settings.securityControl.secretRedaction.title": "Ocultación de secretos",
  "settings.securityControl.secretRedaction.description":
    "Oculta claves, tokens, contraseñas y encabezados de autorización en los registros locales, los diagnósticos, los registros exportados y el registro de entrada y salida del modelo.",
  "settings.securityControl.secretRedaction.off":
    "Si se desactiva, estos valores se escriben tal cual. Los archivos del almacén de credenciales nunca se incluyen en los registros exportados.",

  "settings.securityControl.shareConfirmation.title": "Confirmación antes de publicar",
  "settings.securityControl.shareConfirmation.description":
    "Para publicar una conversación compartida es necesario confirmar que se ha revisado en busca de información privada.",
  "settings.securityControl.shareConfirmation.off":
    "Si se desactiva, la conversación compartida se publica sin esta confirmación.",

  "settings.securityControl.updateVerification.title": "Verificación de actualizaciones",
  "settings.securityControl.updateVerification.description":
    "Las actualizaciones solo se instalan con una suma de comprobación de la fuente de actualizaciones y, en Windows, un instalador con firma válida.",
  "settings.securityControl.updateVerification.off":
    "Si se desactiva, una actualización que no supera estas comprobaciones solo se instala tras confirmar un cuadro de diálogo que indica la comprobación fallida.",

  "settings.securityControl.repetitionGuard.title": "Protección contra repeticiones",
  "settings.securityControl.repetitionGuard.description":
    "Detiene y vuelve a solicitar las respuestas atrapadas en un bucle de repetición, y avisa al agente de llamadas a herramientas o resultados repetidos.",
  "settings.securityControl.repetitionGuard.off":
    "Si se desactiva, las respuestas se ejecutan hasta el final y no se añaden avisos de repetición.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Confirmación antes de abrir archivos ejecutables",
  "settings.securityControl.executableOpenConfirmation.description":
    "Antes de abrir un archivo que el sistema ejecutaría como programa o script, se solicita confirmación.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Si se desactiva, estos archivos se abren sin confirmación.",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "Registros en este equipo",
  "settings.securityControl.records.intro":
    "Cada registro se conserva solo mientras su interruptor está activado, para la aplicación, sus servicios, sus agentes y el núcleo local.",
  "settings.securityControl.records.notAffected":
    "Las conversaciones, la configuración, las credenciales y los dispositivos vinculados no se ven afectados.",
  "settings.securityControl.records.logFiles.title":
    "Archivos de registro de la aplicación y de los agentes",
  "settings.securityControl.records.logFiles.description":
    "Archivos de registro de diagnóstico de la aplicación, sus servicios, sus agentes y el núcleo local; Ayuda > Exportar registros los recopila.",
  "settings.securityControl.records.logFiles.off":
    "Si está desactivado, no se escriben archivos de registro y Exportar registros no está disponible; un error grave aún puede escribir una línea en la salida de error estándar.",
  "settings.securityControl.records.logFiles.delete":
    "Al eliminar, se quitan los archivos de registro de la aplicación, de los agentes y del núcleo local, el registro de activación de habilidades y el registro de actividad de las extensiones.",
  "settings.securityControl.records.usageRecords.title": "Registros de uso",
  "settings.securityControl.records.usageRecords.description":
    "Registra el número de tokens y la duración de cada solicitud al modelo, turno y llamada a herramientas; base de la página Uso y de los totales de tokens de las tareas.",
  "settings.securityControl.records.usageRecords.off":
    "Si está desactivado, no se registra nada y la página Uso no muestra datos.",
  "settings.securityControl.records.usageRecords.delete":
    "Al eliminar, se quita el uso registrado de modelos, turnos y herramientas. Las conversaciones se conservan.",
  "settings.securityControl.records.modelIo.title": "Registro de entrada y salida del modelo",
  "settings.securityControl.records.modelIo.description":
    "Guarda las solicitudes al modelo y sus respuestas para la vista de trayectoria; los registros antiguos caducan y los secretos se ocultan mientras la ocultación de secretos está activada.",
  "settings.securityControl.records.modelIo.off":
    "Si está desactivado, no se guardan las solicitudes al modelo ni sus respuestas.",
  "settings.securityControl.records.modelIo.delete":
    "Al eliminar, se quitan las solicitudes al modelo y las respuestas guardadas.",
  "settings.securityControl.records.debugSnapshots.title":
    "Instantáneas de depuración de la sesión",
  "settings.securityControl.records.debugSnapshots.description":
    "Conserva en memoria el estado de red, los tiempos y las cifras de caché de las solicitudes recientes al modelo para las herramientas para desarrolladores; nunca se escriben en el disco.",
  "settings.securityControl.records.debugSnapshots.off":
    "Si está desactivado, no se conserva nada y se descartan las instantáneas conservadas hasta el momento.",
  "settings.securityControl.records.confirm.title": "¿Desactivar este registro?",
  "settings.securityControl.records.confirm.description":
    "El registro se detiene. Los registros existentes se pueden conservar o eliminar.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "El registro se detiene. Los registros existentes se conservan y se pueden eliminar en la aplicación de escritorio.",
  "settings.securityControl.records.confirm.cancel": "Cancelar",
  "settings.securityControl.records.confirm.keep": "Desactivar y conservar",
  "settings.securityControl.records.confirm.turnOff": "Desactivar",
  "settings.securityControl.records.confirm.delete": "Desactivar y eliminar",
  "settings.securityControl.records.deleted": "Se han eliminado los datos registrados.",
  "settings.securityControl.records.deleteFailed":
    "El interruptor está desactivado, pero no se han podido eliminar los datos registrados.",
  "settings.securityControl.records.usageOff.title": "Los registros de uso están desactivados",
  "settings.securityControl.records.usageOff.description":
    "El uso solo se muestra mientras los registros de uso están activados; al activarlos, se registra a partir de ese momento.",
  "settings.securityControl.records.debugOff":
    "Las instantáneas de depuración de la sesión están desactivadas. Actívelas en Configuración > Seguridad y control para ver aquí los detalles de las solicitudes.",
};
