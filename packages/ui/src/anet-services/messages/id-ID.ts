/** Teks bahasa Indonesia untuk bagian "Layanan" dan "Model" di halaman ANet. */
export const anetServicesMessagesIdID: Record<string, string> = {

  "anetServices.checking": "Menghubungkan ke inti lokal",
  "anetServices.loading": "Memuat",

  "anetServices.change.failed": "Perubahan tidak dapat dikirim ke inti lokal. Silakan coba lagi.",

  "anetServices.offline.notInstalled.title": "Layanan lokal tidak berjalan",
  "anetServices.offline.notInstalled.description":
    "Inti lokal tidak berjalan di komputer ini; statusnya dan tindakan untuk memulainya ada di Komponen.",
  "anetServices.offline.unsupported.title": "Layanan lokal tidak tersedia di sistem ini",
  "anetServices.offline.unsupported.description":
    "Layanan lokal hanya berjalan di macOS; perangkat, model lokal, data, dan diagnostik dikelola di Mac.",
  "anetServices.offline.unavailable.title": "Inti lokal tidak menjawab",
  "anetServices.offline.unavailable.description":
    "Inti lokal ada, tetapi tidak menjawab; inti lokal mungkin sedang dimulai atau dimulai ulang.",
  "anetServices.offline.reason": "Penyebab: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "koneksi gagal",
  "anetServices.offline.failure.timeout": "tidak ada jawaban tepat waktu",
  "anetServices.offline.failure.bad-response": "jawaban tidak terduga",
  "anetServices.offline.failure.core-error": "inti lokal melaporkan kesalahan",
  "anetServices.offline.recheck": "Periksa lagi",
  "anetServices.offline.openComponents": "Buka Komponen",

  "anetServices.older.notice":
    "Inti lokal yang digunakan ({version}) lebih lama daripada antarmuka 1.0; beberapa fungsi tidak tersedia.",
  "anetServices.older.features":
    "Pengguna yang ditunjuk, batas, penggunaan per pemanggil, dan penyiapan node tersedia setelah inti lokal diperbarui bersama ANet One.",
  "anetServices.older.unknownVersion": "versi tidak diketahui",

  "anetServices.readOnly": "Pengaturan layanan lokal hanya dapat diubah di komputer itu sendiri.",

  "anetServices.older.action":
    "Inti lokal yang digunakan tidak mendukung perubahan ini. Perubahan ini tersedia setelah inti lokal diperbarui bersama ANet One.",

  "anetServices.confirm.cancel": "Batal",
  "anetServices.confirm.public.title": "Tawarkan {service} kepada semua orang",
  "anetServices.confirm.public.consequence":
    "Setiap pengguna ANet akan dapat memanggil layanan ini di komputer ini, dalam batas untuk pengguna ANet lain.",
  "anetServices.confirm.public.action": "Tawarkan kepada semua orang",
  "anetServices.confirm.revoke.title": "Cabut akses {name}",
  "anetServices.confirm.revoke.consequence":
    "{name} tidak akan dapat lagi memanggil {service} di komputer ini.",
  "anetServices.confirm.revoke.action": "Cabut",
  "anetServices.confirm.select.title": "Beralih ke {model}",
  "anetServices.confirm.select.consequence":
    "Model lokal yang sedang berjalan dihentikan; panggilan yang menggunakannya menunggu hingga model baru dimulai.",
  "anetServices.confirm.select.action": "Ganti model",
  "anetServices.confirm.revokeDevice.title": "Hapus {name}",
  "anetServices.confirm.revokeDevice.consequence":
    "Perangkat kehilangan akses ke layanan lokal komputer ini hingga dipasangkan kembali.",
  "anetServices.confirm.revokeDevice.action": "Hapus perangkat",
  "anetServices.confirm.clearKey.title": "Hapus kunci untuk {name}",
  "anetServices.confirm.clearKey.consequence":
    "Layanan yang menggunakan penyedia ini berhenti berfungsi hingga kunci dimasukkan lagi.",
  "anetServices.confirm.clearKey.action": "Hapus kunci",
  "anetServices.confirm.deleteMemory.title": "Hapus entri ini",
  "anetServices.confirm.deleteMemory.consequence":
    "Entri ini dihapus dari memori pribadi di komputer ini. Tindakan ini tidak dapat dibatalkan.",
  "anetServices.confirm.deleteRecording.title": "Hapus {name}",
  "anetServices.confirm.deleteRecording.consequence":
    "Berkas ini dihapus dari komputer ini. Tindakan ini tidak dapat dibatalkan.",
  "anetServices.confirm.delete.action": "Hapus",
  "anetServices.confirm.stopNode.title": "Hentikan node anet",
  "anetServices.confirm.stopNode.consequence":
    "Layanan yang dibagikan kepada pengguna yang ditunjuk atau kepada semua orang tidak dapat dijangkau di ANet hingga node dijalankan lagi.",
  "anetServices.confirm.stopNode.action": "Hentikan node",

  "anetServices.inference.title": "Inferensi lokal",
  "anetServices.inference.description":
    "Model bahasa besar yang dijalankan inti lokal di komputer ini; pemilihan dan pengunduhan model ada di Model.",
  "anetServices.inference.state.absent": "Belum terpasang",
  "anetServices.inference.state.installing": "Memasang",
  "anetServices.inference.state.installed": "Berhenti",
  "anetServices.inference.state.starting": "Memulai",
  "anetServices.inference.state.running": "Berjalan",
  "anetServices.inference.state.failed": "Gagal",
  "anetServices.inference.phase.environment": "Membuat lingkungan runtime",
  "anetServices.inference.phase.runtime": "Memasang runtime MLX",
  "anetServices.inference.phase.download": "Mengunduh model",
  "anetServices.inference.phase.loading": "Memuat model",
  "anetServices.inference.model": "Model: {model} ({size})",
  "anetServices.inference.noModel": "Belum ada model yang dipilih",
  "anetServices.inference.start": "Mulai",
  "anetServices.inference.stop": "Hentikan",
  "anetServices.inference.install": "Pasang",
  "anetServices.inference.failure": "Penyebab yang dilaporkan inti lokal: {detail}",
  "anetServices.inference.autostart": "Muat model saat inti lokal dimulai",
  "anetServices.inference.autostart.description":
    "Memuat model yang dipilih setiap kali inti lokal dimulai, termasuk saat masuk.",
  "anetServices.inference.chatUsesLocal": "Gunakan model lokal untuk layanan obrolan",
  "anetServices.inference.chatUsesLocal.description":
    "Menetapkan mesin layanan obrolan; jika dinonaktifkan, mesin lain pertama yang siap akan digunakan.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "Layanan obrolan inti lokal ini tidak menawarkan model lokal.",

  "anetServices.node.title": "Tawarkan di ANet",
  "anetServices.node.description":
    "Layanan yang dibagikan kepada pengguna yang ditunjuk atau kepada semua orang ditawarkan di ANet melalui node anet komputer ini.",
  "anetServices.node.state": "Node",
  "anetServices.node.state.online": "Berjalan, terdaftar",
  "anetServices.node.state.connecting": "Berjalan, menghubungkan ke hub",
  "anetServices.node.state.running": "Berjalan, belum terdaftar",
  "anetServices.node.state.stopped": "Tidak berjalan",
  "anetServices.node.aid": "AID node",
  "anetServices.node.noAid": "Belum ada identitas",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "Terdaftar",
  "anetServices.node.hub.connecting": "Menghubungkan",
  "anetServices.node.hub.unregistered": "Belum terdaftar",
  "anetServices.node.hub.none": "Belum ada hub yang dikonfigurasi",
  "anetServices.node.offered": "Kemampuan yang ditawarkan",
  "anetServices.node.setup": "Siapkan dan daring",
  "anetServices.node.setupRunning": "Menyiapkan",
  "anetServices.node.setupAgain": "Siapkan lagi",
  "anetServices.node.setupComplete": "Semua langkah telah selesai. Node daring di ANet.",
  "anetServices.node.setupIncomplete":
    "Penyiapan belum selesai; tindakan yang diperlukan disebutkan pada setiap langkah di bawah.",
  "anetServices.node.copyCommand": "Salin perintah",
  "anetServices.node.commandCopied": "Perintah disalin",
  "anetServices.node.setupOlder":
    "Menyiapkan node dari ANet One memerlukan inti lokal yang lebih baru.",
  "anetServices.node.outcome.ok": "sudah siap",
  "anetServices.node.outcome.done": "selesai",
  "anetServices.node.outcome.needs_action": "perlu tindakan",
  "anetServices.node.outcome.failed": "gagal",
  "anetServices.node.outcome.skipped": "dilewati",
  "anetServices.node.step.installed": "anet terpasang",
  "anetServices.node.step.identity": "Identitas",
  "anetServices.node.step.hub": "Pendaftaran di hub",
  "anetServices.node.step.running": "Node berjalan",
  "anetServices.node.step.capabilities": "Kemampuan dideklarasikan",
  "anetServices.node.reason.anet_not_installed": "Perintah anet belum terpasang di komputer ini.",
  "anetServices.node.reason.hub_required":
    "Node ini belum bergabung dengan hub. Masukkan nama node dan alamat hub di bawah.",
  "anetServices.node.reason.name_required":
    "Masukkan nama node ini di bawah untuk bergabung dengan hub.",
  "anetServices.node.reason.bad_hub": "Alamat hub harus berupa alamat https.",
  "anetServices.node.reason.bad_name": "Nama node harus terdiri atas 1 hingga 64 karakter.",
  "anetServices.node.reason.hub_pending":
    "Node telah bergabung dengan hub dan menunggu diterima. Penggabungan selesai dengan sendirinya.",
  "anetServices.node.reason.hub_admission_pending":
    "Hub ini menerima node berdasarkan AID. Kirim baris di bawah ini kepada operator hub; penggabungan kemudian selesai dengan sendirinya.",
  "anetServices.node.reason.node_not_running": "Node anet tidak dapat dijalankan.",
  "anetServices.node.hubForm.description":
    "Dengan bergabung dengan hub, node ini dapat dijangkau di ANet; nama node 1 hingga 64 karakter, alamat hub https.",
  "anetServices.node.hubForm.name": "Nama node",
  "anetServices.node.hubForm.hub": "Alamat hub",
  "anetServices.node.hubForm.nameInvalid":
    "Nama node harus terdiri atas 1 hingga 64 karakter tanpa karakter kontrol.",
  "anetServices.node.hubForm.hubInvalid": "Alamat hub harus berupa alamat https.",
  "anetServices.node.hubForm.submit": "Bergabung dengan hub dan lanjutkan",

  "anetServices.list.title": "Layanan",
  "anetServices.list.description":
    "Layanan berjalan di inti lokal; nilai yang ditampilkan dibaca ulang darinya setelah setiap perubahan.",
  "anetServices.list.empty": "Inti lokal tidak melaporkan layanan apa pun.",

  "anetServices.service.off": "Nonaktif",
  "anetServices.service.ready": "Siap",
  "anetServices.service.notReady": "Belum siap",
  "anetServices.service.enable": "Tawarkan {service}",
  "anetServices.service.expand": "Tampilkan pengaturan {service}",
  "anetServices.service.collapse": "Sembunyikan pengaturan {service}",
  "anetServices.service.note": "Inti lokal melaporkan: {note}",
  "anetServices.service.engine": "Mesin",
  "anetServices.service.engineNotReady": "{engine} (belum siap)",
  "anetServices.service.scope": "Berbagi",
  "anetServices.service.voice.title": "Percakapan suara",
  "anetServices.service.voice.summary":
    "Satu giliran lisan: pengenalan, maksud, jawaban, dan pembacaan per kalimat.",
  "anetServices.service.chat.title": "Model obrolan",
  "anetServices.service.chat.summary":
    "Menjawab pertanyaan dan bercakap dengan model bahasa yang dikonfigurasi.",
  "anetServices.service.summarize.title": "Ringkasan dan tugas",
  "anetServices.service.summarize.summary":
    "Mengubah transkrip atau teks panjang menjadi judul, ringkasan, dan daftar tugas.",
  "anetServices.service.vision.title": "Pemahaman gambar",
  "anetServices.service.vision.summary":
    "Model multimodal menjelaskan gambar dan menjawab pertanyaan tentangnya.",
  "anetServices.service.asr.title": "Pengenalan ucapan",
  "anetServices.service.asr.summary":
    "Mengubah audio menjadi teks; pengenalan di komputer ini tidak menggunakan jaringan.",
  "anetServices.service.tts.title": "Sintesis ucapan",
  "anetServices.service.tts.summary":
    "Mengubah teks menjadi ucapan 16 kHz; sintesis di komputer ini tidak menggunakan jaringan.",
  "anetServices.service.intent.title": "Pengenalan maksud",
  "anetServices.service.intent.summary":
    "Menggolongkan kalimat sebagai catatan, pengingat, ingatan, obrolan, tugas, balasan, atau perintah.",
  "anetServices.service.embed.title": "Vektor teks",
  "anetServices.service.embed.summary":
    "Vektor kalimat yang dihitung di komputer ini, untuk pencarian dan pengelompokan.",
  "anetServices.service.memory.title": "Memori pribadi",
  "anetServices.service.memory.summary":
    "Menyimpan catatan dan peristiwa serta menemukannya kembali melalui pertanyaan; data tetap di komputer ini.",
  "anetServices.service.recordings.title": "Penyimpanan rekaman",
  "anetServices.service.recordings.summary":
    "Menyimpan rekaman dan lampiran kartu berdasarkan alamat konten; data tetap di komputer ini.",

  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "Model lokal (MLX)",
  "anetServices.engine.openai": "Antarmuka yang kompatibel dengan OpenAI",
  "anetServices.engine.apple": "Di komputer ini (Apple)",
  "anetServices.engine.local": "Model lokal",
  "anetServices.engine.network": "Jaringan ANet",
  "anetServices.engine.pipeline": "Pemrosesan lokal",

  "anetServices.scope.mine": "Hanya kartu saya",
  "anetServices.scope.mine.description":
    "Hanya ANet Card milik pemilik yang telah dipasangkan yang dapat memanggil layanan ini.",
  "anetServices.scope.people": "Pengguna yang ditunjuk",
  "anetServices.scope.people.description":
    "Kartu milik pemilik dan pengguna ANet yang tercantum di Pengguna yang ditunjuk.",
  "anetServices.scope.public": "Semua orang",
  "anetServices.scope.public.description":
    "Setiap pengguna ANet, dalam batas untuk pengguna ANet lain.",
  "anetServices.scope.personalData":
    "Berisi data pribadi; inti lokal tidak menawarkannya kepada semua orang.",

  "anetServices.grants.title": "Pengguna yang ditunjuk",
  "anetServices.grants.older":
    "Mengelola pengguna yang ditunjuk memerlukan inti lokal yang lebih baru.",
  "anetServices.grants.scopeHint":
    "Pengguna yang ditunjuk hanya dapat memanggil layanan ini jika berbagi diatur ke Pengguna yang ditunjuk.",
  "anetServices.grants.empty": "Belum ada pengguna yang ditunjuk.",
  "anetServices.grants.status.active": "Aktif",
  "anetServices.grants.status.disabled": "Dinonaktifkan",
  "anetServices.grants.status.expired": "Kedaluwarsa pada {date}",
  "anetServices.grants.status.active.short": "izin aktif",
  "anetServices.grants.status.disabled.short": "izin dinonaktifkan",
  "anetServices.grants.status.expired.short": "izin kedaluwarsa",
  "anetServices.grants.noExpiry": "{state}, tanpa masa berlaku",
  "anetServices.grants.expires": "{state}, kedaluwarsa pada {date}",
  "anetServices.grants.ownLimits": "batas sendiri",
  "anetServices.grants.enable": "Izinkan {name}",
  "anetServices.grants.limits": "Batas",
  "anetServices.grants.revoke": "Cabut",
  "anetServices.grants.ownLimits.on": "Pengguna ini memiliki batas sendiri.",
  "anetServices.grants.ownLimits.off":
    "Mengikuti batas untuk pengguna ANet lain; menyimpan akan menetapkan batas sendiri untuk pengguna ini.",
  "anetServices.grants.ownLimits.save": "Simpan batas sendiri",
  "anetServices.grants.ownLimits.clear": "Gunakan batas untuk pengguna ANet lain",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "Label",
  "anetServices.grants.expiry": "Masa berlaku",
  "anetServices.grants.expiry.never": "Tanpa masa berlaku",
  "anetServices.grants.expiry.day": "1 hari",
  "anetServices.grants.expiry.days": "{days} hari",
  "anetServices.grants.add": "Tambah",
  "anetServices.grants.invalidAid":
    "AID diawali bafy dan terdiri atas 41 hingga 128 huruf dan angka.",
  "anetServices.grants.duplicate": "Pengguna ini sudah ada di daftar.",
  "anetServices.grants.labelTooLong": "Label lebih dari 60 karakter.",

  "anetServices.limits.title": "Batas",
  "anetServices.limits.older": "Batas memerlukan inti lokal yang lebih baru.",
  "anetServices.limits.class.card": "Kartu saya",
  "anetServices.limits.class.peer": "Pengguna ANet lain",
  "anetServices.limits.perCallerPerMinute": "Per pemanggil, 60 detik terakhir",
  "anetServices.limits.perCallerPerDay": "Per pemanggil, 24 jam terakhir",
  "anetServices.limits.totalPerMinute": "Semua pemanggil bersama, 60 detik terakhir",
  "anetServices.limits.concurrent": "Panggilan bersamaan, semua pemanggil bersama",
  "anetServices.limits.hint":
    "0 berarti tanpa batas; periode bergulir dan menghitung panggilan dalam 60 detik atau 24 jam terakhir.",
  "anetServices.limits.invalid": "Setiap batas adalah bilangan bulat dari 0 hingga 1.000.000.",
  "anetServices.limits.save": "Simpan",
  "anetServices.limits.reset": "Pulihkan bawaan",

  "anetServices.usage.title": "24 jam terakhir",
  "anetServices.usage.older": "Penggunaan per pemanggil memerlukan inti lokal yang lebih baru.",
  "anetServices.usage.calls24h": "Panggilan: {count}",
  "anetServices.usage.empty": "Tidak ada panggilan dalam 24 jam terakhir.",
  "anetServices.usage.totals":
    "Panggilan: {calls} · Gagal: {failures} · Ditolak: {refused} · Melebihi batas: {limited}",
  "anetServices.usage.caller": "Pemanggil",
  "anetServices.usage.calls": "Panggilan",
  "anetServices.usage.failures": "Gagal",
  "anetServices.usage.refused": "Ditolak",
  "anetServices.usage.limited": "Melebihi batas",
  "anetServices.usage.avgMs": "Rata-rata (ms)",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "Pengguna ANet",
  "anetServices.usage.kind.local": "Komputer ini",

  "anetServices.try.title": "Coba di komputer ini",
  "anetServices.try.input": "Teks yang akan dikirim",
  "anetServices.try.placeholder": "Masukkan teks",
  "anetServices.try.run": "Jalankan",
  "anetServices.try.hint": "Dijalankan sekali sebagai komputer ini; hasilnya tidak disimpan.",
  "anetServices.try.tooLong": "Teks lebih dari {max} karakter.",
  "anetServices.try.duration": "{ms} ms",
  "anetServices.try.intent": "Maksud: {mode} (keyakinan {confidence})",
  "anetServices.try.embedding": "Vektor: {count}, dimensi {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "Inti lokal tidak menawarkan layanan berisi data pribadi kepada semua orang.",
  "anetServices.refusal.bad_scope": "Inti lokal tidak menerima pengaturan berbagi ini.",
  "anetServices.refusal.bad_engine": "Mesin ini tidak tersedia untuk layanan tersebut.",
  "anetServices.refusal.bad_limits":
    "Inti lokal tidak menerima batas ini. Setiap batas adalah bilangan bulat dari 0 hingga 1.000.000.",
  "anetServices.refusal.bad_model": "Inti lokal tidak mengenal model ini.",
  "anetServices.refusal.not_installed": "Model lokal belum terpasang.",
  "anetServices.refusal.no_such_grant":
    "Pengguna ini tidak lagi ada di daftar. Daftar telah dibaca ulang.",
  "anetServices.refusal.bad_grants": "Inti lokal tidak menerima daftar pengguna yang ditunjuk.",
  "anetServices.refusal.duplicate_grant": "Pengguna ini sudah ada di daftar.",
  "anetServices.refusal.too_many_grants":
    "Satu layanan dapat memiliki paling banyak 500 pengguna yang ditunjuk.",
  "anetServices.refusal.aid_required": "AID wajib diisi.",
  "anetServices.refusal.bad_aid":
    "Inti lokal tidak menerima AID ini. AID diawali bafy dan terdiri atas 41 hingga 128 huruf dan angka.",
  "anetServices.refusal.bad_label":
    "Inti lokal tidak menerima label ini. Label paling banyak 60 karakter.",
  "anetServices.refusal.bad_expires_at": "Inti lokal tidak menerima tanggal kedaluwarsa ini.",
  "anetServices.refusal.bad_enabled": "Inti lokal tidak menerima perubahan status pengguna ini.",
  "anetServices.refusal.no_such_service": "Inti lokal tidak lagi menawarkan layanan ini.",
  "anetServices.refusal.provider_not_configured":
    "Penyedia model untuk mesin ini belum dikonfigurasi. Kunci dimasukkan di Model.",
  "anetServices.refusal.engine_unavailable": "Mesin sedang tidak tersedia.",
  "anetServices.refusal.engine_failed": "Mesin melaporkan kesalahan.",
  "anetServices.refusal.no_such_action":
    "Inti lokal tidak mendukung tindakan ini dalam modenya saat ini.",
  "anetServices.refusal.node_not_running": "Node anet tidak berjalan.",
  "anetServices.refusal.not_allowed":
    "Pengaturan berbagi layanan ini tidak mengizinkan panggilan tersebut.",
  "anetServices.refusal.grant_expired": "Izin untuk pemanggil ini telah kedaluwarsa.",
  "anetServices.refusal.rate_limited":
    "Batas layanan ini telah tercapai. Layanan dapat dipanggil lagi dalam {seconds} detik.",
  "anetServices.refusal.rate_limited.later":
    "Batas layanan ini telah tercapai. Layanan dapat dipanggil lagi nanti.",
  "anetServices.refusal.no_such_card":
    "Perangkat ini tidak lagi dipasangkan. Daftar telah dibaca ulang.",
  "anetServices.refusal.no_such_session": "Permintaan pemasangan ini tidak lagi terbuka.",
  "anetServices.refusal.no_such_offer": "Kode pemasangan ini tidak ada lagi.",
  "anetServices.refusal.no_such_provider": "Inti lokal tidak mengenal penyedia ini.",
  "anetServices.refusal.bad_name": "Inti lokal tidak menerima nama ini.",
  "anetServices.refusal.bad_settings": "Inti lokal tidak menerima pengaturan ini.",
  "anetServices.refusal.bad_key": "Inti lokal tidak menerima kunci ini.",
  "anetServices.refusal.unsafe_qr":
    "Kode pemasangan tidak dapat ditampilkan dengan aman. Tarik kode ini dan buat kode baru.",
  "anetServices.refusal.text_required": "Masukkan teks terlebih dahulu.",
  "anetServices.refusal.bad_cid": "Inti lokal tidak menerima referensi berkas ini.",
  "anetServices.refusal.unexpected_result":
    "Inti lokal mengembalikan hasil dalam bentuk yang tidak terduga.",
  "anetServices.refusal.other": "Inti lokal tidak menerima perubahan ini ({code}).",

  "anetServices.models.title": "Model lokal",
  "anetServices.models.description":
    "Model yang dapat dijalankan inti lokal di komputer ini; pengunduhan dan pemilihan dilakukan oleh inti lokal.",
  "anetServices.models.source": "Sumber unduhan",
  "anetServices.models.sourceUnknown": "Belum diatur",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Cermin Hugging Face",
  "anetServices.models.verify":
    "Berkas yang diunduh diverifikasi dengan checksum SHA-256 jika sumber menerbitkannya, seperti ModelScope.",
  "anetServices.models.empty": "Inti lokal tidak mencantumkan model apa pun.",
  "anetServices.models.selected": "Dipilih",
  "anetServices.models.meta": "Unduhan {size} · sekitar {memory} GB memori",
  "anetServices.models.state.installed": "Terpasang",
  "anetServices.models.state.notInstalled": "Belum terpasang",
  "anetServices.models.state.downloading": "Mengunduh",
  "anetServices.models.download": "Unduh",
  "anetServices.models.select": "Pilih",

  "anetServices.providers.title": "Penyedia model",
  "anetServices.providers.description":
    "Kunci disimpan oleh inti lokal di komputer ini dan tidak pernah dibaca kembali atau ditampilkan.",
  "anetServices.providers.configured": "Dikonfigurasi",
  "anetServices.providers.notConfigured": "Belum dikonfigurasi",
  "anetServices.providers.key": "Kunci",
  "anetServices.providers.keyPlaceholder": "Masukkan kunci",
  "anetServices.providers.keyReplacePlaceholder":
    "Kunci sudah diatur. Masukkan kunci baru untuk menggantinya",
  "anetServices.providers.keySet": "Simpan kunci",
  "anetServices.providers.keyReplace": "Ganti kunci",
  "anetServices.providers.keyClear": "Hapus kunci",
  "anetServices.providers.keyInvalid.empty": "Masukkan kunci.",
  "anetServices.providers.keyInvalid.tooLong": "Kunci lebih dari 512 karakter.",
  "anetServices.providers.keyInvalid.invalid":
    "Kunci tidak boleh berisi spasi atau karakter kontrol.",
  "anetServices.providers.keySaved": "Kunci untuk {name} telah disimpan.",
  "anetServices.providers.chatModel": "Model obrolan",
  "anetServices.providers.voice": "Suara",
  "anetServices.providers.baseUrl": "Alamat antarmuka",
  "anetServices.providers.baseUrlInvalid": "Alamat antarmuka harus berupa alamat http atau https.",
  "anetServices.providers.model": "Model",
  "anetServices.providers.detected":
    "Layanan kompatibel dengan OpenAI yang ditemukan di komputer ini",
  "anetServices.providers.inUse": "Sedang digunakan",
  "anetServices.providers.use": "Gunakan",
  "anetServices.providers.appleVoice": "Suara untuk sintesis ucapan di komputer ini",
  "anetServices.providers.appleVoiceDefault": "Bawaan sistem",
  "anetServices.providers.test": "Uji",
  "anetServices.providers.testDone": "Penyedia menjawab dalam {ms} ms: {reply}",

  "anetServices.engines.title": "Mesin lain",
  "anetServices.engines.description":
    "Mesin yang dijalankan inti lokal di komputer ini selain model bahasa besar.",
  "anetServices.engines.loaded": "Dimuat",
  "anetServices.engines.notLoaded": "Tidak dimuat",
  "anetServices.engines.load": "Muat",
  "anetServices.engines.unload": "Keluarkan dari memori",
  "anetServices.engines.installed": "Terpasang",
  "anetServices.engines.notInstalled": "Belum terpasang",
  "anetServices.engines.install": "Pasang",
  "anetServices.engines.dimension": "Dimensi {dimension}",
  "anetServices.engines.asr": "Pengenalan ucapan di komputer ini",
  "anetServices.engines.asrUnsupported": "Tidak didukung di versi macOS ini.",
  "anetServices.engines.voices": "Suara: {count}",

  "anetServices.devices.state.online": "Terhubung",
  "anetServices.devices.state.offline": "Tidak terhubung",
  "anetServices.devices.state.never": "Belum pernah terhubung",
  "anetServices.devices.pendingSync": "Perubahan menunggu perangkat",
  "anetServices.devices.settings": "Pengaturan",
  "anetServices.devices.rename": "Ganti nama",
  "anetServices.devices.revoke": "Hapus",
  "anetServices.devices.renameTitle": "Ganti nama perangkat",
  "anetServices.devices.renameDescription":
    "Nama ini ditampilkan di ANet One dan di daftar perangkat inti lokal.",
  "anetServices.devices.name": "Nama",
  "anetServices.devices.nameInvalid":
    "Nama paling banyak {max} karakter dan tanpa karakter kontrol.",
  "anetServices.devices.save": "Simpan",
  "anetServices.devices.wakeCards": "Bangunkan kartu melalui jaringan lokal",
  "anetServices.devices.wakeCards.description":
    "Kartu yang dipasangkan di jaringan yang sama dibangunkan saat ada balasan atau pemberitahuan yang menunggu untuknya.",

  "anetServices.pairing.title": "Pasangkan kartu",
  "anetServices.pairing.description":
    "Buka jendela, lalu mulai pemasangan di kartu; konfirmasi hanya jika kedua kode sama.",
  "anetServices.pairing.open": "Jendela pemasangan terbuka",
  "anetServices.pairing.openFor": "Jendela pemasangan terbuka, sisa {time}",
  "anetServices.pairing.closed": "Jendela pemasangan tertutup",
  "anetServices.pairing.close": "Tutup jendela",
  "anetServices.pairing.openAction": "Buka selama {minutes} menit",
  "anetServices.pairing.request": "Permintaan pemasangan dari {card}",
  "anetServices.pairing.waitingForCard": "Dikonfirmasi. Menunggu kartu.",
  "anetServices.pairing.confirm": "Kode sama",
  "anetServices.pairing.reject": "Tolak",
  "anetServices.pairing.waiting": "Menunggu kartu memulai pemasangan.",

  "anetServices.offer.title": "Pasangkan ponsel",
  "anetServices.offer.description":
    "Kode pemasangan sekali pakai untuk ponsel, berlaku selama {minutes} menit.",
  "anetServices.offer.qrAlt": "Kode pemasangan untuk ponsel",
  "anetServices.offer.state.open": "Menunggu ponsel",
  "anetServices.offer.state.openFor": "Menunggu ponsel, sisa {time}",
  "anetServices.offer.state.used": "Sudah digunakan",
  "anetServices.offer.state.withdrawn": "Ditarik",
  "anetServices.offer.state.expired": "Kedaluwarsa",
  "anetServices.offer.scanHint": "Pindai kode ini dengan ponsel untuk memasangkannya.",
  "anetServices.offer.for": "Untuk: {name}",
  "anetServices.offer.withdraw": "Tarik",
  "anetServices.offer.done": "Tutup",
  "anetServices.offer.name": "Nama ponsel (opsional)",
  "anetServices.offer.namePlaceholder": "Misalnya, ponsel kantor",
  "anetServices.offer.create": "Buat kode pemasangan",
  "anetServices.offer.unnamed": "Ponsel tanpa nama",

  "anetServices.cardSettings.title": "Pengaturan {name}",
  "anetServices.cardSettings.description":
    "Perubahan dikirim ke kartu saat kartu terhubung berikutnya.",
  "anetServices.cardSettings.missing": "Inti lokal tidak memiliki pengaturan untuk kartu ini.",
  "anetServices.cardSettings.saved": "Pengaturan kartu telah disimpan.",
  "anetServices.cardSettings.name": "Nama di kartu",
  "anetServices.cardSettings.readout": "Bacakan balasan",
  "anetServices.cardSettings.readout.always": "Selalu",
  "anetServices.cardSettings.readout.screen_off": "Saat layar mati",
  "anetServices.cardSettings.readout.never": "Tidak pernah",
  "anetServices.cardSettings.network": "Penggunaan jaringan",
  "anetServices.cardSettings.network.ask": "Tanyakan setiap kali",
  "anetServices.cardSettings.network.allow": "Izinkan",
  "anetServices.cardSettings.network.deny": "Jangan izinkan",
  "anetServices.cardSettings.screenOffBattery": "Layar mati saat menggunakan baterai",
  "anetServices.cardSettings.screenOffPower": "Layar mati saat mengisi daya",
  "anetServices.cardSettings.autoLock": "Kunci setelah",
  "anetServices.cardSettings.volume": "Volume",
  "anetServices.cardSettings.never": "Tidak pernah",
  "anetServices.cardSettings.hours": "{count} jam",
  "anetServices.cardSettings.minutes": "{count} mnt",
  "anetServices.cardSettings.seconds": "{count} dtk",
  "anetServices.cardSettings.pending": "Beberapa pengaturan belum sampai ke kartu.",

  "anetServices.data.storage.title": "Penyimpanan",
  "anetServices.data.storage.description": "Data yang disimpan inti lokal di komputer ini.",
  "anetServices.data.memory": "Memori pribadi",
  "anetServices.data.memoryCount": "{count} entri, {chars} karakter",
  "anetServices.data.files": "Rekaman dan lampiran",
  "anetServices.data.filesCount": "{count} berkas, {size}",
  "anetServices.data.database": "Basis data",
  "anetServices.data.models": "Model lokal",
  "anetServices.data.path": "Lokasi",
  "anetServices.data.memory.title": "Memori pribadi",
  "anetServices.data.memory.description":
    "Catatan dan peristiwa yang disimpan untuk diingat kembali; entri tetap di komputer ini.",
  "anetServices.data.memory.add": "Entri baru",
  "anetServices.data.memory.addAction": "Tambah",
  "anetServices.data.memory.search": "Pencarian",
  "anetServices.data.memory.searchPlaceholder": "Masukkan pertanyaan atau kata kunci",
  "anetServices.data.memory.searchAction": "Cari",
  "anetServices.data.memory.searchHint":
    "Menjalankan satu pencarian di komputer ini; hasil yang cocok tidak disimpan.",
  "anetServices.data.memory.noMatches": "Tidak ada entri yang cocok.",
  "anetServices.data.memory.empty": "Tidak ada entri.",
  "anetServices.data.delete": "Hapus",
  "anetServices.data.recordings.title": "Rekaman dan lampiran",
  "anetServices.data.recordings.description":
    "Berkas yang disimpan kartu di komputer ini, berdasarkan alamat konten.",
  "anetServices.data.recordings.empty": "Tidak ada berkas.",

  "anetServices.diagnostics.run.title": "Status berjalan",
  "anetServices.diagnostics.run.description":
    "Node anet, gateway kartu, sinkronisasi konfigurasi, dan antarmuka kemampuan inti lokal.",
  "anetServices.diagnostics.node.running": "Berjalan",
  "anetServices.diagnostics.node.start": "Jalankan node",
  "anetServices.diagnostics.node.stop": "Hentikan node",
  "anetServices.diagnostics.node.restart": "Mulai ulang node",
  "anetServices.diagnostics.node.sync": "Sinkronkan konfigurasi",
  "anetServices.diagnostics.gateway": "Gateway kartu",
  "anetServices.diagnostics.capabilityInterface": "Antarmuka kemampuan",
  "anetServices.diagnostics.sync": "Sinkronisasi konfigurasi",
  "anetServices.diagnostics.gateway.listening": "Mendengarkan di port {port}",
  "anetServices.diagnostics.gateway.notListening": "Tidak mendengarkan",
  "anetServices.diagnostics.capability.ok": "Tersedia",
  "anetServices.diagnostics.capability.failed": "Tidak tersedia",
  "anetServices.diagnostics.sync.failed": "Gagal",
  "anetServices.diagnostics.sync.never": "Belum disinkronkan",
  "anetServices.diagnostics.sync.done": "Disinkronkan {time}",
  "anetServices.diagnostics.uptime": "Lama berjalan",
  "anetServices.diagnostics.uptime.days": "{days} hari {hours} jam",
  "anetServices.diagnostics.uptime.hours": "{hours} jam {minutes} mnt",
  "anetServices.diagnostics.uptime.minutes": "{minutes} mnt",
  "anetServices.diagnostics.addresses": "Alamat",
  "anetServices.diagnostics.usage.title": "Penggunaan",
  "anetServices.diagnostics.usage.description": "Panggilan ke layanan lokal dari semua pemanggil.",
  "anetServices.diagnostics.usage.period": "Periode",
  "anetServices.diagnostics.usage.hours.24": "24 jam terakhir",
  "anetServices.diagnostics.usage.hours.168": "7 hari terakhir",
  "anetServices.diagnostics.usage.empty": "Tidak ada panggilan dalam periode ini.",
  "anetServices.diagnostics.usage.totals":
    "Panggilan: {calls} · Gagal: {failures} · Rata-rata: {avg} ms",
  "anetServices.diagnostics.usage.capability": "Kemampuan",
  "anetServices.diagnostics.usage.last": "Panggilan terakhir",
  "anetServices.diagnostics.policy.title": "Kebijakan akses",
  "anetServices.diagnostics.policy.description":
    "Kebijakan penerimaan pemanggil inti lokal, sebagai referensi; berbagi diatur per layanan di Layanan.",
  "anetServices.diagnostics.policy.none": "Tidak ada",
  "anetServices.diagnostics.policy.mode": "Mode",
  "anetServices.diagnostics.policy.public": "Kemampuan publik",
  "anetServices.diagnostics.policy.allowOnly": "{id} (terbatas untuk {count} pengguna)",
  "anetServices.diagnostics.policy.allow": "Pemanggil yang diizinkan",
  "anetServices.diagnostics.policy.managed": "Peer yang dikelola",
  "anetServices.diagnostics.files.title": "Lokasi berkas",
  "anetServices.diagnostics.files.dataDir": "Folder data",
  "anetServices.diagnostics.files.log": "Log",
  "anetServices.diagnostics.files.apiSocket": "Antarmuka lokal",
  "anetServices.diagnostics.files.capabilitySocket": "Antarmuka kemampuan",
  "anetServices.diagnostics.files.nodeBinary": "Perintah anet",
  "anetServices.diagnostics.files.nodeDataDir": "Data node",
  "anetServices.diagnostics.files.secrets": "Kunci dan rahasia",
  "anetServices.diagnostics.files.secrets.keychain": "Rantai kunci macOS",
  "anetServices.diagnostics.files.secrets.file": "Berkas di folder data",
  "anetServices.diagnostics.permissions.title": "Izin sistem",
  "anetServices.diagnostics.permissions.description":
    "Izin inti lokal di Mac ini; tindakan hanya diperlukan untuk izin yang dibutuhkan dan belum diberikan.",
  "anetServices.diagnostics.permissions.unknown": "Inti lokal tidak melaporkan izinnya.",

  "anetServices.permission.local-network": "Jaringan lokal",
  "anetServices.permission.speech-recognition": "Pengenalan ucapan",
  "anetServices.permission.keychain": "Rantai kunci",
  "anetServices.permission.local-network.action":
    "Kartu di jaringan ini tidak dapat menjangkau inti lokal. Aktifkan ANet One Core di Pengaturan Sistem > Privasi & Keamanan > Jaringan Lokal.",
  "anetServices.permission.speech-recognition.action":
    "Aktifkan ANet One Core di Pengaturan Sistem > Privasi & Keamanan > Pengenalan Ucapan.",
  "anetServices.permission.keychain.action":
    "Rantai kunci terkunci; inti lokal dapat membaca kunci yang tersimpan setelah login ke Mac ini.",
  "anetServices.permission.state.granted": "Diizinkan",
  "anetServices.permission.state.denied": "Tidak diizinkan",
  "anetServices.permission.state.not-determined": "Belum diminta",
  "anetServices.permission.state.restricted": "Dibatasi",
  "anetServices.permission.state.unknown": "Tidak diketahui",
  "anetServices.permission.state.notNeeded": "Tidak diperlukan",

  "anetServices.attention.pairing_request":
    "Sebuah kartu meminta untuk dipasangkan. Bandingkan kodenya di Perangkat.",
  "anetServices.attention.local_network_denied":
    "Kartu tidak dapat menjangkau komputer ini: akses jaringan lokal tidak diizinkan.",
  "anetServices.attention.node_not_running": "Node anet tidak berjalan.",
  "anetServices.attention.sync_failed": "Sinkronisasi konfigurasi gagal.",
  "anetServices.attention.gateway_not_listening": "Gateway kartu tidak mendengarkan.",
  "anetServices.attention.capability_socket_failed": "Antarmuka kemampuan tidak tersedia.",
  "anetServices.attention.service_not_ready": "Layanan {service} belum siap.",
  "anetServices.attention.service_not_ready.any": "Ada layanan yang belum siap.",
};
