/** Teks bahasa Indonesia untuk bagian "Layanan" dan "Model" di halaman ANet. */
export const anetServicesMessagesIdID: Record<string, string> = {
  "anetLink.section.overview": "Ringkasan",
  "anetServices.section.services": "Layanan",
  "anetServices.section.models": "Model",
  "anetServices.checking": "Menghubungkan ke ANet Local",
  "anetServices.loading": "Memuat",
  "anetServices.change.failed": "Perubahan tidak dapat dikirim ke ANet Local. Silakan coba lagi.",

  "anetServices.offline.notInstalled.title": "ANet Local tidak tersedia",
  "anetServices.offline.notInstalled.description":
    "ANet Local tidak ditemukan di komputer ini, atau antarmuka lokalnya dinonaktifkan. ANet Local menyediakan layanan dan model lokal yang ditampilkan di sini; sejak versi 0.2.0 antarmuka lokal aktif secara bawaan.",
  "anetServices.offline.unsupported.title": "ANet Local tidak tersedia di sistem ini",
  "anetServices.offline.unsupported.description":
    "ANet Local berjalan di macOS. Layanan dan model lokal dikelola di Mac yang menjalankan ANet Local.",
  "anetServices.offline.unavailable.title": "ANet Local tidak menjawab",
  "anetServices.offline.unavailable.description":
    "Antarmuka lokal ANet Local ada, tetapi tidak menjawab. ANet Local mungkin telah ditutup atau masih dalam proses memulai.",
  "anetServices.offline.reason": "Penyebab: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "koneksi gagal",
  "anetServices.offline.failure.timeout": "tidak ada jawaban tepat waktu",
  "anetServices.offline.failure.bad-response": "jawaban tidak terduga",
  "anetServices.offline.failure.core-error": "ANet Local melaporkan kesalahan",
  "anetServices.offline.recheck": "Periksa lagi",

  "anetServices.older.notice":
    "ANet Local yang terpasang ({version}) lebih lama daripada antarmuka inti lokal 1.0. Pengguna yang ditunjuk, batas, penggunaan per pemanggil, dan penyiapan node tersedia setelah ANet Local diperbarui.",
  "anetServices.older.unknownVersion": "versi tidak diketahui",
  "anetServices.readOnly": "Pengaturan ANet Local hanya dapat diubah di komputer itu sendiri.",
  "anetServices.older.action":
    "ANet Local yang terpasang tidak mendukung perubahan ini. Perubahan ini tersedia setelah ANet Local diperbarui.",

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

  "anetServices.inference.title": "Inferensi lokal",
  "anetServices.inference.description":
    "Model bahasa besar yang dijalankan ANet Local di komputer ini. Pemilihan dan pengunduhan model ada di Model.",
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
  "anetServices.inference.failure": "Penyebab yang dilaporkan ANet Local: {detail}",
  "anetServices.inference.startAtLogin": "Mulai saat masuk",
  "anetServices.inference.startAtLogin.description":
    "Memuat model yang dipilih saat ANet Local dimulai. Jika diaktifkan, ANet Local juga dibuka saat masuk.",
  "anetServices.inference.startAtLogin.headless":
    "Memuat model yang dipilih saat ANet Local dimulai.",
  "anetServices.inference.chatUsesLocal": "Gunakan model lokal untuk layanan obrolan",
  "anetServices.inference.chatUsesLocal.description":
    "Menetapkan mesin layanan obrolan. Jika dinonaktifkan, mesin lain pertama yang siap akan dipilih.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "Layanan obrolan ANet Local ini tidak menawarkan model lokal.",

  "anetServices.node.title": "Tawarkan di ANet",
  "anetServices.node.description":
    "Node anet di komputer ini. Layanan yang dibagikan kepada pengguna yang ditunjuk atau kepada semua orang ditawarkan melaluinya.",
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
    "Beberapa langkah belum selesai. Setiap langkah di bawah menyebutkan hal yang diperlukan.",
  "anetServices.node.copyCommand": "Salin perintah",
  "anetServices.node.commandCopied": "Perintah disalin",
  "anetServices.node.setupOlder":
    "Menyiapkan node dari ANet One memerlukan ANet Local yang lebih baru. Node dapat disiapkan di ANet Local.",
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
    "Dengan bergabung dengan hub, node ini dapat dijangkau di ANet. Masukkan nama node ini dan alamat hub.",
  "anetServices.node.hubForm.name": "Nama node",
  "anetServices.node.hubForm.hub": "Alamat hub",
  "anetServices.node.hubForm.hint":
    "Nama terdiri atas 1 hingga 64 karakter; alamat hub berupa alamat https.",
  "anetServices.node.hubForm.nameInvalid":
    "Nama node harus terdiri atas 1 hingga 64 karakter tanpa karakter kontrol.",
  "anetServices.node.hubForm.hubInvalid": "Alamat hub harus berupa alamat https.",
  "anetServices.node.hubForm.submit": "Bergabung dengan hub dan lanjutkan",

  "anetServices.list.title": "Layanan",
  "anetServices.list.description":
    "Setiap layanan berjalan di ANet Local. Perubahan dikirim ke ANet Local, dan nilai yang ditampilkan dibaca ulang darinya.",
  "anetServices.list.empty": "ANet Local tidak melaporkan layanan apa pun.",
  "anetServices.service.off": "Nonaktif",
  "anetServices.service.ready": "Siap",
  "anetServices.service.notReady": "Belum siap",
  "anetServices.service.enable": "Tawarkan {service}",
  "anetServices.service.expand": "Tampilkan pengaturan {service}",
  "anetServices.service.collapse": "Sembunyikan pengaturan {service}",
  "anetServices.service.note": "ANet Local melaporkan: {note}",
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
    "Mengubah audio menjadi teks. Pengenalan di komputer ini tidak menggunakan jaringan.",
  "anetServices.service.tts.title": "Sintesis ucapan",
  "anetServices.service.tts.summary":
    "Mengubah teks menjadi ucapan 16 kHz. Sintesis di komputer ini tidak menggunakan jaringan.",
  "anetServices.service.intent.title": "Pengenalan maksud",
  "anetServices.service.intent.summary":
    "Menggolongkan kalimat sebagai catatan, pengingat, ingatan, obrolan, tugas, balasan, atau perintah.",
  "anetServices.service.embed.title": "Vektor teks",
  "anetServices.service.embed.summary":
    "Vektor kalimat yang dihitung di komputer ini, untuk pencarian dan pengelompokan.",
  "anetServices.service.memory.title": "Memori pribadi",
  "anetServices.service.memory.summary":
    "Menyimpan catatan dan peristiwa serta menemukannya kembali melalui pertanyaan. Data tetap di komputer ini.",
  "anetServices.service.recordings.title": "Penyimpanan rekaman",
  "anetServices.service.recordings.summary":
    "Menyimpan rekaman dan lampiran kartu berdasarkan alamat konten. Data tetap di komputer ini.",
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
    "Layanan ini berisi data pribadi. ANet Local tidak menawarkannya kepada semua orang.",

  "anetServices.grants.title": "Pengguna yang ditunjuk",
  "anetServices.grants.older":
    "Mengelola pengguna yang ditunjuk memerlukan ANet Local yang lebih baru.",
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
    "Pengguna ini mengikuti batas untuk pengguna ANet lain. Menyimpan akan menetapkan batas sendiri.",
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
  "anetServices.limits.older": "Batas memerlukan ANet Local yang lebih baru.",
  "anetServices.limits.class.card": "Kartu saya",
  "anetServices.limits.class.peer": "Pengguna ANet lain",
  "anetServices.limits.perCallerPerMinute": "Per pemanggil, 60 detik terakhir",
  "anetServices.limits.perCallerPerDay": "Per pemanggil, 24 jam terakhir",
  "anetServices.limits.totalPerMinute": "Semua pemanggil bersama, 60 detik terakhir",
  "anetServices.limits.concurrent": "Panggilan bersamaan, semua pemanggil bersama",
  "anetServices.limits.hint":
    "0 berarti tanpa batas. Setiap periode bergulir: menghitung panggilan dalam 60 detik terakhir atau 24 jam terakhir.",
  "anetServices.limits.invalid": "Setiap batas adalah bilangan bulat dari 0 hingga 1.000.000.",
  "anetServices.limits.save": "Simpan",
  "anetServices.limits.reset": "Pulihkan bawaan",

  "anetServices.usage.title": "24 jam terakhir",
  "anetServices.usage.older": "Penggunaan per pemanggil memerlukan ANet Local yang lebih baru.",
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
  "anetServices.try.hint": "Dijalankan sekali sebagai komputer ini. Hasilnya tidak disimpan.",
  "anetServices.try.tooLong": "Teks lebih dari {max} karakter.",
  "anetServices.try.duration": "{ms} ms",
  "anetServices.try.intent": "Maksud: {mode} (keyakinan {confidence})",
  "anetServices.try.embedding": "Vektor: {count}, dimensi {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "ANet Local tidak menawarkan layanan berisi data pribadi kepada semua orang.",
  "anetServices.refusal.bad_scope": "ANet Local tidak menerima pengaturan berbagi ini.",
  "anetServices.refusal.bad_engine": "Mesin ini tidak tersedia untuk layanan tersebut.",
  "anetServices.refusal.bad_limits":
    "ANet Local tidak menerima batas ini. Setiap batas adalah bilangan bulat dari 0 hingga 1.000.000.",
  "anetServices.refusal.bad_model": "ANet Local tidak mengenal model ini.",
  "anetServices.refusal.not_installed": "Model lokal belum terpasang.",
  "anetServices.refusal.no_such_grant":
    "Pengguna ini tidak lagi ada di daftar. Daftar telah dibaca ulang.",
  "anetServices.refusal.bad_grants": "ANet Local tidak menerima daftar pengguna yang ditunjuk.",
  "anetServices.refusal.duplicate_grant": "Pengguna ini sudah ada di daftar.",
  "anetServices.refusal.too_many_grants":
    "Satu layanan dapat memiliki paling banyak 500 pengguna yang ditunjuk.",
  "anetServices.refusal.aid_required": "AID wajib diisi.",
  "anetServices.refusal.bad_aid":
    "ANet Local tidak menerima AID ini. AID diawali bafy dan terdiri atas 41 hingga 128 huruf dan angka.",
  "anetServices.refusal.bad_label":
    "ANet Local tidak menerima label ini. Label paling banyak 60 karakter.",
  "anetServices.refusal.bad_expires_at": "ANet Local tidak menerima masa berlaku ini.",
  "anetServices.refusal.bad_enabled": "ANet Local tidak menerima perubahan status pengguna ini.",
  "anetServices.refusal.no_such_service": "ANet Local tidak lagi menawarkan layanan ini.",
  "anetServices.refusal.provider_not_configured":
    "Penyedia model untuk mesin ini belum dikonfigurasi di ANet Local.",
  "anetServices.refusal.engine_unavailable": "Mesin sedang tidak tersedia.",
  "anetServices.refusal.engine_failed": "Mesin melaporkan kesalahan.",
  "anetServices.refusal.no_such_action":
    "ANet Local tidak mendukung tindakan ini dalam mode berjalannya saat ini.",
  "anetServices.refusal.node_not_running": "Node anet tidak berjalan.",
  "anetServices.refusal.not_allowed":
    "Pengaturan berbagi layanan ini tidak mengizinkan panggilan tersebut.",
  "anetServices.refusal.grant_expired": "Izin untuk pemanggil ini telah kedaluwarsa.",
  "anetServices.refusal.rate_limited":
    "Batas layanan ini telah tercapai. Layanan dapat dipanggil lagi dalam {seconds} detik.",
  "anetServices.refusal.rate_limited.later":
    "Batas layanan ini telah tercapai. Layanan dapat dipanggil lagi nanti.",
  "anetServices.refusal.unexpected_result":
    "ANet Local mengembalikan hasil dalam bentuk yang tidak terduga.",
  "anetServices.refusal.other": "ANet Local tidak menerima perubahan ini ({code}).",

  "anetServices.models.title": "Model lokal",
  "anetServices.models.description":
    "Model yang dapat dijalankan ANet Local di komputer ini. Pengunduhan dan pemilihan dilakukan oleh ANet Local.",
  "anetServices.models.source": "Sumber unduhan",
  "anetServices.models.sourceUnknown": "Belum diatur",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Cermin Hugging Face",
  "anetServices.models.verify":
    "Setiap berkas yang diunduh diperiksa dengan checksum SHA-256 yang diterbitkan sumber, jika sumber menyediakannya. ModelScope menyediakan checksum.",
  "anetServices.models.empty": "ANet Local tidak mencantumkan model apa pun.",
  "anetServices.models.selected": "Dipilih",
  "anetServices.models.meta": "Unduhan {size} · sekitar {memory} GB memori",
  "anetServices.models.state.installed": "Terpasang",
  "anetServices.models.state.notInstalled": "Belum terpasang",
  "anetServices.models.state.downloading": "Mengunduh",
  "anetServices.models.download": "Unduh",
  "anetServices.models.select": "Pilih",

  "anetServices.providers.title": "Penyedia model ANet Local",
  "anetServices.providers.description":
    "ANet One hanya menampilkan apakah penyedia telah dikonfigurasi. ANet One tidak membaca, menampilkan, atau mengirim kunci penyedia; kunci dikelola di ANet Local.",
  "anetServices.providers.empty": "ANet Local tidak melaporkan penyedia apa pun.",
  "anetServices.providers.configured": "Dikonfigurasi",
  "anetServices.providers.notConfigured": "Belum dikonfigurasi",
  "anetServices.providers.open": "Buka Model di ANet Local",
  "anetServices.providers.openUnavailable":
    "ANet Local tidak dapat membuka jendelanya. ANet Local mungkin berjalan tanpa jendela.",
};
