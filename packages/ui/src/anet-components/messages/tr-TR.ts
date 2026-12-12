/** Agent connections card (specs/anet-components.md, "Agent connections"). Turkish copy; keys match en-US.ts. */
export const anetAgentConnectionsMessagesTrTR: Record<string, string> = {
  "anetComponents.agents.title": "Ajan bağlantıları",
  "anetComponents.agents.description":
    "Bu bilgisayardaki Claude Code'u ANet Inbox'a bağlar. Hiçbir şey otomatik olarak yüklenmez: her değişiklik eksiksiz gösterilir ve yalnızca onaydan sonra yapılır.",
  "anetComponents.agents.loading": "Ajan bağlantıları okunuyor",
  "anetComponents.agents.planning": "Değişiklik hazırlanıyor",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox yüklü değil. Ajanları bağlamak için ANet bileşenleri bölümünden yükleyin.",
  "anetComponents.agents.availability.inbox-too-old":
    "Yüklü ANet Inbox ajan bağlantıları sunmuyor. 0.2.0 veya daha yeni bir ANet Inbox sürümüne güncelleyin.",
  "anetComponents.agents.availability.failed": "Ajan bağlantıları okunamadı. {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}, {path} konumunda.",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code, {path} konumunda.",
  "anetComponents.agents.claude.missing":
    "Claude Code bu bilgisayarda bulunamadı. Claude Code için ayarlar yine de hazırlanabilir.",
  "anetComponents.agents.settings.error": "Ayar dosyası {path} okunamadı: {detail}",
  "anetComponents.agents.binaryMissing":
    "Yüklü kancalar artık mevcut olmayan bir programı çağırıyor. Onarmak için kancaları güncelleyin.",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox çalışmıyor. ANet Inbox çalışana kadar Claude Code terminalde sorar.",
  "anetComponents.agents.switch.decisions": "Eşlenmiş cihazlarda kararlar",
  "anetComponents.agents.switch.decisions.description":
    "Claude Code'un izin istekleri, soruları ve plan onayları eşlenmiş cihazlara gönderilir. Yanıt gelmezse Claude Code terminalde sorar.",
  "anetComponents.agents.switch.progress": "İlerleme ve mesajlar",
  "anetComponents.agents.switch.progress.description":
    "Bir Claude Code oturumunun her turu, kilometre taşları ve sonucuyla birlikte bir görev olur; sahibin mesajları oturuma ulaşır.",
  "anetComponents.agents.switch.tools": "Ajan için araçlar",
  "anetComponents.agents.switch.tools.description":
    "ANet Inbox MCP sunucusunu Claude Code için kaydeder; böylece ajan bildirim gönderebilir, soru sorabilir ve görevlerini kendisi bildirebilir.",
  "anetComponents.agents.partial": "Kısmen yüklü",
  "anetComponents.agents.update.description":
    "Yüklü bağlantılar, bu ANet Inbox sürümünün bağlantılarından farklı.",
  "anetComponents.agents.update.hooks": "Kancaları güncelle",
  "anetComponents.agents.update.mcp": "MCP kaydını güncelle",
  "anetComponents.agents.confirm.title.hooksInstall": "ANet Inbox kancalarını yükle",
  "anetComponents.agents.confirm.title.hooksUninstall": "ANet Inbox kancalarını kaldır",
  "anetComponents.agents.confirm.title.hooksUpdate": "ANet Inbox kancalarını güncelle",
  "anetComponents.agents.confirm.title.mcpInstall": "ANet Inbox MCP sunucusunu kaydet",
  "anetComponents.agents.confirm.title.mcpUninstall": "ANet Inbox MCP sunucusunu kaldır",
  "anetComponents.agents.confirm.title.mcpUpdate": "ANet Inbox MCP sunucusunu güncelle",
  "anetComponents.agents.confirm.description":
    "ANet Inbox tarafından bildirilen değişiklik tam olarak aşağıdadır. Diğer tüm girdiler ve ayarlar korunur.",
  "anetComponents.agents.confirm.replanned":
    "Değişiklik hazırlandıktan sonra dosyalar değişti ve hiçbir şey uygulanmadı. Yeni değişiklik aşağıdadır.",
  "anetComponents.agents.confirm.apply": "Değişikliği uygula",
  "anetComponents.agents.change.file": "Dosya",
  "anetComponents.agents.change.profiles": "Profiller",
  "anetComponents.agents.change.scope": "Kapsam",
  "anetComponents.agents.change.backup": "Geçerli dosyanın bir kopyası aynı klasörde saklanır.",
  "anetComponents.agents.change.nothing": "Hiçbir şey değişmez: yapılandırma zaten istendiği gibi.",
  "anetComponents.agents.change.remove": "Kaldırılacak girdiler: {count}",
  "anetComponents.agents.change.add": "Eklenecek girdiler: {count}",
  "anetComponents.agents.change.run": "Çalıştırılacak komutlar: {count}",
  "anetComponents.agents.change.entry": "profil {profile}, süre sınırı {timeout} sn",
  "anetComponents.agents.change.async": "arka planda çalışır",
  "anetComponents.agents.outcome.done": "Değişiklik uygulandı.",
  "anetComponents.agents.outcome.failed": "Değişiklik uygulanmadı. {detail}",
  "anetComponents.agents.outcome.unavailable": "ANet Inbox bu değişikliği yapamıyor. {detail}",
  "anetComponents.agents.outcome.busy":
    "Başka bir değişiklik sürüyor. Tamamlandığında yeniden deneyin.",
};
