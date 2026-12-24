/** Indonesian copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesIdID: Record<string, string> = {
  "anetLink.section.computers": "Komputer",

  "anetLink.computers.title": "Komputer lain",
  "anetLink.computers.description":
    "Komputer yang ANet Inbox-nya telah diikuti oleh komputer ini. Tugas dan permintaannya muncul di Tugas dan Persetujuan tertunda.",
  "anetLink.computers.loading": "Memuat komputer lain",
  "anetLink.computers.offline": "ANet Inbox tidak tersedia. Komputer lain tidak dapat dibaca.",
  "anetLink.computers.unsupported":
    "Komputer lain memerlukan ANet Inbox 0.3.0 atau yang lebih baru. Versi yang terpasang tidak menyediakannya.",
  "anetLink.computers.empty": "Komputer ini belum bergabung dengan komputer lain.",
  "anetLink.computers.readOnly": "Hanya baca. Komputer dikelola di komputer itu sendiri.",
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
    "Menghubungi komputer tersebut dan menyatakan komputer ini kepadanya sebagai komputer kontrak 1.2, dengan fitur session, transcript, dan resume.",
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
    "Salinan lokal tugas dan percakapan {name} dihapus, dan jawaban serta pesan yang belum terkirim ditarik. {name} tetap menyimpan komputer ini dalam grupnya hingga komputer ini dihapus di sana.",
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
    "Untuk Linux tanpa ANet One. Memerlukan node anet versi 0.3.9 atau yang lebih baru yang telah diinisialisasi dan berjalan. Lanjutkan hanya jika pemeriksaan melaporkan OK.",
  "anetLink.computers.addDialog.install.hint":
    "Memeriksa skrip rilis terhadap checksum dan menampilkannya sebelum dijalankan; skrip meminta konfirmasi sebelum memasang.",
  "anetLink.computers.addDialog.install.setup":
    "Kemudian nyatakan ANet Inbox pada node dan jalankan saat masuk:",
  "anetLink.computers.addDialog.install.withANetOne":
    "Di komputer dengan ANet One, ANet Inbox dipasang dari bagian Komponen di halaman ANet.",
  "anetLink.computers.addDialog.pair.title": "2. Tampilkan teks pemasangan di komputer lain",
  "anetLink.computers.addDialog.pair.text":
    "Membuka jendela pemasangan selama tiga menit dan mencetak teks pemasangan; dengan --minutes 10 jendela tetap terbuka sepuluh menit.",
  "anetLink.computers.addDialog.paste.label": "Teks pemasangan",
  "anetLink.computers.addDialog.paste.hint":
    "Ditampilkan oleh anet-inbox pair di komputer lain; berlaku selama jendela pemasangan terbuka.",
  "anetLink.computers.addDialog.setup.toggle": "Siapkan komputer lain",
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
    "Memerlukan izin kolaborator dari orang lain. Berikan AID komputer ini; setelah izin berlaku, masukkan AID komputernya dan sebuah nama.",
  "anetLink.computers.addDialog.peer.aid": "AID komputer lain",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID terdiri dari 59 karakter dan diawali bafy.",
  "anetLink.computers.addDialog.peer.aidOwn": "Ini adalah AID komputer ini.",
  "anetLink.computers.addDialog.peer.aidAlready":
    "Komputer ini sudah mencantumkan {name} dengan AID ini.",
  "anetLink.computers.addDialog.peer.name": "Nama",
  "anetLink.computers.addDialog.peer.nameInvalid": "Nama berukuran 1 hingga 32 bita.",
  "anetLink.computers.addDialog.peer.limits":
    "Permintaan dari komputer itu hanya dapat diizinkan jika berisiko rendah, sekali saja; ANet Inbox pemiliknya mengatur akses.",
  "anetLink.computers.addDialog.peer.add": "Tambahkan komputer",
  "anetLink.computers.addDialog.peer.added": "{name} telah ditambahkan.",

  "anetLink.approvals.peerLowRiskOnly":
    "Dari komputer orang lain: hanya permintaan berisiko rendah yang dapat diizinkan, sekali saja.",
  "anetLink.remoteTasks.filter.label": "Komputer",
  "anetLink.remoteTasks.filter.all": "Semua komputer",
  "anetLink.remoteTasks.filter.this": "Komputer ini",
  "anetLink.remoteTasks.unsupported":
    "Tugas komputer lain memerlukan ANet Inbox 0.3.0 atau yang lebih baru. Versi yang terpasang tidak menyediakannya.",
  "anetLink.remoteTasks.newTask": "Tugas baru",
  "anetLink.remoteTasks.newTask.title": "Tugas baru di komputer lain",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox mengirimkan tugas ke komputer yang dipilih; tugas muncul di daftar ini setelah komputer itu melaporkannya.",
  "anetLink.remoteTasks.newTask.computer": "Komputer",
  "anetLink.remoteTasks.newTask.peerNote":
    "Hanya diterima di utas tempat pemiliknya mengizinkan komputer ini mengirim tugas.",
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

  "anetLink.section.collaborators": "Kolaborator",
  "anetLink.collaborators.title": "Kolaborator",
  "anetLink.collaborators.description":
    "Memberi komputer orang lain akses ke agen untuk utas tertentu, paling lama 30 hari; dapat dicabut kapan saja.",
  "anetLink.collaborators.unsupported":
    "Kolaborator memerlukan ANet Inbox 0.3.0 atau yang lebih baru. Versi yang terpasang tidak menyediakannya.",
  "anetLink.collaborators.offline": "ANet Inbox tidak tersedia. Kolaborator tidak dapat dibaca.",
  "anetLink.collaborators.loading": "Memuat kolaborator",
  "anetLink.collaborators.readOnly": "Hanya baca. Izin dibuat dan dicabut di komputer itu sendiri.",
  "anetLink.collaborators.theirSide.title": "Di komputer kolaborator",
  "anetLink.collaborators.theirSide.text":
    "Di ANet One: ANet > Komputer > Tambahkan komputer, dengan AID komputer ini. Hanya dengan ANet Inbox: jalankan perintah ini.",
  "anetLink.collaborators.add": "Tambahkan kolaborator",
  "anetLink.collaborators.showAll": "Tampilkan semua",
  "anetLink.collaborators.empty": "Tidak ada izin kolaborator yang berlaku.",
  "anetLink.collaborators.emptyAll": "Komputer ini belum membuat izin kolaborator.",
  "anetLink.collaborators.threads": "Utas",
  "anetLink.collaborators.mayList": "Diizinkan: {may}",
  "anetLink.collaborators.may.view": "Melihat tugas",
  "anetLink.collaborators.may.answer": "Menjawab permintaan",
  "anetLink.collaborators.may.message": "Mengirim pesan",
  "anetLink.collaborators.may.submit": "Memberi tugas baru",
  "anetLink.collaborators.may.other": "Lainnya",
  "anetLink.collaborators.mayHint.view": "Tugas, permintaan tertunda, dan pesan dari utas ini.",
  "anetLink.collaborators.mayHint.answer":
    "Hanya permintaan berisiko rendah, masing-masing sekali.",
  "anetLink.collaborators.mayHint.message":
    "Pesan ke tugasnya; agen menerimanya dengan tanda sebagai kata-kata kolaborator.",
  "anetLink.collaborators.mayHint.submit":
    "Tugas baru di utas ini, yang juga dapat dibatalkan oleh kolaborator.",
  "anetLink.collaborators.state.active": "Berlaku hingga {time}",
  "anetLink.collaborators.state.expired": "Kedaluwarsa pada {time}",
  "anetLink.collaborators.state.revoked": "Dicabut pada {time}",
  "anetLink.collaborators.revoke": "Cabut",
  "anetLink.collaborators.revokeConfirm.title": "Cabut izin untuk {name}?",
  "anetLink.collaborators.revokeConfirm.description":
    "{name} kehilangan akses ke utas ini. Pengiriman yang tertunda ditarik; komputer dikeluarkan dari daftar izin node anet jika tidak ada izin lain yang memerlukannya.",
  "anetLink.collaborators.revokeConfirm.keep": "Pertahankan",
  "anetLink.collaborators.revokeConfirm.action": "Cabut izin",
  "anetLink.collaborators.revoked": "Izin untuk {name} telah dicabut.",
  "anetLink.collaborators.created": "Izin untuk {name} berlaku.",
  "anetLink.collaborators.actionFailed": "Tindakan tidak dapat diselesaikan. Coba lagi.",
  "anetLink.collaborators.form.title": "Tambahkan kolaborator",
  "anetLink.collaborators.form.description":
    "Hanya berlaku untuk utas yang disebutkan; selama berlaku, komputer kolaborator berada dalam daftar izin node anet ini.",
  "anetLink.collaborators.form.aid": "AID komputer kolaborator",
  "anetLink.collaborators.form.label": "Nama kolaborator",
  "anetLink.collaborators.form.threads": "Utas",
  "anetLink.collaborators.form.threadsHint":
    "1 sampai 16 nama, dipisahkan koma atau spasi; masing-masing 1 sampai 32 karakter: huruf, angka, dan . _ : -",
  "anetLink.collaborators.form.may": "Izin",
  "anetLink.collaborators.form.days": "Durasi",
  "anetLink.collaborators.form.duration.1": "1 hari",
  "anetLink.collaborators.form.duration.7": "7 hari",
  "anetLink.collaborators.form.duration.14": "14 hari",
  "anetLink.collaborators.form.duration.30": "30 hari",
  "anetLink.collaborators.form.limits":
    "Kolaborator hanya dapat mengizinkan permintaan berisiko rendah, sekali saja; permintaan berisiko lebih tinggi tetap diputuskan pemilik.",
  "anetLink.collaborators.form.create": "Buat izin",
  "anetLink.collaborators.form.creating": "Sedang membuat",
  "anetLink.collaborators.problem.aid": "AID terdiri atas 59 karakter dan diawali bafy.",
  "anetLink.collaborators.problem.aid_own": "Ini adalah AID komputer ini.",
  "anetLink.collaborators.problem.aid_device":
    "AID ini milik perangkat dalam grup pemilik, yang tidak memerlukan izin.",
  "anetLink.collaborators.problem.label": "Nama wajib diisi.",
  "anetLink.collaborators.problem.thread":
    "{thread} bukan nama utas. Nama utas terdiri atas 1 sampai 32 karakter: huruf, angka, dan . _ : -",
  "anetLink.collaborators.problem.threads": "Izin menyebutkan 1 sampai 16 utas.",
  "anetLink.collaborators.problem.may": "Setidaknya satu izin diperlukan.",
  "anetLink.collaborators.problem.duration": "Izin berlaku 1 sampai 30 hari.",
  "anetLink.collaborators.refusal.bad_grant": "ANet Inbox tidak menerima izin tersebut.",
  "anetLink.collaborators.refusal.node_unavailable": "Node anet di komputer ini tidak berjalan.",
  "anetLink.collaborators.refusal.node_refused":
    "Node anet di komputer ini tidak menerima komputer kolaborator.",
  "anetLink.collaborators.refusal.unknown_request": "Izin tidak lagi berlaku.",
  "anetLink.collaborators.refusal.unsupported":
    "ANet Inbox yang terpasang tidak menyediakan kolaborator.",
  "anetLink.collaborators.refusal.remote_read_only":
    "Izin dibuat dan dicabut di komputer itu sendiri.",
  "anetLink.collaborators.refusal.other": "ANet Inbox menolak permintaan ({reason}).",
  "anetLink.computers.acceptWork": "Terima pekerjaan dari agen di {name}",
  "anetLink.computers.acceptWorkHint":
    "Agen di komputer tersebut dapat memulai subtugas di sini. Nonaktif secara bawaan.",
  "anetLink.computers.acceptWorkFailed": "Pengaturan tidak dapat diubah.",
};
