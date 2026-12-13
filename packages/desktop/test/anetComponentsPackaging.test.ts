import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  binaryMatchesTarget,
  readComponentsManifest,
  refreshManifest,
  stageComponents,
  treeDigest,
  verifyComponents,
} from "../../../scripts/components-bundle.mjs";
import {
  collectComponentsPresignItems,
  collectPresignPlan,
  resolvePresignRoots,
} from "../../../scripts/mac-signing-plan.mjs";
import { treeDigest as hostTreeDigest } from "../../services/src/anet-components/manifest.js";

/* 随包 ANet 组件的打包（specs/anet-components.md「Packaging」）：组装、manifest、校验、
   macOS 预签名计划（可执行文件逐个签名，应用程序包由内而外）。不下载任何东西。 */

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DESKTOP_ROOT = resolve(REPO_ROOT, "packages/desktop");
const isWindows = process.platform === "win32";
const roots: string[] = [];

afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
});

async function makeRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "anet-components-pack-"));
  roots.push(root);
  return root;
}

function machO(cpu: number): Buffer {
  const header = Buffer.alloc(64);
  header.writeUInt32LE(0xfeedfacf, 0);
  header.writeUInt32LE(cpu, 4);
  header.writeUInt32LE(2, 12);
  return header;
}

function pe(machine: number): Buffer {
  const header = Buffer.alloc(256);
  header.write("MZ", 0, "latin1");
  header.writeUInt32LE(128, 60);
  header.write("PE\0\0", 128, "latin1");
  header.writeUInt16LE(machine, 132);
  return header;
}

function elf(machine: number): Buffer {
  const header = Buffer.alloc(64);
  header.writeUInt32BE(0x7f454c46, 0);
  header[4] = 2;
  header[5] = 1;
  header.writeUInt16LE(machine, 18);
  return header;
}

async function writeApp(path: string, version: string, mainBinary: Buffer | string): Promise<void> {
  await mkdir(join(path, "Contents", "MacOS"), { recursive: true });
  await mkdir(join(path, "Contents", "Resources", "bin"), { recursive: true });
  await mkdir(join(path, "Contents", "Frameworks", "Kit.framework", "Versions", "A"), {
    recursive: true,
  });
  await writeFile(
    join(path, "Contents", "Info.plist"),
    `<?xml version="1.0"?>\n<plist version="1.0"><dict>\n<key>CFBundleExecutable</key><string>ANetLocal</string>\n<key>CFBundleShortVersionString</key><string>${version}</string>\n</dict></plist>\n`,
  );
  await writeFile(join(path, "Contents", "MacOS", "ANetLocal"), mainBinary, { mode: 0o755 });
  await writeFile(
    join(path, "Contents", "Resources", "bin", "anet-local-tool"),
    machO(0x0100000c),
    {
      mode: 0o755,
    },
  );
  await writeFile(
    join(path, "Contents", "Frameworks", "Kit.framework", "Versions", "A", "Kit"),
    machO(0x0100000c),
  );
  await writeFile(join(path, "Contents", "Resources", "AppIcon.icns"), "icon");
}

