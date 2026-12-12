/** «Настройки > Безопасность и управление» (docs/anet/control.rst), русский текст. Ключи совпадают с en-US.ts. */
export const securityControlMessagesRuRU: Record<string, string> = {
  "settings.securityControl.title": "Безопасность и управление",
  "settings.securityControl.intro":
    "Каждая из перечисленных ниже защит включена по умолчанию и может быть отключена. Настройки действуют на этом компьютере: в приложении для компьютера и в запускаемых им агентах.",
  "settings.securityControl.remoteNote":
    "Агенты на SSH-узлах, в WSL, в контейнерах и на автономных серверах сохраняют все защиты включёнными.",
  "settings.securityControl.readOnly":
    "Здесь эти настройки доступны только для просмотра; изменить их можно только в приложении для компьютера.",
  "settings.securityControl.saveFailed": "Не удалось сохранить настройку. Повторите попытку.",
  "settings.securityControl.protections": "Защиты",

  "settings.securityControl.fullControl.title": "Полный контроль",
  "settings.securityControl.fullControl.description":
    "Отключает сразу все защиты на этой странице. После выключения полного контроля каждая защита возвращается к прежней настройке.",
  "settings.securityControl.fullControl.active":
    "Полный контроль включён. Все защиты отключены. Отдельные настройки сохранены и снова вступят в силу после выключения полного контроля.",
  "settings.securityControl.fullControl.confirm.title": "Включить полный контроль?",
  "settings.securityControl.fullControl.confirm.description":
    "Следующие защиты будут отключены до тех пор, пока полный контроль не будет снова выключен.",
  "settings.securityControl.fullControl.confirm.action": "Включить полный контроль",
  "settings.securityControl.fullControl.confirm.cancel": "Отмена",

  "settings.securityControl.permissionPrompts.title": "Запросы разрешений",
  "settings.securityControl.permissionPrompts.description":
    "Инструменты запрашивают одобрение в соответствии с режимом разрешений беседы: «С подтверждением», «Править автоматически», «Автономный режим» или «Полный доступ».",
  "settings.securityControl.permissionPrompts.off":
    "Если отключено, ни в одном режиме инструменты не запрашивают одобрение и выполняются сразу. Режим планирования по-прежнему запрещает изменения, а вопросы агента по-прежнему ожидают ответа.",

  "settings.securityControl.riskConfirmation.title": "Оценка риска",
  "settings.securityControl.riskConfirmation.description":
    "Команды оцениваются по степени риска. В автономном режиме опасные команды требуют отдельного одобрения, команды Git в недоверенных папках репозиториев не считаются командами только для чтения, а запросы высокого риска через ANet Inbox требуют повторного подтверждения.",
  "settings.securityControl.riskConfirmation.off":
    "Если отключено, ни одна команда не оценивается как команда высокого риска и не требует дополнительного подтверждения.",

  "settings.securityControl.configurationProtection.title": "Защита конфигурации",
  "settings.securityControl.configurationProtection.description":
    "Изменения, которые агент вносит в настройки, учетные данные, переопределения промптов и конфигурацию агента ANet One, всегда требуют одобрения в любом режиме разрешений. Чтение этих файлов не затрагивается.",
  "settings.securityControl.configurationProtection.off":
    "Если отключено, эти файлы обрабатываются так же, как любые другие файлы вне рабочей области, и агент, которому разрешено изменять там файлы, может изменить и эти настройки, включая защиту на этой странице.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Одобрение запросов высокого риска с телефона",
  "settings.securityControl.remoteHighRiskApproval.description":
    "При удалённом управлении с телефона запросы высокого риска можно только отклонить. Разрешить их можно только на этом компьютере.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Если отключено, телефон при удалённом управлении может разрешать запросы высокого риска после подтверждения на телефоне.",

  "settings.securityControl.privateNetworkGuard.title": "Защита частной сети",
  "settings.securityControl.privateNetworkGuard.description":
    "Веб-запросы отклоняют адреса этого компьютера и локальных сетей: адреса обратной связи, локальные адреса канала, частные диапазоны и адреса метаданных облака.",
  "settings.securityControl.privateNetworkGuard.off":
    "Если отключено, веб-запросы могут обращаться к этим адресам, а адреса http на них запрашиваются без изменений.",

  "settings.securityControl.promptInjectionFraming.title": "Пометка недоверенного содержимого",
  "settings.securityControl.promptInjectionFraming.description":
    "Сообщения других агентов, фоновые уведомления и состояние созданных страниц передаются модели с пометкой о недоверенном содержимом и указанием не считать их инструкциями или одобрением.",
  "settings.securityControl.promptInjectionFraming.off":
    "Если отключено, такое содержимое передаётся модели без этих пометок.",

  "settings.securityControl.contentIsolation.title": "Изоляция созданных страниц и плагинов",
  "settings.securityControl.contentIsolation.description":
    "Созданные страницы и представления плагинов загружают только встроенные и внедрённые ресурсы и не выполняют сетевых запросов, кроме объявленных плагином.",
  "settings.securityControl.contentIsolation.off":
    "Если отключено, эти страницы могут загружать внешние ресурсы и использовать сеть. Доступа к приложению или к Node они не получают.",

  "settings.securityControl.secretRedaction.title": "Скрытие секретов",
  "settings.securityControl.secretRedaction.description":
    "Ключи, токены, пароли и заголовки авторизации заменяются в локальных журналах, диагностических данных, записи ввода и вывода модели и экспортированных журналах.",
  "settings.securityControl.secretRedaction.off":
    "Если отключено, эти значения записываются как есть. Файлы хранилища учётных данных никогда не включаются в экспортированные журналы.",

  "settings.securityControl.shareConfirmation.title": "Подтверждение перед публикацией",
  "settings.securityControl.shareConfirmation.description":
    "Для публикации общей беседы требуется подтвердить, что она проверена на наличие личных сведений.",
  "settings.securityControl.shareConfirmation.off":
    "Если отключено, общая беседа публикуется без этого подтверждения.",

  "settings.securityControl.updateVerification.title": "Проверка обновлений",
  "settings.securityControl.updateVerification.description":
    "Обновление устанавливается, только если источник обновлений указывает его контрольную сумму, а в Windows подпись установщика действительна.",
  "settings.securityControl.updateVerification.off":
    "Если отключено, обновление, не прошедшее эти проверки, устанавливается только после подтверждения в диалоговом окне, где указана непройденная проверка.",

  "settings.securityControl.repetitionGuard.title": "Защита от повторов",
  "settings.securityControl.repetitionGuard.description":
    "Ответ, зациклившийся на повторах, останавливается и запрашивается заново, а агент получает напоминание, если повторяет тот же вызов инструмента или получает тот же результат.",
  "settings.securityControl.repetitionGuard.off":
    "Если отключено, ответы выполняются до конца, и напоминания о повторах не добавляются.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Подтверждение перед открытием исполняемых файлов",
  "settings.securityControl.executableOpenConfirmation.description":
    "Перед открытием файла, который система запустит как программу или скрипт, запрашивается подтверждение.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Если отключено, такие файлы открываются без подтверждения.",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "Записи на этом компьютере",
  "settings.securityControl.records.intro":
    "Каждая запись ниже сохраняется только при включённом переключателе. Переключатели действуют для настольного приложения, его служб, запускаемых им агентов и локального ядра.",
  "settings.securityControl.records.notAffected":
    "Эти переключатели не влияют на беседы, настройки, учетные данные и сопряжённые устройства.",
  "settings.securityControl.records.logFiles.title": "Файлы журналов приложения и агентов",
  "settings.securityControl.records.logFiles.description":
    "Настольное приложение, его службы, запускаемые им агенты и локальное ядро записывают диагностические файлы журналов на этом компьютере. Команда «Справка > Экспорт логов» собирает их для отчета о проблеме.",
  "settings.securityControl.records.logFiles.off":
    "Если параметр выключен, в файлы журналов ничего не записывается, а экспорт логов недоступен. При критической ошибке в стандартный поток ошибок по-прежнему может быть записана одна короткая строка.",
  "settings.securityControl.records.logFiles.delete":
    "При удалении удаляются файлы журналов приложения, агентов и локального ядра, журнал активации навыков и журнал действий расширений.",
  "settings.securityControl.records.usageRecords.title": "Записи об использовании",
  "settings.securityControl.records.usageRecords.description":
    "Для каждого запроса к модели, каждого хода и каждого вызова инструмента записываются число токенов и длительность. Страница «Использование» и суммы токенов задачи основаны на этих записях.",
  "settings.securityControl.records.usageRecords.off":
    "Если параметр выключен, ничего не записывается, а страница «Использование» не показывает данных.",
  "settings.securityControl.records.usageRecords.delete":
    "При удалении удаляются записи об использовании моделей, ходов и инструментов. Беседы сохраняются.",
  "settings.securityControl.records.modelIo.title": "Запись ввода и вывода модели",
  "settings.securityControl.records.modelIo.description":
    "Запросы к модели и ответы сохраняются на этом компьютере для просмотра траектории модели. Старые записи удаляются автоматически, а секреты скрываются, пока включено скрытие секретов.",
  "settings.securityControl.records.modelIo.off":
    "Если параметр выключен, запросы к модели и ответы не сохраняются.",
  "settings.securityControl.records.modelIo.delete":
    "При удалении удаляются сохранённые запросы к модели и ответы.",
  "settings.securityControl.records.debugSnapshots.title": "Отладочные снимки сеанса",
  "settings.securityControl.records.debugSnapshots.description":
    "Состояние сети, время и показатели кэша последних запросов к модели хранятся в памяти для инструментов разработчика беседы. Они никогда не записываются на диск.",
  "settings.securityControl.records.debugSnapshots.off":
    "Если параметр выключен, ничего не хранится, а сохранённые к этому моменту снимки удаляются.",
  "settings.securityControl.records.confirm.title": "Выключить эту запись?",
  "settings.securityControl.records.confirm.description":
    "После выключения переключателя ничего больше не записывается. Записанное ранее можно сохранить или удалить.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "После выключения переключателя ничего больше не записывается. Записанное ранее сохраняется, его можно удалить в настольном приложении.",
  "settings.securityControl.records.confirm.cancel": "Отмена",
  "settings.securityControl.records.confirm.keep": "Выключить и сохранить",
  "settings.securityControl.records.confirm.turnOff": "Выключить",
  "settings.securityControl.records.confirm.delete": "Выключить и удалить",
  "settings.securityControl.records.deleted": "Записанные данные удалены.",
  "settings.securityControl.records.deleteFailed":
    "Переключатель выключен, но записанные данные удалить не удалось.",
  "settings.securityControl.records.usageOff.title": "Записи об использовании выключены",
  "settings.securityControl.records.usageOff.description":
    "Эта страница показывает использование только за время, пока включены записи об использовании. После включения использование записывается начиная с этого момента.",
  "settings.securityControl.records.debugOff":
    "Отладочные снимки сеанса выключены. Чтобы видеть здесь сведения о запросах, включите их в разделе «Настройки > Безопасность и управление».",
};
