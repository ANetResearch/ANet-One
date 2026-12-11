# LibreOffice installation in a non-managed environment

Use this guide when the unified launcher finds no usable installation and installation is chosen. The launcher discovers the preinstalled entry on PATH; desktop availability only selects the installation guidance.

**LibreOffice (Office→PDF) is installed on demand, after the user agrees.** Explain why it is
needed (it preserves themes, layouts and master slides faithfully), say the package is large
(several hundred MB), and ask the user whether to install it. If the user agrees, install it with
the platform package manager — `brew install --cask libreoffice` / `sudo apt install
libreoffice-core` / `winget install TheDocumentFoundation.LibreOffice` — or the official installer
from <https://www.libreoffice.org/download/download-libreoffice/>; use a download mirror only when
the user asks for one. **Then register the binary on `PATH` and re-verify `"$(command -v anet-one-python || command -v python3)" "$PDF_SKILL_DIR/../../scripts/anet_one_libreoffice.py" check`** — an install
left off the executable search path reads as "not installed" to the next probe and causes a
redundant multi-hundred-MB reinstall; the mechanism differs per OS (Linux/macOS symlink into
`/usr/local/bin`, Windows `setx` the program dir onto the user `PATH`). So **probe before
installing**: a binary already on disk but off-`PATH` needs registering, not reinstalling.
If the user declines or the install fails, say which conversions cannot run; another program
already on the machine (Word, WPS, Keynote, Pages) is used only if the user chooses it, with a
warning that fidelity may differ.
See `briefs/process.md` and `env_setup/setup.md` (→ *"Register the binary on PATH"*) for the full
procedure.

Full platform instructions: [setup.md](setup.md#libreoffice--download-sources).
