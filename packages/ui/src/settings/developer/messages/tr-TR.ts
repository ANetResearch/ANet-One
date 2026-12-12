/** Geliştirici modu ve Ayarlar > Geliştirici > İstemler (docs/anet/developer-mode.rst). Anahtarlar en-US.ts ile aynıdır. */
export const developerMessagesTrTR: Record<string, string> = {
  "settings.sidebar.group.developer": "Geliştirici",
  "settings.developer.indicator": "Geliştirici modu",

  "settings.developer.mode.heading": "Geliştirici modu",
  "settings.developer.mode.title": "Geliştirici modu",
  "settings.developer.mode.description":
    "Ayarlar > Geliştirici > İstemler sayfasını gösterir; ANet One'ın bir modele gönderdiği her istem burada görüntülenebilir ve değiştirilebilir. Kaydedilen bir değişiklik bir sonraki istekten itibaren uygulanır.",
  "settings.developer.mode.off":
    "Kapalıyken İstemler sayfası gizlenir. Kaydedilen istem geçersiz kılmaları, varsayılanları geri yüklenene kadar geçerli kalır.",
  "settings.developer.mode.openPrompts": "İstemleri aç",
  "settings.developer.mode.saveFailed": "Geliştirici modu değiştirilemedi. Yeniden deneyin.",

  "settings.developer.enable.title": "Geliştirici modu açılsın mı?",
  "settings.developer.enable.intro":
    "Geliştirici modu, aracıları yönlendiren istemlerin değiştirilmesine olanak tanır. Devam etmeden önce aşağıdaki etkileri değerlendirin.",
  "settings.developer.enable.risk.safeguards":
    "Düzenlenen istemler aracıların yaptıklarını değiştirir ve izinlere ilişkin ifadeler ile güvenilmeyen içeriğin işaretlenmesi dahil olmak üzere güvenlik önlemlerini kaldırabilir.",
  "settings.developer.enable.risk.files":
    "İstem geçersiz kılmaları, bu kullanıcı hesabının profilinde düz metin dosyaları olarak saklanır. Bu kullanıcı olarak çalışan herhangi bir program bunları değiştirebilir ve aracılar bunlara uyar.",
  "settings.developer.enable.risk.providers":
    "İstemler her istekle birlikte yapılandırılmış model sağlayıcılarına gönderilir.",
  "settings.developer.enable.risk.audience":
    "Geliştirici modu, bu etkileri anlayan kişiler için tasarlanmıştır.",
  "settings.developer.enable.confirm": "Bu etkileri anlıyorum.",
  "settings.developer.enable.action": "Geliştirici modunu aç",
  "settings.developer.enable.cancel": "İptal",

  "settings.developer.disable.title": "Geliştirici modu kapatılsın mı?",
  "settings.developer.disable.description":
    "İstemler sayfası gizlenir. Tüm varsayılanlar geri yüklenmedikçe kaydedilen istem geçersiz kılmaları geçerli kalır.",
  "settings.developer.disable.count":
    "{count, plural, one {# istem geçersiz kılması kayıtlı.} other {# istem geçersiz kılması kayıtlı.}}",
  "settings.developer.disable.restoreAll": "Tüm varsayılanları geri yükle",
  "settings.developer.disable.restoreAllHint":
    "Kaydedilen tüm istem geçersiz kılmalarını siler. Aracılar bir sonraki istekten itibaren varsayılan istemleri kullanır.",
  "settings.developer.disable.action": "Geliştirici modunu kapat",
  "settings.developer.disable.cancel": "İptal",
  "settings.developer.disable.restoreFailed":
    "Geliştirici modu kapatıldı ancak varsayılanlar geri yüklenemedi. Geçersiz kılmalar kayıtlı kalmaya devam ediyor.",

  "settings.developer.prompts.title": "İstemler",
  "settings.developer.prompts.intro":
    "ANet One'ın bir modele gönderdiği veya bir model bağlamına yazdığı her istem burada listelenir. Kaydedilen bir değişiklik geçersiz kılma dosyası olarak saklanır ve bir sonraki istekten itibaren uygulanır. Geçersiz kılma kümesi değiştiğinde oturumlar kayıtlı sistem istemlerini yeniden oluşturur.",
  "settings.developer.prompts.directory": "Geçersiz kılma dosyaları {path} konumunda saklanır.",
  "settings.developer.prompts.search": "İstemlerde ara",
  "settings.developer.prompts.empty": "Aramayla eşleşen istem yok.",
  "settings.developer.prompts.loading": "İstemler yükleniyor.",
  "settings.developer.prompts.loadFailed": "İstemler okunamadı.",
  "settings.developer.prompts.retry": "Yeniden dene",
  "settings.developer.prompts.select": "Görüntülemek için bir istem seçin.",
  "settings.developer.prompts.summary":
    "{count, plural, one {# istem} other {# istem}}, {overrides, plural, one {# geçersiz kılma} other {# geçersiz kılma}}",

  "settings.developer.prompts.component.system": "Sistem istemi",
  "settings.developer.prompts.component.context": "Bağlam duyuruları",
  "settings.developer.prompts.component.reminders": "Hatırlatıcılar ve bildirimler",
  "settings.developer.prompts.component.subagents": "Alt aracılar",
  "settings.developer.prompts.component.workflows": "İş akışları",
  "settings.developer.prompts.component.tools": "Araç açıklamaları",
  "settings.developer.prompts.component.compaction": "Sıkıştırma ve özetler",
  "settings.developer.prompts.component.memory": "Bellek",
  "settings.developer.prompts.component.utility": "Başlıklar ve oluşturulan metin",
  "settings.developer.prompts.component.desktop": "Masaüstü ve hizmetler",
  "settings.developer.prompts.component.skills": "Paketle gelen beceriler",

  "settings.developer.prompts.state.default": "Varsayılan",
  "settings.developer.prompts.state.overridden": "Geçersiz kılındı",
  "settings.developer.prompts.state.earlier": "Önceki bir varsayılana dayalı",
  "settings.developer.prompts.state.unknownBase": "Geçersiz kılındı, dayanak kaydedilmemiş",
  "settings.developer.prompts.state.notApplied": "Uygulanmıyor",
  "settings.developer.prompts.state.unsaved": "Kaydedilmemiş değişiklikler",
  "settings.developer.prompts.state.readOnly": "Salt okunur",

  "settings.developer.prompts.id": "Kimlik",
  "settings.developer.prompts.usedIn": "Kullanıldığı yer",
  "settings.developer.prompts.placeholders": "Yer tutucular",
  "settings.developer.prompts.placeholdersNone": "Bu istemin yer tutucusu yok.",
  "settings.developer.prompts.placeholdersHint":
    "Yer tutucu {example} biçiminde yazılır ve istem oluşturulurken değeriyle değiştirilir. Bir geçersiz kılma, istemin tüm yer tutucularını içermeli ve başka yer tutucu içermemelidir.",

  "settings.developer.prompts.notice.earlier":
    "Bu geçersiz kılma önceki bir varsayılana göre kaydedildi ve varsayılan o zamandan beri değişti. Geçersiz kılmayı korumadan önce sürümleri karşılaştırın.",
  "settings.developer.prompts.notice.unknownBase":
    "Bu geçersiz kılma dosyasında başlık olmadığından dayandığı varsayılan bilinmiyor.",
  "settings.developer.prompts.notice.notApplied":
    "Yer tutucuları istemle eşleşmediği için bu geçersiz kılma uygulanmıyor. Düzeltilene kadar varsayılan metin kullanılır.",

  "settings.developer.prompts.view.edit": "Düzenle",
  "settings.developer.prompts.view.diff": "Varsayılana göre değişiklikler",
  "settings.developer.prompts.view.default": "Varsayılan metin",
  "settings.developer.prompts.view.threeWay": "Üç yönlü karşılaştırma",
  "settings.developer.prompts.threeWay.defaultChanges":
    "Düzenleme anındaki varsayılan ile geçerli varsayılanın karşılaştırması",
  "settings.developer.prompts.threeWay.overrideChanges":
    "Düzenleme anındaki varsayılan ile geçersiz kılmanın karşılaştırması",
  "settings.developer.prompts.threeWay.current":
    "Geçerli varsayılan ile geçersiz kılmanın karşılaştırması",
  "settings.developer.prompts.threeWay.unavailable":
    "Düzenleme anındaki varsayılan saklanmadığından yalnızca geçerli varsayılan ile geçersiz kılma karşılaştırılabilir.",
  "settings.developer.prompts.noChanges": "Metin varsayılanla aynı.",
  "settings.developer.prompts.editor": "İstem metni",

  "settings.developer.prompts.missing": "Eksik yer tutucular: {names}.",
  "settings.developer.prompts.unknown": "Bilinmeyen yer tutucular: {names}.",
  "settings.developer.prompts.invalid":
    "Yer tutucuları istemle eşleşmediği için geçersiz kılma kaydedilmedi.",

  "settings.developer.prompts.save": "Kaydet",
  "settings.developer.prompts.discard": "Değişiklikleri at",
  "settings.developer.prompts.restore": "Varsayılanı geri yükle",
  "settings.developer.prompts.saved":
    "Kaydedildi. Değişiklik bir sonraki istekten itibaren uygulanır.",
  "settings.developer.prompts.savedDefault":
    "Kaydedildi. Metin varsayılanla aynı olduğundan geçersiz kılma saklanmaz.",
  "settings.developer.prompts.restored":
    "Varsayılan geri yüklendi. Bir sonraki istekten itibaren uygulanır.",
  "settings.developer.prompts.saveFailed": "Geçersiz kılma kaydedilemedi.",
  "settings.developer.prompts.restoreFailed": "Varsayılan geri yüklenemedi.",
  "settings.developer.prompts.restoreConfirm.title": "Varsayılan metin geri yüklensin mi?",
  "settings.developer.prompts.restoreConfirm.description":
    "Bu istemin kaydedilen geçersiz kılması silinir. Varsayılan metin bir sonraki istekten itibaren uygulanır.",
  "settings.developer.prompts.restoreConfirm.action": "Varsayılanı geri yükle",
  "settings.developer.prompts.restoreConfirm.cancel": "İptal",

  "settings.developer.prompts.skills.intro":
    "Paketle gelen beceriler, bir görev gerektirdiğinde aracıların yüklediği talimatlardır. Burada salt okunur olarak gösterilir ve istem geçersiz kılmalarıyla değiştirilmez.",
  "settings.developer.prompts.skills.overrideNote":
    "{path} konumuna yerleştirilen aynı adlı bir beceri, bir aracı onu adıyla istediğinde paketle gelen beceriden önce bulunur. Paketle gelen beceri, nitelikli adıyla kullanılabilir olmaya devam eder.",
  "settings.developer.prompts.skills.openFolder": "Klasörde aç",
  "settings.developer.prompts.skills.openFailed": "Klasör açılamadı.",
  "settings.developer.prompts.skills.noWorkspace":
    "Paketle gelen beceriler geçerli çalışma alanı için listelenir. Listelemek için bir çalışma alanı açın.",
  "settings.developer.prompts.skills.empty": "Paketle gelen beceri bulunamadı.",
  "settings.developer.prompts.skills.plugin": "Eklenti",
  "settings.developer.prompts.skills.path": "Dosya",
  "settings.developer.prompts.skills.text": "Beceri metni",
};
