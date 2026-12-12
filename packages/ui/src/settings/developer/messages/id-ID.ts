/** Mode pengembang dan Pengaturan > Pengembang > Prompt (docs/anet/developer-mode.rst). Kuncinya sama dengan en-US.ts. */
export const developerMessagesIdID: Record<string, string> = {
  "settings.sidebar.group.developer": "Pengembang",
  "settings.developer.indicator": "Mode pengembang",

  "settings.developer.mode.heading": "Mode pengembang",
  "settings.developer.mode.title": "Mode pengembang",
  "settings.developer.mode.description":
    "Menampilkan Pengaturan > Pengembang > Prompt, tempat setiap prompt yang dikirim ANet One ke model dapat dilihat dan diubah. Perubahan yang disimpan berlaku mulai permintaan berikutnya.",
  "settings.developer.mode.off":
    "Jika dinonaktifkan, halaman Prompt disembunyikan. Penggantian prompt yang tersimpan tetap berlaku hingga nilai bawaannya dipulihkan.",
  "settings.developer.mode.openPrompts": "Buka Prompt",
  "settings.developer.mode.saveFailed": "Mode pengembang tidak dapat diubah. Coba lagi.",

  "settings.developer.enable.title": "Aktifkan mode pengembang?",
  "settings.developer.enable.intro":
    "Mode pengembang memungkinkan prompt yang mengarahkan agen untuk diubah. Pertimbangkan dampak berikut sebelum melanjutkan.",
  "settings.developer.enable.risk.safeguards":
    "Prompt yang diedit mengubah tindakan agen dan dapat menghapus pengamanannya, termasuk ketentuan tentang izin dan penandaan konten yang tidak tepercaya.",
  "settings.developer.enable.risk.files":
    "Penggantian prompt disimpan sebagai file teks biasa di profil akun pengguna ini. Program apa pun yang berjalan sebagai pengguna ini dapat mengubahnya, dan agen mengikutinya.",
  "settings.developer.enable.risk.providers":
    "Prompt dikirim ke penyedia model yang dikonfigurasi pada setiap permintaan.",
  "settings.developer.enable.risk.audience":
    "Mode pengembang ditujukan bagi orang yang memahami dampak tersebut.",
  "settings.developer.enable.confirm": "Saya memahami dampak tersebut.",
  "settings.developer.enable.action": "Aktifkan mode pengembang",
  "settings.developer.enable.cancel": "Batal",

  "settings.developer.disable.title": "Nonaktifkan mode pengembang?",
  "settings.developer.disable.description":
    "Halaman Prompt akan disembunyikan. Penggantian prompt yang tersimpan tetap berlaku kecuali semua nilai bawaan dipulihkan.",
  "settings.developer.disable.count": "{count, plural, other {# penggantian prompt tersimpan.}}",
  "settings.developer.disable.restoreAll": "Pulihkan semua nilai bawaan",
  "settings.developer.disable.restoreAllHint":
    "Menghapus semua penggantian prompt yang tersimpan. Agen menggunakan prompt bawaan mulai permintaan berikutnya.",
  "settings.developer.disable.action": "Nonaktifkan mode pengembang",
  "settings.developer.disable.cancel": "Batal",
  "settings.developer.disable.restoreFailed":
    "Mode pengembang telah dinonaktifkan, tetapi nilai bawaan tidak dapat dipulihkan. Penggantian tetap tersimpan.",

  "settings.developer.prompts.title": "Prompt",
  "settings.developer.prompts.intro":
    "Setiap prompt yang dikirim ANet One ke model atau ditulis ke dalam konteks model tercantum di sini. Perubahan yang disimpan disimpan sebagai file penggantian dan berlaku mulai permintaan berikutnya. Sesi membangun ulang prompt sistem yang tersimpan saat kumpulan penggantian berubah.",
  "settings.developer.prompts.directory": "File penggantian disimpan di {path}.",
  "settings.developer.prompts.search": "Cari prompt",
  "settings.developer.prompts.empty": "Tidak ada prompt yang cocok dengan pencarian.",
  "settings.developer.prompts.loading": "Memuat prompt.",
  "settings.developer.prompts.loadFailed": "Prompt tidak dapat dibaca.",
  "settings.developer.prompts.retry": "Coba lagi",
  "settings.developer.prompts.select": "Pilih prompt untuk melihatnya.",
  "settings.developer.prompts.summary":
    "{count, plural, other {# prompt}}, {overrides, plural, other {# penggantian}}",

  "settings.developer.prompts.component.system": "Prompt sistem",
  "settings.developer.prompts.component.context": "Pemberitahuan konteks",
  "settings.developer.prompts.component.reminders": "Pengingat dan pemberitahuan",
  "settings.developer.prompts.component.subagents": "Subagen",
  "settings.developer.prompts.component.workflows": "Alur kerja",
  "settings.developer.prompts.component.tools": "Deskripsi alat",
  "settings.developer.prompts.component.compaction": "Pemadatan dan ringkasan",
  "settings.developer.prompts.component.memory": "Memori",
  "settings.developer.prompts.component.utility": "Judul dan teks yang dihasilkan",
  "settings.developer.prompts.component.desktop": "Desktop dan layanan",
  "settings.developer.prompts.component.skills": "Keterampilan bawaan",

  "settings.developer.prompts.state.default": "Bawaan",
  "settings.developer.prompts.state.overridden": "Diganti",
  "settings.developer.prompts.state.earlier": "Berdasarkan nilai bawaan sebelumnya",
  "settings.developer.prompts.state.unknownBase": "Diganti, dasar tidak tercatat",
  "settings.developer.prompts.state.notApplied": "Tidak diterapkan",
  "settings.developer.prompts.state.unsaved": "Perubahan belum disimpan",
  "settings.developer.prompts.state.readOnly": "Hanya baca",

  "settings.developer.prompts.id": "ID",
  "settings.developer.prompts.usedIn": "Digunakan di",
  "settings.developer.prompts.placeholders": "Placeholder",
  "settings.developer.prompts.placeholdersNone": "Prompt ini tidak memiliki placeholder.",
  "settings.developer.prompts.placeholdersHint":
    "Placeholder ditulis sebagai {example} dan diganti dengan nilainya saat prompt dibangun. Penggantian harus memuat semua placeholder prompt dan tidak boleh memuat placeholder lain.",

  "settings.developer.prompts.notice.earlier":
    "Penggantian ini disimpan berdasarkan nilai bawaan sebelumnya, dan nilai bawaan telah berubah sejak itu. Bandingkan versinya sebelum mempertahankan penggantian.",
  "settings.developer.prompts.notice.unknownBase":
    "File penggantian ini tidak memiliki header, sehingga nilai bawaan yang menjadi dasarnya tidak diketahui.",
  "settings.developer.prompts.notice.notApplied":
    "Penggantian ini tidak diterapkan karena placeholder-nya tidak cocok dengan prompt. Teks bawaan digunakan hingga penggantian diperbaiki.",

  "settings.developer.prompts.view.edit": "Edit",
  "settings.developer.prompts.view.diff": "Perubahan dari nilai bawaan",
  "settings.developer.prompts.view.default": "Teks bawaan",
  "settings.developer.prompts.view.threeWay": "Perbandingan tiga arah",
  "settings.developer.prompts.threeWay.defaultChanges":
    "Nilai bawaan saat diedit dibandingkan dengan nilai bawaan saat ini",
  "settings.developer.prompts.threeWay.overrideChanges":
    "Nilai bawaan saat diedit dibandingkan dengan penggantian",
  "settings.developer.prompts.threeWay.current":
    "Nilai bawaan saat ini dibandingkan dengan penggantian",
  "settings.developer.prompts.threeWay.unavailable":
    "Nilai bawaan saat diedit tidak disimpan, sehingga hanya nilai bawaan saat ini dan penggantian yang dapat dibandingkan.",
  "settings.developer.prompts.noChanges": "Teksnya sama dengan nilai bawaan.",
  "settings.developer.prompts.editor": "Teks prompt",

  "settings.developer.prompts.missing": "Placeholder yang hilang: {names}.",
  "settings.developer.prompts.unknown": "Placeholder yang tidak dikenal: {names}.",
  "settings.developer.prompts.invalid":
    "Penggantian tidak disimpan karena placeholder-nya tidak cocok dengan prompt.",

  "settings.developer.prompts.save": "Simpan",
  "settings.developer.prompts.discard": "Buang perubahan",
  "settings.developer.prompts.restore": "Pulihkan nilai bawaan",
  "settings.developer.prompts.saved": "Tersimpan. Perubahan berlaku mulai permintaan berikutnya.",
  "settings.developer.prompts.savedDefault":
    "Tersimpan. Teksnya sama dengan nilai bawaan, sehingga tidak ada penggantian yang disimpan.",
  "settings.developer.prompts.restored":
    "Nilai bawaan dipulihkan. Berlaku mulai permintaan berikutnya.",
  "settings.developer.prompts.saveFailed": "Penggantian tidak dapat disimpan.",
  "settings.developer.prompts.restoreFailed": "Nilai bawaan tidak dapat dipulihkan.",
  "settings.developer.prompts.restoreConfirm.title": "Pulihkan teks bawaan?",
  "settings.developer.prompts.restoreConfirm.description":
    "Penggantian yang tersimpan untuk prompt ini akan dihapus. Teks bawaan berlaku mulai permintaan berikutnya.",
  "settings.developer.prompts.restoreConfirm.action": "Pulihkan nilai bawaan",
  "settings.developer.prompts.restoreConfirm.cancel": "Batal",

  "settings.developer.prompts.exchange.export": "Ekspor",
  "settings.developer.prompts.exchange.import": "Impor",
  "settings.developer.prompts.exchange.exportNone":
    "Ekspor tersedia jika setidaknya satu prompt berbeda dari nilai bawaannya.",
  "settings.developer.prompts.exchange.selected": "{selected} dari {total} dipilih",
  "settings.developer.prompts.exchange.selectAll": "Pilih semua",
  "settings.developer.prompts.exchange.selectNone": "Hapus pilihan",
  "settings.developer.prompts.exchange.cancel": "Batal",
  "settings.developer.prompts.exchange.close": "Tutup",
  "settings.developer.prompts.exchange.developerModeOff":
    "Ekspor dan impor hanya tersedia saat mode pengembang aktif.",
  "settings.developer.prompts.exchange.notDesktop":
    "Ekspor dan impor hanya tersedia di jendela desktop ANet One.",
  "settings.developer.prompts.exchange.invalidRequest":
    "Permintaan tidak dapat diproses. Buka kembali halaman Prompt, lalu coba lagi.",
  "settings.developer.prompts.export.title": "Ekspor penggantian prompt",
  "settings.developer.prompts.export.description":
    "Hanya prompt yang teks tersimpannya berbeda dari nilai bawaan yang dicantumkan. File berisi teks setiap penggantian yang dipilih dan menandai nilai bawaan yang menjadi dasar penulisannya. Tidak ada hal lain yang ditulis.",
  "settings.developer.prompts.export.notApplied":
    "{count, plural, other {# penggantian tidak dicantumkan karena placeholder-nya tidak cocok dengan prompt.}}",
  "settings.developer.prompts.export.action": "Ekspor",
  "settings.developer.prompts.export.done":
    "Telah mengekspor {count, plural, other {# penggantian prompt}} ke {path}.",
  "settings.developer.prompts.export.nothing":
    "Tidak ada prompt terpilih yang masih berbeda dari nilai bawaannya. Tidak ada yang diekspor.",
  "settings.developer.prompts.export.failed": "Penggantian prompt tidak dapat diekspor.",
  "settings.developer.prompts.import.title": "Impor penggantian prompt",
  "settings.developer.prompts.import.description":
    "Setiap entri dalam file dicantumkan beserta efeknya. Entri yang dipilih menggantikan teks tersimpan prompt terkait dan berlaku mulai permintaan berikutnya. Entri yang tidak dapat diterapkan tidak dapat dipilih.",
  "settings.developer.prompts.import.risk":
    "Prompt yang diimpor mengubah apa yang disampaikan kepada agen dan dapat menghapus pengamanannya. Terapkan hanya file dari sumber tepercaya.",
  "settings.developer.prompts.import.file": "File: {name}",
  "settings.developer.prompts.import.application": "Diekspor oleh ANet One {version}.",
  "settings.developer.prompts.import.exported": "Diekspor pada {date}.",
  "settings.developer.prompts.import.none": "Tidak ada entri dalam file ini yang dapat diterapkan.",
  "settings.developer.prompts.import.state.change": "Mengubah prompt saat ini",
  "settings.developer.prompts.import.state.default": "Sama dengan nilai bawaan",
  "settings.developer.prompts.import.state.earlierDefault": "Ditulis untuk nilai bawaan lain",
  "settings.developer.prompts.import.state.same": "Sama dengan teks saat ini",
  "settings.developer.prompts.import.state.unknownId": "ID tidak dikenal",
  "settings.developer.prompts.import.state.duplicate": "ID duplikat",
  "settings.developer.prompts.import.state.placeholders": "Placeholder tidak valid",
  "settings.developer.prompts.import.detail.default":
    "Menerapkan entri ini akan menghapus penggantian yang tersimpan, dan teks bawaan berlaku.",
  "settings.developer.prompts.import.detail.earlierDefault":
    "Nilai bawaan prompt ini telah berubah sejak teks ini ditulis. Bandingkan versinya sebelum menerapkannya.",
  "settings.developer.prompts.import.detail.same":
    "Teks tersimpan sudah sama dengan entri ini. Tidak ada yang perlu diterapkan.",
  "settings.developer.prompts.import.detail.unknownId":
    "Tidak ada prompt dengan ID ini di versi ini. Entri tidak dapat diterapkan.",
  "settings.developer.prompts.import.detail.duplicate":
    "File berisi lebih dari satu entri dengan ID ini. Tidak satu pun dapat diterapkan.",
  "settings.developer.prompts.import.compare": "Bandingkan",
  "settings.developer.prompts.import.compareHide": "Sembunyikan perbandingan",
  "settings.developer.prompts.import.compare.current":
    "Teks saat ini dibandingkan dengan teks yang diimpor",
  "settings.developer.prompts.import.action": "Terapkan yang dipilih",
  "settings.developer.prompts.import.failed": "Entri yang dipilih tidak dapat diterapkan.",
  "settings.developer.prompts.import.summary.title": "Hasil impor",
  "settings.developer.prompts.import.summary.written":
    "{count, plural, other {# penggantian prompt disimpan.}}",
  "settings.developer.prompts.import.summary.removed":
    "{count, plural, other {# penggantian dihapus karena teks yang diimpor sama dengan nilai bawaan.}}",
  "settings.developer.prompts.import.summary.failed":
    "{count, plural, other {# entri tidak dapat diterapkan. Prompt terkait tidak diubah.}}",
  "settings.developer.prompts.import.summary.next":
    "Perubahan berlaku mulai permintaan berikutnya. Prompt yang tidak dipilih tidak diubah.",
  "settings.developer.prompts.import.failure.unknown-prompt": "Tidak ada prompt dengan ID ini.",
  "settings.developer.prompts.import.failure.duplicate":
    "ID muncul lebih dari sekali dalam permintaan.",
  "settings.developer.prompts.import.failure.placeholders":
    "Placeholder tidak cocok dengan prompt.",
  "settings.developer.prompts.import.failure.too-large":
    "Teks melebihi batas ukuran file penggantian.",
  "settings.developer.prompts.import.failure.write-failed": "File penggantian tidak dapat ditulis.",
  "settings.developer.prompts.import.error.title": "File tidak dapat diimpor",
  "settings.developer.prompts.import.error.not-a-file": "Item yang dipilih bukan file biasa.",
  "settings.developer.prompts.import.error.read-failed": "File tidak dapat dibaca.",
  "settings.developer.prompts.import.error.too-large": "Ukuran file melebihi {limit}.",
  "settings.developer.prompts.import.error.encoding": "File bukan teks UTF-8.",
  "settings.developer.prompts.import.error.not-json": "File bukan JSON yang valid.",
  "settings.developer.prompts.import.error.not-an-export":
    "File ini bukan hasil ekspor penggantian prompt ANet One.",
  "settings.developer.prompts.import.error.unsupported-version":
    "File menggunakan versi format {version}, yang tidak dapat dibaca oleh versi ANet One ini.",
  "settings.developer.prompts.import.error.empty": "File tidak berisi prompt.",
  "settings.developer.prompts.import.error.too-many-entries":
    "File berisi lebih dari {limit} entri.",
  "settings.developer.prompts.import.error.malformed":
    "Anggota {member} tidak ada atau tidak valid.",

  "settings.developer.prompts.skills.intro":
    "Keterampilan bawaan adalah instruksi yang dimuat agen saat suatu tugas memerlukannya. Keterampilan ini ditampilkan di sini sebagai hanya baca dan tidak diubah oleh penggantian prompt.",
  "settings.developer.prompts.skills.overrideNote":
    "Keterampilan dengan nama yang sama yang ditempatkan di {path} ditemukan lebih dahulu daripada keterampilan bawaan saat agen memintanya berdasarkan nama. Keterampilan bawaan tetap tersedia dengan nama lengkapnya.",
  "settings.developer.prompts.skills.openFolder": "Buka di folder",
  "settings.developer.prompts.skills.openFailed": "Folder tidak dapat dibuka.",
  "settings.developer.prompts.skills.noWorkspace":
    "Keterampilan bawaan dicantumkan untuk ruang kerja saat ini. Buka ruang kerja untuk mencantumkannya.",
  "settings.developer.prompts.skills.empty": "Tidak ada keterampilan bawaan yang ditemukan.",
  "settings.developer.prompts.skills.plugin": "Plugin",
  "settings.developer.prompts.skills.path": "File",
  "settings.developer.prompts.skills.text": "Teks keterampilan",
};
