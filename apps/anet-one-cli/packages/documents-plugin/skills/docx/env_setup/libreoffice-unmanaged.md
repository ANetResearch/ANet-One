# LibreOffice installation in a non-managed environment

Use this guide when the unified launcher finds no usable installation and installation is chosen. The launcher discovers the preinstalled entry on PATH; desktop availability only selects the installation guidance.
On desktop (`ANET_ONE_PREINSTALLED_TOOLS_AVAILABLE` is set), report the unavailable preparation state and its reason, then ask the user to wait or let the Agent install. Keep existing files. After installation, use the unified launcher rather than soffice directly.


Any step that calls `libreoffice`/`soffice` (`.doc` → `.docx`, DOCX → PDF, visual verification)
depends on LibreOffice.

**If LibreOffice is not installed, ask the user before installing it.**

**Sequence:**

1. **Explain why it is needed.** LibreOffice is the conversion engine that preserves the
   document's styles, layout, fonts, and page breaks faithfully; other programs may render the
   document differently.
2. **Say the download is large** (roughly several hundred MB) and may take a while, then ask the
   user whether to install it (AskUserQuestion). Do not install without that answer.
3. **If the user agrees, install it with the platform package manager:**
   - macOS: `brew install --cask libreoffice`
   - Linux (Debian/Ubuntu): `sudo apt install libreoffice-core`; Fedora: `sudo dnf install libreoffice-core`
   - Windows: `winget install TheDocumentFoundation.LibreOffice`

   Without a package manager, use the installer from <https://www.libreoffice.org/download/download-libreoffice/>.
   A download mirror (for example a university mirror closer to the user) is an option only when
   the user asks for one; `env_setup/setup.md` → *"LibreOffice — Download Sources"* lists the
   per-platform commands.
4. **Register the binary on `PATH`, then re-verify.** An install that leaves `soffice` off the
   executable search path looks identical to "not installed" on the next probe — that is what causes
   the same several-hundred-MB package to be downloaded twice. **The mechanism differs per OS**
   (Linux/macOS: symlink into `/usr/local/bin`; Windows: append the program dir to the user `PATH`
   with `setx`). Full per-OS commands: `env_setup/setup.md` → *"Register the binary on PATH"*.
   Re-run `"$(command -v anet-one-python || command -v python3)" "$DOCX_SKILL_DIR/../../scripts/anet_one_libreoffice.py" check` and only continue once it prints a version. Corollary: **probe before
   installing** — if the binary already exists on disk but off-`PATH`, register it instead of
   reinstalling.
5. **If the user declines or the install fails,** say which steps cannot run (PDF conversion,
   `.doc` conversion, visual verification). Software already on the user's machine (Word, WPS,
   Pages) may be used only if the user chooses it; warn that output fidelity may differ.
