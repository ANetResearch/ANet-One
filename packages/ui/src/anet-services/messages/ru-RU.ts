/** Русские тексты разделов «Сервисы» и «Модели» страницы ANet. */
export const anetServicesMessagesRuRU: Record<string, string> = {
  "anetLink.section.overview": "Обзор",
  "anetServices.section.services": "Сервисы",
  "anetServices.section.devices": "Устройства",
  "anetServices.section.models": "Модели",
  "anetServices.section.data": "Данные",
  "anetServices.section.diagnostics": "Диагностика",

  "anetServices.checking": "Подключение к локальному ядру",
  "anetServices.loading": "Загрузка",

  "anetServices.change.failed":
    "Не удалось отправить изменение в локальное ядро. Повторите попытку.",

  "anetServices.offline.notInstalled.title": "Локальные сервисы не работают",
  "anetServices.offline.notInstalled.description":
    "Локальное ядро ANet One не работает на этом компьютере. Его состояние и действия для запуска приведены в разделе «Компоненты».",
  "anetServices.offline.unsupported.title": "Локальные сервисы недоступны в этой системе",
  "anetServices.offline.unsupported.description":
    "Локальные сервисы ANet One работают в macOS. В этой системе ANet One не содержит локального ядра, поэтому устройствами, локальными моделями, данными и диагностикой управляют на Mac.",
  "anetServices.offline.unavailable.title": "Локальное ядро не отвечает",
  "anetServices.offline.unavailable.description":
    "Локальное ядро присутствует, но не ответило. Возможно, оно запускается или перезапускается.",
  "anetServices.offline.reason": "Причина: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "не удалось подключиться",
  "anetServices.offline.failure.timeout": "нет ответа в отведённое время",
  "anetServices.offline.failure.bad-response": "неожиданный ответ",
  "anetServices.offline.failure.core-error": "локальное ядро сообщило об ошибке",
  "anetServices.offline.recheck": "Проверить снова",
  "anetServices.offline.openComponents": "Открыть «Компоненты»",

  "anetServices.older.notice":
    "Используемое локальное ядро ({version}) выпущено до интерфейса локального ядра 1.0. Именные пользователи, лимиты, использование по вызывающим и настройка узла станут доступны после обновления локального ядра вместе с ANet One.",
  "anetServices.older.unknownVersion": "версия неизвестна",

  "anetServices.readOnly":
    "Настройки локальных сервисов можно изменить только на самом компьютере.",

  "anetServices.older.action":
    "Используемое локальное ядро не поддерживает это изменение. Оно станет доступно после обновления локального ядра вместе с ANet One.",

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
  "anetServices.confirm.revokeDevice.title": "Удалить {name}",
  "anetServices.confirm.revokeDevice.consequence":
    "Устройство больше не сможет использовать локальные сервисы этого компьютера. Чтобы снова использовать его, повторно выполните сопряжение.",
  "anetServices.confirm.revokeDevice.action": "Удалить устройство",
  "anetServices.confirm.clearKey.title": "Удалить ключ для {name}",
  "anetServices.confirm.clearKey.consequence":
    "Сервисы, использующие этого поставщика, перестанут работать, пока ключ не будет введён снова.",
  "anetServices.confirm.clearKey.action": "Удалить ключ",
  "anetServices.confirm.deleteMemory.title": "Удалить эту запись",
  "anetServices.confirm.deleteMemory.consequence":
    "Запись будет удалена из личной памяти на этом компьютере. Это действие нельзя отменить.",
  "anetServices.confirm.deleteRecording.title": "Удалить {name}",
  "anetServices.confirm.deleteRecording.consequence":
    "Файл будет удалён с этого компьютера. Это действие нельзя отменить.",
  "anetServices.confirm.delete.action": "Удалить",
  "anetServices.confirm.stopNode.title": "Остановить узел anet",
  "anetServices.confirm.stopNode.consequence":
    "Сервисы, открытые именным пользователям или всем, будут недоступны в ANet, пока узел не будет снова запущен.",
  "anetServices.confirm.stopNode.action": "Остановить узел",

  "anetServices.inference.title": "Локальный вывод",
  "anetServices.inference.description":
    "Большая языковая модель, которую локальное ядро запускает на этом компьютере. Выбор и загрузка моделей находятся в разделе «Модели».",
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
  "anetServices.inference.failure": "Причина, указанная локальным ядром: {detail}",
  "anetServices.inference.autostart": "Загружать модель при запуске локального ядра",
  "anetServices.inference.autostart.description":
    "Загружает выбранную модель при каждом запуске локального ядра, в том числе при входе в систему.",
  "anetServices.inference.chatUsesLocal": "Использовать локальную модель для сервиса чата",
  "anetServices.inference.chatUsesLocal.description":
    "Задаёт движок сервиса чата. При выключении выбирается первый другой готовый движок.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "Сервис чата этого локального ядра не предлагает локальную модель.",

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
    "Для настройки узла из ANet One нужна более новая версия локального ядра.",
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
    "Каждый сервис работает в локальном ядре. Изменения отправляются в локальное ядро, а показанные значения считываются из него повторно.",
  "anetServices.list.empty": "Локальное ядро не сообщает ни об одном сервисе.",

  "anetServices.service.off": "Выключен",
  "anetServices.service.ready": "Готов",
  "anetServices.service.notReady": "Не готов",
  "anetServices.service.enable": "Предоставлять {service}",
  "anetServices.service.expand": "Показать настройки: {service}",
  "anetServices.service.collapse": "Скрыть настройки: {service}",
  "anetServices.service.note": "Локальное ядро сообщает: {note}",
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
    "Этот сервис содержит личные данные. Локальное ядро не предоставляет его всем.",

  "anetServices.grants.title": "Именные пользователи",
  "anetServices.grants.older":
    "Для управления именными пользователями нужна более новая версия локального ядра.",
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
  "anetServices.limits.older": "Для лимитов нужна более новая версия локального ядра.",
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
    "Для использования по вызывающим нужна более новая версия локального ядра.",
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
    "Локальное ядро не предоставляет всем сервисы с личными данными.",
  "anetServices.refusal.bad_scope": "Локальное ядро не приняло этот вариант доступа.",
  "anetServices.refusal.bad_engine": "Этот движок недоступен для сервиса.",
  "anetServices.refusal.bad_limits":
    "Локальное ядро не приняло эти лимиты. Каждый лимит — целое число от 0 до 1 000 000.",
  "anetServices.refusal.bad_model": "Локальное ядро не знает эту модель.",
  "anetServices.refusal.not_installed": "Локальная модель не установлена.",
  "anetServices.refusal.no_such_grant":
    "Этого пользователя больше нет в списке. Список считан повторно.",
  "anetServices.refusal.bad_grants": "Локальное ядро не приняло список именных пользователей.",
  "anetServices.refusal.duplicate_grant": "Этот пользователь уже в списке.",
  "anetServices.refusal.too_many_grants":
    "У сервиса может быть не более 500 именных пользователей.",
  "anetServices.refusal.aid_required": "Требуется AID.",
  "anetServices.refusal.bad_aid":
    "Локальное ядро не приняло этот AID. AID начинается с bafy и состоит из 41–128 латинских букв и цифр.",
  "anetServices.refusal.bad_label":
    "Локальное ядро не приняло эту метку. Метка содержит не более 60 символов.",
  "anetServices.refusal.bad_expires_at": "Локальное ядро не приняло этот срок действия.",
  "anetServices.refusal.bad_enabled": "Локальное ядро не приняло изменение состояния пользователя.",
  "anetServices.refusal.no_such_service": "Локальное ядро больше не предоставляет этот сервис.",
  "anetServices.refusal.provider_not_configured":
    "Поставщик моделей для этого движка не настроен. Ключи вводятся в разделе «Модели».",
  "anetServices.refusal.engine_unavailable": "Движок сейчас недоступен.",
  "anetServices.refusal.engine_failed": "Движок сообщил об ошибке.",
  "anetServices.refusal.no_such_action":
    "Локальное ядро не поддерживает это действие в текущем режиме работы.",
  "anetServices.refusal.node_not_running": "Узел anet не запущен.",
  "anetServices.refusal.not_allowed": "Настройка доступа этого сервиса не разрешает этот вызов.",
  "anetServices.refusal.grant_expired": "Срок доступа этого вызывающего истёк.",
  "anetServices.refusal.rate_limited":
    "Достигнут лимит этого сервиса. Повторный вызов возможен через {seconds} с.",
  "anetServices.refusal.rate_limited.later":
    "Достигнут лимит этого сервиса. Повторите вызов позже.",
  "anetServices.refusal.no_such_card":
    "Это устройство больше не сопряжено. Список считан повторно.",
  "anetServices.refusal.no_such_session": "Этот запрос на сопряжение больше не действует.",
  "anetServices.refusal.no_such_offer": "Этот код сопряжения больше не существует.",
  "anetServices.refusal.no_such_provider": "Локальное ядро не знает этого поставщика.",
  "anetServices.refusal.bad_name": "Локальное ядро не приняло это имя.",
  "anetServices.refusal.bad_settings": "Локальное ядро не приняло эти настройки.",
  "anetServices.refusal.bad_key": "Локальное ядро не приняло этот ключ.",
  "anetServices.refusal.unsafe_qr":
    "Код сопряжения невозможно безопасно показать. Отзовите его и создайте новый.",
  "anetServices.refusal.text_required": "Сначала введите текст.",
  "anetServices.refusal.bad_cid": "Локальное ядро не приняло эту ссылку на файл.",
  "anetServices.refusal.unexpected_result":
    "Локальное ядро вернуло результат в неожиданном формате.",
  "anetServices.refusal.other": "Локальное ядро не приняло изменение ({code}).",

  "anetServices.models.title": "Локальная модель",
  "anetServices.models.description":
    "Модели, которые локальное ядро может запускать на этом компьютере. Загрузку и выбор выполняет локальное ядро.",
  "anetServices.models.source": "Источник загрузки",
  "anetServices.models.sourceUnknown": "Не задан",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Зеркало Hugging Face",
  "anetServices.models.verify":
    "Каждый загруженный файл проверяется по контрольной сумме SHA-256, опубликованной источником, если она есть. ModelScope публикует контрольные суммы.",
  "anetServices.models.empty": "Локальное ядро не сообщает ни об одной модели.",
  "anetServices.models.selected": "Выбрана",
  "anetServices.models.meta": "Загрузка {size} · около {memory} ГБ памяти",
  "anetServices.models.state.installed": "Установлена",
  "anetServices.models.state.notInstalled": "Не установлена",
  "anetServices.models.state.downloading": "Загружается",
  "anetServices.models.download": "Загрузить",
  "anetServices.models.select": "Выбрать",

  "anetServices.providers.title": "Поставщики моделей",
  "anetServices.providers.description":
    "Ключи однократно передаются в локальное ядро, которое хранит их на этом компьютере. Ключи никогда не считываются обратно и не отображаются; показывается только, настроен ли поставщик.",
  "anetServices.providers.configured": "Настроен",
  "anetServices.providers.notConfigured": "Не настроен",
  "anetServices.providers.key": "Ключ",
  "anetServices.providers.keyPlaceholder": "Введите ключ",
  "anetServices.providers.keyReplacePlaceholder":
    "Ключ задан. Введите новый ключ, чтобы заменить его",
  "anetServices.providers.keySet": "Сохранить ключ",
  "anetServices.providers.keyReplace": "Заменить ключ",
  "anetServices.providers.keyClear": "Удалить ключ",
  "anetServices.providers.keyHint":
    "При сохранении ключ передаётся в локальное ядро и больше не показывается.",
  "anetServices.providers.keyInvalid.empty": "Введите ключ.",
  "anetServices.providers.keyInvalid.tooLong": "Ключ длиннее 512 символов.",
  "anetServices.providers.keyInvalid.invalid":
    "Ключ не должен содержать пробелов или управляющих символов.",
  "anetServices.providers.keySaved": "Ключ для {name} сохранён.",
  "anetServices.providers.chatModel": "Модель чата",
  "anetServices.providers.voice": "Голос",
  "anetServices.providers.baseUrl": "Адрес интерфейса",
  "anetServices.providers.baseUrlInvalid": "Адрес интерфейса должен быть адресом http или https.",
  "anetServices.providers.model": "Модель",
  "anetServices.providers.detected": "Сервисы, совместимые с OpenAI, найденные на этом компьютере",
  "anetServices.providers.inUse": "Используется",
  "anetServices.providers.use": "Использовать",
  "anetServices.providers.appleVoice": "Голос для синтеза речи на этом компьютере",
  "anetServices.providers.appleVoiceDefault": "По умолчанию в системе",
  "anetServices.providers.test": "Проверить",
  "anetServices.providers.testDone": "Поставщик ответил за {ms} ms: {reply}",

  "anetServices.engines.title": "Другие движки",
  "anetServices.engines.description":
    "Движки, которые локальное ядро запускает на этом компьютере в дополнение к большой языковой модели.",
  "anetServices.engines.loaded": "Загружен",
  "anetServices.engines.notLoaded": "Не загружен",
  "anetServices.engines.load": "Загрузить",
  "anetServices.engines.unload": "Выгрузить",
  "anetServices.engines.installed": "Установлен",
  "anetServices.engines.notInstalled": "Не установлен",
  "anetServices.engines.install": "Установить",
  "anetServices.engines.dimension": "Размерность {dimension}",
  "anetServices.engines.asr": "Распознавание речи на этом компьютере",
  "anetServices.engines.asrUnsupported": "Не поддерживается в этой версии macOS.",
  "anetServices.engines.voices": "Голосов: {count}",

  "anetServices.devices.title": "Устройства",
  "anetServices.devices.description":
    "ANet Card и телефоны, сопряжённые с локальным ядром этого компьютера.",
  "anetServices.devices.empty": "Сопряжённых устройств нет.",
  "anetServices.devices.kind.card": "ANet Card",
  "anetServices.devices.kind.phone": "Телефон",
  "anetServices.devices.kind.other": "Устройство",
  "anetServices.devices.state.online": "Подключено",
  "anetServices.devices.state.offline": "Не подключено",
  "anetServices.devices.state.never": "Ни разу не подключалось",
  "anetServices.devices.lastSeen": "Последняя связь: {time}",
  "anetServices.devices.pendingSync": "Изменения ожидают передачи на устройство",
  "anetServices.devices.displayName": "На карте отображается как {name}",
  "anetServices.devices.settings": "Настройки",
  "anetServices.devices.rename": "Переименовать",
  "anetServices.devices.revoke": "Удалить",
  "anetServices.devices.renameTitle": "Переименовать устройство",
  "anetServices.devices.renameDescription":
    "Имя отображается в ANet One и в списке устройств локального ядра.",
  "anetServices.devices.name": "Имя",
  "anetServices.devices.nameInvalid":
    "Имя содержит не более {max} символов и не содержит управляющих символов.",
  "anetServices.devices.save": "Сохранить",
  "anetServices.devices.wakeCards": "Пробуждать карты по локальной сети",
  "anetServices.devices.wakeCards.description":
    "Сопряжённые карты в той же сети пробуждаются, когда для них есть ответ или уведомление.",
  "anetServices.devices.gateway": "Шлюз карт",

  "anetServices.pairing.title": "Сопряжение карты",
  "anetServices.pairing.description":
    "Откройте окно сопряжения, затем начните сопряжение на карте. Подтверждайте только в том случае, если код на карте совпадает с кодом, показанным здесь.",
  "anetServices.pairing.open": "Окно сопряжения открыто",
  "anetServices.pairing.openFor": "Окно сопряжения открыто, осталось {time}",
  "anetServices.pairing.closed": "Окно сопряжения закрыто",
  "anetServices.pairing.close": "Закрыть окно",
  "anetServices.pairing.openAction": "Открыть на {minutes} мин",
  "anetServices.pairing.request": "Запрос на сопряжение от {card}",
  "anetServices.pairing.waitingForCard": "Подтверждено. Ожидание карты.",
  "anetServices.pairing.confirm": "Коды совпадают",
  "anetServices.pairing.reject": "Отклонить",
  "anetServices.pairing.waiting": "Ожидание, пока карта начнёт сопряжение.",

  "anetServices.offer.title": "Сопряжение телефона",
  "anetServices.offer.description":
    "Создаёт код сопряжения для телефона. Код действует {minutes} мин и может быть использован один раз.",
  "anetServices.offer.qrAlt": "Код сопряжения для телефона",
  "anetServices.offer.state.open": "Ожидание телефона",
  "anetServices.offer.state.openFor": "Ожидание телефона, осталось {time}",
  "anetServices.offer.state.used": "Использован",
  "anetServices.offer.state.withdrawn": "Отозван",
  "anetServices.offer.state.expired": "Истёк",
  "anetServices.offer.scanHint": "Отсканируйте этот код телефоном, чтобы выполнить сопряжение.",
  "anetServices.offer.for": "Для телефона: {name}",
  "anetServices.offer.withdraw": "Отозвать",
  "anetServices.offer.done": "Закрыть",
  "anetServices.offer.name": "Имя телефона (необязательно)",
  "anetServices.offer.namePlaceholder": "Например, рабочий телефон",
  "anetServices.offer.create": "Создать код сопряжения",
  "anetServices.offer.unnamed": "Телефон без имени",

  "anetServices.cardSettings.title": "Настройки: {name}",
  "anetServices.cardSettings.description":
    "Изменения будут переданы на карту при её следующем подключении.",
  "anetServices.cardSettings.missing": "У локального ядра нет настроек для этой карты.",
  "anetServices.cardSettings.saved": "Настройки карты сохранены.",
  "anetServices.cardSettings.name": "Имя на карте",
  "anetServices.cardSettings.readout": "Зачитывать ответы вслух",
  "anetServices.cardSettings.readout.always": "Всегда",
  "anetServices.cardSettings.readout.screen_off": "Когда экран выключен",
  "anetServices.cardSettings.readout.never": "Никогда",
  "anetServices.cardSettings.network": "Использование сети",
  "anetServices.cardSettings.network.ask": "Спрашивать каждый раз",
  "anetServices.cardSettings.network.allow": "Разрешить",
  "anetServices.cardSettings.network.deny": "Не разрешать",
  "anetServices.cardSettings.screenOffBattery": "Выключение экрана при работе от аккумулятора",
  "anetServices.cardSettings.screenOffPower": "Выключение экрана во время зарядки",
  "anetServices.cardSettings.autoLock": "Блокировка через",
  "anetServices.cardSettings.volume": "Громкость",
  "anetServices.cardSettings.never": "Никогда",
  "anetServices.cardSettings.hours": "{count} ч",
  "anetServices.cardSettings.minutes": "{count} мин",
  "anetServices.cardSettings.seconds": "{count} с",
  "anetServices.cardSettings.pending": "Некоторые настройки ещё не переданы на карту.",

  "anetServices.data.storage.title": "Хранилище",
  "anetServices.data.storage.description":
    "Данные, которые локальное ядро хранит на этом компьютере.",
  "anetServices.data.memory": "Личная память",
  "anetServices.data.memoryCount": "Записей: {count}, символов: {chars}",
  "anetServices.data.files": "Аудиозаписи и вложения",
  "anetServices.data.filesCount": "Файлов: {count}, {size}",
  "anetServices.data.database": "База данных",
  "anetServices.data.models": "Локальные модели",
  "anetServices.data.path": "Расположение",
  "anetServices.data.memory.title": "Личная память",
  "anetServices.data.memory.description":
    "Заметки и события, сохранённые для последующего поиска. Записи остаются на этом компьютере.",
  "anetServices.data.memory.add": "Новая запись",
  "anetServices.data.memory.addAction": "Добавить",
  "anetServices.data.memory.search": "Поиск",
  "anetServices.data.memory.searchPlaceholder": "Введите вопрос или ключевые слова",
  "anetServices.data.memory.searchAction": "Найти",
  "anetServices.data.memory.searchHint":
    "Выполняет однократный поиск на этом компьютере. Результаты не сохраняются.",
  "anetServices.data.memory.noMatches": "Подходящих записей нет.",
  "anetServices.data.memory.empty": "Записей нет.",
  "anetServices.data.delete": "Удалить",
  "anetServices.data.recordings.title": "Аудиозаписи и вложения",
  "anetServices.data.recordings.description":
    "Файлы, которые карты сохранили на этом компьютере по адресу содержимого.",
  "anetServices.data.recordings.empty": "Файлов нет.",

  "anetServices.diagnostics.run.title": "Состояние работы",
  "anetServices.diagnostics.run.description":
    "Узел anet, шлюз карт, синхронизация конфигурации и интерфейс возможностей локального ядра.",
  "anetServices.diagnostics.node.running": "Работает",
  "anetServices.diagnostics.node.start": "Запустить узел",
  "anetServices.diagnostics.node.stop": "Остановить узел",
  "anetServices.diagnostics.node.restart": "Перезапустить узел",
  "anetServices.diagnostics.node.sync": "Синхронизировать конфигурацию",
  "anetServices.diagnostics.gateway": "Шлюз карт",
  "anetServices.diagnostics.capabilityInterface": "Интерфейс возможностей",
  "anetServices.diagnostics.sync": "Синхронизация конфигурации",
  "anetServices.diagnostics.gateway.listening": "Прослушивает порт {port}",
  "anetServices.diagnostics.gateway.notListening": "Не прослушивает порт",
  "anetServices.diagnostics.capability.ok": "Доступен",
  "anetServices.diagnostics.capability.failed": "Недоступен",
  "anetServices.diagnostics.sync.failed": "Сбой",
  "anetServices.diagnostics.sync.never": "Ещё не синхронизировано",
  "anetServices.diagnostics.sync.done": "Синхронизировано {time}",
  "anetServices.diagnostics.uptime": "Время работы",
  "anetServices.diagnostics.uptime.days": "{days} дн. {hours} ч",
  "anetServices.diagnostics.uptime.hours": "{hours} ч {minutes} мин",
  "anetServices.diagnostics.uptime.minutes": "{minutes} мин",
  "anetServices.diagnostics.addresses": "Адреса",
  "anetServices.diagnostics.usage.title": "Использование",
  "anetServices.diagnostics.usage.description": "Вызовы локальных сервисов от всех вызывающих.",
  "anetServices.diagnostics.usage.period": "Период",
  "anetServices.diagnostics.usage.hours.24": "Последние 24 часа",
  "anetServices.diagnostics.usage.hours.168": "Последние 7 дней",
  "anetServices.diagnostics.usage.empty": "За этот период вызовов не было.",
  "anetServices.diagnostics.usage.totals":
    "Вызовов: {calls} · С ошибкой: {failures} · Среднее: {avg} ms",
  "anetServices.diagnostics.usage.capability": "Возможность",
  "anetServices.diagnostics.usage.last": "Последний вызов",
  "anetServices.diagnostics.policy.title": "Политика доступа",
  "anetServices.diagnostics.policy.description":
    "Как локальное ядро допускает вызывающих. Показано для справки; доступ задаётся для каждого сервиса в разделе «Сервисы».",
  "anetServices.diagnostics.policy.none": "Нет",
  "anetServices.diagnostics.policy.mode": "Режим",
  "anetServices.diagnostics.policy.public": "Общедоступные возможности",
  "anetServices.diagnostics.policy.allowOnly": "{id} (ограничено пользователями: {count})",
  "anetServices.diagnostics.policy.allow": "Разрешённые вызывающие",
  "anetServices.diagnostics.policy.managed": "Управляемые участники",
  "anetServices.diagnostics.files.title": "Расположение файлов",
  "anetServices.diagnostics.files.dataDir": "Папка данных",
  "anetServices.diagnostics.files.log": "Журнал",
  "anetServices.diagnostics.files.apiSocket": "Локальный интерфейс",
  "anetServices.diagnostics.files.capabilitySocket": "Интерфейс возможностей",
  "anetServices.diagnostics.files.nodeBinary": "Команда anet",
  "anetServices.diagnostics.files.nodeDataDir": "Данные узла",
  "anetServices.diagnostics.files.secrets": "Ключи и секретные данные",
  "anetServices.diagnostics.files.secrets.keychain": "Связка ключей macOS",
  "anetServices.diagnostics.files.secrets.file": "Файл в папке данных",
  "anetServices.diagnostics.permissions.title": "Системные разрешения",
  "anetServices.diagnostics.permissions.description":
    "Разрешения локального ядра на этом Mac. Действие требуется только для разрешения, которое необходимо и отсутствует.",
  "anetServices.diagnostics.permissions.unknown": "Локальное ядро не сообщило о своих разрешениях.",

  "anetServices.permission.local-network": "Локальная сеть",
  "anetServices.permission.speech-recognition": "Распознавание речи",
  "anetServices.permission.keychain": "Связка ключей",
  "anetServices.permission.local-network.action":
    "Карты в этой сети не могут связаться с локальным ядром. Включите ANet One Core в разделе «Системные настройки» > «Конфиденциальность и безопасность» > «Локальная сеть».",
  "anetServices.permission.speech-recognition.action":
    "Включите ANet One Core в разделе «Системные настройки» > «Конфиденциальность и безопасность» > «Распознавание речи».",
  "anetServices.permission.keychain.action":
    "Связка ключей заблокирована. Локальное ядро сможет прочитать сохранённые ключи после того, как вы войдёте в систему на этом Mac.",
  "anetServices.permission.state.granted": "Разрешено",
  "anetServices.permission.state.denied": "Не разрешено",
  "anetServices.permission.state.not-determined": "Ещё не запрашивалось",
  "anetServices.permission.state.restricted": "Ограничено",
  "anetServices.permission.state.unknown": "Неизвестно",
  "anetServices.permission.state.notNeeded": "Не требуется",

  "anetServices.attention.pairing_request":
    "Карта запрашивает сопряжение. Сравните коды в разделе «Устройства».",
  "anetServices.attention.local_network_denied":
    "Карты не могут связаться с этим компьютером: доступ к локальной сети не разрешён.",
  "anetServices.attention.node_not_running": "Узел anet не запущен.",
  "anetServices.attention.sync_failed": "Сбой синхронизации конфигурации.",
  "anetServices.attention.gateway_not_listening": "Шлюз карт не прослушивает порт.",
  "anetServices.attention.capability_socket_failed": "Интерфейс возможностей недоступен.",
  "anetServices.attention.service_not_ready": "Сервис {service} не готов.",
  "anetServices.attention.service_not_ready.any": "Один из сервисов не готов.",
};
