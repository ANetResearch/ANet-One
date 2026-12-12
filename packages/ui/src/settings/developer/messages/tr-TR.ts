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

  "settings.developer.prompts.exchange.export": "Dışa aktar",
  "settings.developer.prompts.exchange.import": "İçe aktar",
  "settings.developer.prompts.exchange.exportNone":
    "Dışa aktarma, en az bir istem varsayılanından farklı olduğunda kullanılabilir.",
  "settings.developer.prompts.exchange.selected": "{total} öğeden {selected} öğe seçildi",
  "settings.developer.prompts.exchange.selectAll": "Tümünü seç",
  "settings.developer.prompts.exchange.selectNone": "Seçimi temizle",
  "settings.developer.prompts.exchange.cancel": "İptal",
  "settings.developer.prompts.exchange.close": "Kapat",
  "settings.developer.prompts.exchange.developerModeOff":
    "Dışa ve içe aktarma yalnızca geliştirici modu açıkken kullanılabilir.",
  "settings.developer.prompts.exchange.notDesktop":
    "Dışa ve içe aktarma yalnızca ANet One masaüstü penceresinde kullanılabilir.",
  "settings.developer.prompts.exchange.invalidRequest":
    "İstek işlenemedi. İstemler sayfasını yeniden açın ve tekrar deneyin.",
  "settings.developer.prompts.export.title": "İstem geçersiz kılmalarını dışa aktar",
  "settings.developer.prompts.export.description":
    "Yalnızca kayıtlı metni varsayılandan farklı olan istemler listelenir. Dosya, seçilen her geçersiz kılmanın metnini içerir ve yazıldığı varsayılanı tanımlar. Başka hiçbir şey yazılmaz.",
  "settings.developer.prompts.export.notApplied":
    "{count, plural, one {Yer tutucuları istemle eşleşmediği için # geçersiz kılma listelenmiyor.} other {Yer tutucuları istemlerle eşleşmediği için # geçersiz kılma listelenmiyor.}}",
  "settings.developer.prompts.export.action": "Dışa aktar",
  "settings.developer.prompts.export.done":
    "{count, plural, one {# istem geçersiz kılması} other {# istem geçersiz kılması}} {path} konumuna dışa aktarıldı.",
  "settings.developer.prompts.export.nothing":
    "Seçilen istemlerin hiçbiri artık varsayılanından farklı değil. Hiçbir şey dışa aktarılmadı.",
  "settings.developer.prompts.export.failed": "İstem geçersiz kılmaları dışa aktarılamadı.",
  "settings.developer.prompts.import.title": "İstem geçersiz kılmalarını içe aktar",
  "settings.developer.prompts.import.description":
    "Dosyadaki her girdi etkisiyle birlikte listelenir. Seçilen girdiler ilgili istemlerin kayıtlı metninin yerini alır ve bir sonraki istekten itibaren uygulanır. Uygulanamayan girdiler seçilemez.",
  "settings.developer.prompts.import.risk":
    "İçe aktarılan istemler aracılara söylenenleri değiştirir ve güvenlik önlemlerini kaldırabilir. Yalnızca güvenilir bir kaynaktan gelen dosyaları uygulayın.",
  "settings.developer.prompts.import.file": "Dosya: {name}",
  "settings.developer.prompts.import.application": "ANet One {version} tarafından dışa aktarıldı.",
  "settings.developer.prompts.import.exported": "Dışa aktarma tarihi: {date}.",
  "settings.developer.prompts.import.none": "Bu dosyadaki hiçbir girdi uygulanamaz.",
  "settings.developer.prompts.import.state.change": "Geçerli istemi değiştirir",
  "settings.developer.prompts.import.state.default": "Varsayılanla aynı",
  "settings.developer.prompts.import.state.earlierDefault": "Farklı bir varsayılan için yazılmış",
  "settings.developer.prompts.import.state.same": "Geçerli metinle aynı",
  "settings.developer.prompts.import.state.unknownId": "Bilinmeyen kimlik",
  "settings.developer.prompts.import.state.duplicate": "Yinelenen kimlik",
  "settings.developer.prompts.import.state.placeholders": "Yer tutucular geçersiz",
  "settings.developer.prompts.import.detail.default":
    "Bu girdinin uygulanması kayıtlı geçersiz kılmayı kaldırır ve varsayılan metin geçerli olur.",
  "settings.developer.prompts.import.detail.earlierDefault":
    "Bu metin yazıldıktan sonra istemin varsayılanı değişti. Uygulamadan önce sürümleri karşılaştırın.",
  "settings.developer.prompts.import.detail.same":
    "Kayıtlı metin bu girdiyle zaten aynı. Uygulanacak bir şey yok.",
  "settings.developer.prompts.import.detail.unknownId":
    "Bu sürümde bu kimliğe sahip bir istem yok. Girdi uygulanamaz.",
  "settings.developer.prompts.import.detail.duplicate":
    "Dosyada bu kimliğe sahip birden fazla girdi var. Hiçbiri uygulanamaz.",
  "settings.developer.prompts.import.compare": "Karşılaştır",
  "settings.developer.prompts.import.compareHide": "Karşılaştırmayı gizle",
  "settings.developer.prompts.import.compare.current":
    "Geçerli metin ile içe aktarılan metnin karşılaştırması",
  "settings.developer.prompts.import.action": "Seçilenleri uygula",
  "settings.developer.prompts.import.failed": "Seçilen girdiler uygulanamadı.",
  "settings.developer.prompts.import.summary.title": "İçe aktarma sonucu",
  "settings.developer.prompts.import.summary.written":
    "{count, plural, one {# istem geçersiz kılması kaydedildi.} other {# istem geçersiz kılması kaydedildi.}}",
  "settings.developer.prompts.import.summary.removed":
    "{count, plural, one {İçe aktarılan metin varsayılanla aynı olduğu için # geçersiz kılma kaldırıldı.} other {İçe aktarılan metin varsayılanla aynı olduğu için # geçersiz kılma kaldırıldı.}}",
  "settings.developer.prompts.import.summary.failed":
    "{count, plural, one {# girdi uygulanamadı. İlgili istem değiştirilmedi.} other {# girdi uygulanamadı. İlgili istemler değiştirilmedi.}}",
  "settings.developer.prompts.import.summary.next":
    "Değişiklikler bir sonraki istekten itibaren uygulanır. Seçilmeyen istemler değiştirilmedi.",
  "settings.developer.prompts.import.failure.unknown-prompt": "Bu kimliğe sahip bir istem yok.",
  "settings.developer.prompts.import.failure.duplicate": "Kimlik istekte birden fazla kez geçiyor.",
  "settings.developer.prompts.import.failure.placeholders": "Yer tutucular istemle eşleşmiyor.",
  "settings.developer.prompts.import.failure.too-large":
    "Metin, geçersiz kılma dosyasının boyut sınırını aşıyor.",
  "settings.developer.prompts.import.failure.write-failed": "Geçersiz kılma dosyası yazılamadı.",
  "settings.developer.prompts.import.error.title": "Dosya içe aktarılamıyor",
  "settings.developer.prompts.import.error.not-a-file": "Seçilen öğe normal bir dosya değil.",
  "settings.developer.prompts.import.error.read-failed": "Dosya okunamadı.",
  "settings.developer.prompts.import.error.too-large": "Dosya {limit} boyutundan büyük.",
  "settings.developer.prompts.import.error.encoding": "Dosya UTF-8 metni değil.",
  "settings.developer.prompts.import.error.not-json": "Dosya geçerli bir JSON değil.",
  "settings.developer.prompts.import.error.not-an-export":
    "Dosya, ANet One istem geçersiz kılmalarının bir dışa aktarımı değil.",
  "settings.developer.prompts.import.error.unsupported-version":
    "Dosya {version} biçim sürümünü kullanıyor; ANet One'ın bu sürümü bu biçimi okuyamaz.",
  "settings.developer.prompts.import.error.empty": "Dosya hiç istem içermiyor.",
  "settings.developer.prompts.import.error.too-many-entries":
    "Dosya {limit} girdiden fazlasını içeriyor.",
  "settings.developer.prompts.import.error.malformed": "{member} üyesi eksik veya geçersiz.",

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
