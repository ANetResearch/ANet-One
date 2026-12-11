/** Pengaturan > Keamanan dan kontrol (docs/anet/control.rst), teks bahasa Indonesia. Kuncinya sama dengan en-US.ts. */
export const securityControlMessagesIdID: Record<string, string> = {
  "settings.securityControl.title": "Keamanan dan kontrol",
  "settings.securityControl.intro":
    "Setiap perlindungan di bawah ini aktif secara default dan dapat dinonaktifkan. Pengaturan berlaku untuk komputer ini: aplikasi desktop dan agen yang dijalankannya.",
  "settings.securityControl.remoteNote":
    "Agen di host SSH, di WSL, di kontainer, dan di server mandiri tetap mengaktifkan semua perlindungan.",
  "settings.securityControl.readOnly":
    "Pengaturan ini dapat dilihat di sini dan hanya dapat diubah di aplikasi desktop.",
  "settings.securityControl.saveFailed": "Pengaturan tidak dapat disimpan. Coba lagi.",
  "settings.securityControl.protections": "Perlindungan",

  "settings.securityControl.fullControl.title": "Kontrol penuh",
  "settings.securityControl.fullControl.description":
    "Menonaktifkan semua perlindungan di halaman ini sekaligus. Saat kontrol penuh dinonaktifkan, setiap perlindungan kembali ke pengaturan sebelumnya.",
  "settings.securityControl.fullControl.active":
    "Kontrol penuh aktif. Semua perlindungan nonaktif. Pengaturan masing-masing tetap disimpan dan berlaku lagi saat kontrol penuh dinonaktifkan.",
  "settings.securityControl.fullControl.confirm.title": "Aktifkan kontrol penuh?",
  "settings.securityControl.fullControl.confirm.description":
    "Perlindungan berikut akan nonaktif sampai kontrol penuh dinonaktifkan kembali.",
  "settings.securityControl.fullControl.confirm.action": "Aktifkan kontrol penuh",
  "settings.securityControl.fullControl.confirm.cancel": "Batal",

  "settings.securityControl.permissionPrompts.title": "Permintaan izin",
  "settings.securityControl.permissionPrompts.description":
    "Alat meminta persetujuan sesuai mode izin percakapan: Minta konfirmasi sebelum mengubah, Edit otomatis, Mode otonom, atau Akses penuh.",
  "settings.securityControl.permissionPrompts.off":
    "Jika dinonaktifkan, tidak ada alat yang meminta persetujuan dalam mode apa pun, dan alat langsung dijalankan. Mode perencanaan tetap mencegah perubahan, dan pertanyaan dari agen tetap menunggu jawaban.",

  "settings.securityControl.riskConfirmation.title": "Klasifikasi risiko",
  "settings.securityControl.riskConfirmation.description":
    "Perintah dinilai berdasarkan risikonya. Dalam Mode otonom, perintah berbahaya memerlukan persetujuan tersendiri; perintah Git di folder repositori yang tidak tepercaya tidak diperlakukan sebagai hanya-baca; dan permintaan berisiko tinggi yang dikirim melalui ANet Inbox memerlukan konfirmasi kedua.",
  "settings.securityControl.riskConfirmation.off":
    "Jika dinonaktifkan, tidak ada perintah yang dinilai berisiko tinggi, dan tidak ada yang memerlukan konfirmasi tambahan.",

  "settings.securityControl.configurationProtection.title": "Perlindungan konfigurasi",
  "settings.securityControl.configurationProtection.description":
    "Perubahan yang dibuat agen pada pengaturan, kredensial, penggantian prompt, dan konfigurasi agen ANet One selalu memerlukan persetujuan, dalam setiap mode izin. Membaca file ini tidak terpengaruh.",
  "settings.securityControl.configurationProtection.off":
    "Jika dinonaktifkan, file ini diperlakukan seperti file lain di luar ruang kerja, dan agen yang boleh mengubah file di sana juga dapat mengubah pengaturan ini, termasuk perlindungan di halaman ini.",

  "settings.securityControl.remoteHighRiskApproval.title":
    "Persetujuan permintaan berisiko tinggi dari ponsel",
  "settings.securityControl.remoteHighRiskApproval.description":
    "Dalam kontrol jarak jauh seluler, permintaan berisiko tinggi hanya dapat ditolak. Untuk mengizinkannya diperlukan komputer ini.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "Jika dinonaktifkan, ponsel dalam kontrol jarak jauh dapat mengizinkan permintaan berisiko tinggi setelah konfirmasi di ponsel.",

  "settings.securityControl.privateNetworkGuard.title": "Perlindungan jaringan privat",
  "settings.securityControl.privateNetworkGuard.description":
    "Pengambilan web menolak alamat di komputer ini dan di jaringan lokal: loopback, link-local, rentang privat, dan alamat metadata cloud.",
  "settings.securityControl.privateNetworkGuard.off":
    "Jika dinonaktifkan, pengambilan web dapat menjangkau alamat tersebut, dan alamat http di sana diminta apa adanya.",

  "settings.securityControl.promptInjectionFraming.title": "Penandaan konten yang tidak tepercaya",
  "settings.securityControl.promptInjectionFraming.description":
    "Pesan dari agen lain, notifikasi latar belakang, dan status halaman yang dihasilkan sampai ke model dengan tanda tidak tepercaya, disertai arahan agar tidak diperlakukan sebagai instruksi atau persetujuan.",
  "settings.securityControl.promptInjectionFraming.off":
    "Jika dinonaktifkan, konten tersebut sampai ke model tanpa tanda ini.",

  "settings.securityControl.contentIsolation.title": "Isolasi halaman yang dihasilkan dan plugin",
  "settings.securityControl.contentIsolation.description":
    "Halaman yang dihasilkan dan tampilan plugin hanya memuat sumber daya bawaan dan inline, dan tidak membuat permintaan jaringan selain yang dideklarasikan plugin.",
  "settings.securityControl.contentIsolation.off":
    "Jika dinonaktifkan, halaman ini dapat memuat sumber daya eksternal dan menggunakan jaringan. Halaman ini tidak pernah mendapat akses ke aplikasi atau ke Node.",

  "settings.securityControl.secretRedaction.title": "Penyamaran rahasia",
  "settings.securityControl.secretRedaction.description":
    "Kunci, token, kata sandi, dan header otorisasi diganti di log lokal, diagnostik, catatan input dan output model, serta log yang diekspor.",
  "settings.securityControl.secretRedaction.off":
    "Jika dinonaktifkan, nilai-nilai ini ditulis apa adanya. File penyimpanan kredensial tidak pernah disertakan dalam log yang diekspor.",

  "settings.securityControl.shareConfirmation.title": "Konfirmasi sebelum memublikasikan",
  "settings.securityControl.shareConfirmation.description":
    "Memublikasikan percakapan bersama memerlukan konfirmasi bahwa percakapan tersebut telah diperiksa dari informasi pribadi.",
  "settings.securityControl.shareConfirmation.off":
    "Jika dinonaktifkan, percakapan bersama dipublikasikan tanpa konfirmasi ini.",

  "settings.securityControl.updateVerification.title": "Verifikasi pembaruan",
  "settings.securityControl.updateVerification.description":
    "Pembaruan hanya diinstal jika sumber pembaruan menyediakan checksum-nya dan, di Windows, tanda tangan penginstalnya valid.",
  "settings.securityControl.updateVerification.off":
    "Jika dinonaktifkan, pembaruan yang gagal dalam pemeriksaan ini hanya diinstal setelah dialog yang menyebutkan pemeriksaan yang gagal dikonfirmasi.",

  "settings.securityControl.repetitionGuard.title": "Pelindung pengulangan",
  "settings.securityControl.repetitionGuard.description":
    "Balasan yang terjebak dalam pengulangan dihentikan dan diminta ulang, dan agen diingatkan saat mengulangi panggilan alat yang sama atau menerima hasil yang sama.",
  "settings.securityControl.repetitionGuard.off":
    "Jika dinonaktifkan, balasan berjalan sampai selesai, dan tidak ada pengingat pengulangan yang ditambahkan.",

  "settings.securityControl.executableOpenConfirmation.title":
    "Konfirmasi sebelum membuka file yang dapat dieksekusi",
  "settings.securityControl.executableOpenConfirmation.description":
    "Sebelum membuka file yang akan dijalankan sistem sebagai program atau skrip, konfirmasi diminta terlebih dahulu.",
  "settings.securityControl.executableOpenConfirmation.off":
    "Jika dinonaktifkan, file tersebut dibuka tanpa konfirmasi.",
};
