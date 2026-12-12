/** Spanish copy of the Agent connections card (specs/anet-components.md, "Agent connections"). Keys match en-US.ts. */
export const anetAgentConnectionsMessagesEsES: Record<string, string> = {
  "anetComponents.agents.title": "Conexiones de agentes",
  "anetComponents.agents.description":
    "Conecta Claude Code de este equipo con ANet Inbox. No se instala nada automáticamente: cada cambio se muestra completo y solo se realiza tras su confirmación.",
  "anetComponents.agents.loading": "Leyendo las conexiones de agentes",
  "anetComponents.agents.planning": "Preparando el cambio",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox no está instalado. Para conectar agentes, es necesario instalarlo en la sección Componentes.",
  "anetComponents.agents.availability.inbox-too-old":
    "La versión instalada de ANet Inbox no ofrece conexiones de agentes. Es necesario actualizar ANet Inbox a la versión 0.2.0 o posterior.",
  "anetComponents.agents.availability.failed":
    "No se pudieron leer las conexiones de agentes. {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}, en {path}.",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code, en {path}.",
  "anetComponents.agents.claude.missing":
    "No se encontró Claude Code en este equipo. Aun así, es posible preparar su configuración.",
  "anetComponents.agents.settings.error":
    "No se pudo leer el archivo de configuración {path}: {detail}",
  "anetComponents.agents.binaryMissing":
    "Los hooks instalados llaman a un programa que ya no existe. Para repararlos, es necesario actualizarlos.",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox no está en ejecución. Mientras no lo esté, Claude Code pregunta en el terminal.",
  "anetComponents.agents.switch.decisions": "Decisiones en los dispositivos emparejados",
  "anetComponents.agents.switch.decisions.description":
    "Las solicitudes de permiso, las preguntas y las aprobaciones de planes de Claude Code se envían a los dispositivos emparejados. Si no hay respuesta, Claude Code pregunta en el terminal.",
  "anetComponents.agents.switch.progress": "Progreso y mensajes",
  "anetComponents.agents.switch.progress.description":
    "Cada turno de una sesión de Claude Code se convierte en una tarea con sus hitos y su resultado, y los mensajes del propietario llegan a la sesión.",
  "anetComponents.agents.switch.tools": "Herramientas para el agente",
  "anetComponents.agents.switch.tools.description":
    "Registra el servidor MCP de ANet Inbox para Claude Code, de modo que el propio agente pueda enviar avisos, hacer preguntas e informar de sus tareas.",
  "anetComponents.agents.partial": "Instalado parcialmente",
  "anetComponents.agents.update.description":
    "Las conexiones instaladas difieren de las de esta versión de ANet Inbox.",
  "anetComponents.agents.update.hooks": "Actualizar los hooks",
  "anetComponents.agents.update.mcp": "Actualizar el registro MCP",
  "anetComponents.agents.confirm.title.hooksInstall": "Instalar los hooks de ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUninstall": "Quitar los hooks de ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUpdate": "Actualizar los hooks de ANet Inbox",
  "anetComponents.agents.confirm.title.mcpInstall": "Registrar el servidor MCP de ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUninstall": "Quitar el servidor MCP de ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUpdate": "Actualizar el servidor MCP de ANet Inbox",
  "anetComponents.agents.confirm.description":
    "ANet Inbox indica exactamente el siguiente cambio. Se conservan todas las demás entradas y ajustes.",
  "anetComponents.agents.confirm.replanned":
    "Los archivos cambiaron después de preparar el cambio y no se aplicó nada. Este es el cambio nuevo.",
  "anetComponents.agents.confirm.apply": "Aplicar el cambio",
  "anetComponents.agents.change.file": "Archivo",
  "anetComponents.agents.change.profiles": "Perfiles",
  "anetComponents.agents.change.scope": "Ámbito",
  "anetComponents.agents.change.backup": "Se conserva una copia del archivo actual junto a él.",
  "anetComponents.agents.change.nothing": "No hay cambios: la configuración ya es la solicitada.",
  "anetComponents.agents.change.remove": "Entradas que se eliminarán: {count}",
  "anetComponents.agents.change.add": "Entradas que se añadirán: {count}",
  "anetComponents.agents.change.run": "Comandos que se ejecutarán: {count}",
  "anetComponents.agents.change.entry": "perfil {profile}, límite de tiempo {timeout} s",
  "anetComponents.agents.change.async": "se ejecuta en segundo plano",
  "anetComponents.agents.outcome.done": "El cambio se ha aplicado.",
  "anetComponents.agents.outcome.failed": "El cambio no se ha aplicado. {detail}",
  "anetComponents.agents.outcome.unavailable": "ANet Inbox no puede realizar este cambio. {detail}",
  "anetComponents.agents.outcome.busy":
    "Hay otro cambio en curso. Vuelva a intentarlo cuando haya terminado.",
};
