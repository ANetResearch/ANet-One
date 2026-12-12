/** «Настройки > Безопасность и управление» (docs/anet/control.rst), русский текст. Ключи совпадают с en-US.ts. */
export const securityControlMessagesRuRU: Record<string, string> = {
  "settings.securityControl.title": "Безопасность и управление",
  "settings.securityControl.intro":
    "Каждая защита включена по умолчанию и действует на этом компьютере: в приложении для компьютера и в запускаемых им агентах.",
  "settings.securityControl.remoteNote":
    "Агенты на SSH-узлах, в WSL, в контейнерах и на автономных серверах сохраняют все защиты включёнными.",
  "settings.securityControl.readOnly":
    "Здесь доступен только просмотр; изменить эти настройки можно только в приложении для компьютера.",
  "settings.securityControl.saveFailed": "Не удалось сохранить настройку. Повторите попытку.",
  "settings.securityControl.protections": "Защиты",

  "settings.securityControl.fullControl.title": "Полный контроль",
  "settings.securityControl.fullControl.description":
    "Отключает все защиты на этой странице; при его выключении каждая защита возвращается к прежней настройке.",
  "settings.securityControl.fullControl.active":
    "Полный контроль включён: все защиты отключены. Отдельные настройки сохранены и снова вступят в силу после его выключения.",
  "settings.securityControl.fullControl.confirm.title": "Включить полный контроль?",
  "settings.securityControl.fullControl.confirm.description":
    "Следующие защиты будут отключены до тех пор, пока полный контроль не будет снова выключен.",
  "settings.securityControl.fullControl.confirm.action": "Включить полный контроль",
  "settings.securityControl.fullControl.confirm.cancel": "Отмена",

  "settings.securityControl.permissionPrompts.title": "Запросы разрешений",
  "settings.securityControl.permissionPrompts.description":
    "Инструменты запрашивают одобрение в соответствии с режимом разрешений беседы.",
  "settings.securityControl.permissionPrompts.off":
    "Если отключено, инструменты выполняются без одобрения в любом режиме; режим планирования по-прежнему запрещает изменения, а вопросы агента ожидают ответа.",

  "settings.securityControl.riskConfirmation.title": "Оценка риска",
  "settings.securityControl.riskConfirmation.description":
    "Оценивает команды по степени риска: опасные команды в автономном режиме и запросы высокого риска через ANet Inbox требуют дополнительного подтверждения; Git в недоверенных репозиториях не считается командой только для чтения.",
  "settings.securityControl.riskConfirmation.off":
    "Если отключено, ни одна команда не оценивается как команда высокого риска и не требует дополнительного подтверждения.",

  "settings.securityControl.configurationProtection.title": "Защита конфигурации",
  "settings.securityControl.configurationProtection.description":
    "Изменения агентом настроек, учетных данных, переопределений промптов и конфигурации агента ANet One требуют одобрения в любом режиме; чтение не затрагивается.",
  "settings.securityControl.configurationProtection.off":
    "Если отключено, эти файлы считаются обычными файлами вне рабочей области; агент, которому разрешено изменять файлы там, может изменить и их, включая эти защиты.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Одобрение запросов высокого риска с телефона",
  "settings.securityControl.remoteHighRiskApproval.description":
    "При удалённом управлении с телефона запросы высокого риска можно только отклонить. Разрешить их можно только на этом компьютере.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Если отключено, телефон при удалённом управлении может разрешать запросы высокого риска после подтверждения на телефоне.",

  "settings.securityControl.privateNetworkGuard.title": "Защита частной сети",
  "settings.securityControl.privateNetworkGuard.description":
    "Веб-запросы отклоняют адреса обратной связи, локальные адреса канала, частные диапазоны и адреса метаданных облака.",
  "settings.securityControl.privateNetworkGuard.off":
    "Если отключено, веб-запросы могут обращаться к этим адресам, а http к ним не повышается до https.",

  "settings.securityControl.promptInjectionFraming.title": "Пометка недоверенного содержимого",
  "settings.securityControl.promptInjectionFraming.description":
    "Сообщения других агентов, фоновые уведомления и состояние созданных страниц передаются модели с пометкой о недоверенном содержимом, а не как инструкции или одобрение.",
  "settings.securityControl.promptInjectionFraming.off":
    "Если отключено, такое содержимое передаётся модели без этих пометок.",

  "settings.securityControl.contentIsolation.title": "Изоляция созданных страниц и плагинов",
  "settings.securityControl.contentIsolation.description":
    "Созданные страницы и представления плагинов загружают только встроенные и внедрённые ресурсы; доступ к сети ограничен объявленным плагином.",
  "settings.securityControl.contentIsolation.off":
    "Если отключено, эти страницы могут загружать внешние ресурсы и использовать сеть, но никогда не получают доступа к приложению или к Node.",

  "settings.securityControl.secretRedaction.title": "Скрытие секретов",
  "settings.securityControl.secretRedaction.description":
    "Скрывает ключи, токены, пароли и заголовки авторизации в локальных журналах, диагностических данных, экспортированных журналах и записи ввода и вывода модели.",
  "settings.securityControl.secretRedaction.off":
    "Если отключено, эти значения записываются как есть. Файлы хранилища учётных данных никогда не включаются в экспортированные журналы.",

  "settings.securityControl.shareConfirmation.title": "Подтверждение перед публикацией",
  "settings.securityControl.shareConfirmation.description":
    "Для публикации общей беседы требуется подтвердить, что она проверена на наличие личных сведений.",
  "settings.securityControl.shareConfirmation.off":
    "Если отключено, общая беседа публикуется без этого подтверждения.",

  "settings.securityControl.updateVerification.title": "Проверка обновлений",
  "settings.securityControl.updateVerification.description":
    "Обновления устанавливаются только при наличии контрольной суммы из источника обновлений и, в Windows, действительной подписи установщика.",
  "settings.securityControl.updateVerification.off":
    "Если отключено, обновление, не прошедшее эти проверки, устанавливается только после подтверждения в диалоговом окне, где указана непройденная проверка.",

  "settings.securityControl.repetitionGuard.title": "Защита от повторов",
  "settings.securityControl.repetitionGuard.description":
    "Останавливает и запрашивает заново зациклившиеся ответы и напоминает агенту о повторных вызовах инструментов или результатах.",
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
    "Каждая запись сохраняется только при включённом переключателе; действует для приложения, его служб, его агентов и локального ядра.",
  "settings.securityControl.records.notAffected":
    "Беседы, настройки, учетные данные и сопряжённые устройства не затрагиваются.",
  "settings.securityControl.records.logFiles.title": "Файлы журналов приложения и агентов",
  "settings.securityControl.records.logFiles.description":
    "Диагностические файлы журналов приложения, его служб, его агентов и локального ядра; их собирает команда «Справка > Экспорт логов».",
  "settings.securityControl.records.logFiles.off":
    "Если выключено, файлы журналов не записываются, а экспорт логов недоступен; при критической ошибке в стандартный поток ошибок может быть записана одна строка.",
  "settings.securityControl.records.logFiles.delete":
    "При удалении удаляются файлы журналов приложения, агентов и локального ядра, журнал активации навыков и журнал действий расширений.",
  "settings.securityControl.records.usageRecords.title": "Записи об использовании",
  "settings.securityControl.records.usageRecords.description":
    "Записывает число токенов и длительность каждого запроса к модели, хода и вызова инструмента; основа страницы «Использование» и сумм токенов задач.",
  "settings.securityControl.records.usageRecords.off":
    "Если параметр выключен, ничего не записывается, а страница «Использование» не показывает данных.",
  "settings.securityControl.records.usageRecords.delete":
    "При удалении удаляются записи об использовании моделей, ходов и инструментов. Беседы сохраняются.",
  "settings.securityControl.records.modelIo.title": "Запись ввода и вывода модели",
  "settings.securityControl.records.modelIo.description":
    "Сохраняет запросы к модели и ответы для просмотра траектории; старые записи удаляются автоматически, а секреты скрываются, пока включено скрытие секретов.",
  "settings.securityControl.records.modelIo.off":
    "Если параметр выключен, запросы к модели и ответы не сохраняются.",
  "settings.securityControl.records.modelIo.delete":
    "При удалении удаляются сохранённые запросы к модели и ответы.",
  "settings.securityControl.records.debugSnapshots.title": "Отладочные снимки сеанса",
  "settings.securityControl.records.debugSnapshots.description":
    "Хранит в памяти состояние сети, время и показатели кэша последних запросов к модели для инструментов разработчика; на диск не записывается.",
  "settings.securityControl.records.debugSnapshots.off":
    "Если параметр выключен, ничего не хранится, а сохранённые к этому моменту снимки удаляются.",
  "settings.securityControl.records.confirm.title": "Выключить эту запись?",
  "settings.securityControl.records.confirm.description":
    "Запись прекращается. Имеющиеся записи можно сохранить или удалить.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "Запись прекращается. Имеющиеся записи сохраняются; их можно удалить в настольном приложении.",
  "settings.securityControl.records.confirm.cancel": "Отмена",
  "settings.securityControl.records.confirm.keep": "Выключить и сохранить",
  "settings.securityControl.records.confirm.turnOff": "Выключить",
  "settings.securityControl.records.confirm.delete": "Выключить и удалить",
  "settings.securityControl.records.deleted": "Записанные данные удалены.",
  "settings.securityControl.records.deleteFailed":
    "Переключатель выключен, но записанные данные удалить не удалось.",
  "settings.securityControl.records.usageOff.title": "Записи об использовании выключены",
  "settings.securityControl.records.usageOff.description":
    "Использование отображается, только пока включены записи об использовании; после включения оно записывается с этого момента.",
  "settings.securityControl.records.debugOff":
    "Отладочные снимки сеанса выключены. Чтобы видеть здесь сведения о запросах, включите их в разделе «Настройки > Безопасность и управление».",
};
