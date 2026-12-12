/** Russian copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesRuRU: Record<string, string> = {
  "anetLink.section.computers": "Компьютеры",

  "anetLink.computers.title": "Другие компьютеры",
  "anetLink.computers.description":
    "Компьютеры, к ANet Inbox которых присоединился этот компьютер. Задачи их агентов показаны в разделе «Задачи», а запросы — в разделе «Ожидающие подтверждения»; ANet Inbox каждого компьютера сам решает свои запросы.",
  "anetLink.computers.loading": "Загрузка других компьютеров",
  "anetLink.computers.offline":
    "ANet Inbox недоступен. Прочитать данные других компьютеров невозможно.",
  "anetLink.computers.unsupported":
    "Для других компьютеров требуется ANet Inbox 0.3.0 или новее. Установленная версия их не поддерживает.",
  "anetLink.computers.empty": "Этот компьютер не присоединён к другим компьютерам.",
  "anetLink.computers.readOnly":
    "Компьютеры добавляются, проверяются и удаляются на самом компьютере. Список показан для справки.",
  "anetLink.computers.add": "Добавить компьютер",
  "anetLink.computers.kind.own": "Мой компьютер",
  "anetLink.computers.kind.peer": "Компьютер другого человека",
  "anetLink.computers.openTasks": "Незавершённые задачи: {count}",
  "anetLink.computers.waiting": "Ожидают решения: {count}",
  "anetLink.computers.joinedAt": "Присоединён {time}",
  "anetLink.computers.ownAid": "AID этого компьютера",
  "anetLink.computers.copyAid": "Скопировать AID",
  "anetLink.computers.aidCopied": "AID скопирован",
  "anetLink.computers.copyCommands": "Скопировать команды",
  "anetLink.computers.commandsCopied": "Команды скопированы",
  "anetLink.computers.check": "Проверить",
  "anetLink.computers.checkHint":
    "Связывается с компьютером и объявляет ему этот компьютер как компьютер контракта 1.1.",
  "anetLink.computers.checking": "Связь с компьютером. Это может занять до 20 секунд.",
  "anetLink.computers.checked": "Доступен: ANet Inbox {version}, контракт {contract}.",
  "anetLink.computers.registered": "Этот компьютер зарегистрирован там с контрактом {contract}.",
  "anetLink.computers.unknownValue": "не указано",
  "anetLink.computers.refresh": "Обновить задачи",
  "anetLink.computers.refreshing": "Чтение задач компьютера. Это может занять до 20 секунд.",
  "anetLink.computers.refreshed": "Прочитано задач: {count}.",
  "anetLink.computers.remove": "Удалить",
  "anetLink.computers.removeConfirm.title": "Удалить {name}?",
  "anetLink.computers.removeConfirm.description":
    "Этот компьютер выходит из группы устройств {name}. Его копия задач и разговоров {name} удаляется, а ещё не доставленные ответы и сообщения отзываются. {name} сохраняет этот компьютер в своей группе, пока он не будет удалён и там.",
  "anetLink.computers.removeConfirm.keep": "Оставить",
  "anetLink.computers.removeConfirm.action": "Удалить компьютер",
  "anetLink.computers.removed": "{name} удалён.",
  "anetLink.computers.actionFailed": "Не удалось выполнить действие. Повторите попытку.",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox не принял текст сопряжения. Он имеет неверный формат или принадлежит этому компьютеру.",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox не принял AID. Он имеет неверный формат или принадлежит этому компьютеру.",
  "anetLink.computers.refusal.no_window":
    "Окно сопряжения закрыто. Снова выполните anet-inbox pair на другом компьютере.",
  "anetLink.computers.refusal.node_unavailable": "Узел anet на этом компьютере не запущен.",
  "anetLink.computers.refusal.node_refused":
    "Узел anet на этом компьютере не принял другой компьютер.",
  "anetLink.computers.refusal.timeout":
    "Другой компьютер не ответил за 20 секунд. Убедитесь, что на нём запущены узел anet и ANet Inbox.",
  "anetLink.computers.refusal.unreachable":
    "Другой компьютер недоступен. Убедитесь, что на нём запущены узел anet и ANet Inbox.",
  "anetLink.computers.refusal.refused":
    "Другой компьютер отказал. Текст сопряжения принимается, только пока открыто окно сопряжения.",
  "anetLink.computers.refusal.unknown_request":
    "Этот компьютер больше не принадлежит тому компьютеру.",
  "anetLink.computers.refusal.unsupported": "Установленный ANet Inbox не поддерживает эту функцию.",
  "anetLink.computers.refusal.remote_read_only": "Это можно изменить на самом компьютере.",
  "anetLink.computers.refusal.other": "ANet Inbox отклонил запрос ({reason}).",

  "anetLink.computers.addDialog.description":
    "Этот компьютер присоединяется к ANet Inbox другого компьютера и затем показывает задачи и запросы его агентов.",
  "anetLink.computers.addDialog.own": "Мой компьютер",
  "anetLink.computers.addDialog.peer": "Компьютер другого человека",
  "anetLink.computers.addDialog.install.title": "1. Установите ANet Inbox на другом компьютере",
  "anetLink.computers.addDialog.install.text":
    "На компьютере Linux без ANet One эти команды загружают сценарий установки и файл контрольных сумм выпуска, проверяют сценарий по контрольным суммам, показывают его для прочтения и запускают. Продолжайте, только если проверка сообщает OK. Сценарий таким же образом проверяет загружаемую программу и запрашивает подтверждение перед установкой. На компьютере нужен инициализированный и запущенный узел anet версии 0.3.9 или новее.",
  "anetLink.computers.addDialog.install.setup":
    "Затем объявите ANet Inbox на узле и настройте запуск при входе в систему:",
  "anetLink.computers.addDialog.install.withANetOne":
    "На компьютере с ANet One ANet Inbox устанавливается в разделе «Компоненты» страницы ANet.",
  "anetLink.computers.addDialog.pair.title": "2. Покажите текст сопряжения на другом компьютере",
  "anetLink.computers.addDialog.pair.text":
    "Команда открывает окно сопряжения на три минуты и выводит текст сопряжения. С параметром --minutes 10 окно остаётся открытым десять минут.",
  "anetLink.computers.addDialog.paste.title": "3. Вставьте текст сопряжения",
  "anetLink.computers.addDialog.paste.label": "Текст сопряжения",
  "anetLink.computers.addDialog.problem.format": "Это не текст сопряжения ANet Inbox.",
  "anetLink.computers.addDialog.problem.expired":
    "Окно сопряжения закрыто. Снова выполните anet-inbox pair на другом компьютере.",
  "anetLink.computers.addDialog.problem.own": "Это текст сопряжения этого компьютера.",
  "anetLink.computers.addDialog.confirm.title": "Компьютер для присоединения",
  "anetLink.computers.addDialog.confirm.name": "Имя",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "Имя не указано",
  "anetLink.computers.addDialog.confirm.remaining": "Окно сопряжения закроется {time}.",
  "anetLink.computers.addDialog.confirm.compare":
    "Перед присоединением сверьте имя и AID с показанными на другом компьютере.",
  "anetLink.computers.addDialog.confirm.already":
    "Этот компьютер уже принадлежит {name}. Повторное присоединение обновляет членство.",
  "anetLink.computers.addDialog.join": "Присоединиться",
  "anetLink.computers.addDialog.joining": "Присоединение",
  "anetLink.computers.joined": "Этот компьютер присоединился к {name}.",
  "anetLink.computers.addDialog.peer.text":
    "Другой человек может с помощью разрешения для соисполнителя позволить этому компьютеру работать с агентами выбранных потоков на своём компьютере. Сообщите этому человеку AID этого компьютера. После создания разрешения введите AID его компьютера и имя для него.",
  "anetLink.computers.addDialog.peer.aid": "AID другого компьютера",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID состоит из 59 символов и начинается с bafy.",
  "anetLink.computers.addDialog.peer.aidOwn": "Это AID этого компьютера.",
  "anetLink.computers.addDialog.peer.aidAlready": "Этот компьютер уже содержит {name} с этим AID.",
  "anetLink.computers.addDialog.peer.name": "Имя",
  "anetLink.computers.addDialog.peer.nameInvalid": "Имя занимает от 1 до 32 байт.",
  "anetLink.computers.addDialog.peer.limits":
    "Запросы компьютера другого человека можно разрешать здесь только при низком риске и только однократно. ANet Inbox этого человека решает, что этот компьютер видит и может делать.",
  "anetLink.computers.addDialog.peer.add": "Добавить компьютер",
  "anetLink.computers.addDialog.peer.added": "{name} добавлен.",

  "anetLink.approvals.peerLowRiskOnly":
    "Этот запрос поступил с компьютера другого человека. Разрешить можно только запросы с низким риском и только однократно.",
  "anetLink.remoteTasks.filter.label": "Компьютер",
  "anetLink.remoteTasks.filter.all": "Все компьютеры",
  "anetLink.remoteTasks.filter.this": "Этот компьютер",
  "anetLink.remoteTasks.unsupported":
    "Для задач других компьютеров требуется ANet Inbox 0.3.0 или новее. Установленная версия их не поддерживает.",
  "anetLink.remoteTasks.newTask": "Новая задача",
  "anetLink.remoteTasks.newTask.title": "Новая задача на другом компьютере",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox доставляет задачу на выбранный компьютер, где её принимают агенты этой ветки. Задача появится в этом списке, когда тот компьютер сообщит о ней.",
  "anetLink.remoteTasks.newTask.computer": "Компьютер",
  "anetLink.remoteTasks.newTask.peerNote":
    "Компьютер другого человека принимает новые задачи только в тех ветках, в которых его владелец разрешил этому компьютеру отправлять задачи.",
  "anetLink.remoteTasks.newTask.thread": "Ветка",
  "anetLink.remoteTasks.newTask.threadHint":
    "Оставьте пустым, чтобы использовать ветку по умолчанию на том компьютере.",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "Имя ветки содержит от 1 до 32 символов: буквы, цифры и . _ : -",
  "anetLink.remoteTasks.newTask.text": "Задача",
  "anetLink.remoteTasks.newTask.submit": "Отправить задачу",
  "anetLink.remoteTasks.newTask.sending": "Отправка",
  "anetLink.remoteTasks.newTask.sent": "Задача поставлена в очередь для {computer}.",
  "anetLink.remoteTasks.detail.reading":
    "Чтение задачи с {computer}. Это может занять до 20 секунд.",
  "anetLink.remoteTasks.detail.readAgain": "Прочитать снова с {computer}",
  "anetLink.remoteTasks.detail.copyShown": "Показана последняя полученная копия.",
  "anetLink.remoteTasks.detail.noCopy": "На этом компьютере нет копии задачи.",
  "anetLink.remoteTasks.detail.missing":
    "На этом компьютере нет копии задачи, и другой компьютер её не перечисляет.",
  "anetLink.remoteTasks.ask.answering": "Ответ отправлен. Ожидается подтверждение от {computer}.",
  "anetLink.remoteTasks.ask.answered": "{computer} принял ответ.",
  "anetLink.remoteTasks.ask.expired": "Срок действия запроса истёк.",
  "anetLink.remoteTasks.ask.refused": "{computer} больше не принимает ответы с этого компьютера.",
  "anetLink.remoteTasks.ask.closed": "Решено или отозвано в другом месте.",
  "anetLink.remoteTasks.ask.closedBy": "Решено на {device}.",
  "anetLink.remoteTasks.ownerElsewhere": "Отправлено с другого устройства владельца",
  "anetLink.remoteTasks.sent.sent": "В очереди для {computer}",
  "anetLink.remoteTasks.sent.delivered": "Доставлено на {computer}",
  "anetLink.remoteTasks.sent.refused": "Отклонено {computer}",
  "anetLink.remoteTasks.sent.failed": "Не доставлено на {computer}",
  "anetLink.remoteTasks.sent.cancel": "Запрошена отмена",
  "anetLink.remoteTasks.message.queued": "Сообщение поставлено в очередь для {computer}.",
  "anetLink.remoteTasks.cancel.queued": "Запрос на отмену поставлен в очередь для {computer}.",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox попросит {computer} отменить задачу. Агент на том компьютере остановится, когда компьютер примет запрос.",
  "anetLink.remoteTasks.refusal.unknown_request":
    "ANet Inbox не знает эту задачу или этот компьютер.",
  "anetLink.remoteTasks.refusal.not_owner":
    "Другой компьютер не принимает это действие от этого компьютера.",
  "anetLink.remoteTasks.refusal.task_ended":
    "Задача завершена, и другой компьютер не запускает последующие задачи.",
  "anetLink.remoteTasks.refusal.timeout": "Другой компьютер не ответил в течение 20 секунд.",
  "anetLink.remoteTasks.refusal.unreachable": "Другой компьютер недоступен.",
  "anetLink.remoteTasks.refusal.refused": "Другой компьютер отклонил запрос.",
  "anetLink.remoteTasks.refusal.node_unavailable": "Узел anet этого компьютера не запущен.",
  "anetLink.remoteTasks.refusal.bad_text": "Текст пуст.",
  "anetLink.remoteTasks.refusal.unsupported":
    "Установленный ANet Inbox не поддерживает эту функцию.",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox отклонил запрос ({reason}).",

  "anetLink.section.collaborators": "Соисполнители",
  "anetLink.collaborators.title": "Соисполнители",
  "anetLink.collaborators.description":
    "Разрешение для соисполнителя позволяет компьютеру другого человека работать с агентами указанных веток на этом компьютере: просматривать их задачи, однократно отвечать на их запросы с низким риском, отправлять сообщения в их задачи или давать им новые задачи. Разрешение действует не более 30 дней и может быть отозвано в любой момент.",
  "anetLink.collaborators.unsupported":
    "Для соисполнителей требуется ANet Inbox 0.3.0 или новее. Установленная версия их не поддерживает.",
  "anetLink.collaborators.offline":
    "ANet Inbox недоступен. Не удаётся прочитать список соисполнителей.",
  "anetLink.collaborators.loading": "Загрузка соисполнителей",
  "anetLink.collaborators.readOnly":
    "Разрешения создаются и отзываются на самом компьютере. Список показан для справки.",
  "anetLink.collaborators.theirSide.title": "На компьютере соисполнителя",
  "anetLink.collaborators.theirSide.text":
    "Соисполнитель добавляет этот компьютер как компьютер другого человека: в ANet One в разделе ANet > Компьютеры > Добавить компьютер, указав AID этого компьютера, либо, если есть только ANet Inbox, выполнив эту команду.",
  "anetLink.collaborators.add": "Добавить соисполнителя",
  "anetLink.collaborators.showAll": "Показать все",
  "anetLink.collaborators.empty": "Действующих разрешений для соисполнителей нет.",
  "anetLink.collaborators.emptyAll": "Этот компьютер не создавал разрешений для соисполнителей.",
  "anetLink.collaborators.threads": "Ветки",
  "anetLink.collaborators.mayList": "Разрешено: {may}",
  "anetLink.collaborators.may.view": "Просмотр задач",
  "anetLink.collaborators.may.answer": "Ответы на запросы",
  "anetLink.collaborators.may.message": "Отправка сообщений",
  "anetLink.collaborators.may.submit": "Новые задачи",
  "anetLink.collaborators.may.other": "Другое",
  "anetLink.collaborators.mayHint.view": "Задачи, ожидающие запросы и сообщения этих веток.",
  "anetLink.collaborators.mayHint.answer": "Только запросы с низким риском, каждый однократно.",
  "anetLink.collaborators.mayHint.message":
    "Сообщения в их задачи; агент получает их с пометкой, что это слова соисполнителя.",
  "anetLink.collaborators.mayHint.submit":
    "Новые задачи в этих ветках, которые соисполнитель также может отменить.",
  "anetLink.collaborators.state.active": "Действует до {time}",
  "anetLink.collaborators.state.expired": "Истекло {time}",
  "anetLink.collaborators.state.revoked": "Отозвано {time}",
  "anetLink.collaborators.revoke": "Отозвать",
  "anetLink.collaborators.revokeConfirm.title": "Отозвать разрешение для {name}?",
  "anetLink.collaborators.revokeConfirm.description":
    "{name} больше не сможет просматривать эти ветки и действовать в них. Ожидающие доставки для {name} отзываются, а компьютер {name} удаляется из списка разрешённых узла anet, если он не нужен другим разрешениям.",
  "anetLink.collaborators.revokeConfirm.keep": "Оставить",
  "anetLink.collaborators.revokeConfirm.action": "Отозвать разрешение",
  "anetLink.collaborators.revoked": "Разрешение для {name} отозвано.",
  "anetLink.collaborators.created": "Разрешение для {name} действует.",
  "anetLink.collaborators.actionFailed": "Не удалось выполнить действие. Повторите попытку.",
  "anetLink.collaborators.form.title": "Добавить соисполнителя",
  "anetLink.collaborators.form.description":
    "Разрешение действует только для указанных веток. Пока оно действует, компьютер соисполнителя находится в списке разрешённых узла anet этого компьютера.",
  "anetLink.collaborators.form.aid": "AID компьютера соисполнителя",
  "anetLink.collaborators.form.label": "Имя соисполнителя",
  "anetLink.collaborators.form.threads": "Ветки",
  "anetLink.collaborators.form.threadsHint":
    "От 1 до 16 имён веток через запятую или пробел, например claude:anet-card. Каждое имя содержит от 1 до 32 символов: буквы, цифры и . _ : -",
  "anetLink.collaborators.form.may": "Права",
  "anetLink.collaborators.form.days": "Срок",
  "anetLink.collaborators.form.duration.1": "1 день",
  "anetLink.collaborators.form.duration.7": "7 дней",
  "anetLink.collaborators.form.duration.14": "14 дней",
  "anetLink.collaborators.form.duration.30": "30 дней",
  "anetLink.collaborators.form.limits":
    "Соисполнитель может разрешать только запросы с низким риском и только однократно. Запросы с более высоким риском по-прежнему решает владелец.",
  "anetLink.collaborators.form.create": "Создать разрешение",
  "anetLink.collaborators.form.creating": "Создание",
  "anetLink.collaborators.problem.aid": "AID содержит 59 символов и начинается с bafy.",
  "anetLink.collaborators.problem.aid_own": "Это AID этого компьютера.",
  "anetLink.collaborators.problem.aid_device":
    "Этот AID принадлежит устройству из группы владельца, которому разрешение не требуется.",
  "anetLink.collaborators.problem.label": "Имя обязательно.",
  "anetLink.collaborators.problem.thread":
    "{thread} не является именем ветки. Имя ветки содержит от 1 до 32 символов: буквы, цифры и . _ : -",
  "anetLink.collaborators.problem.threads": "Разрешение указывает от 1 до 16 веток.",
  "anetLink.collaborators.problem.may": "Требуется хотя бы одно право.",
  "anetLink.collaborators.problem.duration": "Срок разрешения — от 1 до 30 дней.",
  "anetLink.collaborators.refusal.bad_grant": "ANet Inbox не принял разрешение.",
  "anetLink.collaborators.refusal.node_unavailable": "Узел anet этого компьютера не запущен.",
  "anetLink.collaborators.refusal.node_refused":
    "Узел anet этого компьютера не принял компьютер соисполнителя.",
  "anetLink.collaborators.refusal.unknown_request": "Разрешение больше не действует.",
  "anetLink.collaborators.refusal.unsupported":
    "Установленный ANet Inbox не поддерживает соисполнителей.",
  "anetLink.collaborators.refusal.remote_read_only":
    "Разрешения создаются и отзываются на самом компьютере.",
  "anetLink.collaborators.refusal.other": "ANet Inbox отклонил запрос ({reason}).",
};
