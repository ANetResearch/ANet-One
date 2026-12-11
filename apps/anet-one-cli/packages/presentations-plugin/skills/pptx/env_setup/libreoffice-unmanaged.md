# LibreOffice installation in a non-managed environment

Use this guide when the unified launcher finds no usable installation and installation is chosen. The launcher discovers the preinstalled entry on PATH; desktop availability only selects the installation guidance.
On desktop (`ANET_ONE_PREINSTALLED_TOOLS_AVAILABLE` is set), report the unavailable preparation state and its reason, then ask the user to wait or let the Agent install. Keep existing files. After installation, use the unified launcher rather than soffice directly.


Every PPTX → PDF conversion and every rendered preview/thumbnail step depends on LibreOffice.

**If LibreOffice is not installed, ask the user before installing it.**

**Sequence:**

1. **Explain why it is needed.** LibreOffice is what renders the deck's real layout —
   master slides, themes, placeholder geometry — so it is how slides are verified to fit before
   delivery.
2. **Say the download is large** (roughly several hundred MB) and may take a while, then ask the
   user whether to install it (AskUserQuestion). Do not install without that answer.
3. **If the user agrees, install it with the platform package manager:**
   - macOS: `brew install --cask libreoffice`
   - Linux (Debian/Ubuntu): `sudo apt-get install libreoffice`; Fedora: `sudo dnf install libreoffice`
   - Windows: `winget install TheDocumentFoundation.LibreOffice`

   Without a package manager, use the installer from <https://www.libreoffice.org/download/download-libreoffice/>.
   Verify in PowerShell on Windows:

   ```powershell
   $PY = Get-Command anet-one-python -ErrorAction SilentlyContinue
   if (-not $PY) { $PY = Get-Command python3, python, py -ErrorAction SilentlyContinue | Select-Object -First 1 }
   & $PY.Source "$env:PPTX_SKILL_DIR/../../scripts/anet_one_libreoffice.py" check
   ```

   A download mirror (for example the Tsinghua TUNA mirror on networks in China,
   `https://mirrors.tuna.tsinghua.edu.cn/libreoffice/libreoffice/stable/`) is an option only when
   the user asks for one.
4. **Register the binary on `PATH`, then re-verify.** Do this as part of the install, not as an
   afterthought: an install that leaves `soffice` off the executable search path is
   indistinguishable from "not installed" to the next `command -v soffice` probe — which re-triggers
   this whole block and makes you download several hundred MB you already have. **The mechanism
   differs per OS — use the one for the platform you are on:**

   | Platform | Register it | Then verify |
   |----------|-------------|-------------|
   | Linux | `sudo ln -sf /opt/libreoffice*/program/soffice /usr/local/bin/soffice` | `"$(command -v anet-one-python \|\| command -v python3)" "$PPTX_SKILL_DIR/../../scripts/anet_one_libreoffice.py" check` |
   | macOS | `sudo ln -sf /Applications/LibreOffice.app/Contents/MacOS/soffice /usr/local/bin/soffice` | `"$(command -v anet-one-python \|\| command -v python3)" "$PPTX_SKILL_DIR/../../scripts/anet_one_libreoffice.py" check` |
   | Windows | `setx PATH "$([Environment]::GetEnvironmentVariable('PATH','User'));C:\Program Files\LibreOffice\program"` | `& $PY.Source "$env:PPTX_SKILL_DIR/../../scripts/anet_one_libreoffice.py" check` (`$PY` as selected in step 3) |

   Notes: on Apple Silicon `/usr/local/bin` is not always on `PATH` — if the verify still fails, link
   into `/opt/homebrew/bin` instead. On Windows `setx` only affects **newly launched** shells, so for
   the rest of the current session call `soffice.exe` by its full path. Only continue once the verify
   prints a version. Corollary: **probe before installing** — if the binary already exists on disk
   but off-`PATH` (check `/opt/libreoffice*/program/soffice`,
   `/Applications/LibreOffice.app/Contents/MacOS/soffice`,
   `C:\Program Files\LibreOffice\program\soffice.exe`), register it instead of reinstalling.
5. **If the user declines or the install fails,** say that the render check cannot run. Software
   already on the user's machine (Keynote, PowerPoint, WPS) is used only if the user chooses it;
   warn that the rendering may differ from this skill's normal checks.

---
