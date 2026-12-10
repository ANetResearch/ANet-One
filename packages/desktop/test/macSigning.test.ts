import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  classifyMachOHeader,
  collectPresignPlan,
  resolvePresignRoots,
} from "../../../scripts/mac-signing-plan.mjs";
import { refreshMacosDmgManifestEntries } from "../../../scripts/mac-update-manifest-refresh.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DESKTOP_ROOT = resolve(REPO_ROOT, "packages/desktop");
const isWindows = process.platform === "win32";
const tempDirs: string[] = [];

function makeTempDir(prefix: string) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

// Little-endian thin 64-bit Mach-O header with the given file type.
function thinHeader(fileType: number) {
  const buffer = Buffer.alloc(32);
  buffer.writeUInt32LE(0xfeedfacf, 0);
  buffer.writeUInt32LE(0x0100000c, 4);
  buffer.writeUInt32LE(0, 8);
  buffer.writeUInt32LE(fileType, 12);
  return buffer;
}

// Universal binary with one slice at offset 4096.
function fatBinary(fileType: number) {
  const buffer = Buffer.alloc(4096 + 32);
  buffer.writeUInt32BE(0xcafebabe, 0);
  buffer.writeUInt32BE(1, 4);
  buffer.writeUInt32BE(0x0100000c, 8);
  buffer.writeUInt32BE(0, 12);
  buffer.writeUInt32BE(4096, 16);
  buffer.writeUInt32BE(32, 20);
  buffer.writeUInt32BE(12, 24);
  thinHeader(fileType).copy(buffer, 4096);
  return buffer;
}

function writeFile(path: string, content: Buffer | string, mode = 0o644) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, { mode });
}

const realSignIgnore = [
  "[/\\\\]Contents[/\\\\]Resources[/\\\\]cua-helper([/\\\\]|$)",
  "[/\\\\]Contents[/\\\\]Resources[/\\\\]anet-one-agent([/\\\\]|$)",
  "[/\\\\]Contents[/\\\\]Resources[/\\\\]tools([/\\\\]|$)",
];

describe("Mach-O classification", () => {
  it("recognises executables, libraries, bundles and objects", () => {
    expect(classifyMachOHeader(thinHeader(2))).toBe("executable");
    expect(classifyMachOHeader(thinHeader(6))).toBe("library");
    expect(classifyMachOHeader(thinHeader(8))).toBe("library");
    expect(classifyMachOHeader(thinHeader(1))).toBe("object");
  });

  it("reads the first slice of a universal binary", () => {
    const fat = fatBinary(8);
    expect(classifyMachOHeader(fat, (offset) => fat.subarray(offset, offset + 32))).toBe("library");
  });

  it("does not treat Java class files or text as Mach-O", () => {
    const javaClass = Buffer.alloc(16);
    javaClass.writeUInt32BE(0xcafebabe, 0);
    javaClass.writeUInt32BE(0x00000034, 4);
    expect(classifyMachOHeader(javaClass)).toBeNull();
    expect(classifyMachOHeader(Buffer.from("#!/usr/bin/env node\nconsole.log(1)\n"))).toBeNull();
  });
});

