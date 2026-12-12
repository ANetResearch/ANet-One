/** Agent connections card (specs/anet-components.md, "Agent connections"). Indonesian copy; keys match en-US.ts. */
export const anetAgentConnectionsMessagesIdID: Record<string, string> = {
  "anetComponents.agents.title": "Koneksi agen",
  "anetComponents.agents.description":
    "Menghubungkan Claude Code di komputer ini ke ANet Inbox. Tidak ada yang dipasang secara otomatis: setiap perubahan ditampilkan secara lengkap dan hanya dilakukan setelah konfirmasi.",
  "anetComponents.agents.loading": "Membaca koneksi agen",
  "anetComponents.agents.planning": "Menyiapkan perubahan",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox belum terpasang. Pasang ANet Inbox di komponen ANet untuk menghubungkan agen.",
  "anetComponents.agents.availability.inbox-too-old":
    "ANet Inbox yang terpasang tidak menyediakan koneksi agen. Perbarui ANet Inbox ke versi 0.2.0 atau yang lebih baru.",
  "anetComponents.agents.availability.failed": "Koneksi agen tidak dapat dibaca. {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}, di {path}.",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code, di {path}.",
  "anetComponents.agents.claude.missing":
    "Claude Code tidak ditemukan di komputer ini. Pengaturan untuk Claude Code tetap dapat disiapkan.",
  "anetComponents.agents.settings.error": "Berkas pengaturan {path} tidak dapat dibaca: {detail}",
  "anetComponents.agents.binaryMissing":
    "Hook yang terpasang memanggil program yang sudah tidak ada. Perbarui hook untuk memperbaikinya.",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox tidak berjalan. Selama ANet Inbox belum berjalan, Claude Code bertanya di terminal.",
  "anetComponents.agents.switch.decisions": "Keputusan di perangkat yang dipasangkan",
  "anetComponents.agents.switch.decisions.description":
    "Permintaan izin, pertanyaan, dan persetujuan rencana dari Claude Code dikirim ke perangkat yang dipasangkan. Jika tidak ada jawaban, Claude Code bertanya di terminal.",
  "anetComponents.agents.switch.progress": "Progres dan pesan",
  "anetComponents.agents.switch.progress.description":
    "Setiap giliran dalam sesi Claude Code menjadi tugas beserta tonggak pencapaian dan hasilnya, dan pesan pemilik diteruskan ke sesi tersebut.",
  "anetComponents.agents.switch.tools": "Alat untuk agen",
  "anetComponents.agents.switch.tools.description":
    "Mendaftarkan server MCP ANet Inbox untuk Claude Code, sehingga agen dapat mengirim pemberitahuan, mengajukan pertanyaan, dan melaporkan tugasnya sendiri.",
  "anetComponents.agents.partial": "Terpasang sebagian",
  "anetComponents.agents.update.description":
    "Koneksi yang terpasang berbeda dari koneksi versi ANet Inbox ini.",
  "anetComponents.agents.update.hooks": "Perbarui hook",
  "anetComponents.agents.update.mcp": "Perbarui pendaftaran MCP",
  "anetComponents.agents.confirm.title.hooksInstall": "Pasang hook ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUninstall": "Hapus hook ANet Inbox",
  "anetComponents.agents.confirm.title.hooksUpdate": "Perbarui hook ANet Inbox",
  "anetComponents.agents.confirm.title.mcpInstall": "Daftarkan server MCP ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUninstall": "Hapus server MCP ANet Inbox",
  "anetComponents.agents.confirm.title.mcpUpdate": "Perbarui server MCP ANet Inbox",
  "anetComponents.agents.confirm.description":
    "Berikut perubahan persis yang dilaporkan ANet Inbox. Semua entri dan pengaturan lainnya tetap dipertahankan.",
  "anetComponents.agents.confirm.replanned":
    "Berkas berubah setelah perubahan disiapkan, dan tidak ada yang diterapkan. Berikut perubahan yang baru.",
  "anetComponents.agents.confirm.apply": "Terapkan perubahan",
  "anetComponents.agents.change.file": "Berkas",
  "anetComponents.agents.change.profiles": "Profil",
  "anetComponents.agents.change.scope": "Cakupan",
  "anetComponents.agents.change.backup": "Salinan berkas saat ini disimpan di folder yang sama.",
  "anetComponents.agents.change.nothing":
    "Tidak ada yang berubah: konfigurasi sudah sesuai permintaan.",
  "anetComponents.agents.change.remove": "Entri yang akan dihapus: {count}",
  "anetComponents.agents.change.add": "Entri yang akan ditambahkan: {count}",
  "anetComponents.agents.change.run": "Perintah yang akan dijalankan: {count}",
  "anetComponents.agents.change.entry": "profil {profile}, batas waktu {timeout} dtk",
  "anetComponents.agents.change.async": "berjalan di latar belakang",
  "anetComponents.agents.outcome.done": "Perubahan telah diterapkan.",
  "anetComponents.agents.outcome.failed": "Perubahan tidak diterapkan. {detail}",
  "anetComponents.agents.outcome.unavailable":
    "ANet Inbox tidak dapat melakukan perubahan ini. {detail}",
  "anetComponents.agents.outcome.busy":
    "Perubahan lain sedang berlangsung. Coba lagi setelah selesai.",
};
