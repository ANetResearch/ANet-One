/** Ayarlar > Güvenlik ve denetim (docs/anet/control.rst) Türkçe metni. Anahtarlar en-US.ts ile aynıdır. */
export const securityControlMessagesTrTR: Record<string, string> = {
  "settings.securityControl.title": "Güvenlik ve denetim",
  "settings.securityControl.intro":
    "Her koruma varsayılan olarak açıktır ve bu bilgisayara uygulanır: masaüstü uygulamasına ve onun başlattığı aracılara.",
  "settings.securityControl.remoteNote":
    "SSH ana bilgisayarlarındaki, WSL'deki, kapsayıcılardaki ve bağımsız sunuculardaki aracılar tüm korumaları açık tutar.",
  "settings.securityControl.readOnly":
    "Burada salt okunur; bu ayarlar yalnızca masaüstü uygulamasında değiştirilebilir.",
  "settings.securityControl.saveFailed": "Ayar kaydedilemedi. Yeniden deneyin.",
  "settings.securityControl.protections": "Korumalar",

  "settings.securityControl.fullControl.title": "Tam denetim",
  "settings.securityControl.fullControl.description":
    "Bu sayfadaki tüm korumaları kapatır; kapatıldığında her koruma önceki ayarına döner.",
  "settings.securityControl.fullControl.active":
    "Tam denetim açık: tüm korumalar kapalı. Tek tek ayarlar korunur ve tam denetim kapatıldığında yeniden geçerli olur.",
  "settings.securityControl.fullControl.confirm.title": "Tam denetim açılsın mı?",
  "settings.securityControl.fullControl.confirm.description":
    "Tam denetim yeniden kapatılana kadar aşağıdaki korumalar kapalı kalır.",
  "settings.securityControl.fullControl.confirm.action": "Tam denetimi aç",
  "settings.securityControl.fullControl.confirm.cancel": "İptal",

  "settings.securityControl.permissionPrompts.title": "İzin istekleri",
  "settings.securityControl.permissionPrompts.description":
    "Araçlar, konuşmanın izin moduna göre onay ister.",
  "settings.securityControl.permissionPrompts.off":
    "Kapalıyken araçlar her modda onaysız çalışır; Plan modu değişiklikleri engellemeye devam eder ve aracının soruları yanıt beklemeye devam eder.",

  "settings.securityControl.riskConfirmation.title": "Risk sınıflandırması",
  "settings.securityControl.riskConfirmation.description":
    "Komutları risklerine göre değerlendirir: Özerk moddaki tehlikeli komutlar ve ANet Inbox üzerinden gelen yüksek riskli istekler ek onay gerektirir; güvenilmeyen depolardaki Git salt okunur sayılmaz.",
  "settings.securityControl.riskConfirmation.off":
    "Kapalıyken hiçbir komut yüksek riskli sayılmaz ve hiçbiri ek onay gerektirmez.",

  "settings.securityControl.configurationProtection.title": "Yapılandırma koruması",
  "settings.securityControl.configurationProtection.description":
    "Bir aracının ANet One ayarlarında, kimlik bilgilerinde, istem geçersiz kılmalarında ve aracı yapılandırmasında yaptığı değişiklikler her modda onay gerektirir; okuma etkilenmez.",
  "settings.securityControl.configurationProtection.off":
    "Kapalıyken bu dosyalar çalışma alanı dışındaki sıradan dosyalar gibi değerlendirilir; orada düzenleme yapabilen bir aracı, bu korumalar dahil bunları değiştirebilir.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Yüksek riskli isteklerin telefondan onaylanması",
  "settings.securityControl.remoteHighRiskApproval.description":
    "Mobil uzaktan denetimde yüksek riskli istekler yalnızca reddedilebilir. İzin vermek için bu bilgisayar gerekir.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Kapalıyken uzaktan denetimdeki bir telefon, telefonda onaylandıktan sonra yüksek riskli isteklere izin verebilir.",

  "settings.securityControl.privateNetworkGuard.title": "Özel ağ koruması",
  "settings.securityControl.privateNetworkGuard.description":
    "Web getirme; geri döngü, bağlantı yerel, özel aralık ve bulut meta veri adreslerini reddeder.",
  "settings.securityControl.privateNetworkGuard.off":
    "Kapalıyken web getirme bu adreslere erişebilir ve bunlara yönelik http, https'ye yükseltilmez.",

  "settings.securityControl.promptInjectionFraming.title": "Güvenilmeyen içeriğin işaretlenmesi",
  "settings.securityControl.promptInjectionFraming.description":
    "Diğer aracıların iletileri, arka plan bildirimleri ve oluşturulan sayfaların durumu modele talimat veya onay olarak değil, güvenilmeyen olarak işaretlenmiş şekilde ulaşır.",
  "settings.securityControl.promptInjectionFraming.off":
    "Kapalıyken bu tür içerik modele bu işaretler olmadan ulaşır.",

  "settings.securityControl.contentIsolation.title":
    "Oluşturulan sayfaların ve eklentilerin yalıtımı",
  "settings.securityControl.contentIsolation.description":
    "Oluşturulan sayfalar ve eklenti görünümleri yalnızca paketlenmiş ve satır içi kaynakları yükler; ağ erişimi bir eklentinin bildirdikleriyle sınırlıdır.",
  "settings.securityControl.contentIsolation.off":
    "Kapalıyken bu sayfalar dış kaynakları yükleyebilir ve ağı kullanabilir, ancak uygulamaya veya Node'a hiçbir zaman erişemez.",

  "settings.securityControl.secretRedaction.title": "Gizli bilgilerin gizlenmesi",
  "settings.securityControl.secretRedaction.description":
    "Yerel günlüklerde, tanılamalarda, dışa aktarılan günlüklerde ve model girdi ve çıktı kaydında anahtarları, belirteçleri, parolaları ve yetkilendirme üst bilgilerini gizler.",
  "settings.securityControl.secretRedaction.off":
    "Kapalıyken bu değerler olduğu gibi yazılır. Kimlik bilgisi deposu dosyaları dışa aktarılan günlüklere hiçbir zaman eklenmez.",

  "settings.securityControl.shareConfirmation.title": "Yayımlamadan önce onay",
  "settings.securityControl.shareConfirmation.description":
    "Paylaşılan bir konuşmayı yayımlamak, konuşmanın özel bilgiler açısından denetlendiğinin onaylanmasını gerektirir.",
  "settings.securityControl.shareConfirmation.off":
    "Kapalıyken paylaşılan konuşma bu onay olmadan yayımlanır.",

  "settings.securityControl.updateVerification.title": "Güncelleme doğrulaması",
  "settings.securityControl.updateVerification.description":
    "Güncellemeler yalnızca güncelleme kaynağından bir sağlama toplamıyla ve Windows'ta geçerli imzalı bir yükleyiciyle yüklenir.",
  "settings.securityControl.updateVerification.off":
    "Kapalıyken bu denetimlerden geçemeyen bir güncelleme, yalnızca başarısız denetimi belirten bir iletişim kutusu onaylandıktan sonra yüklenir.",

  "settings.securityControl.repetitionGuard.title": "Tekrar koruması",
  "settings.securityControl.repetitionGuard.description":
    "Tekrar döngüsüne giren yanıtları durdurup yeniden ister ve tekrarlanan araç çağrıları veya sonuçlar konusunda aracıyı uyarır.",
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
    "Her kayıt yalnızca anahtarı açıkken tutulur; uygulamaya, hizmetlerine, aracılarına ve yerel çekirdeğe uygulanır.",
  "settings.securityControl.records.notAffected":
    "Konuşmalar, ayarlar, kimlik bilgileri ve eşlenmiş cihazlar etkilenmez.",
  "settings.securityControl.records.logFiles.title": "Uygulama ve aracı günlük dosyaları",
  "settings.securityControl.records.logFiles.description":
    "Uygulamanın, hizmetlerinin, aracılarının ve yerel çekirdeğin tanılama günlük dosyaları; Yardım > Günlükleri dışa aktar bunları toplar.",
  "settings.securityControl.records.logFiles.off":
    "Kapalıyken günlük dosyası yazılmaz ve Günlükleri dışa aktar kullanılamaz; önemli bir hata yine de standart hata çıkışına bir satır yazabilir.",
  "settings.securityControl.records.logFiles.delete":
    "Silme işlemi uygulama, aracı ve yerel çekirdek günlük dosyalarını, beceri etkinleştirme günlüğünü ve uzantı etkinlik günlüğünü kaldırır.",
  "settings.securityControl.records.usageRecords.title": "Kullanım kayıtları",
  "settings.securityControl.records.usageRecords.description":
    "Her model isteği, tur ve araç çağrısının belirteç sayılarını ve süresini kaydeder; Kullanım sayfası ve görev belirteç toplamları buna dayanır.",
  "settings.securityControl.records.usageRecords.off":
    "Kapalıyken hiçbir şey kaydedilmez ve Kullanım sayfası veri göstermez.",
  "settings.securityControl.records.usageRecords.delete":
    "Silme işlemi modellerin, turların ve araçların kayıtlı kullanımını kaldırır. Konuşmalar korunur.",
  "settings.securityControl.records.modelIo.title": "Model girdi ve çıktı kaydı",
  "settings.securityControl.records.modelIo.description":
    "Model isteklerini ve yanıtlarını model çağrı geçmişi görünümü için kaydeder; eski kayıtlar otomatik silinir ve gizli bilgilerin gizlenmesi açıkken gizli bilgiler gizlenir.",
  "settings.securityControl.records.modelIo.off":
    "Kapalıyken model istekleri ve yanıtları kaydedilmez.",
  "settings.securityControl.records.modelIo.delete":
    "Silme işlemi kaydedilmiş model isteklerini ve yanıtlarını kaldırır.",
  "settings.securityControl.records.debugSnapshots.title": "Oturum hata ayıklama anlık görüntüleri",
  "settings.securityControl.records.debugSnapshots.description":
    "Son model isteklerinin ağ durumu, süre ve önbellek değerlerini geliştirici araçları için bellekte tutar; hiçbir zaman diske yazılmaz.",
  "settings.securityControl.records.debugSnapshots.off":
    "Kapalıyken hiçbir şey tutulmaz ve o ana kadar tutulan anlık görüntüler atılır.",
  "settings.securityControl.records.confirm.title": "Bu kayıt kapatılsın mı?",
  "settings.securityControl.records.confirm.description":
    "Kayıt durur. Mevcut kayıtlar korunabilir veya silinebilir.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "Kayıt durur. Mevcut kayıtlar korunur ve masaüstü uygulamasında silinebilir.",
  "settings.securityControl.records.confirm.cancel": "İptal",
  "settings.securityControl.records.confirm.keep": "Kapat ve koru",
  "settings.securityControl.records.confirm.turnOff": "Kapat",
  "settings.securityControl.records.confirm.delete": "Kapat ve sil",
  "settings.securityControl.records.deleted": "Kaydedilen veriler silindi.",
  "settings.securityControl.records.deleteFailed":
    "Anahtar kapalı, ancak kaydedilen veriler silinemedi.",
  "settings.securityControl.records.usageOff.title": "Kullanım kayıtları kapalı",
  "settings.securityControl.records.usageOff.description":
    "Kullanım yalnızca kullanım kayıtları açıkken gösterilir; açıldığında kullanım o andan itibaren kaydedilir.",
  "settings.securityControl.records.debugOff":
    "Oturum hata ayıklama anlık görüntüleri kapalı. İstek ayrıntılarını burada görmek için bunları Ayarlar > Güvenlik ve denetim bölümünde açın.",
};
