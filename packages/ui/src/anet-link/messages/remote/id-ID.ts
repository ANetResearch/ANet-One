/** Indonesian copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesIdID: Record<string, string> = {
  "anetLink.section.computers": "Komputer",

  "anetLink.computers.title": "Komputer lain",
  "anetLink.computers.description":
    "Komputer yang ANet Inbox-nya telah diikuti oleh komputer ini. Tugas agennya muncul di bagian Tugas dan permintaannya di Persetujuan tertunda; ANet Inbox setiap komputer memutuskan permintaannya sendiri.",
  "anetLink.computers.loading": "Memuat komputer lain",
  "anetLink.computers.offline": "ANet Inbox tidak tersedia. Komputer lain tidak dapat dibaca.",
  "anetLink.computers.unsupported":
    "Komputer lain memerlukan ANet Inbox 0.3.0 atau yang lebih baru. Versi yang terpasang tidak menyediakannya.",
  "anetLink.computers.empty": "Komputer ini belum bergabung dengan komputer lain.",
  "anetLink.computers.readOnly":
    "Komputer ditambahkan, diperiksa, dan dihapus di komputer itu sendiri. Daftar ini ditampilkan sebagai referensi.",
  "anetLink.computers.add": "Tambahkan komputer",
  "anetLink.computers.kind.own": "Komputer saya",
  "anetLink.computers.kind.peer": "Komputer orang lain",
  "anetLink.computers.openTasks": "Tugas terbuka: {count}",
  "anetLink.computers.waiting": "Menunggu keputusan: {count}",
  "anetLink.computers.joinedAt": "Bergabung {time}",
  "anetLink.computers.ownAid": "AID komputer ini",
  "anetLink.computers.copyAid": "Salin AID",
  "anetLink.computers.aidCopied": "AID disalin",
  "anetLink.computers.copyCommands": "Salin perintah",
  "anetLink.computers.commandsCopied": "Perintah disalin",
  "anetLink.computers.check": "Periksa",
  "anetLink.computers.checkHint":
    "Menghubungi komputer tersebut dan menyatakan komputer ini kepadanya sebagai komputer kontrak 1.1.",
  "anetLink.computers.checking": "Menghubungi komputer. Ini dapat memakan waktu hingga 20 detik.",
  "anetLink.computers.checked": "Dapat dijangkau: ANet Inbox {version}, kontrak {contract}.",
  "anetLink.computers.registered": "Komputer ini terdaftar di sana dengan kontrak {contract}.",
  "anetLink.computers.unknownValue": "tidak disebutkan",
  "anetLink.computers.refresh": "Segarkan tugas",
  "anetLink.computers.refreshing":
    "Membaca tugas komputer. Ini dapat memakan waktu hingga 20 detik.",
  "anetLink.computers.refreshed": "Tugas yang dibaca: {count}.",
  "anetLink.computers.remove": "Hapus",
  "anetLink.computers.removeConfirm.title": "Hapus {name}?",
  "anetLink.computers.removeConfirm.description":
    "Komputer ini keluar dari grup perangkat {name}. Salinan tugas dan percakapan {name} di komputer ini dihapus, dan jawaban serta pesan yang belum terkirim ditarik. {name} tetap menyimpan komputer ini dalam grupnya hingga komputer ini dihapus di sana juga.",
  "anetLink.computers.removeConfirm.keep": "Pertahankan",
  "anetLink.computers.removeConfirm.action": "Hapus komputer",
  "anetLink.computers.removed": "{name} telah dihapus.",
  "anetLink.computers.actionFailed": "Tindakan tidak dapat diselesaikan. Coba lagi.",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox tidak menerima teks pemasangan. Formatnya salah atau teks itu milik komputer ini.",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox tidak menerima AID. Formatnya salah atau AID itu milik komputer ini.",
  "anetLink.computers.refusal.no_window":
    "Jendela pemasangan telah ditutup. Jalankan anet-inbox pair lagi di komputer lain.",
  "anetLink.computers.refusal.node_unavailable": "Node anet di komputer ini tidak berjalan.",
  "anetLink.computers.refusal.node_refused":
    "Node anet di komputer ini tidak menerima komputer lain tersebut.",
  "anetLink.computers.refusal.timeout":
    "Komputer lain tidak menjawab dalam 20 detik. Pastikan node anet dan ANet Inbox-nya berjalan.",
  "anetLink.computers.refusal.unreachable":
    "Komputer lain tidak dapat dijangkau. Pastikan node anet dan ANet Inbox-nya berjalan.",
  "anetLink.computers.refusal.refused":
    "Komputer lain menolak. Teks pemasangan hanya diterima selama jendela pemasangannya terbuka.",
  "anetLink.computers.refusal.unknown_request":
    "Komputer ini tidak lagi menjadi bagian dari komputer tersebut.",
  "anetLink.computers.refusal.unsupported":
    "ANet Inbox yang terpasang tidak menyediakan fitur ini.",
  "anetLink.computers.refusal.remote_read_only": "Ini dapat diubah di komputer itu sendiri.",
  "anetLink.computers.refusal.other": "ANet Inbox menolak permintaan ({reason}).",

  "anetLink.computers.addDialog.description":
    "Komputer ini bergabung dengan ANet Inbox komputer lain, lalu menampilkan tugas dan permintaan agennya.",
  "anetLink.computers.addDialog.own": "Komputer saya",
  "anetLink.computers.addDialog.peer": "Komputer orang lain",
  "anetLink.computers.addDialog.install.title": "1. Pasang ANet Inbox di komputer lain",
  "anetLink.computers.addDialog.install.text":
    "Di komputer Linux tanpa ANet One, perintah ini mengunduh skrip pemasangan dan berkas checksum rilis, memeriksa skrip terhadap checksum tersebut, menampilkannya untuk dibaca, lalu menjalankannya. Lanjutkan hanya jika pemeriksaan melaporkan OK. Skrip memverifikasi program yang diunduhnya dengan cara yang sama dan meminta konfirmasi sebelum memasang apa pun. Komputer tersebut memerlukan node anet versi 0.3.9 atau yang lebih baru yang telah diinisialisasi dan berjalan.",
  "anetLink.computers.addDialog.install.setup":
    "Kemudian nyatakan ANet Inbox pada node dan jalankan saat masuk:",
  "anetLink.computers.addDialog.install.withANetOne":
    "Di komputer dengan ANet One, ANet Inbox dipasang dari bagian Komponen di halaman ANet.",
  "anetLink.computers.addDialog.pair.title": "2. Tampilkan teks pemasangan di komputer lain",
  "anetLink.computers.addDialog.pair.text":
    "Perintah ini membuka jendela pemasangan selama tiga menit dan mencetak teks pemasangan. Dengan --minutes 10 jendela tetap terbuka selama sepuluh menit.",
  "anetLink.computers.addDialog.paste.title": "3. Tempel teks pemasangan",
  "anetLink.computers.addDialog.paste.label": "Teks pemasangan",
  "anetLink.computers.addDialog.problem.format": "Ini bukan teks pemasangan ANet Inbox.",
  "anetLink.computers.addDialog.problem.expired":
    "Jendela pemasangan telah ditutup. Jalankan anet-inbox pair lagi di komputer lain.",
  "anetLink.computers.addDialog.problem.own": "Ini adalah teks pemasangan komputer ini.",
  "anetLink.computers.addDialog.confirm.title": "Komputer yang akan diikuti",
  "anetLink.computers.addDialog.confirm.name": "Nama",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "Tanpa nama",
  "anetLink.computers.addDialog.confirm.remaining": "Jendela pemasangan ditutup {time}.",
  "anetLink.computers.addDialog.confirm.compare":
    "Sebelum bergabung, bandingkan nama dan AID dengan yang ditampilkan di komputer lain.",
  "anetLink.computers.addDialog.confirm.already":
    "Komputer ini sudah menjadi bagian dari {name}. Bergabung lagi akan memperbarui keanggotaan.",
  "anetLink.computers.addDialog.join": "Bergabung",
  "anetLink.computers.addDialog.joining": "Sedang bergabung",
  "anetLink.computers.joined": "Komputer ini telah bergabung dengan {name}.",
  "anetLink.computers.addDialog.peer.text":
    "Orang lain dapat mengizinkan komputer ini bekerja dengan agen pada utas tertentu di komputernya melalui izin kolaborator. Berikan AID komputer ini kepada orang tersebut. Setelah izin dibuat, masukkan AID komputernya dan nama untuknya.",
  "anetLink.computers.addDialog.peer.aid": "AID komputer lain",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID terdiri dari 59 karakter dan diawali bafy.",
  "anetLink.computers.addDialog.peer.aidOwn": "Ini adalah AID komputer ini.",
  "anetLink.computers.addDialog.peer.aidAlready":
    "Komputer ini sudah mencantumkan {name} dengan AID ini.",
  "anetLink.computers.addDialog.peer.name": "Nama",
  "anetLink.computers.addDialog.peer.nameInvalid": "Nama berukuran 1 hingga 32 bita.",
  "anetLink.computers.addDialog.peer.limits":
    "Permintaan dari komputer orang lain hanya dapat diizinkan di sini jika berisiko rendah dan hanya sekali. ANet Inbox orang tersebut menentukan apa yang dapat dilihat dan dilakukan komputer ini.",
  "anetLink.computers.addDialog.peer.add": "Tambahkan komputer",
  "anetLink.computers.addDialog.peer.added": "{name} telah ditambahkan.",

  "anetLink.approvals.peerLowRiskOnly":
    "Permintaan ini berasal dari komputer orang lain. Hanya permintaan berisiko rendah darinya yang dapat diizinkan, dan hanya sekali.",
  "anetLink.remoteTasks.filter.label": "Komputer",
  "anetLink.remoteTasks.filter.all": "Semua komputer",
  "anetLink.remoteTasks.filter.this": "Komputer ini",
  "anetLink.remoteTasks.unsupported":
    "Tugas komputer lain memerlukan ANet Inbox 0.3.0 atau yang lebih baru. Versi yang terpasang tidak menyediakannya.",
  "anetLink.remoteTasks.newTask": "Tugas baru",
  "anetLink.remoteTasks.newTask.title": "Tugas baru di komputer lain",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox mengirimkan tugas ke komputer yang dipilih, dan agen untuk utas tersebut di sana mengambilnya. Tugas muncul di daftar ini setelah komputer itu melaporkannya.",
  "anetLink.remoteTasks.newTask.computer": "Komputer",
  "anetLink.remoteTasks.newTask.peerNote":
    "Komputer orang lain hanya menerima tugas baru di utas yang pemiliknya izinkan komputer ini untuk mengirim tugas.",
  "anetLink.remoteTasks.newTask.thread": "Utas",
  "anetLink.remoteTasks.newTask.threadHint":
    "Biarkan kosong untuk menggunakan utas bawaan komputer tersebut.",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "Nama utas terdiri atas 1 sampai 32 karakter: huruf, angka, dan . _ : -",
  "anetLink.remoteTasks.newTask.text": "Tugas",
  "anetLink.remoteTasks.newTask.submit": "Kirim tugas",
  "anetLink.remoteTasks.newTask.sending": "Sedang mengirim",
  "anetLink.remoteTasks.newTask.sent": "Tugas telah dimasukkan ke antrean untuk {computer}.",
  "anetLink.remoteTasks.detail.reading":
    "Sedang membaca tugas dari {computer}. Ini dapat memerlukan waktu hingga 20 detik.",
  "anetLink.remoteTasks.detail.readAgain": "Baca ulang dari {computer}",
  "anetLink.remoteTasks.detail.copyShown":
    "Salinan yang ditampilkan adalah yang terakhir diterima.",
  "anetLink.remoteTasks.detail.noCopy": "Komputer ini tidak memiliki salinan tugas tersebut.",
  "anetLink.remoteTasks.detail.missing":
    "Komputer ini tidak memiliki salinan tugas tersebut, dan komputer lain tidak mencantumkannya.",
  "anetLink.remoteTasks.ask.answering":
    "Jawaban telah dikirim. Menunggu konfirmasi dari {computer}.",
  "anetLink.remoteTasks.ask.answered": "{computer} menerima jawaban.",
  "anetLink.remoteTasks.ask.expired": "Permintaan telah kedaluwarsa.",
  "anetLink.remoteTasks.ask.refused": "{computer} tidak lagi menerima jawaban dari komputer ini.",
  "anetLink.remoteTasks.ask.closed": "Diputuskan atau ditarik di tempat lain.",
  "anetLink.remoteTasks.ask.closedBy": "Diputuskan di {device}.",
  "anetLink.remoteTasks.ownerElsewhere": "Dikirim dari perangkat lain milik pemilik",
  "anetLink.remoteTasks.sent.sent": "Dalam antrean untuk {computer}",
  "anetLink.remoteTasks.sent.delivered": "Terkirim ke {computer}",
  "anetLink.remoteTasks.sent.refused": "Ditolak oleh {computer}",
  "anetLink.remoteTasks.sent.failed": "Tidak terkirim ke {computer}",
  "anetLink.remoteTasks.sent.cancel": "Pembatalan diminta",
  "anetLink.remoteTasks.message.queued": "Pesan telah dimasukkan ke antrean untuk {computer}.",
  "anetLink.remoteTasks.cancel.queued":
    "Permintaan pembatalan telah dimasukkan ke antrean untuk {computer}.",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox meminta {computer} membatalkan tugas. Agen di sana berhenti setelah komputer itu menerima permintaan.",
  "anetLink.remoteTasks.refusal.unknown_request":
    "ANet Inbox tidak mengenal tugas atau komputer ini.",
  "anetLink.remoteTasks.refusal.not_owner":
    "Komputer lain tidak menerima tindakan ini dari komputer ini.",
  "anetLink.remoteTasks.refusal.task_ended":
    "Tugas telah berakhir, dan komputer lain tidak memulai tugas lanjutan.",
  "anetLink.remoteTasks.refusal.timeout": "Komputer lain tidak menjawab dalam 20 detik.",
  "anetLink.remoteTasks.refusal.unreachable": "Komputer lain tidak dapat dijangkau.",
  "anetLink.remoteTasks.refusal.refused": "Komputer lain menolak permintaan.",
  "anetLink.remoteTasks.refusal.node_unavailable": "Node anet di komputer ini tidak berjalan.",
  "anetLink.remoteTasks.refusal.bad_text": "Teks kosong.",
  "anetLink.remoteTasks.refusal.unsupported":
    "ANet Inbox yang terpasang tidak menyediakan fitur ini.",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox menolak permintaan ({reason}).",
};
