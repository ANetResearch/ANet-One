/** Indonesian copy of the ANet page's sessions (keys as in en-US.ts). */
export const anetLinkSessionsMessagesIdID: Record<string, string> = {
  "anetLink.answer.form.sessionScope": "Izinkan untuk sesi ini",
  "anetLink.answer.form.sessionScopeHint":
    "Selanjutnya ANet Inbox mengizinkan alat ini selama sisa sesi tanpa bertanya lagi; untuk perintah shell, hanya perintah yang sama.",
  "anetLink.sessions.status.working": "Bekerja",
  "anetLink.sessions.status.waiting": "Menunggu Anda",
  "anetLink.sessions.status.idle": "Diam",
  "anetLink.sessions.status.ended": "Berakhir",
  "anetLink.sessions.status.unreachable": "{computer} tidak dapat dijangkau sejak {time}",
  "anetLink.sessions.status.unreachableNever": "{computer} tidak dapat dijangkau",
  "anetLink.sessions.thisComputer": "Komputer ini",
  "anetLink.sessions.currentTool": "Alat yang sedang berjalan",
  "anetLink.sessions.lastReply": "Balasan terakhir",
  "anetLink.sessions.loading": "Memuat sesi",
  "anetLink.sessions.missing": "ANet Inbox tidak lagi menyimpan sesi ini.",
  "anetLink.sessions.offline": "ANet Inbox tidak tersedia. Sesi tidak dapat dibaca.",
  "anetLink.sessions.unreachable":
    "{computer} tidak dapat dijangkau saat ini. Sesi tidak dapat dibaca.",
  "anetLink.sessions.unsupported": "ANet Inbox pada {computer} tidak menyediakan detail sesi.",
  "anetLink.sessions.asOf": "Per {time}",
  "anetLink.sessions.turnCount": "Giliran: {count}",
  "anetLink.sessions.turn": "Giliran {n}",
  "anetLink.sessions.turn.system": "Dimulai oleh lingkungan agen",
  "anetLink.sessions.turn.prompt": "Prompt",
  "anetLink.sessions.turn.details": "Detail",
  "anetLink.sessions.turns.empty": "Tidak ada giliran yang tercatat untuk sesi ini.",
  "anetLink.sessions.turns.older": "Tampilkan giliran sebelumnya",
  "anetLink.sessions.ask.forSession": "untuk sesi ini",
  "anetLink.sessions.transcript.loading": "Memuat percakapan",
  "anetLink.sessions.transcript.empty": "Percakapan belum memiliki entri.",
  "anetLink.sessions.transcript.older": "Tampilkan entri sebelumnya",
  "anetLink.sessions.transcript.off":
    "Transkrip ringkas dinonaktifkan di ANet Inbox pada {computer}. Untuk mengaktifkannya, jalankan {command} di komputer tersebut.",
  "anetLink.sessions.transcript.offHint":
    "Transkrip ringkas menampilkan prompt, balasan, dan panggilan alat dari sebuah sesi. ANet Inbox membacanya sesuai permintaan dari berkas transkrip milik agen, menyamarkan rahasia, dan tidak menyimpan salinan.",
  "anetLink.sessions.transcript.gone": "Berkas transkrip sesi ini tidak lagi ada di {computer}.",
  "anetLink.sessions.transcript.missing":
    "ANet Inbox pada {computer} tidak lagi menyimpan sesi ini.",
  "anetLink.sessions.transcript.unsupported":
    "ANet Inbox pada {computer} tidak menyediakan transkrip.",
  "anetLink.sessions.transcript.cut": "Dipersingkat",
  "anetLink.sessions.transcript.subagent": "Pekerjaan subagen ({count} entri)",
  "anetLink.sessions.transcript.tool.running": "Berjalan",
  "anetLink.sessions.transcript.tool.done": "Selesai",
  "anetLink.sessions.transcript.tool.error": "Gagal",
  "anetLink.sessions.transcript.tool.denied": "Ditolak",
  "anetLink.sessions.transcript.entry.loading": "Memuat detail",
  "anetLink.sessions.transcript.entry.failed": "Detail tidak dapat dibaca.",
  "anetLink.sessions.transcript.entry.input": "Masukan",
  "anetLink.sessions.transcript.entry.inputCut": "Masukan dipersingkat.",
  "anetLink.sessions.transcript.entry.diff": "Perubahan",
  "anetLink.sessions.transcript.entry.output": "Keluaran",
  "anetLink.sessions.transcript.entry.outputHidden": "Keluaran tidak dibagikan",
  "anetLink.sessions.transcript.entry.outputHiddenHint":
    "ANet Inbox membagikan keluaran alat hanya jika sakelar transcripts_tool_output aktif.",
  "anetLink.sessions.message.label": "Pesan untuk sesi",
  "anetLink.sessions.message.placeholderIdle": "Tulis pesan untuk sesi",
  "anetLink.sessions.message.placeholderResume": "Tulis prompt berikutnya",
  "anetLink.sessions.message.idleNote": "Sesi sedang tidak menjalankan giliran.",
  "anetLink.sessions.message.idleHint":
    "ANet Inbox menyampaikan pesan saat sesi menjalankan giliran berikutnya di {computer}. Untuk melanjutkan sesi dari komputer ini, sakelar resume ANet Inbox di {computer} harus aktif.",
  "anetLink.sessions.resume.action": "Lanjutkan di {computer}",
  "anetLink.sessions.resume.note": "Prompt ini memulai giliran berikutnya dari sesi ini.",
  "anetLink.sessions.resume.hint":
    "ANet Inbox pada {computer} melanjutkan sesi di latar belakang dengan prompt ini. Permintaan dari proses tersebut diteruskan ke perangkat pemilik.",
  "anetLink.sessions.resume.resumed": "Sesi berlanjut di {computer}.",
  "anetLink.sessions.resume.input": "Teks telah disampaikan ke giliran yang sedang berjalan.",
  "anetLink.sessions.resume.sent":
    "Prompt telah dimasukkan ke antrean untuk {computer}. Sesi akan berlanjut di sana setelah ANet Inbox menerimanya.",
  "anetLink.sessions.resume.off":
    "ANet Inbox pada {computer} tidak melanjutkan sesi atas permintaan. Sakelar resume pada kebijakan peruteannya mengaktifkan fitur ini.",
  "anetLink.sessions.resume.busy":
    "Sesi sedang digunakan di terminal pada {computer}. Lanjutkan di sana.",
  "anetLink.sessions.resume.unknown": "ANet Inbox pada {computer} tidak lagi menyimpan sesi ini.",
  "anetLink.sessions.resume.refused": "ANet Inbox tidak menerima prompt ({reason}).",
  "anetLink.tasks.nav": "Tugas",
  "anetLink.tasksPage.description":
    "Sesi, tugas, dan permintaan agen di komputer ini dan komputer lain milik pemilik, sebagaimana dilaporkan ANet Inbox. Memilih entri menampilkan percakapannya, tempat permintaan yang menunggu dapat dijawab.",
  "anetLink.tasksPage.linkDescription":
    "Sesi, tugas, dan permintaan setiap agen tercantum di Tugas pada navigasi, beserta percakapan sesi yang dipilih.",
  "anetLink.tasksPage.open": "Buka Tugas",
  "anetLink.tasksPage.waitingBadge": "Permintaan menunggu: {count}",
  "anetLink.tasksPage.offline":
    "ANet Inbox tidak tersedia. Log percakapan yang tersimpan ditampilkan.",
  "anetLink.tasksPage.listLabel": "Sesi dan tugas",
  "anetLink.tasksPage.group.waiting": "Menunggu Anda",
  "anetLink.tasksPage.group.working": "Bekerja",
  "anetLink.tasksPage.group.recent": "Terbaru",
  "anetLink.tasksPage.back": "Semua tugas",
  "anetLink.tasksPage.backToSession": "Kembali ke sesi",
  "anetLink.tasksPage.noSelection": "Tidak ada sesi, tugas, atau permintaan yang dipilih.",
  "anetLink.tasksPage.askClosed": "Permintaan ini sudah dijawab atau tidak lagi menunggu.",
  "anetLink.logStore.title": "Penyimpanan log percakapan",
  "anetLink.logStore.hint":
    "ANet One menyimpan salinan lokal log percakapan komputer ini dan komputer lain milik pemilik: sesi, giliran, transkrip ringkas, dan detail alat yang sudah dilihat. Dengan demikian sesi langsung terbuka dan tetap dapat dibaca saat komputer tidak dapat dijangkau. Salinan disinkronkan di latar belakang, disimpan di direktori data ANet One, dan tidak pernah keluar dari komputer ini. Sakelar transkrip setiap ANet Inbox tetap berlaku: log komputer yang tidak membagikan transkrip tidak disimpan maupun dipertahankan. Saat batas tercapai, sesi yang paling lama tidak diperbarui dihapus lebih dahulu. Nonaktif menghentikan penyimpanan dan sinkronisasi serta menghapus log yang tersimpan.",
  "anetLink.logStore.file": "Berkas: {path}",
  "anetLink.logStore.limit": "Batas penyimpanan",
  "anetLink.logStore.limitOff": "Nonaktif",
  "anetLink.logStore.off": "Penyimpanan dan sinkronisasi latar belakang nonaktif.",
  "anetLink.logStore.unavailable": "Penyimpanan log percakapan tidak tersedia pada koneksi ini.",
  "anetLink.logStore.failed": "Penyimpanan log percakapan tidak dapat dibuka.",
  "anetLink.logStore.usage": "Tersimpan: {used} dari {limit} · Sesi: {sessions}",
  "anetLink.logStore.clear": "Hapus log tersimpan",
  "anetLink.logStore.clearTitle": "Hapus log percakapan tersimpan",
  "anetLink.logStore.clearDescription":
    "Semua log percakapan yang tersimpan di komputer ini akan dihapus. Selama penyimpanan tetap aktif, log akan disinkronkan kembali dari ANet Inbox.",
  "anetLink.logStore.clearConfirm": "Hapus",
  "anetLink.logStore.cancel": "Batal",
  "anetLink.logStore.cleared": "Log percakapan tersimpan telah dihapus.",
  "anetLink.logStore.clearRefused":
    "Log tersimpan hanya dapat dihapus di komputer yang menyimpannya.",
  "anetLink.logStore.clearFailed": "Log tersimpan tidak dapat dihapus.",
  "anetLink.logStore.readOnly":
    "Batas penyimpanan hanya dapat diubah, dan log tersimpan hanya dapat dihapus, di komputer yang menyimpannya.",
  "anetLink.approvals.invisibleCharacters":
    "Perintah ini berisi karakter tak terlihat atau karakter yang mengubah arah teks, ditampilkan sebagai kode berbingkai. Periksa sebelum menjawab.",
};
