#!/usr/bin/env node
// Refreshes size and sha512 of .dmg entries in the macOS update manifests.
//
// electron-builder writes latest-mac.yml (and arch-specific variants) before
// scripts/mac-notarize.sh signs and staples the disk image; both steps change the file,
// so the recorded size and sha512 would no longer match the published .dmg. The .zip
// entries (used by the in-app updater) are not touched.

import { createHash } from "node:crypto";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, join, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const requireFromDesktop = createRequire(
  resolve(import.meta.dirname, "..", "packages", "desktop", "package.json"),
);

const MANIFEST_PATTERN = /-mac(?:-(?:arm64|x64))?\.ya?ml$/;

async function sha512Base64(filePath) {
  return createHash("sha512")
    .update(await readFile(filePath))
    .digest("base64");
}

/**
 * Updates the .dmg entries of every macOS manifest in `distDir`.
 * @returns {Promise<string[]>} the manifest files that changed
 */
export async function refreshMacosDmgManifestEntries({ distDir }) {
  const { parseDocument } = requireFromDesktop("yaml");
  const changed = [];
  const entries = await readdir(distDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !MANIFEST_PATTERN.test(entry.name)) continue;
    const manifestPath = join(distDir, entry.name);
    const document = parseDocument(await readFile(manifestPath, "utf8"));
    if (document.errors.length > 0) throw document.errors[0];
    let modified = false;
    const files = document.get("files");
    const items = files && typeof files.items !== "undefined" ? files.items : [];
    for (const item of items) {
      const url = item.get("url");
      if (typeof url !== "string" || !url.endsWith(".dmg")) continue;
      const dmgPath = join(distDir, basename(url));
      const dmgStat = await stat(dmgPath).catch(() => null);
      if (!dmgStat?.isFile()) continue;
      const sha512 = await sha512Base64(dmgPath);
      if (item.get("sha512") !== sha512 || item.get("size") !== dmgStat.size) {
        item.set("sha512", sha512);
        item.set("size", dmgStat.size);
        modified = true;
      }
      if (document.get("path") === url && document.get("sha512") !== sha512) {
        document.set("sha512", sha512);
        modified = true;
      }
    }
    if (modified) {
      await writeFile(manifestPath, document.toString(), "utf8");
      changed.push(manifestPath);
    }
  }
  return changed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const index = process.argv.indexOf("--dist");
  const distDir = index > -1 ? process.argv[index + 1] : undefined;
  if (!distDir) {
    console.error("Usage: node scripts/mac-update-manifest-refresh.mjs --dist <dir>");
    process.exit(1);
  }
  try {
    const changed = await refreshMacosDmgManifestEntries({ distDir: resolve(distDir) });
    for (const file of changed) console.log(`[mac-update-manifest] refreshed .dmg entry: ${file}`);
    if (changed.length === 0) console.log("[mac-update-manifest] no .dmg entry needed a change");
  } catch (error) {
    console.error(
      `[mac-update-manifest] ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  }
}
