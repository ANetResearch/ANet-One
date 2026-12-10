/** ANet sayfasının "Hizmetler" ve "Modeller" bölümlerinin Türkçe metinleri. */
export const anetServicesMessagesTrTR: Record<string, string> = {
  "anetLink.section.overview": "Genel bakış",
  "anetServices.section.services": "Hizmetler",
  "anetServices.section.models": "Modeller",
  "anetServices.checking": "ANet Local'a bağlanılıyor",
  "anetServices.loading": "Yükleniyor",
  "anetServices.change.failed": "Değişiklik ANet Local'a gönderilemedi. Lütfen yeniden deneyin.",

  "anetServices.offline.notInstalled.title": "ANet Local kullanılamıyor",
  "anetServices.offline.notInstalled.description":
    "Bu bilgisayarda ANet Local bulunamadı veya yerel arayüzü kapalı. Burada gösterilen hizmetleri ve yerel modelleri ANet Local sağlar; 0.2.0 sürümünden itibaren yerel arayüz varsayılan olarak açıktır.",
  "anetServices.offline.unsupported.title": "ANet Local bu sistemde kullanılamıyor",
  "anetServices.offline.unsupported.description":
    "ANet Local macOS üzerinde çalışır. Hizmetler ve yerel modeller, ANet Local çalıştıran bir Mac'te yönetilir.",
  "anetServices.offline.unavailable.title": "ANet Local yanıt vermiyor",
  "anetServices.offline.unavailable.description":
    "ANet Local'ın yerel arayüzü mevcut, ancak yanıt vermedi. ANet Local kapanmış veya hâlâ başlatılıyor olabilir.",
  "anetServices.offline.reason": "Neden: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "bağlantı kurulamadı",
  "anetServices.offline.failure.timeout": "zamanında yanıt yok",
  "anetServices.offline.failure.bad-response": "beklenmeyen yanıt",
  "anetServices.offline.failure.core-error": "ANet Local bir hata bildirdi",
  "anetServices.offline.recheck": "Yeniden denetle",

  "anetServices.older.notice":
    "Yüklü ANet Local ({version}), yerel çekirdek arayüzü 1.0'dan eskidir. Yetkili kullanıcılar, sınırlar, çağırana göre kullanım ve düğüm kurulumu ANet Local güncellendikten sonra kullanılabilir.",
  "anetServices.older.unknownVersion": "sürüm bilinmiyor",
  "anetServices.readOnly": "ANet Local ayarları yalnızca bilgisayarın kendisinde değiştirilebilir.",
  "anetServices.older.action":
    "Yüklü ANet Local bu değişikliği desteklemiyor. ANet Local güncellendikten sonra kullanılabilir.",

  "anetServices.confirm.cancel": "İptal",
  "anetServices.confirm.public.title": "{service} hizmetini herkese sun",
  "anetServices.confirm.public.consequence":
    "Her ANet kullanıcısı, diğer ANet kullanıcılarına yönelik sınırlar içinde bu bilgisayardaki bu hizmeti çağırabilecek.",
  "anetServices.confirm.public.action": "Herkese sun",
  "anetServices.confirm.revoke.title": "{name} için erişimi kaldır",
  "anetServices.confirm.revoke.consequence":
    "{name} artık bu bilgisayardaki {service} hizmetini çağıramayacak.",
  "anetServices.confirm.revoke.action": "Kaldır",
  "anetServices.confirm.select.title": "{model} modeline geç",
  "anetServices.confirm.select.consequence":
    "Çalışan yerel model durdurulur; onu kullanan çağrılar yeni model başlayana kadar bekler.",
  "anetServices.confirm.select.action": "Modeli değiştir",

  "anetServices.inference.title": "Yerel çıkarım",
  "anetServices.inference.description":
    "ANet Local'ın bu bilgisayarda çalıştırdığı büyük dil modeli. Model seçimi ve indirme Modeller bölümündedir.",
  "anetServices.inference.state.absent": "Yüklü değil",
  "anetServices.inference.state.installing": "Yükleniyor",
  "anetServices.inference.state.installed": "Durduruldu",
  "anetServices.inference.state.starting": "Başlatılıyor",
  "anetServices.inference.state.running": "Çalışıyor",
  "anetServices.inference.state.failed": "Başarısız",
  "anetServices.inference.phase.environment": "Çalışma ortamı oluşturuluyor",
  "anetServices.inference.phase.runtime": "MLX çalışma zamanı yükleniyor",
  "anetServices.inference.phase.download": "Model indiriliyor",
  "anetServices.inference.phase.loading": "Model belleğe alınıyor",
  "anetServices.inference.model": "Model: {model} ({size})",
  "anetServices.inference.noModel": "Model seçilmedi",
  "anetServices.inference.start": "Başlat",
  "anetServices.inference.stop": "Durdur",
  "anetServices.inference.install": "Yükle",
  "anetServices.inference.failure": "ANet Local'ın bildirdiği neden: {detail}",
  "anetServices.inference.startAtLogin": "Oturum açılışında başlat",
  "anetServices.inference.startAtLogin.description":
    "ANet Local başladığında seçili modeli yükler. Açıldığında ANet Local da oturum açılışında açılacak şekilde ayarlanır.",
  "anetServices.inference.startAtLogin.headless": "ANet Local başladığında seçili modeli yükler.",
  "anetServices.inference.chatUsesLocal": "Sohbet hizmeti için yerel modeli kullan",
  "anetServices.inference.chatUsesLocal.description":
    "Sohbet hizmetinin motorunu ayarlar. Kapatıldığında hazır olan ilk diğer motor seçilir.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "Bu ANet Local'ın sohbet hizmeti yerel modeli sunmuyor.",

  "anetServices.node.title": "ANet'te sun",
  "anetServices.node.description":
    "Bu bilgisayarın anet düğümü. Yetkili kullanıcılarla veya herkesle paylaşılan hizmetler onun üzerinden sunulur.",
  "anetServices.node.state": "Düğüm",
  "anetServices.node.state.online": "Çalışıyor, kayıtlı",
  "anetServices.node.state.connecting": "Çalışıyor, hub'a bağlanıyor",
  "anetServices.node.state.running": "Çalışıyor, kayıtlı değil",
  "anetServices.node.state.stopped": "Çalışmıyor",
  "anetServices.node.aid": "Düğüm AID",
  "anetServices.node.noAid": "Henüz kimlik yok",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "Kayıtlı",
  "anetServices.node.hub.connecting": "Bağlanıyor",
  "anetServices.node.hub.unregistered": "Kayıtlı değil",
  "anetServices.node.hub.none": "Yapılandırılmış hub yok",
  "anetServices.node.offered": "Sunulan yetenekler",
  "anetServices.node.setup": "Kur ve çevrimiçi ol",
  "anetServices.node.setupRunning": "Kuruluyor",
  "anetServices.node.setupAgain": "Yeniden kur",
  "anetServices.node.setupComplete": "Tüm adımlar tamamlandı. Düğüm ANet'te çevrimiçi.",
  "anetServices.node.setupIncomplete":
    "Bazı adımlar tamamlanmadı. Aşağıdaki her adım gerekenleri belirtir.",
  "anetServices.node.copyCommand": "Komutu kopyala",
  "anetServices.node.commandCopied": "Komut kopyalandı",
  "anetServices.node.setupOlder":
    "Düğümü ANet One'dan kurmak için daha yeni bir ANet Local gerekir. Düğüm ANet Local içinde kurulabilir.",
  "anetServices.node.outcome.ok": "zaten hazır",
  "anetServices.node.outcome.done": "tamamlandı",
  "anetServices.node.outcome.needs_action": "işlem gerekiyor",
  "anetServices.node.outcome.failed": "başarısız",
  "anetServices.node.outcome.skipped": "atlandı",
  "anetServices.node.step.installed": "anet yüklü",
  "anetServices.node.step.identity": "Kimlik",
  "anetServices.node.step.hub": "Hub kaydı",
  "anetServices.node.step.running": "Düğüm çalışıyor",
  "anetServices.node.step.capabilities": "Yetenekler bildirildi",
  "anetServices.node.reason.anet_not_installed": "Bu bilgisayarda anet komutu yüklü değil.",
  "anetServices.node.reason.hub_required":
    "Bu düğüm henüz bir hub'a katılmadı. Lütfen aşağıya düğüm adını ve hub adresini girin.",
  "anetServices.node.reason.name_required":
    "Hub'a katılmak için lütfen aşağıya bu düğümün adını girin.",
  "anetServices.node.reason.bad_hub": "Hub adresi bir https adresi olmalıdır.",
  "anetServices.node.reason.bad_name": "Düğüm adı 1 ile 64 karakter arasında olmalıdır.",
  "anetServices.node.reason.hub_pending":
    "Düğüm hub'a katıldı ve kabul edilmeyi bekliyor. Katılım kendiliğinden tamamlanır.",
  "anetServices.node.reason.hub_admission_pending":
    "Bu hub düğümleri AID'ye göre kabul eder. Aşağıdaki satırı hub operatörüne gönderin; katılım ardından kendiliğinden tamamlanır.",
  "anetServices.node.reason.node_not_running": "anet düğümü başlatılamadı.",
  "anetServices.node.hubForm.description":
    "Bir hub'a katılan bu düğüme ANet üzerinden erişilebilir. Lütfen bu düğümün adını ve hub adresini girin.",
  "anetServices.node.hubForm.name": "Düğüm adı",
  "anetServices.node.hubForm.hub": "Hub adresi",
  "anetServices.node.hubForm.hint":
    "Ad 1 ile 64 karakter arasındadır; hub adresi bir https adresidir.",
  "anetServices.node.hubForm.nameInvalid":
    "Düğüm adı, denetim karakteri içermeden 1 ile 64 karakter arasında olmalıdır.",
  "anetServices.node.hubForm.hubInvalid": "Hub adresi bir https adresi olmalıdır.",
  "anetServices.node.hubForm.submit": "Hub'a katıl ve devam et",

  "anetServices.list.title": "Hizmetler",
  "anetServices.list.description":
    "Her hizmet ANet Local içinde çalışır. Değişiklikler ANet Local'a gönderilir ve gösterilen değerler ondan yeniden okunur.",
  "anetServices.list.empty": "ANet Local hiçbir hizmet bildirmiyor.",
  "anetServices.service.off": "Kapalı",
  "anetServices.service.ready": "Hazır",
  "anetServices.service.notReady": "Hazır değil",
  "anetServices.service.enable": "{service} hizmetini sun",
  "anetServices.service.expand": "{service} ayarlarını göster",
  "anetServices.service.collapse": "{service} ayarlarını gizle",
  "anetServices.service.note": "ANet Local bildiriyor: {note}",
  "anetServices.service.engine": "Motor",
  "anetServices.service.engineNotReady": "{engine} (hazır değil)",
  "anetServices.service.scope": "Paylaşım",
  "anetServices.service.voice.title": "Sesli konuşma",
  "anetServices.service.voice.summary":
    "Tek bir sesli tur: tanıma, niyet, yanıt ve cümle cümle seslendirme.",
  "anetServices.service.chat.title": "Sohbet modeli",
  "anetServices.service.chat.summary":
    "Yapılandırılmış büyük dil modeliyle soruları yanıtlar ve sohbet eder.",
  "anetServices.service.summarize.title": "Özetler ve yapılacaklar",
  "anetServices.service.summarize.summary":
    "Dökümleri veya uzun metinleri başlık, özet ve yapılacaklar listesine dönüştürür.",
  "anetServices.service.vision.title": "Görüntü anlama",
  "anetServices.service.vision.summary":
    "Çok kipli bir model görüntüleri açıklar ve onlarla ilgili soruları yanıtlar.",
  "anetServices.service.asr.title": "Konuşma tanıma",
  "anetServices.service.asr.summary":
    "Sesi metne dönüştürür. Bu bilgisayardaki tanıma ağı kullanmaz.",
  "anetServices.service.tts.title": "Konuşma sentezi",
  "anetServices.service.tts.summary":
    "Metni 16 kHz konuşmaya dönüştürür. Bu bilgisayardaki sentez ağı kullanmaz.",
  "anetServices.service.intent.title": "Niyet tanıma",
  "anetServices.service.intent.summary":
    "Bir cümleyi not, hatırlatıcı, anımsama, sohbet, görev, yanıt veya komut olarak sınıflandırır.",
  "anetServices.service.embed.title": "Metin vektörleri",
  "anetServices.service.embed.summary":
    "Arama ve kümeleme için bu bilgisayarda hesaplanan cümle vektörleri.",
  "anetServices.service.memory.title": "Kişisel bellek",
  "anetServices.service.memory.summary":
    "Notları ve olayları saklar ve soruyla geri getirir. Veriler bu bilgisayarda kalır.",
  "anetServices.service.recordings.title": "Kayıt depolama",
  "anetServices.service.recordings.summary":
    "Kart kayıtlarını ve ekleri içerik adresine göre saklar. Veriler bu bilgisayarda kalır.",
  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "Yerel model (MLX)",
  "anetServices.engine.openai": "OpenAI uyumlu arayüz",
  "anetServices.engine.apple": "Bu bilgisayarda (Apple)",
  "anetServices.engine.local": "Yerel model",
  "anetServices.engine.network": "ANet ağı",
  "anetServices.engine.pipeline": "Yerel işlem hattı",
  "anetServices.scope.mine": "Yalnızca kartlarım",
  "anetServices.scope.mine.description":
    "Bu hizmeti yalnızca sahibin eşleştirilmiş ANet Card cihazları çağırabilir.",
  "anetServices.scope.people": "Yetkili kullanıcılar",
  "anetServices.scope.people.description":
    "Sahibin kartları ve Yetkili kullanıcılar listesindeki ANet kullanıcıları.",
  "anetServices.scope.public": "Herkes",
  "anetServices.scope.public.description":
    "Diğer ANet kullanıcılarına yönelik sınırlar içinde her ANet kullanıcısı.",
  "anetServices.scope.personalData":
    "Bu hizmet kişisel veri içerir. ANet Local onu herkese sunmaz.",

  "anetServices.grants.title": "Yetkili kullanıcılar",
  "anetServices.grants.older":
    "Yetkili kullanıcıları yönetmek için daha yeni bir ANet Local gerekir.",
  "anetServices.grants.scopeHint":
    "Yetkili kullanıcılar bu hizmeti yalnızca paylaşım Yetkili kullanıcılar olarak ayarlandığında çağırabilir.",
  "anetServices.grants.empty": "Yetkili kullanıcı yok.",
  "anetServices.grants.status.active": "Etkin",
  "anetServices.grants.status.disabled": "Devre dışı",
  "anetServices.grants.status.expired": "{date} tarihinde sona erdi",
  "anetServices.grants.status.active.short": "izin etkin",
  "anetServices.grants.status.disabled.short": "izin devre dışı",
  "anetServices.grants.status.expired.short": "izin süresi doldu",
  "anetServices.grants.noExpiry": "{state}, süresiz",
  "anetServices.grants.expires": "{state}, {date} tarihinde sona erer",
  "anetServices.grants.ownLimits": "kendi sınırları",
  "anetServices.grants.enable": "{name} için izin ver",
  "anetServices.grants.limits": "Sınırlar",
  "anetServices.grants.revoke": "Kaldır",
  "anetServices.grants.ownLimits.on": "Bu kullanıcının kendi sınırları var.",
  "anetServices.grants.ownLimits.off":
    "Bu kullanıcı diğer ANet kullanıcılarına yönelik sınırları izler. Kaydetmek kendi sınırlarını belirler.",
  "anetServices.grants.ownLimits.save": "Kendi sınırlarını kaydet",
  "anetServices.grants.ownLimits.clear": "Diğer ANet kullanıcılarına yönelik sınırları kullan",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "Etiket",
  "anetServices.grants.expiry": "Geçerlilik",
  "anetServices.grants.expiry.never": "Süresiz",
  "anetServices.grants.expiry.day": "1 gün",
  "anetServices.grants.expiry.days": "{days} gün",
  "anetServices.grants.add": "Ekle",
  "anetServices.grants.invalidAid":
    "Bir AID bafy ile başlar ve 41 ile 128 arasında harf ve rakamdan oluşur.",
  "anetServices.grants.duplicate": "Bu kullanıcı zaten listede.",
  "anetServices.grants.labelTooLong": "Etiket 60 karakterden uzun.",

  "anetServices.limits.title": "Sınırlar",
  "anetServices.limits.older": "Sınırlar için daha yeni bir ANet Local gerekir.",
  "anetServices.limits.class.card": "Kartlarım",
  "anetServices.limits.class.peer": "Diğer ANet kullanıcıları",
  "anetServices.limits.perCallerPerMinute": "Çağıran başına, son 60 saniye",
  "anetServices.limits.perCallerPerDay": "Çağıran başına, son 24 saat",
  "anetServices.limits.totalPerMinute": "Tüm çağıranlar birlikte, son 60 saniye",
  "anetServices.limits.concurrent": "Eş zamanlı çağrılar, tüm çağıranlar birlikte",
  "anetServices.limits.hint":
    "0, sınır olmadığı anlamına gelir. Her süre kayar pencere olarak işler: son 60 saniyedeki veya son 24 saatteki çağrıları sayar.",
  "anetServices.limits.invalid": "Her sınır 0 ile 1.000.000 arasında bir tam sayıdır.",
  "anetServices.limits.save": "Kaydet",
  "anetServices.limits.reset": "Varsayılanları geri yükle",

  "anetServices.usage.title": "Son 24 saat",
  "anetServices.usage.older": "Çağırana göre kullanım için daha yeni bir ANet Local gerekir.",
  "anetServices.usage.calls24h": "Çağrılar: {count}",
  "anetServices.usage.empty": "Son 24 saatte çağrı yok.",
  "anetServices.usage.totals":
    "Çağrılar: {calls} · Hatalı: {failures} · Reddedilen: {refused} · Sınırı aşan: {limited}",
  "anetServices.usage.caller": "Çağıran",
  "anetServices.usage.calls": "Çağrılar",
  "anetServices.usage.failures": "Hatalı",
  "anetServices.usage.refused": "Reddedilen",
  "anetServices.usage.limited": "Sınırı aşan",
  "anetServices.usage.avgMs": "Ortalama ms",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "ANet kullanıcısı",
  "anetServices.usage.kind.local": "Bu bilgisayar",

  "anetServices.try.title": "Bu bilgisayarda dene",
  "anetServices.try.input": "Gönderilecek metin",
  "anetServices.try.placeholder": "Metin girin",
  "anetServices.try.run": "Çalıştır",
  "anetServices.try.hint": "Bu bilgisayar olarak bir kez çalışır. Sonuç kaydedilmez.",
  "anetServices.try.tooLong": "Metin {max} karakterden uzun.",
  "anetServices.try.duration": "{ms} ms",
  "anetServices.try.intent": "Niyet: {mode} (güven {confidence})",
  "anetServices.try.embedding": "Vektörler: {count}, boyut {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "ANet Local kişisel veri içeren hizmetleri herkese sunmaz.",
  "anetServices.refusal.bad_scope": "ANet Local bu paylaşım ayarını kabul etmedi.",
  "anetServices.refusal.bad_engine": "Bu motor bu hizmet için kullanılamaz.",
  "anetServices.refusal.bad_limits":
    "ANet Local bu sınırları kabul etmedi. Her sınır 0 ile 1.000.000 arasında bir tam sayıdır.",
  "anetServices.refusal.bad_model": "ANet Local bu modeli tanımıyor.",
  "anetServices.refusal.not_installed": "Yerel model yüklü değil.",
  "anetServices.refusal.no_such_grant": "Bu kullanıcı artık listede değil. Liste yeniden okundu.",
  "anetServices.refusal.bad_grants": "ANet Local yetkili kullanıcılar listesini kabul etmedi.",
  "anetServices.refusal.duplicate_grant": "Bu kullanıcı zaten listede.",
  "anetServices.refusal.too_many_grants": "Bir hizmetin en fazla 500 yetkili kullanıcısı olabilir.",
  "anetServices.refusal.aid_required": "Bir AID gereklidir.",
  "anetServices.refusal.bad_aid":
    "ANet Local bu AID'yi kabul etmedi. Bir AID bafy ile başlar ve 41 ile 128 arasında harf ve rakamdan oluşur.",
  "anetServices.refusal.bad_label":
    "ANet Local bu etiketi kabul etmedi. Bir etiket en fazla 60 karakterdir.",
  "anetServices.refusal.bad_expires_at": "ANet Local bu geçerlilik tarihini kabul etmedi.",
  "anetServices.refusal.bad_enabled":
    "ANet Local kullanıcının durumundaki bu değişikliği kabul etmedi.",
  "anetServices.refusal.no_such_service": "ANet Local artık bu hizmeti sunmuyor.",
  "anetServices.refusal.provider_not_configured":
    "Bu motorun model sağlayıcısı ANet Local'da yapılandırılmamış.",
  "anetServices.refusal.engine_unavailable": "Motor şu anda kullanılamıyor.",
  "anetServices.refusal.engine_failed": "Motor bir hata bildirdi.",
  "anetServices.refusal.no_such_action":
    "ANet Local geçerli çalışma biçiminde bu işlemi desteklemiyor.",
  "anetServices.refusal.node_not_running": "anet düğümü çalışmıyor.",
  "anetServices.refusal.not_allowed": "Bu hizmetin paylaşım ayarı bu çağrıya izin vermiyor.",
  "anetServices.refusal.grant_expired": "Bu çağıranın izninin süresi doldu.",
  "anetServices.refusal.rate_limited":
    "Bu hizmetin sınırına ulaşıldı. Hizmet {seconds} sn sonra yeniden çağrılabilir.",
  "anetServices.refusal.rate_limited.later":
    "Bu hizmetin sınırına ulaşıldı. Hizmet daha sonra yeniden çağrılabilir.",
  "anetServices.refusal.unexpected_result": "ANet Local beklenmeyen biçimde bir sonuç döndürdü.",
  "anetServices.refusal.other": "ANet Local değişikliği kabul etmedi ({code}).",

  "anetServices.models.title": "Yerel model",
  "anetServices.models.description":
    "ANet Local'ın bu bilgisayarda çalıştırabileceği modeller. İndirme ve seçimi ANet Local gerçekleştirir.",
  "anetServices.models.source": "İndirme kaynağı",
  "anetServices.models.sourceUnknown": "Ayarlanmadı",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Hugging Face yansısı",
  "anetServices.models.verify":
    "Kaynak bir SHA-256 sağlama toplamı yayımlıyorsa indirilen her dosya bununla doğrulanır. ModelScope sağlama toplamı sağlar.",
  "anetServices.models.empty": "ANet Local hiçbir model listelemiyor.",
  "anetServices.models.selected": "Seçili",
  "anetServices.models.meta": "İndirme {size} · yaklaşık {memory} GB bellek",
  "anetServices.models.state.installed": "Yüklü",
  "anetServices.models.state.notInstalled": "Yüklü değil",
  "anetServices.models.state.downloading": "İndiriliyor",
  "anetServices.models.download": "İndir",
  "anetServices.models.select": "Seç",

  "anetServices.providers.title": "ANet Local'ın model sağlayıcıları",
  "anetServices.providers.description":
    "ANet One yalnızca bir sağlayıcının yapılandırılıp yapılandırılmadığını gösterir. ANet One sağlayıcı anahtarlarını okumaz, göstermez ve göndermez; anahtarlar ANet Local'da yönetilir.",
  "anetServices.providers.empty": "ANet Local hiçbir sağlayıcı bildirmiyor.",
  "anetServices.providers.configured": "Yapılandırıldı",
  "anetServices.providers.notConfigured": "Yapılandırılmadı",
  "anetServices.providers.open": "ANet Local'da Modeller'i aç",
  "anetServices.providers.openUnavailable":
    "ANet Local penceresini açamadı. Penceresiz çalışıyor olabilir.",
};
