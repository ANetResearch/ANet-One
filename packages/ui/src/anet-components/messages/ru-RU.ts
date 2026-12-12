/** Russian copy of the Agent connections card (specs/anet-components.md, "Agent connections"). Keys match en-US.ts. */
export const anetAgentConnectionsMessagesRuRU: Record<string, string> = {
  "anetComponents.agents.title": "Подключения агентов",
  "anetComponents.agents.description":
    "Подключает Claude Code на этом компьютере к ANet Inbox. Ничего не устанавливается автоматически: каждое изменение показывается полностью и выполняется только после подтверждения.",
  "anetComponents.agents.loading": "Чтение подключений агентов",
  "anetComponents.agents.planning": "Подготовка изменения",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox не установлен. Для подключения агентов его необходимо установить в разделе «Компоненты».",
  "anetComponents.agents.availability.inbox-too-old":
    "Установленная версия ANet Inbox не поддерживает подключения агентов. Необходимо обновить ANet Inbox до версии 0.2.0 или новее.",
  "anetComponents.agents.availability.failed": "Не удалось прочитать подключения агентов. {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}, путь: {path}.",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code, путь: {path}.",
  "anetComponents.agents.claude.missing":
    "Claude Code не найден на этом компьютере. Настройки для него всё равно можно подготовить.",
  "anetComponents.agents.settings.error": "Не удалось прочитать файл настроек {path}: {detail}",
  "anetComponents.agents.binaryMissing":
    "Установленные хуки вызывают программу, которой больше нет. Для исправления хуки необходимо обновить.",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox не работает. Пока он не запущен, Claude Code задаёт вопросы в терминале.",
  "anetComponents.agents.switch.decisions": "Решения на сопряжённых устройствах",
  "anetComponents.agents.switch.decisions.description":
    "Запросы разрешений, вопросы и подтверждения планов Claude Code передаются на сопряжённые устройства. Если ответа нет, Claude Code задаёт вопрос в терминале.",
  "anetComponents.agents.switch.progress": "Ход выполнения и сообщения",
  "anetComponents.agents.switch.progress.description":
    "Каждый ход сеанса Claude Code становится задачей с ключевыми этапами и результатом, а сообщения владельца передаются в сеанс.",
  "anetComponents.agents.switch.tools": "Инструменты для агента",
  "anetComponents.agents.switch.tools.description":
    "Регистрирует MCP-сервер ANet Inbox для Claude Code, чтобы агент мог сам отправлять уведомления, задавать вопросы и сообщать о своих задачах.",
  "anetComponents.agents.partial": "Установлено частично",
  "anetComponents.agents.update.description":
    "Установленные подключения отличаются от подключений этой версии ANet Inbox.",
  "anetComponents.agents.update.hooks": "Обновить хуки",
  "anetComponents.agents.update.mcp": "Обновить регистрацию MCP",
  "anetComponents.agents.confirm.title.hooksInstall": "Установить хуки ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUninstall": "Удалить хуки ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUpdate": "Обновить хуки ANet Inbox",
  "anetComponents.agents.confirm.title.mcpInstall": "Зарегистрировать MCP-сервер ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUninstall": "Удалить MCP-сервер ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUpdate": "Обновить MCP-сервер ANet Inbox",
  "anetComponents.agents.confirm.description":
    "Ниже показано изменение в точности так, как его сообщает ANet Inbox. Все остальные записи и настройки сохраняются.",
  "anetComponents.agents.confirm.replanned":
    "Файлы изменились после подготовки изменения, и ничего не применено. Ниже показано новое изменение.",
  "anetComponents.agents.confirm.apply": "Применить изменение",
  "anetComponents.agents.change.file": "Файл",
  "anetComponents.agents.change.profiles": "Профили",
  "anetComponents.agents.change.scope": "Область действия",
  "anetComponents.agents.change.backup": "Копия текущего файла сохраняется рядом с ним.",
  "anetComponents.agents.change.nothing":
    "Изменений нет: конфигурация уже соответствует запрошенной.",
  "anetComponents.agents.change.remove": "Удаляемые записи: {count}",
  "anetComponents.agents.change.add": "Добавляемые записи: {count}",
  "anetComponents.agents.change.run": "Выполняемые команды: {count}",
  "anetComponents.agents.change.entry": "профиль {profile}, лимит времени {timeout} с",
  "anetComponents.agents.change.async": "выполняется в фоновом режиме",
  "anetComponents.agents.outcome.done": "Изменение применено.",
  "anetComponents.agents.outcome.failed": "Изменение не применено. {detail}",
  "anetComponents.agents.outcome.unavailable":
    "ANet Inbox не может выполнить это изменение. {detail}",
  "anetComponents.agents.outcome.busy":
    "Выполняется другое изменение. Повторите попытку после его завершения.",
};
