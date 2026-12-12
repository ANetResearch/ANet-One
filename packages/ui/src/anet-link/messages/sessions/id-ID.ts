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
  "anetLink.sessions.tab.turns": "Giliran",
  "anetLink.sessions.tab.conversation": "Percakapan",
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
};
