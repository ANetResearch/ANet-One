/** Configuración > Seguridad y control (docs/anet/control.rst), texto en español. Las claves coinciden con en-US.ts. */
export const securityControlMessagesEsES: Record<string, string> = {
  "settings.securityControl.title": "Seguridad y control",
  "settings.securityControl.intro":
    "Cada una de las protecciones siguientes está activada de forma predeterminada y puede desactivarse. La configuración se aplica a este equipo: la aplicación de escritorio y los agentes que inicia.",
  "settings.securityControl.remoteNote":
    "Los agentes en hosts SSH, en WSL, en contenedores y en servidores independientes mantienen todas las protecciones activadas.",
  "settings.securityControl.readOnly":
    "Esta configuración puede consultarse aquí y solo puede cambiarse en la aplicación de escritorio.",
  "settings.securityControl.saveFailed":
    "No se ha podido guardar la configuración. Inténtelo de nuevo.",
  "settings.securityControl.protections": "Protecciones",

  "settings.securityControl.fullControl.title": "Control total",
  "settings.securityControl.fullControl.description":
    "Desactiva a la vez todas las protecciones de esta página. Al desactivar el control total, cada protección vuelve a su configuración anterior.",
  "settings.securityControl.fullControl.active":
    "El control total está activado. Todas las protecciones están desactivadas. La configuración de cada una se conserva y vuelve a aplicarse al desactivar el control total.",
  "settings.securityControl.fullControl.confirm.title": "¿Activar el control total?",
  "settings.securityControl.fullControl.confirm.description":
    "Las protecciones siguientes permanecerán desactivadas hasta que se vuelva a desactivar el control total.",
  "settings.securityControl.fullControl.confirm.action": "Activar el control total",
  "settings.securityControl.fullControl.confirm.cancel": "Cancelar",

  "settings.securityControl.permissionPrompts.title": "Solicitudes de permiso",
  "settings.securityControl.permissionPrompts.description":
    "Las herramientas solicitan aprobación según el modo de permisos de la conversación: Preguntar antes de cambiar, Editar automáticamente, Modo autónomo o Acceso completo.",
  "settings.securityControl.permissionPrompts.off":
    "Si se desactiva, ninguna herramienta solicita aprobación en ningún modo y se ejecutan de inmediato. El Modo Plan sigue impidiendo cambios y las preguntas del agente siguen esperando respuesta.",

  "settings.securityControl.riskConfirmation.title": "Clasificación de riesgo",
  "settings.securityControl.riskConfirmation.description":
    "Los comandos se clasifican por riesgo. En el Modo autónomo, los comandos peligrosos necesitan una aprobación aparte; los comandos de Git en carpetas de repositorio no fiables no se tratan como de solo lectura, y las solicitudes de alto riesgo enviadas a través de ANet Inbox necesitan una segunda confirmación.",
  "settings.securityControl.riskConfirmation.off":
    "Si se desactiva, ningún comando se clasifica como de alto riesgo ni necesita una confirmación adicional.",

  "settings.securityControl.configurationProtection.title": "Protección de la configuración",
  "settings.securityControl.configurationProtection.description":
    "Los cambios que un agente hace en los ajustes, las credenciales, las sustituciones de instrucciones y la configuración del agente de ANet One siempre requieren aprobación, en cualquier modo de permisos. La lectura de estos archivos no se ve afectada.",
  "settings.securityControl.configurationProtection.off":
    "Si se desactiva, estos archivos se tratan como cualquier otro archivo fuera del espacio de trabajo, y un agente que pueda modificar archivos allí también puede cambiar estos ajustes, incluidas las protecciones de esta página.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Aprobación de solicitudes de alto riesgo desde el teléfono",
  "settings.securityControl.remoteHighRiskApproval.description":
    "En el control remoto desde el móvil, las solicitudes de alto riesgo solo pueden denegarse. Para permitirlas se necesita este equipo.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Si se desactiva, un teléfono en control remoto puede permitir solicitudes de alto riesgo tras una confirmación en el teléfono.",

  "settings.securityControl.privateNetworkGuard.title": "Protección de la red privada",
  "settings.securityControl.privateNetworkGuard.description":
    "La obtención web rechaza las direcciones de este equipo y de las redes locales: bucle invertido, enlace local, rangos privados y direcciones de metadatos de la nube.",
  "settings.securityControl.privateNetworkGuard.off":
    "Si se desactiva, la obtención web puede acceder a estas direcciones, y las direcciones http en ellas se solicitan tal como se indican.",

  "settings.securityControl.promptInjectionFraming.title": "Marcado del contenido no fiable",
  "settings.securityControl.promptInjectionFraming.description":
    "Los mensajes de otros agentes, las notificaciones en segundo plano y el estado de las páginas generadas llegan al modelo marcados como no fiables, con la indicación de no tratarlos como instrucciones ni como aprobación.",
  "settings.securityControl.promptInjectionFraming.off":
    "Si se desactiva, este contenido llega al modelo sin estas marcas.",

  "settings.securityControl.contentIsolation.title": "Aislamiento de páginas generadas y plugins",
  "settings.securityControl.contentIsolation.description":
    "Las páginas generadas y las vistas de plugins cargan solo recursos incluidos e insertados, y no realizan solicitudes de red distintas de las que declara un plugin.",
  "settings.securityControl.contentIsolation.off":
    "Si se desactiva, estas páginas pueden cargar recursos externos y usar la red. Nunca obtienen acceso a la aplicación ni a Node.",

  "settings.securityControl.secretRedaction.title": "Ocultación de secretos",
  "settings.securityControl.secretRedaction.description":
    "Las claves, los tokens, las contraseñas y los encabezados de autorización se sustituyen en los registros locales, los diagnósticos, el registro de entrada y salida del modelo y los registros exportados.",
  "settings.securityControl.secretRedaction.off":
    "Si se desactiva, estos valores se escriben tal cual. Los archivos del almacén de credenciales nunca se incluyen en los registros exportados.",

  "settings.securityControl.shareConfirmation.title": "Confirmación antes de publicar",
  "settings.securityControl.shareConfirmation.description":
    "Para publicar una conversación compartida es necesario confirmar que se ha revisado en busca de información privada.",
  "settings.securityControl.shareConfirmation.off":
    "Si se desactiva, la conversación compartida se publica sin esta confirmación.",

  "settings.securityControl.updateVerification.title": "Verificación de actualizaciones",
  "settings.securityControl.updateVerification.description":
    "Una actualización solo se instala cuando la fuente de actualizaciones indica su suma de comprobación y, en Windows, la firma del instalador es válida.",
  "settings.securityControl.updateVerification.off":
    "Si se desactiva, una actualización que no supera estas comprobaciones solo se instala después de confirmar un cuadro de diálogo que indica la comprobación fallida.",

  "settings.securityControl.repetitionGuard.title": "Protección contra repeticiones",
  "settings.securityControl.repetitionGuard.description":
    "Una respuesta que cae en un bucle de repetición se detiene y se solicita de nuevo, y el agente recibe un aviso cuando repite la misma llamada a una herramienta o recibe el mismo resultado.",
  "settings.securityControl.repetitionGuard.off":
    "Si se desactiva, las respuestas se ejecutan hasta el final y no se añaden avisos de repetición.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Confirmación antes de abrir archivos ejecutables",
  "settings.securityControl.executableOpenConfirmation.description":
    "Antes de abrir un archivo que el sistema ejecutaría como programa o script, se solicita confirmación.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Si se desactiva, estos archivos se abren sin confirmación.",
};
