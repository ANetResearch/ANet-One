/** Русские тексты разделов «Сервисы» и «Модели» страницы ANet. */
export const anetServicesMessagesRuRU: Record<string, string> = {
  "anetLink.section.overview": "Обзор",
  "anetServices.section.services": "Сервисы",
  "anetServices.section.models": "Модели",
  "anetServices.checking": "Подключение к ANet Local",
  "anetServices.loading": "Загрузка",
  "anetServices.change.failed": "Не удалось отправить изменение в ANet Local. Повторите попытку.",

  "anetServices.offline.notInstalled.title": "ANet Local недоступен",
  "anetServices.offline.notInstalled.description":
    "ANet Local не найден на этом компьютере, или его локальный интерфейс выключен. Показанные здесь сервисы и локальные модели предоставляет ANet Local; начиная с версии 0.2.0 локальный интерфейс включён по умолчанию.",
  "anetServices.offline.unsupported.title": "ANet Local недоступен в этой системе",
  "anetServices.offline.unsupported.description":
    "ANet Local работает в macOS. Сервисами и локальными моделями управляют на Mac, где запущен ANet Local.",
  "anetServices.offline.unavailable.title": "ANet Local не отвечает",
  "anetServices.offline.unavailable.description":
    "Локальный интерфейс ANet Local существует, но не ответил. Возможно, ANet Local завершил работу или ещё запускается.",
  "anetServices.offline.reason": "Причина: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "не удалось подключиться",
  "anetServices.offline.failure.timeout": "нет ответа в отведённое время",
  "anetServices.offline.failure.bad-response": "неожиданный ответ",
  "anetServices.offline.failure.core-error": "ANet Local сообщил об ошибке",
  "anetServices.offline.recheck": "Проверить снова",

  "anetServices.older.notice":
    "Установленная версия ANet Local ({version}) старше локального интерфейса ядра 1.0. Именные пользователи, лимиты, использование по вызывающим и настройка узла станут доступны после обновления ANet Local.",
  "anetServices.older.unknownVersion": "версия неизвестна",
  "anetServices.readOnly": "Настройки ANet Local можно изменить только на самом компьютере.",
  "anetServices.older.action":
    "Установленная версия ANet Local не поддерживает это изменение. Оно станет доступно после обновления ANet Local.",

  "anetServices.confirm.cancel": "Отмена",
  "anetServices.confirm.public.title": "Предоставить {service} всем",
  "anetServices.confirm.public.consequence":
    "Любой пользователь ANet сможет вызывать этот сервис на этом компьютере в пределах лимитов для других пользователей ANet.",
  "anetServices.confirm.public.action": "Предоставить всем",
  "anetServices.confirm.revoke.title": "Отозвать доступ у {name}",
  "anetServices.confirm.revoke.consequence":
    "{name} больше не сможет вызывать {service} на этом компьютере.",
  "anetServices.confirm.revoke.action": "Отозвать",
  "anetServices.confirm.select.title": "Перейти на {model}",
  "anetServices.confirm.select.consequence":
    "Работающая локальная модель будет остановлена; вызовы, которые её используют, будут ждать запуска новой модели.",
  "anetServices.confirm.select.action": "Сменить модель",

  "anetServices.inference.title": "Локальный вывод",
  "anetServices.inference.description":
    "Большая языковая модель, которую ANet Local запускает на этом компьютере. Выбор и загрузка моделей находятся в разделе «Модели».",
  "anetServices.inference.state.absent": "Не установлена",
  "anetServices.inference.state.installing": "Устанавливается",
  "anetServices.inference.state.installed": "Остановлена",
  "anetServices.inference.state.starting": "Запускается",
  "anetServices.inference.state.running": "Работает",
  "anetServices.inference.state.failed": "Сбой",
  "anetServices.inference.phase.environment": "Создание среды выполнения",
  "anetServices.inference.phase.runtime": "Установка среды MLX",
  "anetServices.inference.phase.download": "Загрузка модели",
  "anetServices.inference.phase.loading": "Загрузка модели в память",
  "anetServices.inference.model": "Модель: {model} ({size})",
  "anetServices.inference.noModel": "Модель не выбрана",
  "anetServices.inference.start": "Запустить",
  "anetServices.inference.stop": "Остановить",
  "anetServices.inference.install": "Установить",
  "anetServices.inference.failure": "Причина, указанная ANet Local: {detail}",
  "anetServices.inference.startAtLogin": "Запускать при входе",
  "anetServices.inference.startAtLogin.description":
    "Загружает выбранную модель при запуске ANet Local. При включении ANet Local также будет открываться при входе в систему.",
  "anetServices.inference.startAtLogin.headless":
    "Загружает выбранную модель при запуске ANet Local.",
  "anetServices.inference.chatUsesLocal": "Использовать локальную модель для сервиса чата",
  "anetServices.inference.chatUsesLocal.description":
    "Задаёт движок сервиса чата. При выключении выбирается первый другой готовый движок.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "Сервис чата этого ANet Local не предлагает локальную модель.",

  "anetServices.node.title": "Предоставлять в ANet",
  "anetServices.node.description":
    "Узел anet этого компьютера. Через него предоставляются сервисы, открытые именным пользователям или всем.",
  "anetServices.node.state": "Узел",
  "anetServices.node.state.online": "Работает, зарегистрирован",
  "anetServices.node.state.connecting": "Работает, подключается к hub",
  "anetServices.node.state.running": "Работает, не зарегистрирован",
  "anetServices.node.state.stopped": "Не запущен",
  "anetServices.node.aid": "AID узла",
  "anetServices.node.noAid": "Идентификатора пока нет",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "Зарегистрирован",
  "anetServices.node.hub.connecting": "Подключение",
  "anetServices.node.hub.unregistered": "Не зарегистрирован",
  "anetServices.node.hub.none": "Hub не настроен",
  "anetServices.node.offered": "Предоставляемые возможности",
  "anetServices.node.setup": "Настроить и подключиться",
  "anetServices.node.setupRunning": "Настройка",
  "anetServices.node.setupAgain": "Настроить снова",
  "anetServices.node.setupComplete": "Все шаги выполнены. Узел подключён к ANet.",
  "anetServices.node.setupIncomplete":
    "Некоторые шаги не выполнены. Для каждого шага ниже указано, что требуется.",
  "anetServices.node.copyCommand": "Копировать команду",
  "anetServices.node.commandCopied": "Команда скопирована",
  "anetServices.node.setupOlder":
    "Для настройки узла из ANet One нужна более новая версия ANet Local. Узел можно настроить в ANet Local.",
  "anetServices.node.outcome.ok": "уже готово",
  "anetServices.node.outcome.done": "выполнено",
  "anetServices.node.outcome.needs_action": "требуется действие",
  "anetServices.node.outcome.failed": "сбой",
  "anetServices.node.outcome.skipped": "пропущено",
  "anetServices.node.step.installed": "anet установлен",
  "anetServices.node.step.identity": "Идентификатор",
  "anetServices.node.step.hub": "Регистрация в hub",
  "anetServices.node.step.running": "Узел работает",
  "anetServices.node.step.capabilities": "Возможности объявлены",
  "anetServices.node.reason.anet_not_installed": "Команда anet не установлена на этом компьютере.",
  "anetServices.node.reason.hub_required":
    "Этот узел ещё не присоединён к hub. Укажите ниже имя узла и адрес hub.",
  "anetServices.node.reason.name_required":
    "Укажите ниже имя этого узла, чтобы присоединиться к hub.",
  "anetServices.node.reason.bad_hub": "Адрес hub должен быть адресом https.",
  "anetServices.node.reason.bad_name": "Имя узла должно содержать от 1 до 64 символов.",
  "anetServices.node.reason.hub_pending":
    "Узел присоединился к hub и ожидает допуска. Присоединение завершится автоматически.",
  "anetServices.node.reason.hub_admission_pending":
    "Этот hub допускает узлы по AID. Передайте строку ниже оператору hub; после этого присоединение завершится автоматически.",
  "anetServices.node.reason.node_not_running": "Не удалось запустить узел anet.",
  "anetServices.node.hubForm.description":
    "После присоединения к hub этот узел станет доступен в ANet. Укажите имя узла и адрес hub.",
  "anetServices.node.hubForm.name": "Имя узла",
  "anetServices.node.hubForm.hub": "Адрес hub",
  "anetServices.node.hubForm.hint": "Имя содержит от 1 до 64 символов; адрес hub — адрес https.",
  "anetServices.node.hubForm.nameInvalid":
    "Имя узла должно содержать от 1 до 64 символов без управляющих символов.",
  "anetServices.node.hubForm.hubInvalid": "Адрес hub должен быть адресом https.",
  "anetServices.node.hubForm.submit": "Присоединиться к hub и продолжить",

  "anetServices.list.title": "Сервисы",
  "anetServices.list.description":
    "Каждый сервис работает в ANet Local. Изменения отправляются в ANet Local, а показанные значения считываются из него повторно.",
  "anetServices.list.empty": "ANet Local не сообщает ни об одном сервисе.",
  "anetServices.service.off": "Выключен",
  "anetServices.service.ready": "Готов",
  "anetServices.service.notReady": "Не готов",
  "anetServices.service.enable": "Предоставлять {service}",
  "anetServices.service.expand": "Показать настройки: {service}",
  "anetServices.service.collapse": "Скрыть настройки: {service}",
  "anetServices.service.note": "ANet Local сообщает: {note}",
  "anetServices.service.engine": "Движок",
  "anetServices.service.engineNotReady": "{engine} (не готов)",
  "anetServices.service.scope": "Доступ",
  "anetServices.service.voice.title": "Голосовой диалог",
  "anetServices.service.voice.summary":
    "Одна голосовая реплика: распознавание, намерение, ответ и чтение по предложениям.",
  "anetServices.service.chat.title": "Модель чата",
  "anetServices.service.chat.summary":
    "Отвечает на вопросы и ведёт диалог с помощью настроенной языковой модели.",
  "anetServices.service.summarize.title": "Сводки и задачи",
  "anetServices.service.summarize.summary":
    "Превращает расшифровки и длинные тексты в заголовок, сводку и список задач.",
  "anetServices.service.vision.title": "Понимание изображений",
  "anetServices.service.vision.summary":
    "Мультимодальная модель описывает изображения и отвечает на вопросы о них.",
  "anetServices.service.asr.title": "Распознавание речи",
  "anetServices.service.asr.summary":
    "Преобразует аудио в текст. Распознавание на этом компьютере не использует сеть.",
  "anetServices.service.tts.title": "Синтез речи",
  "anetServices.service.tts.summary":
    "Преобразует текст в речь 16 кГц. Синтез на этом компьютере не использует сеть.",
  "anetServices.service.intent.title": "Распознавание намерения",
  "anetServices.service.intent.summary":
    "Определяет, является ли фраза заметкой, напоминанием, запросом к памяти, диалогом, задачей, ответом или командой.",
  "anetServices.service.embed.title": "Векторы текста",
  "anetServices.service.embed.summary":
    "Векторы предложений, вычисляемые на этом компьютере, для поиска и кластеризации.",
  "anetServices.service.memory.title": "Личная память",
  "anetServices.service.memory.summary":
    "Сохраняет заметки и события и находит их по вопросу. Данные остаются на этом компьютере.",
  "anetServices.service.recordings.title": "Хранение записей",
  "anetServices.service.recordings.summary":
    "Сохраняет записи и вложения карты по адресу содержимого. Данные остаются на этом компьютере.",
  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "Локальная модель (MLX)",
  "anetServices.engine.openai": "Интерфейс, совместимый с OpenAI",
  "anetServices.engine.apple": "На этом компьютере (Apple)",
  "anetServices.engine.local": "Локальная модель",
  "anetServices.engine.network": "Сеть ANet",
  "anetServices.engine.pipeline": "Локальная обработка",
  "anetServices.scope.mine": "Только мои карты",
  "anetServices.scope.mine.description":
    "Вызывать этот сервис могут только сопряжённые ANet Card владельца.",
  "anetServices.scope.people": "Именные пользователи",
  "anetServices.scope.people.description":
    "Карты владельца и пользователи ANet из списка именных пользователей.",
  "anetServices.scope.public": "Все",
  "anetServices.scope.public.description":
    "Любой пользователь ANet в пределах лимитов для других пользователей ANet.",
  "anetServices.scope.personalData":
    "Этот сервис содержит личные данные. ANet Local не предоставляет его всем.",

  "anetServices.grants.title": "Именные пользователи",
  "anetServices.grants.older":
    "Для управления именными пользователями нужна более новая версия ANet Local.",
  "anetServices.grants.scopeHint":
    "Именные пользователи могут вызывать этот сервис, только когда для доступа выбран вариант «Именные пользователи».",
  "anetServices.grants.empty": "Именных пользователей нет.",
  "anetServices.grants.status.active": "Активен",
  "anetServices.grants.status.disabled": "Отключён",
  "anetServices.grants.status.expired": "Истёк {date}",
  "anetServices.grants.status.active.short": "доступ активен",
  "anetServices.grants.status.disabled.short": "доступ отключён",
  "anetServices.grants.status.expired.short": "доступ истёк",
  "anetServices.grants.noExpiry": "{state}, без срока",
  "anetServices.grants.expires": "{state}, истекает {date}",
  "anetServices.grants.ownLimits": "собственные лимиты",
  "anetServices.grants.enable": "Разрешить: {name}",
  "anetServices.grants.limits": "Лимиты",
  "anetServices.grants.revoke": "Отозвать",
  "anetServices.grants.ownLimits.on": "У этого пользователя собственные лимиты.",
  "anetServices.grants.ownLimits.off":
    "Для этого пользователя действуют лимиты других пользователей ANet. Сохранение задаёт собственные лимиты.",
  "anetServices.grants.ownLimits.save": "Сохранить собственные лимиты",
  "anetServices.grants.ownLimits.clear": "Использовать лимиты для других пользователей ANet",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "Метка",
  "anetServices.grants.expiry": "Срок действия",
  "anetServices.grants.expiry.never": "Без срока",
  "anetServices.grants.expiry.day": "1 день",
  "anetServices.grants.expiry.days": "Дней: {days}",
  "anetServices.grants.add": "Добавить",
  "anetServices.grants.invalidAid":
    "AID начинается с bafy и состоит из 41–128 латинских букв и цифр.",
  "anetServices.grants.duplicate": "Этот пользователь уже в списке.",
  "anetServices.grants.labelTooLong": "Метка длиннее 60 символов.",

  "anetServices.limits.title": "Лимиты",
  "anetServices.limits.older": "Для лимитов нужна более новая версия ANet Local.",
  "anetServices.limits.class.card": "Мои карты",
  "anetServices.limits.class.peer": "Другие пользователи ANet",
  "anetServices.limits.perCallerPerMinute": "На вызывающего, последние 60 секунд",
  "anetServices.limits.perCallerPerDay": "На вызывающего, последние 24 часа",
  "anetServices.limits.totalPerMinute": "Все вызывающие вместе, последние 60 секунд",
  "anetServices.limits.concurrent": "Одновременные вызовы, все вызывающие вместе",
  "anetServices.limits.hint":
    "0 означает отсутствие лимита. Каждый период скользящий: учитываются вызовы за последние 60 секунд или за последние 24 часа.",
  "anetServices.limits.invalid": "Каждый лимит — целое число от 0 до 1 000 000.",
  "anetServices.limits.save": "Сохранить",
  "anetServices.limits.reset": "Восстановить значения по умолчанию",

  "anetServices.usage.title": "Последние 24 часа",
  "anetServices.usage.older":
    "Для использования по вызывающим нужна более новая версия ANet Local.",
  "anetServices.usage.calls24h": "Вызовов: {count}",
  "anetServices.usage.empty": "За последние 24 часа вызовов не было.",
  "anetServices.usage.totals":
    "Вызовов: {calls} · С ошибкой: {failures} · Отклонено: {refused} · Сверх лимита: {limited}",
  "anetServices.usage.caller": "Вызывающий",
  "anetServices.usage.calls": "Вызовы",
  "anetServices.usage.failures": "С ошибкой",
  "anetServices.usage.refused": "Отклонено",
  "anetServices.usage.limited": "Сверх лимита",
  "anetServices.usage.avgMs": "Среднее, мс",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "Пользователь ANet",
  "anetServices.usage.kind.local": "Этот компьютер",

  "anetServices.try.title": "Проверить на этом компьютере",
  "anetServices.try.input": "Отправляемый текст",
  "anetServices.try.placeholder": "Введите текст",
  "anetServices.try.run": "Выполнить",
  "anetServices.try.hint":
    "Выполняется один раз от имени этого компьютера. Результат не сохраняется.",
  "anetServices.try.tooLong": "Текст длиннее {max} символов.",
  "anetServices.try.duration": "{ms} мс",
  "anetServices.try.intent": "Намерение: {mode} (уверенность {confidence})",
  "anetServices.try.embedding": "Векторов: {count}, размерность {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "ANet Local не предоставляет всем сервисы с личными данными.",
  "anetServices.refusal.bad_scope": "ANet Local не принял этот вариант доступа.",
  "anetServices.refusal.bad_engine": "Этот движок недоступен для сервиса.",
  "anetServices.refusal.bad_limits":
    "ANet Local не принял эти лимиты. Каждый лимит — целое число от 0 до 1 000 000.",
  "anetServices.refusal.bad_model": "ANet Local не знает эту модель.",
  "anetServices.refusal.not_installed": "Локальная модель не установлена.",
  "anetServices.refusal.no_such_grant":
    "Этого пользователя больше нет в списке. Список считан повторно.",
  "anetServices.refusal.bad_grants": "ANet Local не принял список именных пользователей.",
  "anetServices.refusal.duplicate_grant": "Этот пользователь уже в списке.",
  "anetServices.refusal.too_many_grants":
    "У сервиса может быть не более 500 именных пользователей.",
  "anetServices.refusal.aid_required": "Требуется AID.",
  "anetServices.refusal.bad_aid":
    "ANet Local не принял этот AID. AID начинается с bafy и состоит из 41–128 латинских букв и цифр.",
  "anetServices.refusal.bad_label":
    "ANet Local не принял эту метку. Метка содержит не более 60 символов.",
  "anetServices.refusal.bad_expires_at": "ANet Local не принял этот срок действия.",
  "anetServices.refusal.bad_enabled": "ANet Local не принял изменение состояния пользователя.",
  "anetServices.refusal.no_such_service": "ANet Local больше не предоставляет этот сервис.",
  "anetServices.refusal.provider_not_configured":
    "Поставщик моделей для этого движка не настроен в ANet Local.",
  "anetServices.refusal.engine_unavailable": "Движок сейчас недоступен.",
  "anetServices.refusal.engine_failed": "Движок сообщил об ошибке.",
  "anetServices.refusal.no_such_action":
    "ANet Local не поддерживает это действие в текущем режиме работы.",
  "anetServices.refusal.node_not_running": "Узел anet не запущен.",
  "anetServices.refusal.not_allowed": "Настройка доступа этого сервиса не разрешает этот вызов.",
  "anetServices.refusal.grant_expired": "Срок доступа этого вызывающего истёк.",
  "anetServices.refusal.rate_limited":
    "Достигнут лимит этого сервиса. Повторный вызов возможен через {seconds} с.",
  "anetServices.refusal.rate_limited.later":
    "Достигнут лимит этого сервиса. Повторите вызов позже.",
  "anetServices.refusal.unexpected_result": "ANet Local вернул результат в неожиданном формате.",
  "anetServices.refusal.other": "ANet Local не принял изменение ({code}).",

  "anetServices.models.title": "Локальная модель",
  "anetServices.models.description":
    "Модели, которые ANet Local может запускать на этом компьютере. Загрузку и выбор выполняет ANet Local.",
  "anetServices.models.source": "Источник загрузки",
  "anetServices.models.sourceUnknown": "Не задан",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Зеркало Hugging Face",
  "anetServices.models.verify":
    "Каждый загруженный файл проверяется по контрольной сумме SHA-256, опубликованной источником, если она есть. ModelScope публикует контрольные суммы.",
  "anetServices.models.empty": "В ANet Local нет моделей.",
  "anetServices.models.selected": "Выбрана",
  "anetServices.models.meta": "Загрузка {size} · около {memory} ГБ памяти",
  "anetServices.models.state.installed": "Установлена",
  "anetServices.models.state.notInstalled": "Не установлена",
  "anetServices.models.state.downloading": "Загружается",
  "anetServices.models.download": "Загрузить",
  "anetServices.models.select": "Выбрать",

  "anetServices.providers.title": "Поставщики моделей ANet Local",
  "anetServices.providers.description":
    "ANet One показывает только, настроен ли поставщик. ANet One не считывает, не показывает и не отправляет ключи поставщиков; ими управляют в ANet Local.",
  "anetServices.providers.empty": "ANet Local не сообщает ни об одном поставщике.",
  "anetServices.providers.configured": "Настроен",
  "anetServices.providers.notConfigured": "Не настроен",
  "anetServices.providers.open": "Открыть «Модели» в ANet Local",
  "anetServices.providers.openUnavailable":
    "ANet Local не удалось открыть окно. Возможно, он работает без окна.",
};