describe("ANet components staging", () => {
  it("writes an empty manifest when ANET_ONE_COMPONENTS_DIR is not set", async () => {
    const out = join(await makeRoot(), "anet-components");
    const manifest = await stageComponents({
      inputDir: null,
      outDir: out,
      os: "darwin",
      arch: "arm64",
    });
    expect(manifest).toEqual({ schema: 1, platform: "darwin", arch: "arm64", components: [] });
    expect(await readdir(out)).toEqual(["manifest.json"]);
    expect(await verifyComponents(out)).toMatchObject({ problems: [] });
  });

  it.skipIf(isWindows)(
    "stages binaries and the application with versions and digests",
    async () => {
      const root = await makeRoot();
      const input = join(root, "input");
      const source = join(input, "darwin-arm64");
      await mkdir(source, { recursive: true });
      await writeFile(join(source, "anet"), machO(0x0100000c), { mode: 0o755 });
      await writeFile(join(source, "anet-inbox"), machO(0x0100000c), { mode: 0o755 });
      await writeApp(join(source, "ANet Local.app"), "0.5.0", machO(0x0100000c));
      await writeFile(
        join(input, "versions.json"),
        JSON.stringify({ anet: "0.3.9", "anet-inbox": "0.1.0" }),
      );
      const out = join(root, "out");
      const manifest = await stageComponents({
        inputDir: input,
        outDir: out,
        os: "darwin",
        arch: "arm64",
        runVersion: async () => null,
      });
      expect(
        manifest.components.map(
          (item: { id: string; version: string; kind: string; path: string }) => [
            item.id,
            item.kind,
            item.version,
            item.path,
          ],
        ),
      ).toEqual([
        ["anet", "binary", "0.3.9", "anet"],
        ["anet-local", "app", "0.5.0", "ANet Local.app"],
        ["anet-inbox", "binary", "0.1.0", "anet-inbox"],
      ]);
      expect((await readdir(out)).sort()).toEqual([
        "ANet Local.app",
        "anet",
        "anet-inbox",
        "manifest.json",
      ]);
      // 构建脚本与 Host 的目录摘要是同一个算法。
      const app = manifest.components[1] as { sha256: string };
      expect(app.sha256).toBe(await hostTreeDigest(join(out, "ANet Local.app")));
      expect(app.sha256).toBe(await treeDigest(join(source, "ANet Local.app")));
      expect(await verifyComponents(out, { os: "darwin", arch: "arm64" })).toMatchObject({
        problems: [],
      });
      expect((await verifyComponents(out, { os: "linux", arch: "x64" })).problems).toHaveLength(3);

      // 签名改变字节：校验失败，直到 refresh 重新记录摘要。
      await writeFile(
        join(out, "anet"),
        Buffer.concat([machO(0x0100000c), Buffer.from("signature")]),
      );
      expect((await verifyComponents(out)).problems).toEqual([
        "anet: SHA-256 differs from the manifest",
      ]);
      await refreshManifest(out);
      expect(await verifyComponents(out)).toMatchObject({ problems: [] });
      const refreshed = await readComponentsManifest(out);
      expect(refreshed.components[0].version).toBe("0.3.9");
    },
  );

  it.skipIf(isWindows)("refuses inputs for another platform and unknown versions", async () => {
    const root = await makeRoot();
    const source = join(root, "input", "linux-x64");
    await mkdir(source, { recursive: true });
    await writeFile(join(source, "anet"), elf(183), { mode: 0o755 });
    await expect(
      stageComponents({
        inputDir: join(root, "input"),
        outDir: join(root, "out"),
        os: "linux",
        arch: "x64",
      }),
    ).rejects.toThrow(/not a linux-x64 executable/);
    await writeFile(join(source, "anet"), elf(62), { mode: 0o755 });
    await expect(
      stageComponents({
        inputDir: join(root, "input"),
        outDir: join(root, "out"),
        os: "linux",
        arch: "x64",
        runVersion: async () => null,
      }),
    ).rejects.toThrow(/version unknown/);
    await writeFile(join(root, "input", "versions.json"), JSON.stringify({ anet: "0.3.8" }));
    if (process.platform === "linux" && process.arch === "x64") {
      await expect(
        stageComponents({
          inputDir: join(root, "input"),
          outDir: join(root, "out"),
          os: "linux",
          arch: "x64",
          runVersion: async () => "0.3.9",
        }),
      ).rejects.toThrow(/reports 0\.3\.9, versions\.json lists 0\.3\.8/);
    }
    await expect(
      stageComponents({
        inputDir: join(root, "input"),
        outDir: join(root, "out"),
        os: "darwin",
        arch: "arm64",
      }),
    ).rejects.toThrow(/no directory darwin-arm64/);
  });

  it("recognises executables for the target", async () => {
    const root = await makeRoot();
    const write = async (name: string, content: Buffer) => {
      await writeFile(join(root, name), content);
      return join(root, name);
    };
    expect(await binaryMatchesTarget(await write("a", machO(0x0100000c)), "darwin", "arm64")).toBe(
      true,
    );
    expect(await binaryMatchesTarget(await write("b", machO(0x01000007)), "darwin", "arm64")).toBe(
      false,
    );
    const fat = Buffer.alloc(64);
    fat.writeUInt32BE(0xcafebabe, 0);
    fat.writeUInt32BE(2, 4);
    fat.writeUInt32BE(0x01000007, 8);
    fat.writeUInt32BE(0x0100000c, 28);
    expect(await binaryMatchesTarget(await write("c", fat), "darwin", "arm64")).toBe(true);
    expect(await binaryMatchesTarget(await write("d", elf(62)), "linux", "x64")).toBe(true);
    expect(await binaryMatchesTarget(await write("e", elf(62)), "linux", "arm64")).toBe(false);
    expect(
      await binaryMatchesTarget(
        await write("f", Buffer.from("#!/bin/sh\necho anet 0.3.9\n")),
        "linux",
        "x64",
      ),
    ).toBe(false);
    expect(await binaryMatchesTarget(await write("g", pe(0x8664)), "win32", "x64")).toBe(true);
    expect(await binaryMatchesTarget(await write("h", pe(0xaa64)), "win32", "x64")).toBe(false);
    expect(await binaryMatchesTarget(await write("i", elf(62)), "win32", "x64")).toBe(false);
  });

  it("stages anet.exe alone for Windows, without an executable bit", async () => {
    const root = await makeRoot();
    const input = join(root, "input");
    const source = join(input, "win32-x64");
    await mkdir(source, { recursive: true });
    await writeFile(join(source, "anet.exe"), pe(0x8664), { mode: 0o644 });
    // ANet Inbox does not run on Windows: an input copy is not carried.
    await writeFile(join(source, "anet-inbox.exe"), pe(0x8664));
    await writeFile(join(input, "versions.json"), JSON.stringify({ anet: "0.4.0" }));
    const out = join(root, "out");
    const manifest = await stageComponents({
      inputDir: input,
      outDir: out,
      os: "win32",
      arch: "x64",
      runVersion: async () => null,
    });
    expect(manifest).toMatchObject({ platform: "win32", arch: "x64" });
    expect(
      manifest.components.map((item: { id: string; path: string; version: string }) => [
        item.id,
        item.path,
        item.version,
      ]),
    ).toEqual([["anet", "anet.exe", "0.4.0"]]);
    expect((await readdir(out)).sort()).toEqual(["anet.exe", "manifest.json"]);
    expect(await verifyComponents(out, { os: "win32", arch: "x64" })).toMatchObject({
      problems: [],
    });
    await writeFile(join(source, "anet.exe"), elf(62));
    await expect(
      stageComponents({ inputDir: input, outDir: out, os: "win32", arch: "x64" }),
    ).rejects.toThrow(/not a win32-x64 executable/);
  });
});