describe("pre-sign roots", () => {
  it("selects the extraResources entries excluded by mac.signIgnore", () => {
    const roots = resolvePresignRoots({
      desktopRoot: "/repo/packages/desktop",
      config: {
        productName: "ANet One",
        mac: { signIgnore: realSignIgnore },
        extraResources: [
          { from: "/repo/THIRD-PARTY-NOTICES.md", to: "THIRD-PARTY-NOTICES.md" },
          { from: "bundled-cua-helper/arm64/Helper.app", to: "cua-helper/Helper.app" },
          {
            from: "resources/macos-window-bounds/anet-one-window-bounds",
            to: "macos-window-bounds/x",
          },
          { from: "bundled-agents/darwin-arm64/anet-one-agent", to: "anet-one-agent" },
          { from: "bundled-tools/darwin-arm64/ripgrep", to: "tools/ripgrep" },
          { from: "bundled-tools/darwin-arm64/bfs", to: "tools/bfs" },
        ],
      },
    });
    expect(roots).toEqual([
      {
        source: "/repo/packages/desktop/bundled-cua-helper/arm64/Helper.app",
        destination: "cua-helper/Helper.app",
        kind: "bundle-verify",
      },
      {
        source: "/repo/packages/desktop/bundled-agents/darwin-arm64/anet-one-agent",
        destination: "anet-one-agent",
        kind: "scan",
      },
      {
        source: "/repo/packages/desktop/bundled-tools/darwin-arm64/ripgrep",
        destination: "tools/ripgrep",
        kind: "scan",
      },
      {
        source: "/repo/packages/desktop/bundled-tools/darwin-arm64/bfs",
        destination: "tools/bfs",
        kind: "scan",
      },
    ]);
  });

  it("derives the roots from the real electron-builder configuration", () => {
    const output = execFileSync(
      process.execPath,
      [resolve(REPO_ROOT, "scripts/mac-signing-plan.mjs"), "--arch", "arm64", "--roots", "--json"],
      { cwd: REPO_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    const sources = (JSON.parse(output) as Array<{ source: string }>).map((root) => root.source);
    expect(sources).toContain(resolve(DESKTOP_ROOT, "bundled-agents/darwin-arm64/anet-one-agent"));
    expect(sources).toContain(resolve(DESKTOP_ROOT, "bundled-tools/darwin-arm64/ripgrep"));
    expect(sources.some((source) => source.includes("macos-window-bounds"))).toBe(false);
  });

  it("orders libraries before executables and reports missing roots", async () => {
    const root = makeTempDir("anet-one-presign-");
    writeFile(join(root, "anet-one-agent/anet-one.cjs"), "module.exports = 1;\n");
    writeFile(join(root, "anet-one-agent/node_modules/a/build/Release/a.node"), thinHeader(8));
    writeFile(join(root, "anet-one-agent/node_modules/b/lib/deep/nested/libb.dylib"), fatBinary(6));
    writeFile(join(root, "anet-one-agent/node_modules/c/prebuilt.o"), thinHeader(1));
    writeFile(join(root, "tools/ripgrep/rg"), thinHeader(2), 0o755);
    if (!isWindows)
      symlinkSync(join(root, "tools/ripgrep/rg"), join(root, "tools/ripgrep/rg-link"));

    const plan = await collectPresignPlan([
      { source: join(root, "missing"), destination: "tools/missing", kind: "scan" },
      { source: join(root, "anet-one-agent"), destination: "anet-one-agent", kind: "scan" },
      { source: join(root, "tools/ripgrep"), destination: "tools/ripgrep", kind: "scan" },
    ]);
    expect(plan).toEqual([
      { kind: "missing-root", path: join(root, "missing") },
      {
        kind: "library",
        path: join(root, "anet-one-agent/node_modules/b/lib/deep/nested/libb.dylib"),
      },
      { kind: "library", path: join(root, "anet-one-agent/node_modules/a/build/Release/a.node") },
      { kind: "executable", path: join(root, "tools/ripgrep/rg") },
      { kind: "object", path: join(root, "anet-one-agent/node_modules/c/prebuilt.o") },
    ]);
  });
});

describe("update manifest refresh", () => {
  it("rewrites size and sha512 of the .dmg entry only", async () => {
    const dist = makeTempDir("anet-one-mac-manifest-");
    writeFile(join(dist, "ANet-One-1.0.0-mac-arm64.dmg"), "stapled disk image");
    writeFile(
      join(dist, "latest-mac.yml"),
      [
        "version: 1.0.0",
        "files:",
        "  - url: ANet-One-1.0.0-mac-arm64.zip",
        "    sha512: zip-hash",
        "    size: 10",
        "  - url: ANet-One-1.0.0-mac-arm64.dmg",
        "    sha512: stale",
        "    size: 1",
        "path: ANet-One-1.0.0-mac-arm64.zip",
        "sha512: zip-hash",
        "",
      ].join("\n"),
    );
    const changed = await refreshMacosDmgManifestEntries({ distDir: dist });
    expect(changed).toEqual([join(dist, "latest-mac.yml")]);
    const manifest = readFileSync(join(dist, "latest-mac.yml"), "utf8");
    const expected = createHash("sha512").update("stapled disk image").digest("base64");
    expect(manifest).toContain(`sha512: ${expected}`);
    expect(manifest).toContain(`size: ${"stapled disk image".length}`);
    expect(manifest).toContain("path: ANet-One-1.0.0-mac-arm64.zip\nsha512: zip-hash");
    expect(await refreshMacosDmgManifestEntries({ distDir: dist })).toEqual([]);
  });
});

describe.skipIf(isWindows)("signing scripts", () => {
  it("redacts passwords and the identity when printing commands", () => {
    const output = execFileSync(
      "bash",
      [
        "-c",
        [
          `. "${resolve(REPO_ROOT, "scripts/mac-signing-lib.sh")}"`,
          "MAC_SIGNING_KEYCHAIN_PASSWORD='kc pass'",
          "MAC_SIGNING_P12_PASSWORD='p12pass'",
          "MAC_SIGNING_IDENTITY='0123456789ABCDEF0123456789ABCDEF01234567'",
          "mac_format_command security unlock-keychain -p 'kc pass' /k; echo",
          "mac_format_command security import a.p12 -P p12pass; echo",
          "mac_format_command env APPLE_SIGNING_IDENTITY=0123456789ABCDEF0123456789ABCDEF01234567 pnpm; echo",
        ].join("\n"),
      ],
      { encoding: "utf8" },
    );
    expect(output).not.toContain("kc pass");
    expect(output).not.toContain("p12pass");
    expect(output).not.toContain("0123456789ABCDEF");
    expect(output.trim().split("\n")).toEqual([
      "security unlock-keychain -p <redacted> /k",
      "security import a.p12 -P <redacted>",
      "env APPLE_SIGNING_IDENTITY=<signing-identity> pnpm",
    ]);
  });

  it("prints the keychain setup without reading any secret in dry-run mode", () => {
    const home = makeTempDir("anet-one-signing-home-");
    const output = execFileSync(
      "bash",
      [resolve(REPO_ROOT, "scripts/mac-signing-keychain.sh"), "setup", "--dry-run"],
      { encoding: "utf8", env: { ...process.env, HOME: home } },
    );
    expect(output).toContain("security create-keychain -p <redacted>");
    expect(output).toContain("security set-key-partition-list -S apple-tool:,apple:,codesign: -s");
    expect(output).toContain(`${home}/Library/Keychains/anet-one-build.keychain-db`);
  });

  it("plans an ad-hoc build that needs no Apple credentials", () => {
    const output = execFileSync(
      "bash",
      [resolve(REPO_ROOT, "scripts/mac-build.sh"), "--ad-hoc", "--arch", "arm64", "--dry-run"],
      { encoding: "utf8", env: { ...process.env, APPLE_SIGNING_IDENTITY: "", CSC_NAME: "" } },
    );
    expect(output).toContain("[dry-run] pnpm --filter @anet-one/desktop run build");
    expect(output).toContain("APPLE_SIGNING_IDENTITY=- ");
    expect(output).toContain(
      "pnpm bundle:desktop --os mac --arch arm64 --skip-prepare --skip-build",
    );
    expect(output).not.toContain("unlock-keychain");
    expect(output).not.toContain("notarytool");
  });

  it("rejects notarisation of an ad-hoc build", () => {
    expect(() =>
      execFileSync(
        "bash",
        [resolve(REPO_ROOT, "scripts/mac-build.sh"), "--ad-hoc", "--notarize", "--dry-run"],
        {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        },
      ),
    ).toThrow(/cannot be notarised/);
  });
});
