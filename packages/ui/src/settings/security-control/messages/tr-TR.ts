/** Ayarlar > Güvenlik ve denetim (docs/anet/control.rst) Türkçe metni. Anahtarlar en-US.ts ile aynıdır. */
export const securityControlMessagesTrTR: Record<string, string> = {
  "settings.securityControl.title": "Güvenlik ve denetim",
  "settings.securityControl.intro":
    "Aşağıdaki her koruma varsayılan olarak açıktır ve kapatılabilir. Ayarlar bu bilgisayara uygulanır: masaüstü uygulamasına ve onun başlattığı aracılara.",
  "settings.securityControl.remoteNote":
    "SSH ana bilgisayarlarındaki, WSL'deki, kapsayıcılardaki ve bağımsız sunuculardaki aracılar tüm korumaları açık tutar.",
  "settings.securityControl.readOnly":
    "Bu ayarlar burada görüntülenebilir ve yalnızca masaüstü uygulamasında değiştirilebilir.",
  "settings.securityControl.saveFailed": "Ayar kaydedilemedi. Yeniden deneyin.",
  "settings.securityControl.protections": "Korumalar",

  "settings.securityControl.fullControl.title": "Tam denetim",
  "settings.securityControl.fullControl.description":
    "Bu sayfadaki tüm korumaları tek seferde kapatır. Tam denetim kapatıldığında her koruma önceki ayarına döner.",
  "settings.securityControl.fullControl.active":
    "Tam denetim açık. Tüm korumalar kapalı. Tek tek ayarlar korunur ve tam denetim kapatıldığında yeniden geçerli olur.",
  "settings.securityControl.fullControl.confirm.title": "Tam denetim açılsın mı?",
  "settings.securityControl.fullControl.confirm.description":
    "Tam denetim yeniden kapatılana kadar aşağıdaki korumalar kapalı kalır.",
  "settings.securityControl.fullControl.confirm.action": "Tam denetimi aç",
  "settings.securityControl.fullControl.confirm.cancel": "İptal",

  "settings.securityControl.permissionPrompts.title": "İzin istekleri",
  "settings.securityControl.permissionPrompts.description":
    "Araçlar, konuşmanın izin moduna göre onay ister: Değişiklik yapmadan önce sor, Otomatik düzenle, Özerk mod veya Tam erişim.",
  "settings.securityControl.permissionPrompts.off":
    "Kapalıyken hiçbir araç hiçbir modda onay istemez ve araçlar hemen çalışır. Plan modu değişiklikleri engellemeye devam eder ve aracının soruları yanıt beklemeye devam eder.",

  "settings.securityControl.riskConfirmation.title": "Risk sınıflandırması",
  "settings.securityControl.riskConfirmation.description":
    "Komutlar risklerine göre değerlendirilir. Özerk modda tehlikeli komutlar ayrı bir onay gerektirir, güvenilmeyen depo klasörlerindeki Git komutları salt okunur sayılmaz ve ANet Inbox üzerinden gönderilen yüksek riskli istekler ikinci bir onay gerektirir.",
  "settings.securityControl.riskConfirmation.off":
    "Kapalıyken hiçbir komut yüksek riskli sayılmaz ve hiçbiri ek onay gerektirmez.",

  "settings.securityControl.configurationProtection.title": "Yapılandırma koruması",
  "settings.securityControl.configurationProtection.description":
    "Bir aracının ANet One ayarlarında, kimlik bilgilerinde, istem geçersiz kılmalarında ve aracı yapılandırmasında yaptığı değişiklikler her izin modunda onay gerektirir. Bu dosyaların okunması etkilenmez.",
  "settings.securityControl.configurationProtection.off":
    "Kapalıyken bu dosyalar çalışma alanı dışındaki diğer dosyalar gibi değerlendirilir ve orada dosya değiştirebilen bir aracı, bu sayfadaki korumalar dahil bu ayarları da değiştirebilir.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Yüksek riskli isteklerin telefondan onaylanması",
  "settings.securityControl.remoteHighRiskApproval.description":
    "Mobil uzaktan denetimde yüksek riskli istekler yalnızca reddedilebilir. İzin vermek için bu bilgisayar gerekir.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Kapalıyken uzaktan denetimdeki bir telefon, telefonda onaylandıktan sonra yüksek riskli isteklere izin verebilir.",

  "settings.securityControl.privateNetworkGuard.title": "Özel ağ koruması",
  "settings.securityControl.privateNetworkGuard.description":
    "Web getirme, bu bilgisayardaki ve yerel ağlardaki adresleri reddeder: geri döngü, bağlantı yerel, özel aralıklar ve bulut meta veri adresleri.",
  "settings.securityControl.privateNetworkGuard.off":
    "Kapalıyken web getirme bu adreslere erişebilir ve bunlardaki http adresleri olduğu gibi istenir.",

  "settings.securityControl.promptInjectionFraming.title": "Güvenilmeyen içeriğin işaretlenmesi",
  "settings.securityControl.promptInjectionFraming.description":
    "Diğer aracıların iletileri, arka plan bildirimleri ve oluşturulan sayfaların durumu, talimat veya onay olarak ele alınmaması yönünde bir açıklamayla birlikte güvenilmeyen olarak işaretlenmiş şekilde modele ulaşır.",
  "settings.securityControl.promptInjectionFraming.off":
    "Kapalıyken bu tür içerik modele bu işaretler olmadan ulaşır.",

  "settings.securityControl.contentIsolation.title":
    "Oluşturulan sayfaların ve eklentilerin yalıtımı",
  "settings.securityControl.contentIsolation.description":
    "Oluşturulan sayfalar ve eklenti görünümleri yalnızca paketlenmiş ve satır içi kaynakları yükler ve bir eklentinin bildirdikleri dışında ağ isteği yapmaz.",
  "settings.securityControl.contentIsolation.off":
    "Kapalıyken bu sayfalar dış kaynakları yükleyebilir ve ağı kullanabilir. Uygulamaya veya Node'a hiçbir zaman erişim kazanmazlar.",

  "settings.securityControl.secretRedaction.title": "Gizli bilgilerin gizlenmesi",
  "settings.securityControl.secretRedaction.description":
    "Anahtarlar, belirteçler, parolalar ve yetkilendirme üst bilgileri yerel günlüklerde, tanılamalarda, model girdi ve çıktı kaydında ve dışa aktarılan günlüklerde değiştirilir.",
  "settings.securityControl.secretRedaction.off":
    "Kapalıyken bu değerler olduğu gibi yazılır. Kimlik bilgisi deposu dosyaları dışa aktarılan günlüklere hiçbir zaman eklenmez.",

  "settings.securityControl.shareConfirmation.title": "Yayımlamadan önce onay",
  "settings.securityControl.shareConfirmation.description":
    "Paylaşılan bir konuşmayı yayımlamak, konuşmanın özel bilgiler açısından denetlendiğinin onaylanmasını gerektirir.",
  "settings.securityControl.shareConfirmation.off":
    "Kapalıyken paylaşılan konuşma bu onay olmadan yayımlanır.",

  "settings.securityControl.updateVerification.title": "Güncelleme doğrulaması",
  "settings.securityControl.updateVerification.description":
    "Bir güncelleme yalnızca güncelleme kaynağı sağlama toplamını verdiğinde ve Windows'ta yükleyicinin imzası geçerli olduğunda yüklenir.",
  "settings.securityControl.updateVerification.off":
    "Kapalıyken bu denetimlerden geçemeyen bir güncelleme, yalnızca başarısız denetimi belirten bir iletişim kutusu onaylandıktan sonra yüklenir.",

  "settings.securityControl.repetitionGuard.title": "Tekrar koruması",
  "settings.securityControl.repetitionGuard.description":
    "Tekrar döngüsüne giren bir yanıt durdurulur ve yeniden istenir; aracı aynı araç çağrısını tekrarladığında veya aynı sonucu aldığında uyarılır.",
  "settings.securityControl.repetitionGuard.off":
    "Kapalıyken yanıtlar sonuna kadar çalışır ve tekrar uyarısı eklenmez.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Yürütülebilir dosyaları açmadan önce onay",
  "settings.securityControl.executableOpenConfirmation.description":
    "Sistemin program veya betik olarak çalıştıracağı bir dosya açılmadan önce onay istenir.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Kapalıyken bu tür dosyalar onay istenmeden açılır.",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "Bu bilgisayardaki kayıtlar",
  "settings.securityControl.records.intro":
    "Aşağıdaki her kayıt yalnızca anahtarı açıkken tutulur. Anahtarlar masaüstü uygulamasına, hizmetlerine, başlattığı aracılara ve yerel çekirdeğe uygulanır.",
  "settings.securityControl.records.notAffected":
    "Bu anahtarlar konuşmaları, ayarları, kimlik bilgilerini ve eşlenmiş cihazları etkilemez.",
  "settings.securityControl.records.logFiles.title": "Uygulama ve aracı günlük dosyaları",
  "settings.securityControl.records.logFiles.description":
    "Masaüstü uygulaması, hizmetleri, başlattığı aracılar ve yerel çekirdek bu bilgisayara tanılama günlük dosyaları yazar. Yardım > Günlükleri dışa aktar, bunları bir sorun raporu için toplar.",
  "settings.securityControl.records.logFiles.off":
    "Kapalıyken günlük dosyalarına hiçbir şey yazılmaz ve Günlükleri dışa aktar kullanılamaz. Önemli bir hata yine de standart hata çıkışına kısa bir satır yazabilir.",
  "settings.securityControl.records.logFiles.delete":
    "Silme işlemi uygulama, aracı ve yerel çekirdek günlük dosyalarını, beceri etkinleştirme günlüğünü ve uzantı etkinlik günlüğünü kaldırır.",
  "settings.securityControl.records.usageRecords.title": "Kullanım kayıtları",
  "settings.securityControl.records.usageRecords.description":
    "Her model isteği, tur ve araç çağrısı, belirteç sayıları ve süresiyle birlikte kaydedilir. Kullanım sayfası ve bir görevin belirteç toplamları bu kayıtlara dayanır.",
  "settings.securityControl.records.usageRecords.off":
    "Kapalıyken hiçbir şey kaydedilmez ve Kullanım sayfası veri göstermez.",
  "settings.securityControl.records.usageRecords.delete":
    "Silme işlemi modellerin, turların ve araçların kayıtlı kullanımını kaldırır. Konuşmalar korunur.",
  "settings.securityControl.records.modelIo.title": "Model girdi ve çıktı kaydı",
  "settings.securityControl.records.modelIo.description":
    "Model istekleri ve yanıtları, model çağrı geçmişi görünümü için bu bilgisayara kaydedilir. Eski kayıtlar otomatik olarak silinir ve gizli bilgilerin gizlenmesi açıkken gizli bilgiler gizlenir.",
  "settings.securityControl.records.modelIo.off":
    "Kapalıyken model istekleri ve yanıtları kaydedilmez.",
  "settings.securityControl.records.modelIo.delete":
    "Silme işlemi kaydedilmiş model isteklerini ve yanıtlarını kaldırır.",
  "settings.securityControl.records.debugSnapshots.title": "Oturum hata ayıklama anlık görüntüleri",
  "settings.securityControl.records.debugSnapshots.description":
    "Son model isteklerinin ağ durumu, süre ve önbellek değerleri, bir konuşmanın geliştirici araçları için bellekte tutulur. Bunlar hiçbir zaman diske yazılmaz.",
  "settings.securityControl.records.debugSnapshots.off":
    "Kapalıyken hiçbir şey tutulmaz ve o ana kadar tutulan anlık görüntüler atılır.",
  "settings.securityControl.records.confirm.title": "Bu kayıt kapatılsın mı?",
  "settings.securityControl.records.confirm.description":
    "Anahtar kapatıldıktan sonra başka bir şey kaydedilmez. Şimdiye kadar kaydedilenler korunabilir veya silinebilir.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "Anahtar kapatıldıktan sonra başka bir şey kaydedilmez. Şimdiye kadar kaydedilenler korunur ve masaüstü uygulamasında silinebilir.",
  "settings.securityControl.records.confirm.cancel": "İptal",
  "settings.securityControl.records.confirm.keep": "Kapat ve koru",
  "settings.securityControl.records.confirm.turnOff": "Kapat",
  "settings.securityControl.records.confirm.delete": "Kapat ve sil",
  "settings.securityControl.records.deleted": "Kaydedilen veriler silindi.",
  "settings.securityControl.records.deleteFailed":
    "Anahtar kapalı, ancak kaydedilen veriler silinemedi.",
  "settings.securityControl.records.usageOff.title": "Kullanım kayıtları kapalı",
  "settings.securityControl.records.usageOff.description":
    "Bu sayfa yalnızca kullanım kayıtları açıkken kullanımı gösterir. Açıldığında kullanım bu andan itibaren kaydedilir.",
  "settings.securityControl.records.debugOff":
    "Oturum hata ayıklama anlık görüntüleri kapalı. İstek ayrıntılarını burada görmek için bunları Ayarlar > Güvenlik ve denetim bölümünde açın.",
};