describe.skipIf(isWindows)("ANet components pre-sign plan", () => {
  it("treats the anet-components resource directory as its own root", () => {
    const roots = resolvePresignRoots({
      desktopRoot: "/repo/packages/desktop",
      config: {
        productName: "ANet One",
        mac: {
          signIgnore: [
            "[/\\\\]Contents[/\\\\]Resources[/\\\\]tools([/\\\\]|$)",
            "[/\\\\]Contents[/\\\\]Resources[/\\\\]anet-components([/\\\\]|$)",
          ],
        },
        extraResources: [
          { from: "bundled-tools/darwin-arm64/ripgrep", to: "tools/ripgrep" },
          { from: "bundled-components/darwin-arm64/anet-components", to: "anet-components" },
        ],
      },
    });
    expect(roots).toEqual([
      {
        source: "/repo/packages/desktop/bundled-tools/darwin-arm64/ripgrep",
        destination: "tools/ripgrep",
        kind: "scan",
      },
      {
        source: "/repo/packages/desktop/bundled-components/darwin-arm64/anet-components",
        destination: "anet-components",
        kind: "components",
      },
    ]);
  });

  it("signs binaries, then the application inside-out, then refreshes the manifest", async () => {
    const root = await makeRoot();
    const input = join(root, "input");
    const source = join(input, "darwin-arm64");
    await mkdir(source, { recursive: true });
    await writeFile(join(source, "anet"), machO(0x0100000c), { mode: 0o755 });
    await writeFile(join(source, "anet-inbox"), machO(0x0100000c), { mode: 0o755 });
    await writeApp(join(source, "ANet Local.app"), "0.5.0", machO(0x0100000c));
    await writeFile(
      join(input, "versions.json"),
      JSON.stringify({ anet: "0.3.9", "anet-inbox": "0.1.0" }),
    );
    const dir = join(root, "anet-components");
    await stageComponents({
      inputDir: input,
      outDir: dir,
      os: "darwin",
      arch: "arm64",
      runVersion: async () => null,
    });
    const app = join(dir, "ANet Local.app");
    const plan = await collectPresignPlan([
      { source: join(root, "tools"), destination: "tools/ripgrep", kind: "scan" },
      { source: dir, destination: "anet-components", kind: "components" },
    ]);
    expect(plan).toEqual([
      { kind: "missing-root", path: join(root, "tools") },
      { kind: "component-binary", path: join(dir, "anet") },
      { kind: "component-binary", path: join(dir, "anet-inbox") },
      {
        kind: "component-app-code",
        path: join(app, "Contents/Frameworks/Kit.framework/Versions/A/Kit"),
      },
      { kind: "component-app-code", path: join(app, "Contents/Resources/bin/anet-local-tool") },
      { kind: "component-app-code", path: join(app, "Contents/Frameworks/Kit.framework") },
      { kind: "component-app-code", path: join(app, "Contents/MacOS/ANetLocal") },
      { kind: "component-app", path: app },
      { kind: "components-manifest", path: dir },
    ]);
    // 没有 manifest 的目录（未组装）与缺失的源同样报告。
    expect(await collectComponentsPresignItems(join(root, "missing"))).toEqual([
      { kind: "missing-root", path: join(root, "missing") },
    ]);
    // 空 manifest：没有要签名的内容，也不需要 refresh。
    const empty = join(root, "empty");
    await stageComponents({ inputDir: null, outDir: empty, os: "darwin", arch: "arm64" });
    expect(await collectComponentsPresignItems(empty)).toEqual([]);
  });

  it("derives the components root from the real electron-builder configuration", () => {
    const output = execFileSync(
      process.execPath,
      [resolve(REPO_ROOT, "scripts/mac-signing-plan.mjs"), "--arch", "arm64", "--roots", "--json"],
      { cwd: REPO_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    const roots = JSON.parse(output) as Array<{ source: string; kind: string }>;
    expect(roots).toContainEqual({
      source: resolve(DESKTOP_ROOT, "bundled-components/darwin-arm64/anet-components"),
      destination: "anet-components",
      kind: "components",
    });
  });

  it("documents the step in mac-presign.sh for every plan kind", async () => {
    const script = await readFile(resolve(REPO_ROOT, "scripts/mac-presign.sh"), "utf8");
    for (const kind of [
      "component-binary",
      "component-app-code",
      "component-app",
      "components-manifest",
    ]) {
      expect(script).toContain(`    ${kind})`);
    }
    expect(script).toContain('components-bundle.mjs" refresh --dir');
  });
});
