/** Режим разработчика и Настройки > Разработчик > Промпты (docs/anet/developer-mode.rst). Ключи совпадают с en-US.ts. */
export const developerMessagesRuRU: Record<string, string> = {
  "settings.sidebar.group.developer": "Разработчик",
  "settings.developer.indicator": "Режим разработчика",

  "settings.developer.mode.heading": "Режим разработчика",
  "settings.developer.mode.title": "Режим разработчика",
  "settings.developer.mode.description":
    "Показывает раздел «Настройки > Разработчик > Промпты», где можно просматривать и изменять каждый промпт, который ANet One отправляет модели. Сохранённое изменение действует начиная со следующего запроса.",
  "settings.developer.mode.off":
    "Когда режим выключен, страница «Промпты» скрыта. Сохранённые переопределения промптов действуют, пока не будут восстановлены значения по умолчанию.",
  "settings.developer.mode.openPrompts": "Открыть «Промпты»",
  "settings.developer.mode.saveFailed":
    "Не удалось изменить режим разработчика. Повторите попытку.",

  "settings.developer.enable.title": "Включить режим разработчика?",
  "settings.developer.enable.intro":
    "Режим разработчика позволяет изменять промпты, которые направляют работу агентов. Прежде чем продолжить, учтите следующие последствия.",
  "settings.developer.enable.risk.safeguards":
    "Изменённые промпты меняют действия агентов и могут убрать их защитные меры, включая формулировки о разрешениях и пометку недоверенного содержимого.",
  "settings.developer.enable.risk.files":
    "Переопределения промптов хранятся в виде обычных текстовых файлов в профиле этой учётной записи. Любая программа, запущенная от имени этого пользователя, может их изменить, и агенты будут им следовать.",
  "settings.developer.enable.risk.providers":
    "Промпты отправляются настроенным поставщикам моделей с каждым запросом.",
  "settings.developer.enable.risk.audience":
    "Режим разработчика предназначен для тех, кто понимает эти последствия.",
  "settings.developer.enable.confirm": "Я понимаю эти последствия.",
  "settings.developer.enable.action": "Включить режим разработчика",
  "settings.developer.enable.cancel": "Отмена",

  "settings.developer.disable.title": "Выключить режим разработчика?",
  "settings.developer.disable.description":
    "Страница «Промпты» будет скрыта. Сохранённые переопределения промптов продолжат действовать, если не восстановить все значения по умолчанию.",
  "settings.developer.disable.count":
    "{count, plural, one {Сохранено # переопределение промпта.} few {Сохранено # переопределения промптов.} many {Сохранено # переопределений промптов.} other {Сохранено # переопределения промптов.}}",
  "settings.developer.disable.restoreAll": "Восстановить все значения по умолчанию",
  "settings.developer.disable.restoreAllHint":
    "Удаляет все сохранённые переопределения промптов. Агенты используют промпты по умолчанию начиная со следующего запроса.",
  "settings.developer.disable.action": "Выключить режим разработчика",
  "settings.developer.disable.cancel": "Отмена",
  "settings.developer.disable.restoreFailed":
    "Режим разработчика выключен, но восстановить значения по умолчанию не удалось. Переопределения остаются сохранёнными.",

  "settings.developer.prompts.title": "Промпты",
  "settings.developer.prompts.intro":
    "Здесь перечислены все промпты, которые ANet One отправляет модели или записывает в контекст модели. Сохранённое изменение хранится в файле переопределения и действует начиная со следующего запроса. Сеансы заново формируют сохранённый системный промпт, когда меняется набор переопределений.",
  "settings.developer.prompts.directory": "Файлы переопределений хранятся в {path}.",
  "settings.developer.prompts.search": "Поиск промптов",
  "settings.developer.prompts.empty": "Нет промптов, соответствующих запросу.",
  "settings.developer.prompts.loading": "Загрузка промптов.",
  "settings.developer.prompts.loadFailed": "Не удалось прочитать промпты.",
  "settings.developer.prompts.retry": "Повторить",
  "settings.developer.prompts.select": "Выберите промпт для просмотра.",
  "settings.developer.prompts.summary": "Промптов: {count}, переопределений: {overrides}",

  "settings.developer.prompts.component.system": "Системный промпт",
  "settings.developer.prompts.component.context": "Сведения о контексте",
  "settings.developer.prompts.component.reminders": "Напоминания и уведомления",
  "settings.developer.prompts.component.subagents": "Субагенты",
  "settings.developer.prompts.component.workflows": "Рабочие процессы",
  "settings.developer.prompts.component.tools": "Описания инструментов",
  "settings.developer.prompts.component.compaction": "Сжатие и сводки",
  "settings.developer.prompts.component.memory": "Память",
  "settings.developer.prompts.component.utility": "Заголовки и созданный текст",
  "settings.developer.prompts.component.desktop": "Приложение и службы",
  "settings.developer.prompts.component.skills": "Встроенные навыки",

  "settings.developer.prompts.state.default": "По умолчанию",
  "settings.developer.prompts.state.overridden": "Переопределён",
  "settings.developer.prompts.state.earlier": "Основан на прежнем значении по умолчанию",
  "settings.developer.prompts.state.unknownBase": "Переопределён, основа не записана",
  "settings.developer.prompts.state.notApplied": "Не применяется",
  "settings.developer.prompts.state.unsaved": "Несохранённые изменения",
  "settings.developer.prompts.state.readOnly": "Только чтение",

  "settings.developer.prompts.id": "Идентификатор",
  "settings.developer.prompts.usedIn": "Используется в",
  "settings.developer.prompts.placeholders": "Подстановки",
  "settings.developer.prompts.placeholdersNone": "У этого промпта нет подстановок.",
  "settings.developer.prompts.placeholdersHint":
    "Подстановка записывается как {example} и при формировании промпта заменяется значением. Переопределение должно содержать все подстановки промпта и никаких других.",

  "settings.developer.prompts.notice.earlier":
    "Это переопределение сохранено на основе прежнего значения по умолчанию, которое с тех пор изменилось. Сравните версии, прежде чем оставить переопределение.",
  "settings.developer.prompts.notice.unknownBase":
    "У этого файла переопределения нет заголовка, поэтому неизвестно, на каком значении по умолчанию оно основано.",
  "settings.developer.prompts.notice.notApplied":
    "Это переопределение не применяется, так как его подстановки не совпадают с промптом. До исправления используется текст по умолчанию.",

  "settings.developer.prompts.view.edit": "Правка",
  "settings.developer.prompts.view.diff": "Отличия от значения по умолчанию",
  "settings.developer.prompts.view.default": "Текст по умолчанию",
  "settings.developer.prompts.view.threeWay": "Трёхстороннее сравнение",
  "settings.developer.prompts.threeWay.defaultChanges":
    "Значение по умолчанию на момент правки в сравнении с текущим",
  "settings.developer.prompts.threeWay.overrideChanges":
    "Значение по умолчанию на момент правки в сравнении с переопределением",
  "settings.developer.prompts.threeWay.current":
    "Текущее значение по умолчанию в сравнении с переопределением",
  "settings.developer.prompts.threeWay.unavailable":
    "Значение по умолчанию на момент правки не сохранено, поэтому можно сравнить только текущее значение по умолчанию и переопределение.",
  "settings.developer.prompts.noChanges": "Текст совпадает со значением по умолчанию.",
  "settings.developer.prompts.editor": "Текст промпта",

  "settings.developer.prompts.missing": "Отсутствующие подстановки: {names}.",
  "settings.developer.prompts.unknown": "Неизвестные подстановки: {names}.",
  "settings.developer.prompts.invalid":
    "Переопределение не сохранено, так как его подстановки не совпадают с промптом.",

  "settings.developer.prompts.save": "Сохранить",
  "settings.developer.prompts.discard": "Отменить изменения",
  "settings.developer.prompts.restore": "Восстановить по умолчанию",
  "settings.developer.prompts.saved":
    "Сохранено. Изменение действует начиная со следующего запроса.",
  "settings.developer.prompts.savedDefault":
    "Сохранено. Текст совпадает со значением по умолчанию, поэтому переопределение не хранится.",
  "settings.developer.prompts.restored":
    "Значение по умолчанию восстановлено. Оно действует начиная со следующего запроса.",
  "settings.developer.prompts.saveFailed": "Не удалось сохранить переопределение.",
  "settings.developer.prompts.restoreFailed": "Не удалось восстановить значение по умолчанию.",
  "settings.developer.prompts.restoreConfirm.title": "Восстановить текст по умолчанию?",
  "settings.developer.prompts.restoreConfirm.description":
    "Сохранённое переопределение этого промпта будет удалено. Текст по умолчанию действует начиная со следующего запроса.",
  "settings.developer.prompts.restoreConfirm.action": "Восстановить по умолчанию",
  "settings.developer.prompts.restoreConfirm.cancel": "Отмена",

  "settings.developer.prompts.skills.intro":
    "Встроенные навыки — это инструкции, которые агенты загружают, когда они нужны для задачи. Здесь они показаны только для чтения, и переопределения промптов их не меняют.",
  "settings.developer.prompts.skills.overrideNote":
    "Навык с тем же именем, размещённый в {path}, находится раньше встроенного, когда агент запрашивает его по имени. Встроенный навык остаётся доступным по полному имени.",
  "settings.developer.prompts.skills.openFolder": "Открыть в папке",
  "settings.developer.prompts.skills.openFailed": "Не удалось открыть папку.",
  "settings.developer.prompts.skills.noWorkspace":
    "Встроенные навыки перечисляются для текущей рабочей области. Откройте рабочую область, чтобы увидеть их.",
  "settings.developer.prompts.skills.empty": "Встроенные навыки не найдены.",
  "settings.developer.prompts.skills.plugin": "Плагин",
  "settings.developer.prompts.skills.path": "Файл",
  "settings.developer.prompts.skills.text": "Текст навыка",
};
