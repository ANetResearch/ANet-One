/** Pengaturan > Keamanan dan kontrol (docs/anet/control.rst), teks bahasa Indonesia. Kuncinya sama dengan en-US.ts. */
export const securityControlMessagesIdID: Record<string, string> = {
  "settings.securityControl.title": "Keamanan dan kontrol",
  "settings.securityControl.intro":
    "Setiap perlindungan aktif secara default dan berlaku untuk komputer ini: aplikasi desktop dan agen yang dijalankannya.",
  "settings.securityControl.remoteNote":
    "Agen di host SSH, WSL, kontainer, dan server mandiri tetap mengaktifkan semua perlindungan.",
  "settings.securityControl.readOnly":
    "Hanya baca di sini; pengaturan ini hanya dapat diubah di aplikasi desktop.",
  "settings.securityControl.saveFailed": "Pengaturan tidak dapat disimpan. Coba lagi.",
  "settings.securityControl.protections": "Perlindungan",

  "settings.securityControl.fullControl.title": "Kontrol penuh",
  "settings.securityControl.fullControl.description":
    "Menonaktifkan semua perlindungan di halaman ini; saat dinonaktifkan, setiap perlindungan kembali ke pengaturan sebelumnya.",
  "settings.securityControl.fullControl.active":
    "Kontrol penuh aktif: semua perlindungan nonaktif. Pengaturan masing-masing tetap disimpan dan berlaku lagi saat kontrol penuh dinonaktifkan.",
  "settings.securityControl.fullControl.confirm.title": "Aktifkan kontrol penuh?",
  "settings.securityControl.fullControl.confirm.description":
    "Perlindungan berikut akan nonaktif sampai kontrol penuh dinonaktifkan kembali.",
  "settings.securityControl.fullControl.confirm.action": "Aktifkan kontrol penuh",
  "settings.securityControl.fullControl.confirm.cancel": "Batal",

  "settings.securityControl.permissionPrompts.title": "Permintaan izin",
  "settings.securityControl.permissionPrompts.description":
    "Alat meminta persetujuan sesuai mode izin percakapan.",
  "settings.securityControl.permissionPrompts.off":
    "Jika dinonaktifkan, alat berjalan tanpa persetujuan di semua mode; Mode perencanaan tetap mencegah perubahan, dan pertanyaan agen tetap menunggu jawaban.",

  "settings.securityControl.riskConfirmation.title": "Klasifikasi risiko",
  "settings.securityControl.riskConfirmation.description":
    "Menilai perintah berdasarkan risiko: perintah berbahaya dalam Mode otonom dan permintaan berisiko tinggi melalui ANet Inbox memerlukan konfirmasi tambahan; Git di repositori tidak tepercaya tidak diperlakukan sebagai hanya-baca.",
  "settings.securityControl.riskConfirmation.off":
    "Jika dinonaktifkan, tidak ada perintah yang dinilai berisiko tinggi, dan tidak ada yang memerlukan konfirmasi tambahan.",

  "settings.securityControl.configurationProtection.title": "Perlindungan konfigurasi",
  "settings.securityControl.configurationProtection.description":
    "Perubahan agen pada pengaturan, kredensial, penggantian prompt, dan konfigurasi agen ANet One memerlukan persetujuan di setiap mode; membaca tidak terpengaruh.",
  "settings.securityControl.configurationProtection.off":
    "Jika dinonaktifkan, file ini diperlakukan sebagai file biasa di luar ruang kerja; agen yang boleh mengedit di sana dapat mengubahnya, termasuk perlindungan ini.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Persetujuan permintaan berisiko tinggi dari ponsel",
  "settings.securityControl.remoteHighRiskApproval.description":
    "Dalam kontrol jarak jauh seluler, permintaan berisiko tinggi hanya dapat ditolak. Untuk mengizinkannya diperlukan komputer ini.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Jika dinonaktifkan, ponsel dalam kontrol jarak jauh dapat mengizinkan permintaan berisiko tinggi setelah konfirmasi di ponsel.",

  "settings.securityControl.privateNetworkGuard.title": "Perlindungan jaringan privat",
  "settings.securityControl.privateNetworkGuard.description":
    "Pengambilan web menolak alamat loopback, link-local, rentang privat, dan metadata cloud.",
  "settings.securityControl.privateNetworkGuard.off":
    "Jika dinonaktifkan, pengambilan web dapat menjangkau alamat tersebut, dan http ke alamat itu tidak ditingkatkan ke https.",

  "settings.securityControl.promptInjectionFraming.title": "Penandaan konten yang tidak tepercaya",
  "settings.securityControl.promptInjectionFraming.description":
    "Pesan dari agen lain, notifikasi latar belakang, dan status halaman yang dihasilkan sampai ke model dengan tanda tidak tepercaya, bukan sebagai instruksi atau persetujuan.",
  "settings.securityControl.promptInjectionFraming.off":
    "Jika dinonaktifkan, konten tersebut sampai ke model tanpa tanda ini.",

  "settings.securityControl.contentIsolation.title": "Isolasi halaman yang dihasilkan dan plugin",
  "settings.securityControl.contentIsolation.description":
    "Halaman yang dihasilkan dan tampilan plugin hanya memuat sumber daya bawaan dan inline; akses jaringan terbatas pada yang dideklarasikan plugin.",
  "settings.securityControl.contentIsolation.off":
    "Jika dinonaktifkan, halaman ini dapat memuat sumber daya eksternal dan menggunakan jaringan, tetapi tidak pernah mengakses aplikasi atau Node.",

  "settings.securityControl.secretRedaction.title": "Penyamaran rahasia",
  "settings.securityControl.secretRedaction.description":
    "Menyamarkan kunci, token, kata sandi, dan header otorisasi di log lokal, diagnostik, log yang diekspor, serta catatan input dan output model.",
  "settings.securityControl.secretRedaction.off":
    "Jika dinonaktifkan, nilai-nilai ini ditulis apa adanya. File penyimpanan kredensial tidak pernah disertakan dalam log yang diekspor.",

  "settings.securityControl.shareConfirmation.title": "Konfirmasi sebelum memublikasikan",
  "settings.securityControl.shareConfirmation.description":
    "Memublikasikan percakapan bersama memerlukan konfirmasi bahwa percakapan tersebut telah diperiksa dari informasi pribadi.",
  "settings.securityControl.shareConfirmation.off":
    "Jika dinonaktifkan, percakapan bersama dipublikasikan tanpa konfirmasi ini.",

  "settings.securityControl.updateVerification.title": "Verifikasi pembaruan",
  "settings.securityControl.updateVerification.description":
    "Pembaruan hanya diinstal dengan checksum dari sumber pembaruan dan, di Windows, penginstal bertanda tangan valid.",
  "settings.securityControl.updateVerification.off":
    "Jika dinonaktifkan, pembaruan yang gagal dalam pemeriksaan ini hanya diinstal setelah dialog yang menyebutkan pemeriksaan yang gagal dikonfirmasi.",

  "settings.securityControl.repetitionGuard.title": "Pelindung pengulangan",
  "settings.securityControl.repetitionGuard.description":
    "Menghentikan dan meminta ulang balasan yang terjebak dalam pengulangan, serta mengingatkan agen tentang panggilan alat atau hasil yang berulang.",
  "settings.securityControl.repetitionGuard.off":
    "Jika dinonaktifkan, balasan berjalan sampai selesai, dan tidak ada pengingat pengulangan yang ditambahkan.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Konfirmasi sebelum membuka file yang dapat dieksekusi",
  "settings.securityControl.executableOpenConfirmation.description":
    "Sebelum membuka file yang akan dijalankan sistem sebagai program atau skrip, konfirmasi diminta terlebih dahulu.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Jika dinonaktifkan, file tersebut dibuka tanpa konfirmasi.",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "Catatan di komputer ini",
  "settings.securityControl.records.intro":
    "Setiap catatan disimpan hanya selama sakelarnya aktif; berlaku untuk aplikasi, layanannya, agennya, dan inti lokal.",
  "settings.securityControl.records.notAffected":
    "Percakapan, pengaturan, kredensial, dan perangkat yang dipasangkan tidak terpengaruh.",
  "settings.securityControl.records.logFiles.title": "File log aplikasi dan agen",
  "settings.securityControl.records.logFiles.description":
    "File log diagnostik aplikasi, layanannya, agennya, dan inti lokal; Bantuan > Ekspor log mengumpulkannya.",
  "settings.securityControl.records.logFiles.off":
    "Jika nonaktif, tidak ada file log yang ditulis dan Ekspor log tidak tersedia; kesalahan fatal tetap dapat menulis satu baris ke keluaran galat standar.",
  "settings.securityControl.records.logFiles.delete":
    "Penghapusan menghapus file log aplikasi, agen, dan inti lokal, log aktivasi keterampilan, serta log aktivitas ekstensi.",
  "settings.securityControl.records.usageRecords.title": "Catatan penggunaan",
  "settings.securityControl.records.usageRecords.description":
    "Mencatat jumlah token dan durasi setiap permintaan model, giliran, dan panggilan alat; menjadi dasar halaman Penggunaan dan total token tugas.",
  "settings.securityControl.records.usageRecords.off":
    "Jika nonaktif, tidak ada yang dicatat, dan halaman Penggunaan tidak menampilkan data.",
  "settings.securityControl.records.usageRecords.delete":
    "Penghapusan menghapus penggunaan model, giliran, dan alat yang tercatat. Percakapan tetap disimpan.",
  "settings.securityControl.records.modelIo.title": "Catatan masukan dan keluaran model",
  "settings.securityControl.records.modelIo.description":
    "Menyimpan permintaan dan respons model untuk tampilan jejak panggilan model; catatan lama dihapus otomatis, dan rahasia disamarkan selama penyamaran rahasia aktif.",
  "settings.securityControl.records.modelIo.off":
    "Jika nonaktif, permintaan model dan responsnya tidak disimpan.",
  "settings.securityControl.records.modelIo.delete":
    "Penghapusan menghapus permintaan model dan respons yang tersimpan.",
  "settings.securityControl.records.debugSnapshots.title": "Cuplikan debug sesi",
  "settings.securityControl.records.debugSnapshots.description":
    "Menyimpan status jaringan, waktu, dan angka cache permintaan model terbaru di memori untuk alat pengembang; tidak pernah ditulis ke disk.",
  "settings.securityControl.records.debugSnapshots.off":
    "Jika nonaktif, tidak ada yang disimpan, dan cuplikan yang tersimpan sejauh ini dibuang.",
  "settings.securityControl.records.confirm.title": "Nonaktifkan catatan ini?",
  "settings.securityControl.records.confirm.description":
    "Pencatatan berhenti. Catatan yang ada dapat disimpan atau dihapus.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "Pencatatan berhenti. Catatan yang ada tetap disimpan dan dapat dihapus di aplikasi desktop.",
  "settings.securityControl.records.confirm.cancel": "Batal",
  "settings.securityControl.records.confirm.keep": "Nonaktifkan dan simpan",
  "settings.securityControl.records.confirm.turnOff": "Nonaktifkan",
  "settings.securityControl.records.confirm.delete": "Nonaktifkan dan hapus",
  "settings.securityControl.records.deleted": "Data yang tercatat telah dihapus.",
  "settings.securityControl.records.deleteFailed":
    "Sakelar sudah nonaktif, tetapi data yang tercatat tidak dapat dihapus.",
  "settings.securityControl.records.usageOff.title": "Catatan penggunaan nonaktif",
  "settings.securityControl.records.usageOff.description":
    "Penggunaan hanya ditampilkan selama catatan penggunaan aktif; jika diaktifkan, penggunaan dicatat sejak saat itu.",
  "settings.securityControl.records.debugOff":
    "Cuplikan debug sesi nonaktif. Aktifkan di Pengaturan > Keamanan dan kontrol untuk melihat detail permintaan di sini.",
};
