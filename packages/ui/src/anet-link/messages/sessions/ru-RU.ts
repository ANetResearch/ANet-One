/** Russian copy of the ANet page's sessions (keys as in en-US.ts). */
export const anetLinkSessionsMessagesRuRU: Record<string, string> = {
  "anetLink.answer.form.sessionScope": "Разрешить в этом сеансе",
  "anetLink.answer.form.sessionScopeHint":
    "Затем ANet Inbox будет разрешать этот инструмент до конца сеанса без повторного запроса; для команды оболочки — только ту же команду.",
  "anetLink.sessions.status.working": "Работает",
  "anetLink.sessions.status.waiting": "Ожидает вас",
  "anetLink.sessions.status.idle": "Простаивает",
  "anetLink.sessions.status.ended": "Завершён",
  "anetLink.sessions.status.unreachable": "{computer} недоступен с {time}",
  "anetLink.sessions.status.unreachableNever": "{computer} недоступен",
  "anetLink.sessions.thisComputer": "Этот компьютер",
  "anetLink.sessions.currentTool": "Выполняемый инструмент",
  "anetLink.sessions.lastReply": "Последний ответ",
  "anetLink.sessions.loading": "Загрузка сеанса",
  "anetLink.sessions.missing": "В ANet Inbox этого сеанса больше нет.",
  "anetLink.sessions.offline": "ANet Inbox недоступен. Сеанс невозможно прочитать.",
  "anetLink.sessions.unreachable":
    "Компьютер {computer} сейчас недоступен. Сеанс невозможно прочитать.",
  "anetLink.sessions.unsupported":
    "ANet Inbox на компьютере {computer} не предоставляет сведения о сеансах.",
  "anetLink.sessions.asOf": "По состоянию на {time}",
  "anetLink.sessions.turnCount": "Ходов: {count}",
  "anetLink.sessions.turn": "Ход {n}",
  "anetLink.sessions.turn.system": "Начат средой агента",
  "anetLink.sessions.turn.prompt": "Запрос",
  "anetLink.sessions.turn.details": "Подробности",
  "anetLink.sessions.turns.empty": "В этом сеансе нет записанных ходов.",
  "anetLink.sessions.turns.older": "Показать более ранние ходы",
  "anetLink.sessions.ask.forSession": "для этого сеанса",
  "anetLink.sessions.transcript.loading": "Загрузка беседы",
  "anetLink.sessions.transcript.empty": "В беседе пока нет записей.",
  "anetLink.sessions.transcript.older": "Показать более ранние записи",
  "anetLink.sessions.transcript.off":
    "Краткая запись отключена в ANet Inbox на компьютере {computer}. Чтобы включить её, выполните {command} на этом компьютере.",
  "anetLink.sessions.transcript.offHint":
    "Краткая запись показывает запросы, ответы и вызовы инструментов сеанса. ANet Inbox по запросу читает её из собственного файла записи агента, скрывает секреты и не хранит копию.",
  "anetLink.sessions.transcript.gone":
    "Файл записи этого сеанса больше не существует на компьютере {computer}.",
  "anetLink.sessions.transcript.missing":
    "В ANet Inbox на компьютере {computer} этого сеанса больше нет.",
  "anetLink.sessions.transcript.unsupported":
    "ANet Inbox на компьютере {computer} не предоставляет записи.",
  "anetLink.sessions.transcript.cut": "Сокращено",
  "anetLink.sessions.transcript.subagent": "Работа субагента (записей: {count})",
  "anetLink.sessions.transcript.tool.running": "Выполняется",
  "anetLink.sessions.transcript.tool.done": "Выполнен",
  "anetLink.sessions.transcript.tool.error": "Ошибка",
  "anetLink.sessions.transcript.tool.denied": "Отклонён",
  "anetLink.sessions.transcript.entry.loading": "Загрузка подробностей",
  "anetLink.sessions.transcript.entry.failed": "Не удалось прочитать подробности.",
  "anetLink.sessions.transcript.entry.input": "Входные данные",
  "anetLink.sessions.transcript.entry.inputCut": "Входные данные сокращены.",
  "anetLink.sessions.transcript.entry.diff": "Изменения",
  "anetLink.sessions.transcript.entry.output": "Вывод",
  "anetLink.sessions.transcript.entry.outputHidden": "Вывод не передаётся",
  "anetLink.sessions.transcript.entry.outputHiddenHint":
    "ANet Inbox передаёт вывод инструментов только при включённом переключателе transcripts_tool_output.",
  "anetLink.sessions.message.label": "Сообщение для сеанса",
  "anetLink.sessions.message.placeholderIdle": "Напишите сообщение для сеанса",
  "anetLink.sessions.message.placeholderResume": "Напишите следующий запрос",
  "anetLink.sessions.message.idleNote": "Сеанс сейчас не выполняет ход.",
  "anetLink.sessions.message.idleHint":
    "ANet Inbox передаст сообщение, когда сеанс начнёт следующий ход на компьютере {computer}. Чтобы продолжить сеанс с этого компьютера, в ANet Inbox на компьютере {computer} должен быть включён переключатель resume.",
  "anetLink.sessions.resume.action": "Продолжить на {computer}",
  "anetLink.sessions.resume.note": "Этот запрос начинает следующий ход сеанса.",
  "anetLink.sessions.resume.hint":
    "ANet Inbox на компьютере {computer} продолжает сеанс в фоновом режиме с этим запросом. Запросы этого запуска направляются на устройства владельца.",
  "anetLink.sessions.resume.resumed": "Сеанс продолжается на компьютере {computer}.",
  "anetLink.sessions.resume.input": "Текст передан выполняемому ходу.",
  "anetLink.sessions.resume.sent":
    "Запрос поставлен в очередь для {computer}. Сеанс продолжится там, когда ANet Inbox его примет.",
  "anetLink.sessions.resume.off":
    "ANet Inbox на компьютере {computer} не продолжает сеансы по запросу. Это включается переключателем resume в его политике маршрутизации.",
  "anetLink.sessions.resume.busy":
    "Сеанс используется в терминале на компьютере {computer}. Продолжите его там.",
  "anetLink.sessions.resume.unknown":
    "В ANet Inbox на компьютере {computer} этого сеанса больше нет.",
  "anetLink.sessions.resume.refused": "ANet Inbox не принял запрос ({reason}).",
  "anetLink.tasks.nav": "Задачи",
  "anetLink.tasksPage.description":
    "Сеансы, задачи и запросы агентов на этом компьютере и других компьютерах владельца по данным ANet Inbox. При выборе записи отображается её диалог, где можно ответить на ожидающие запросы.",
  "anetLink.tasksPage.linkDescription":
    "Сеансы, задачи и запросы всех агентов перечислены в разделе «Задачи» панели навигации вместе с диалогом выбранного сеанса.",
  "anetLink.tasksPage.open": "Открыть задачи",
  "anetLink.tasksPage.waitingBadge": "Ожидающие запросы: {count}",
  "anetLink.tasksPage.offline": "ANet Inbox недоступен. Показаны сохранённые журналы диалогов.",
  "anetLink.tasksPage.listLabel": "Сеансы и задачи",
  "anetLink.tasksPage.group.waiting": "Ожидает вас",
  "anetLink.tasksPage.group.working": "Работает",
  "anetLink.tasksPage.group.recent": "Недавние",
  "anetLink.tasksPage.back": "Все задачи",
  "anetLink.tasksPage.backToSession": "Назад к сеансу",
  "anetLink.tasksPage.noSelection": "Сеанс, задача или запрос не выбраны.",
  "anetLink.tasksPage.askClosed": "На этот запрос уже ответили, или он больше не ожидает ответа.",
  "anetLink.logStore.title": "Хранение журналов диалогов",
  "anetLink.logStore.hint":
    "ANet One хранит локальную копию журналов диалогов этого компьютера и других компьютеров владельца: сеансы, ходы, краткие записи и уже просмотренные сведения об инструментах. Благодаря этому сеансы открываются сразу и остаются доступными для чтения, пока компьютер недоступен. Копия синхронизируется в фоновом режиме, хранится в каталоге данных ANet One и никогда не покидает этот компьютер. Переключатель записей каждого ANet Inbox продолжает действовать: журналы компьютера, который не предоставляет записи, не сохраняются и не хранятся. При достижении предела первыми удаляются сеансы, обновлённые раньше всего. Значение «Выкл.» останавливает хранение и синхронизацию и удаляет сохранённые журналы.",
  "anetLink.logStore.file": "Файл: {path}",
  "anetLink.logStore.limit": "Предел хранения",
  "anetLink.logStore.limitOff": "Выкл.",
  "anetLink.logStore.off": "Хранение и фоновая синхронизация выключены.",
  "anetLink.logStore.unavailable": "Хранилище журналов диалогов недоступно для этого подключения.",
  "anetLink.logStore.failed": "Не удалось открыть хранилище журналов диалогов.",
  "anetLink.logStore.usage": "Сохранено: {used} из {limit} · Сеансов: {sessions}",
  "anetLink.logStore.clear": "Очистить сохранённые журналы",
  "anetLink.logStore.clearTitle": "Очистить сохранённые журналы диалогов",
  "anetLink.logStore.clearDescription":
    "Все журналы диалогов, сохранённые на этом компьютере, будут удалены. Пока хранение включено, они будут снова синхронизированы из ANet Inbox.",
  "anetLink.logStore.clearConfirm": "Очистить",
  "anetLink.logStore.cancel": "Отмена",
  "anetLink.logStore.cleared": "Сохранённые журналы диалогов очищены.",
  "anetLink.logStore.clearRefused":
    "Сохранённые журналы можно очистить только на компьютере, где они хранятся.",
  "anetLink.logStore.clearFailed": "Не удалось очистить сохранённые журналы.",
  "anetLink.logStore.readOnly":
    "Изменить предел хранения и очистить сохранённые журналы можно только на компьютере, где они хранятся.",
  "anetLink.approvals.invisibleCharacters":
    "Команда содержит невидимые символы или символы, меняющие направление текста; они показаны как коды в рамке. Проверьте команду перед ответом.",
};
