/** Turkish copy of the ANet page's sessions (keys as in en-US.ts). */
export const anetLinkSessionsMessagesTrTR: Record<string, string> = {
  "anetLink.answer.form.sessionScope": "Bu oturumda izin ver",
  "anetLink.answer.form.sessionScopeHint":
    "ANet Inbox bundan sonra oturumun geri kalanında bu araca yeniden sormadan izin verir; kabuk komutlarında yalnızca aynı komuta.",
  "anetLink.sessions.status.working": "Çalışıyor",
  "anetLink.sessions.status.waiting": "Sizi bekliyor",
  "anetLink.sessions.status.idle": "Boşta",
  "anetLink.sessions.status.ended": "Sona erdi",
  "anetLink.sessions.status.unreachable": "{computer} {time} itibarıyla erişilemiyor",
  "anetLink.sessions.status.unreachableNever": "{computer} erişilemiyor",
  "anetLink.sessions.thisComputer": "Bu bilgisayar",
  "anetLink.sessions.currentTool": "Çalışan araç",
  "anetLink.sessions.lastReply": "Son yanıt",
  "anetLink.sessions.loading": "Oturum yükleniyor",
  "anetLink.sessions.missing": "Bu oturum artık ANet Inbox'ta bulunmuyor.",
  "anetLink.sessions.offline": "ANet Inbox kullanılamıyor. Oturum okunamıyor.",
  "anetLink.sessions.unreachable": "{computer} şu anda erişilemiyor. Oturum okunamıyor.",
  "anetLink.sessions.unsupported":
    "{computer} üzerindeki ANet Inbox oturum ayrıntılarını sağlamıyor.",
  "anetLink.sessions.asOf": "{time} itibarıyla",
  "anetLink.sessions.turnCount": "Tur sayısı: {count}",
  "anetLink.sessions.turn": "Tur {n}",
  "anetLink.sessions.turn.system": "Aracı ortamı tarafından başlatıldı",
  "anetLink.sessions.turn.prompt": "İstem",
  "anetLink.sessions.turn.details": "Ayrıntılar",
  "anetLink.sessions.turns.empty": "Bu oturumda kayıtlı tur yok.",
  "anetLink.sessions.turns.older": "Önceki turları göster",
  "anetLink.sessions.ask.forSession": "bu oturum için",
  "anetLink.sessions.transcript.loading": "Konuşma yükleniyor",
  "anetLink.sessions.transcript.empty": "Konuşmada henüz kayıt yok.",
  "anetLink.sessions.transcript.older": "Önceki kayıtları göster",
  "anetLink.sessions.transcript.off":
    "{computer} üzerindeki ANet Inbox'ta özet döküm kapalı. Açmak için o bilgisayarda {command} komutunu çalıştırın.",
  "anetLink.sessions.transcript.offHint":
    "Özet döküm, bir oturumun istemlerini, yanıtlarını ve araç çağrılarını gösterir. ANet Inbox bunu istek üzerine aracının kendi döküm dosyasından okur, gizli bilgileri maskeler ve kopya saklamaz.",
  "anetLink.sessions.transcript.gone":
    "Bu oturumun döküm dosyası artık {computer} üzerinde bulunmuyor.",
  "anetLink.sessions.transcript.missing":
    "Bu oturum artık {computer} üzerindeki ANet Inbox'ta bulunmuyor.",
  "anetLink.sessions.transcript.unsupported": "{computer} üzerindeki ANet Inbox döküm sağlamıyor.",
  "anetLink.sessions.transcript.cut": "Kısaltıldı",
  "anetLink.sessions.transcript.subagent": "Alt aracı çalışması ({count} kayıt)",
  "anetLink.sessions.transcript.tool.running": "Çalışıyor",
  "anetLink.sessions.transcript.tool.done": "Tamamlandı",
  "anetLink.sessions.transcript.tool.error": "Başarısız",
  "anetLink.sessions.transcript.tool.denied": "Reddedildi",
  "anetLink.sessions.transcript.entry.loading": "Ayrıntılar yükleniyor",
  "anetLink.sessions.transcript.entry.failed": "Ayrıntılar okunamadı.",
  "anetLink.sessions.transcript.entry.input": "Girdi",
  "anetLink.sessions.transcript.entry.inputCut": "Girdi kısaltıldı.",
  "anetLink.sessions.transcript.entry.diff": "Değişiklikler",
  "anetLink.sessions.transcript.entry.output": "Çıktı",
  "anetLink.sessions.transcript.entry.outputHidden": "Çıktı paylaşılmıyor",
  "anetLink.sessions.transcript.entry.outputHiddenHint":
    "ANet Inbox araç çıktısını yalnızca transcripts_tool_output anahtarı açık olduğunda paylaşır.",
  "anetLink.sessions.message.label": "Oturuma ileti",
  "anetLink.sessions.message.placeholderIdle": "Oturuma bir ileti yazın",
  "anetLink.sessions.message.placeholderResume": "Sonraki istemi yazın",
  "anetLink.sessions.message.idleNote": "Oturum şu anda bir tur çalıştırmıyor.",
  "anetLink.sessions.message.idleHint":
    "ANet Inbox iletiyi, oturum {computer} üzerinde sonraki turunu çalıştırdığında iletir. Oturumu bu bilgisayardan sürdürmek için {computer} üzerindeki ANet Inbox'ta resume anahtarının açık olması gerekir.",
  "anetLink.sessions.resume.action": "{computer} üzerinde sürdür",
  "anetLink.sessions.resume.note": "Bu istem oturumun sonraki turunu başlatır.",
  "anetLink.sessions.resume.hint":
    "{computer} üzerindeki ANet Inbox oturumu bu istemle arka planda sürdürür. Bu çalıştırmanın istekleri sahibin cihazlarına yönlendirilir.",
  "anetLink.sessions.resume.resumed": "Oturum {computer} üzerinde sürüyor.",
  "anetLink.sessions.resume.input": "Metin çalışan tura iletildi.",
  "anetLink.sessions.resume.sent":
    "İstem {computer} için kuyruğa alındı. ANet Inbox kabul ettiğinde oturum orada sürer.",
  "anetLink.sessions.resume.off":
    "{computer} üzerindeki ANet Inbox oturumları istek üzerine sürdürmüyor. Yönlendirme ilkesindeki resume anahtarı bunu etkinleştirir.",
  "anetLink.sessions.resume.busy":
    "Oturum {computer} üzerindeki bir terminalde kullanılıyor. Lütfen orada sürdürün.",
  "anetLink.sessions.resume.unknown":
    "Bu oturum artık {computer} üzerindeki ANet Inbox'ta bulunmuyor.",
  "anetLink.sessions.resume.refused": "ANet Inbox istemi kabul etmedi ({reason}).",
  "anetLink.tasks.nav": "Görevler",
  "anetLink.tasksPage.description":
    "ANet Inbox'ın bildirdiği, bu bilgisayardaki ve sahibinin diğer bilgisayarlarındaki aracıların oturumları, görevleri ve istekleri. Bir öğe seçildiğinde konuşması gösterilir ve bekleyen istekleri orada yanıtlanabilir.",
  "anetLink.tasksPage.linkDescription":
    "Her aracının oturumları, görevleri ve istekleri gezinmedeki Görevler bölümünde, seçilen oturumun konuşmasıyla birlikte listelenir.",
  "anetLink.tasksPage.open": "Görevleri aç",
  "anetLink.tasksPage.waitingBadge": "Bekleyen istekler: {count}",
  "anetLink.tasksPage.offline":
    "ANet Inbox kullanılamıyor. Depolanan konuşma kayıtları gösteriliyor.",
  "anetLink.tasksPage.listLabel": "Oturumlar ve görevler",
  "anetLink.tasksPage.group.waiting": "Sizi bekliyor",
  "anetLink.tasksPage.group.working": "Çalışıyor",
  "anetLink.tasksPage.group.recent": "Yakın tarihli",
  "anetLink.tasksPage.back": "Tüm görevler",
  "anetLink.tasksPage.backToSession": "Oturuma dön",
  "anetLink.tasksPage.noSelection": "Seçili oturum, görev veya istek yok.",
  "anetLink.tasksPage.askClosed": "Bu istek yanıtlanmış veya artık beklemede değil.",
  "anetLink.logStore.title": "Konuşma kaydı depolama",
  "anetLink.logStore.hint":
    "ANet One, bu bilgisayarın ve sahibinin diğer bilgisayarlarının konuşma kayıtlarının yerel bir kopyasını tutar: oturumlar, turlar, özet dökümler ve daha önce görüntülenen araç ayrıntıları. Böylece oturumlar hemen açılır ve bir bilgisayara ulaşılamadığında da okunabilir kalır. Kopya arka planda eşitlenir, ANet One veri dizininde tutulur ve bu bilgisayardan hiçbir zaman çıkmaz. Her ANet Inbox'ın döküm anahtarı geçerliliğini korur: döküm paylaşmayan bir bilgisayarın kayıtları depolanmaz ve saklanmaz. Sınıra ulaşıldığında en uzun süredir güncellenmeyen oturumlar önce kaldırılır. Kapalı seçeneği depolamayı ve eşitlemeyi durdurur ve depolanan kayıtları siler.",
  "anetLink.logStore.file": "Dosya: {path}",
  "anetLink.logStore.limit": "Depolama sınırı",
  "anetLink.logStore.limitOff": "Kapalı",
  "anetLink.logStore.off": "Depolama ve arka plan eşitlemesi kapalı.",
  "anetLink.logStore.unavailable": "Konuşma kaydı deposu bu bağlantıda kullanılamıyor.",
  "anetLink.logStore.failed": "Konuşma kaydı deposu açılamadı.",
  "anetLink.logStore.usage": "Depolanan: {used} / {limit} · Oturumlar: {sessions}",
  "anetLink.logStore.clear": "Depolanan kayıtları temizle",
  "anetLink.logStore.clearTitle": "Depolanan konuşma kayıtlarını temizle",
  "anetLink.logStore.clearDescription":
    "Bu bilgisayarda depolanan tüm konuşma kayıtları silinir. Depolama açık kaldığı sürece kayıtlar ANet Inbox'tan yeniden eşitlenir.",
  "anetLink.logStore.clearConfirm": "Temizle",
  "anetLink.logStore.cancel": "İptal",
  "anetLink.logStore.cleared": "Depolanan konuşma kayıtları temizlendi.",
  "anetLink.logStore.clearRefused":
    "Depolanan kayıtlar yalnızca onları tutan bilgisayarda temizlenebilir.",
  "anetLink.logStore.clearFailed": "Depolanan kayıtlar temizlenemedi.",
  "anetLink.logStore.readOnly":
    "Depolama sınırı yalnızca kayıtları tutan bilgisayarda değiştirilebilir ve depolanan kayıtlar yalnızca orada temizlenebilir.",
  "anetLink.approvals.invisibleCharacters":
    "Komut, görünmeyen veya metin yönünü değiştiren karakterler içeriyor; bunlar çerçeveli kodlar olarak gösteriliyor. Yanıtlamadan önce komutu kontrol edin.",
};
