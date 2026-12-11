# LibreOffice installation in a non-managed environment

Use this guide when the unified launcher finds no usable installation and installation is chosen. The launcher discovers the preinstalled entry on PATH; desktop availability only selects the installation guidance.
On desktop (`ANET_ONE_PREINSTALLED_TOOLS_AVAILABLE` is set), report the unavailable preparation state and its reason, then ask the user to wait or let the Agent install. Keep existing files. After installation, use the unified launcher rather than soffice directly.


`recalc` (formula recalculation), `.xlsx` → PDF, and `.csv` → `.xlsx` all run through
LibreOffice/`soffice`. It is *install-on-demand* only in the sense that it is installed the moment a
task needs it.

**If LibreOffice is not installed, ask the user before installing it.**

**Sequence:**

1. **Explain why it is needed.** LibreOffice is what actually recalculates the formulas so
   errors (`#REF!`, `#DIV/0!`, `#VALUE!`) surface before delivery — without it, formula results are
   unverified and the Live Formula Guarantee cannot be honored.
2. **Say the download is large** (roughly several hundred MB) and may take a while, then ask the
   user whether to install it (AskUserQuestion). Do not install without that answer.
3. **If the user agrees, install it with the platform package manager:** macOS
   `brew install --cask libreoffice`; Linux (Debian/Ubuntu) `sudo apt install libreoffice-core`;
   Fedora `sudo dnf install libreoffice-core`; Windows `winget install TheDocumentFoundation.LibreOffice`.
   Without a package manager, use the installer from <https://www.libreoffice.org/download/download-libreoffice/>.
   A download mirror is an option only when the user asks for one; per-platform commands:
   [`env_setup/setup.md`](setup.md) → *"LibreOffice — Download Sources"*.
4. **Register the binary on `PATH`, then re-verify.** An install that leaves `soffice` off the
   executable search path looks identical to "not installed" on the next probe — that is what causes
   the same several-hundred-MB package to be downloaded twice. **The mechanism differs per OS**
   (Linux/macOS: symlink into `/usr/local/bin`; Windows: append the program dir to the user `PATH`
   with `setx`). Full per-OS commands: [`env_setup/setup.md`](setup.md) → *"Register the
   binary on PATH"*. Re-run `"$(command -v anet-one-python || command -v python3)" "$XLSX_SKILL_DIR/../../scripts/anet_one_libreoffice.py" check` and only continue once it prints a version.
   Corollary: **probe before installing** — if the binary already exists on disk but off-`PATH`,
   register it instead of reinstalling.
5. **If the user declines or the install fails,** report which verification steps cannot run.
   Software already on the user's machine (Excel, WPS, Numbers) is used only if the user chooses it.

---
