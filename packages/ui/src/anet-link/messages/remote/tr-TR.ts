/** Turkish copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesTrTR: Record<string, string> = {
  "anetLink.section.computers": "Bilgisayarlar",

  "anetLink.computers.title": "Diğer bilgisayarlar",
  "anetLink.computers.description":
    "Bu bilgisayarın ANet Inbox'ına katıldığı bilgisayarlar. Ajanlarının görevleri Görevler bölümünde, istekleri Bekleyen onaylar bölümünde görünür; her bilgisayarın ANet Inbox'ı kendi isteklerine karar verir.",
  "anetLink.computers.loading": "Diğer bilgisayarlar yükleniyor",
  "anetLink.computers.offline": "ANet Inbox kullanılamıyor. Diğer bilgisayarlar okunamıyor.",
  "anetLink.computers.unsupported":
    "Diğer bilgisayarlar için ANet Inbox 0.3.0 veya sonrası gerekir. Yüklü sürüm bu özelliği sunmuyor.",
  "anetLink.computers.empty": "Bu bilgisayar başka bir bilgisayara katılmadı.",
  "anetLink.computers.readOnly":
    "Bilgisayarlar bilgisayarın kendisinde eklenir, denetlenir ve kaldırılır. Liste bilgi amacıyla gösterilir.",
  "anetLink.computers.add": "Bilgisayar ekle",
  "anetLink.computers.kind.own": "Bilgisayarım",
  "anetLink.computers.kind.peer": "Başka bir kişinin bilgisayarı",
  "anetLink.computers.openTasks": "Açık görevler: {count}",
  "anetLink.computers.waiting": "Karar bekleyenler: {count}",
  "anetLink.computers.joinedAt": "Katılma: {time}",
  "anetLink.computers.ownAid": "Bu bilgisayarın AID'si",
  "anetLink.computers.copyAid": "AID'yi kopyala",
  "anetLink.computers.aidCopied": "AID kopyalandı",
  "anetLink.computers.copyCommands": "Komutları kopyala",
  "anetLink.computers.commandsCopied": "Komutlar kopyalandı",
  "anetLink.computers.check": "Denetle",
  "anetLink.computers.checkHint":
    "Bilgisayara bağlanır ve bu bilgisayarı ona sözleşme 1.1 bilgisayarı olarak bildirir.",
  "anetLink.computers.checking": "Bilgisayara bağlanılıyor. Bu işlem 20 saniye kadar sürebilir.",
  "anetLink.computers.checked": "Erişilebilir: ANet Inbox {version}, sözleşme {contract}.",
  "anetLink.computers.registered": "Bu bilgisayar orada sözleşme {contract} ile kayıtlı.",
  "anetLink.computers.unknownValue": "belirtilmemiş",
  "anetLink.computers.refresh": "Görevleri yenile",
  "anetLink.computers.refreshing":
    "Bilgisayarın görevleri okunuyor. Bu işlem 20 saniye kadar sürebilir.",
  "anetLink.computers.refreshed": "Okunan görevler: {count}.",
  "anetLink.computers.remove": "Kaldır",
  "anetLink.computers.removeConfirm.title": "{name} kaldırılsın mı?",
  "anetLink.computers.removeConfirm.description":
    "Bu bilgisayar {name} cihaz grubundan ayrılır. {name} görevlerinin ve konuşmalarının buradaki kopyası silinir, henüz teslim edilmemiş yanıtlar ve iletiler geri çekilir. {name}, orada da kaldırılana kadar bu bilgisayarı grubunda tutar.",
  "anetLink.computers.removeConfirm.keep": "Tut",
  "anetLink.computers.removeConfirm.action": "Bilgisayarı kaldır",
  "anetLink.computers.removed": "{name} kaldırıldı.",
  "anetLink.computers.actionFailed": "İşlem tamamlanamadı. Yeniden deneyin.",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox eşleştirme metnini kabul etmedi. Metin hatalı biçimde ya da bu bilgisayara ait.",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox AID'yi kabul etmedi. AID hatalı biçimde ya da bu bilgisayara ait.",
  "anetLink.computers.refusal.no_window":
    "Eşleştirme penceresi kapandı. Diğer bilgisayarda anet-inbox pair komutunu yeniden çalıştırın.",
  "anetLink.computers.refusal.node_unavailable": "Bu bilgisayardaki anet düğümü çalışmıyor.",
  "anetLink.computers.refusal.node_refused":
    "Bu bilgisayardaki anet düğümü diğer bilgisayarı kabul etmedi.",
  "anetLink.computers.refusal.timeout":
    "Diğer bilgisayar 20 saniye içinde yanıt vermedi. anet düğümünün ve ANet Inbox'ının çalıştığını denetleyin.",
  "anetLink.computers.refusal.unreachable":
    "Diğer bilgisayara ulaşılamıyor. anet düğümünün ve ANet Inbox'ının çalıştığını denetleyin.",
  "anetLink.computers.refusal.refused":
    "Diğer bilgisayar reddetti. Eşleştirme metni yalnızca eşleştirme penceresi açıkken kabul edilir.",
  "anetLink.computers.refusal.unknown_request": "Bu bilgisayar artık o bilgisayara ait değil.",
  "anetLink.computers.refusal.unsupported": "Yüklü ANet Inbox bu özelliği sunmuyor.",
  "anetLink.computers.refusal.remote_read_only": "Bu, bilgisayarın kendisinde değiştirilebilir.",
  "anetLink.computers.refusal.other": "ANet Inbox isteği reddetti ({reason}).",

  "anetLink.computers.addDialog.description":
    "Bu bilgisayar başka bir bilgisayarın ANet Inbox'ına katılır ve ardından onun ajanlarının görevlerini ve isteklerini gösterir.",
  "anetLink.computers.addDialog.own": "Bilgisayarım",
  "anetLink.computers.addDialog.peer": "Başka bir kişinin bilgisayarı",
  "anetLink.computers.addDialog.install.title": "1. Diğer bilgisayara ANet Inbox kurun",
  "anetLink.computers.addDialog.install.text":
    "ANet One bulunmayan bir Linux bilgisayarda bu komutlar kurulum betiğini ve sürümün sağlama toplamı dosyasını indirir, betiği sağlama toplamlarıyla denetler, okunmak üzere gösterir ve çalıştırır. Yalnızca denetim OK bildirdiğinde devam edin. Betik indirdiği programı aynı şekilde doğrular ve bir şey kurmadan önce onay ister. Bilgisayarda başlatılmış ve çalışan, 0.3.9 veya sonraki sürümde bir anet düğümü gerekir.",
  "anetLink.computers.addDialog.install.setup":
    "Ardından ANet Inbox'ı düğümde bildirin ve oturum açılışında başlatın:",
  "anetLink.computers.addDialog.install.withANetOne":
    "ANet One bulunan bir bilgisayarda ANet Inbox, ANet sayfasının Bileşenler bölümünden kurulur.",
  "anetLink.computers.addDialog.pair.title": "2. Eşleştirme metnini diğer bilgisayarda gösterin",
  "anetLink.computers.addDialog.pair.text":
    "Komut üç dakikalık bir eşleştirme penceresi açar ve eşleştirme metnini yazdırır. --minutes 10 ile pencere on dakika açık kalır.",
  "anetLink.computers.addDialog.paste.title": "3. Eşleştirme metnini yapıştırın",
  "anetLink.computers.addDialog.paste.label": "Eşleştirme metni",
  "anetLink.computers.addDialog.problem.format": "Bu bir ANet Inbox eşleştirme metni değil.",
  "anetLink.computers.addDialog.problem.expired":
    "Eşleştirme penceresi kapandı. Diğer bilgisayarda anet-inbox pair komutunu yeniden çalıştırın.",
  "anetLink.computers.addDialog.problem.own": "Bu, bu bilgisayarın eşleştirme metni.",
  "anetLink.computers.addDialog.confirm.title": "Katılınacak bilgisayar",
  "anetLink.computers.addDialog.confirm.name": "Ad",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "Ad belirtilmemiş",
  "anetLink.computers.addDialog.confirm.remaining": "Eşleştirme penceresi kapanışı: {time}.",
  "anetLink.computers.addDialog.confirm.compare":
    "Katılmadan önce adı ve AID'yi diğer bilgisayarda gösterilenlerle karşılaştırın.",
  "anetLink.computers.addDialog.confirm.already":
    "Bu bilgisayar zaten {name} grubuna ait. Yeniden katılmak üyeliği yeniler.",
  "anetLink.computers.addDialog.join": "Katıl",
  "anetLink.computers.addDialog.joining": "Katılınıyor",
  "anetLink.computers.joined": "Bu bilgisayar {name} grubuna katıldı.",
  "anetLink.computers.addDialog.peer.text":
    "Başka bir kişi, bir ortak çalışan yetkisiyle bu bilgisayarın kendi bilgisayarındaki seçili konuların ajanlarıyla çalışmasına izin verebilir. Bu bilgisayarın AID'sini o kişiye iletin. Yetki verildikten sonra onun bilgisayarının AID'sini ve bir ad girin.",
  "anetLink.computers.addDialog.peer.aid": "Diğer bilgisayarın AID'si",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID 59 karakterdir ve bafy ile başlar.",
  "anetLink.computers.addDialog.peer.aidOwn": "Bu, bu bilgisayarın AID'si.",
  "anetLink.computers.addDialog.peer.aidAlready":
    "Bu bilgisayar {name} kaydını bu AID ile zaten listeliyor.",
  "anetLink.computers.addDialog.peer.name": "Ad",
  "anetLink.computers.addDialog.peer.nameInvalid": "Ad 1 ile 32 bayt arasındadır.",
  "anetLink.computers.addDialog.peer.limits":
    "Başka bir kişinin bilgisayarından gelen isteklere burada yalnızca düşük riskli olduklarında ve yalnızca bir kez izin verilebilir. Bu bilgisayarın neyi görebileceğine ve yapabileceğine o kişinin ANet Inbox'ı karar verir.",
  "anetLink.computers.addDialog.peer.add": "Bilgisayarı ekle",
  "anetLink.computers.addDialog.peer.added": "{name} eklendi.",

  "anetLink.approvals.peerLowRiskOnly":
    "Bu istek başka bir kişinin bilgisayarından geliyor. Yalnızca düşük riskli istekleri ve yalnızca bir kez izin verilebilir.",
  "anetLink.remoteTasks.filter.label": "Bilgisayar",
  "anetLink.remoteTasks.filter.all": "Tüm bilgisayarlar",
  "anetLink.remoteTasks.filter.this": "Bu bilgisayar",
  "anetLink.remoteTasks.unsupported":
    "Diğer bilgisayarların görevleri için ANet Inbox 0.3.0 veya üzeri gerekir. Yüklü sürüm bunları sunmuyor.",
  "anetLink.remoteTasks.newTask": "Yeni görev",
  "anetLink.remoteTasks.newTask.title": "Başka bir bilgisayarda yeni görev",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox görevi seçilen bilgisayara iletir; o iş parçacığının ajanları görevi üstlenir. O bilgisayar bildirdiğinde görev bu listede görünür.",
  "anetLink.remoteTasks.newTask.computer": "Bilgisayar",
  "anetLink.remoteTasks.newTask.peerNote":
    "Başka bir kişinin bilgisayarı yeni görevleri yalnızca sahibinin bu bilgisayarın görev göndermesine izin verdiği iş parçacıklarında kabul eder.",
  "anetLink.remoteTasks.newTask.thread": "İş parçacığı",
  "anetLink.remoteTasks.newTask.threadHint":
    "O bilgisayarın varsayılan iş parçacığını kullanmak için boş bırakın.",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "Bir iş parçacığı adı 1 ile 32 karakterdir: harfler, rakamlar ve . _ : -",
  "anetLink.remoteTasks.newTask.text": "Görev",
  "anetLink.remoteTasks.newTask.submit": "Görevi gönder",
  "anetLink.remoteTasks.newTask.sending": "Gönderiliyor",
  "anetLink.remoteTasks.newTask.sent": "Görev {computer} için kuyruğa alındı.",
  "anetLink.remoteTasks.detail.reading":
    "Görev {computer} üzerinden okunuyor. Bu işlem 20 saniye kadar sürebilir.",
  "anetLink.remoteTasks.detail.readAgain": "{computer} üzerinden yeniden oku",
  "anetLink.remoteTasks.detail.copyShown": "Gösterilen kopya en son alınandır.",
  "anetLink.remoteTasks.detail.noCopy": "Bu bilgisayarda görevin bir kopyası yok.",
  "anetLink.remoteTasks.detail.missing":
    "Bu bilgisayarda görevin bir kopyası yok ve diğer bilgisayar da görevi listelemiyor.",
  "anetLink.remoteTasks.ask.answering": "Yanıt gönderildi. {computer} onayının gelmesi bekleniyor.",
  "anetLink.remoteTasks.ask.answered": "{computer} yanıtı kabul etti.",
  "anetLink.remoteTasks.ask.expired": "İsteğin süresi doldu.",
  "anetLink.remoteTasks.ask.refused": "{computer} artık bu bilgisayardan yanıt kabul etmiyor.",
  "anetLink.remoteTasks.ask.closed": "Başka bir yerde karara bağlandı veya geri çekildi.",
  "anetLink.remoteTasks.ask.closedBy": "{device} üzerinde karara bağlandı.",
  "anetLink.remoteTasks.ownerElsewhere": "Sahibin başka bir cihazından gönderildi",
  "anetLink.remoteTasks.sent.sent": "{computer} için kuyrukta",
  "anetLink.remoteTasks.sent.delivered": "{computer} bilgisayarına iletildi",
  "anetLink.remoteTasks.sent.refused": "{computer} tarafından reddedildi",
  "anetLink.remoteTasks.sent.failed": "{computer} bilgisayarına iletilemedi",
  "anetLink.remoteTasks.sent.cancel": "İptal istendi",
  "anetLink.remoteTasks.message.queued": "İleti {computer} için kuyruğa alındı.",
  "anetLink.remoteTasks.cancel.queued": "İptal isteği {computer} için kuyruğa alındı.",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox, {computer} bilgisayarından görevi iptal etmesini ister. O bilgisayar isteği kabul ettiğinde oradaki ajan durur.",
  "anetLink.remoteTasks.refusal.unknown_request":
    "ANet Inbox bu görevi veya bilgisayarı tanımıyor.",
  "anetLink.remoteTasks.refusal.not_owner":
    "Diğer bilgisayar bu işlemi bu bilgisayardan kabul etmiyor.",
  "anetLink.remoteTasks.refusal.task_ended":
    "Görev sona erdi ve diğer bilgisayar takip görevleri başlatmıyor.",
  "anetLink.remoteTasks.refusal.timeout": "Diğer bilgisayar 20 saniye içinde yanıt vermedi.",
  "anetLink.remoteTasks.refusal.unreachable": "Diğer bilgisayara ulaşılamıyor.",
  "anetLink.remoteTasks.refusal.refused": "Diğer bilgisayar isteği reddetti.",
  "anetLink.remoteTasks.refusal.node_unavailable": "Bu bilgisayarın anet düğümü çalışmıyor.",
  "anetLink.remoteTasks.refusal.bad_text": "Metin boş.",
  "anetLink.remoteTasks.refusal.unsupported": "Yüklü ANet Inbox bu özelliği sunmuyor.",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox isteği reddetti ({reason}).",

  "anetLink.section.collaborators": "Ortak çalışanlar",
  "anetLink.collaborators.title": "Ortak çalışanlar",
  "anetLink.collaborators.description":
    "Ortak çalışan izni, başka bir kişinin bilgisayarının bu bilgisayardaki belirli iş parçacıklarının ajanlarıyla çalışmasını sağlar: görevlerini görme, düşük riskli isteklerini bir kez yanıtlama, görevlerine ileti gönderme veya onlara yeni görevler verme. Bir izin en fazla 30 gün sonra sona erer ve istendiğinde iptal edilebilir.",
  "anetLink.collaborators.unsupported":
    "Ortak çalışanlar için ANet Inbox 0.3.0 veya üzeri gerekir. Yüklü sürüm bunları sunmuyor.",
  "anetLink.collaborators.offline": "ANet Inbox kullanılamıyor. Ortak çalışanlar okunamıyor.",
  "anetLink.collaborators.loading": "Ortak çalışanlar yükleniyor",
  "anetLink.collaborators.readOnly":
    "İzinler bilgisayarın kendisinde oluşturulur ve iptal edilir. Liste bilgi amacıyla gösterilir.",
  "anetLink.collaborators.theirSide.title": "Ortak çalışanın bilgisayarında",
  "anetLink.collaborators.theirSide.text":
    "Ortak çalışan bu bilgisayarı başka bir kişinin bilgisayarı olarak ekler: ANet One'da ANet > Bilgisayarlar > Bilgisayar ekle bölümünde bu bilgisayarın AID'si ile veya yalnızca ANet Inbox varsa bu komutu çalıştırarak.",
  "anetLink.collaborators.add": "Ortak çalışan ekle",
  "anetLink.collaborators.showAll": "Tümünü göster",
  "anetLink.collaborators.empty": "Geçerli bir ortak çalışan izni yok.",
  "anetLink.collaborators.emptyAll": "Bu bilgisayar hiç ortak çalışan izni oluşturmadı.",
  "anetLink.collaborators.threads": "İş parçacıkları",
  "anetLink.collaborators.mayList": "İzin verilenler: {may}",
  "anetLink.collaborators.may.view": "Görevleri görme",
  "anetLink.collaborators.may.answer": "İstekleri yanıtlama",
  "anetLink.collaborators.may.message": "İleti gönderme",
  "anetLink.collaborators.may.submit": "Yeni görev verme",
  "anetLink.collaborators.may.other": "Diğer",
  "anetLink.collaborators.mayHint.view":
    "Bu iş parçacıklarının görevleri, bekleyen istekleri ve iletileri.",
  "anetLink.collaborators.mayHint.answer": "Yalnızca düşük riskli istekler, her biri bir kez.",
  "anetLink.collaborators.mayHint.message":
    "Görevlerine iletiler; ajan bunları ortak çalışanın sözleri olarak işaretlenmiş şekilde alır.",
  "anetLink.collaborators.mayHint.submit":
    "Bu iş parçacıklarında yeni görevler; ortak çalışan bunları iptal de edebilir.",
  "anetLink.collaborators.state.active": "{time} tarihine kadar geçerli",
  "anetLink.collaborators.state.expired": "{time} tarihinde süresi doldu",
  "anetLink.collaborators.state.revoked": "{time} tarihinde iptal edildi",
  "anetLink.collaborators.revoke": "İptal et",
  "anetLink.collaborators.revokeConfirm.title": "{name} için izin iptal edilsin mi?",
  "anetLink.collaborators.revokeConfirm.description":
    "{name} artık bu iş parçacıklarını göremez ve bunlarda işlem yapamaz. {name} için bekleyen teslimatlar geri çekilir ve başka bir izin gerektirmiyorsa {name} bilgisayarı anet düğümünün izin listesinden çıkarılır.",
  "anetLink.collaborators.revokeConfirm.keep": "Koru",
  "anetLink.collaborators.revokeConfirm.action": "İzni iptal et",
  "anetLink.collaborators.revoked": "{name} için izin iptal edildi.",
  "anetLink.collaborators.created": "{name} için izin geçerli.",
  "anetLink.collaborators.actionFailed": "İşlem tamamlanamadı. Yeniden deneyin.",
  "anetLink.collaborators.form.title": "Ortak çalışan ekle",
  "anetLink.collaborators.form.description":
    "İzin yalnızca belirtilen iş parçacıkları için geçerlidir. İzin geçerli olduğu sürece ortak çalışanın bilgisayarı bu bilgisayarın anet düğümünün izin listesinde yer alır.",
  "anetLink.collaborators.form.aid": "Ortak çalışanın bilgisayarının AID'si",
  "anetLink.collaborators.form.label": "Ortak çalışanın adı",
  "anetLink.collaborators.form.threads": "İş parçacıkları",
  "anetLink.collaborators.form.threadsHint":
    "Virgül veya boşlukla ayrılmış 1 ile 16 iş parçacığı adı, örneğin claude:anet-card. Her ad 1 ile 32 karakterdir: harfler, rakamlar ve . _ : -",
  "anetLink.collaborators.form.may": "İzinler",
  "anetLink.collaborators.form.days": "Süre",
  "anetLink.collaborators.form.duration.1": "1 gün",
  "anetLink.collaborators.form.duration.7": "7 gün",
  "anetLink.collaborators.form.duration.14": "14 gün",
  "anetLink.collaborators.form.duration.30": "30 gün",
  "anetLink.collaborators.form.limits":
    "Bir ortak çalışan yalnızca düşük riskli isteklere ve yalnızca bir kez izin verebilir. Daha yüksek riskli istekler sahibin kararına kalır.",
  "anetLink.collaborators.form.create": "İzni oluştur",
  "anetLink.collaborators.form.creating": "Oluşturuluyor",
  "anetLink.collaborators.problem.aid": "Bir AID 59 karakterdir ve bafy ile başlar.",
  "anetLink.collaborators.problem.aid_own": "Bu, bu bilgisayarın AID'sidir.",
  "anetLink.collaborators.problem.aid_device":
    "Bu AID, sahibin cihaz grubundaki bir cihaza aittir ve izin gerektirmez.",
  "anetLink.collaborators.problem.label": "Ad zorunludur.",
  "anetLink.collaborators.problem.thread":
    "{thread} bir iş parçacığı adı değil. Bir iş parçacığı adı 1 ile 32 karakterdir: harfler, rakamlar ve . _ : -",
  "anetLink.collaborators.problem.threads": "Bir izin 1 ile 16 iş parçacığı belirtir.",
  "anetLink.collaborators.problem.may": "En az bir izin gereklidir.",
  "anetLink.collaborators.problem.duration": "Bir izin 1 ile 30 gün sürer.",
  "anetLink.collaborators.refusal.bad_grant": "ANet Inbox izni kabul etmedi.",
  "anetLink.collaborators.refusal.node_unavailable": "Bu bilgisayarın anet düğümü çalışmıyor.",
  "anetLink.collaborators.refusal.node_refused":
    "Bu bilgisayarın anet düğümü ortak çalışanın bilgisayarını kabul etmedi.",
  "anetLink.collaborators.refusal.unknown_request": "İzin artık geçerli değil.",
  "anetLink.collaborators.refusal.unsupported": "Yüklü ANet Inbox ortak çalışanları sunmuyor.",
  "anetLink.collaborators.refusal.remote_read_only":
    "İzinler bilgisayarın kendisinde oluşturulur ve iptal edilir.",
  "anetLink.collaborators.refusal.other": "ANet Inbox isteği reddetti ({reason}).",
};
