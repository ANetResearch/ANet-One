import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_NODE_DIST_BASE,
  readNodeArchiveSha256,
  resolveNodeDistBase,
  verifyNodeArchive,
} from "../src/packaging/nodeDistMirror.js";

const ARCHIVE = "node-v22.16.0-linux-x64.tar.xz";

describe("Node dist source", () => {
  it("defaults to the official Node release site", () => {
    expect(DEFAULT_NODE_DIST_BASE).toBe("https://nodejs.org/dist");
    expect(resolveNodeDistBase({})).toBe("https://nodejs.org/dist");
  });

  it("uses a mirror only when ANET_ONE_NODE_DIST_MIRROR is set", () => {
    expect(
      resolveNodeDistBase({ ANET_ONE_NODE_DIST_MIRROR: " https://mirror.example/node/ " }),
    ).toBe("https://mirror.example/node");
    expect(resolveNodeDistBase({ ANET_ONE_NODE_DIST_MIRROR: "  " })).toBe(DEFAULT_NODE_DIST_BASE);
  });

  it("reads the archive digest from SHASUMS256.txt", () => {
    const digest = "a".repeat(64);
    const shasums = [
      `${"b".repeat(64)}  node-v22.16.0-linux-arm64.tar.xz`,
      `${digest}  ${ARCHIVE}`,
    ].join("\n");
    expect(readNodeArchiveSha256(shasums, ARCHIVE)).toBe(digest);
    expect(() => readNodeArchiveSha256(shasums, "node-v22.16.0-win-x64.zip")).toThrow(
      /no entry for node-v22.16.0-win-x64.zip/u,
    );
  });

  it("accepts a matching archive and rejects a tampered one", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-node-dist-"));
    try {
      const archivePath = join(dir, ARCHIVE);
      await writeFile(archivePath, "node archive");
      const digest = createHash("sha256").update("node archive").digest("hex");
      await expect(
        verifyNodeArchive(archivePath, ARCHIVE, `${digest}  ${ARCHIVE}\n`),
      ).resolves.toBe(undefined);
      await writeFile(archivePath, "tampered archive");
      await expect(
        verifyNodeArchive(archivePath, ARCHIVE, `${digest}  ${ARCHIVE}\n`),
      ).rejects.toThrow(/SHA-256 mismatch/u);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});
