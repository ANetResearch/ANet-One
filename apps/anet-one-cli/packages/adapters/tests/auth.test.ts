import { fork } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSharedANetOneCredentialStore,
  loadSharedANetOneCredential,
  resolveSharedANetOneCredentialsPath,
} from "../src/auth/index.js";

const TEST_ENV = {
  ANET_ONE_CREDENTIAL_SECRET: "test-secret",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("shared ANet One credentials", () => {
  it("rejects a stale whole-session update without deleting unchanged sibling fields", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-group-cas-"));
    const store = createSharedANetOneCredentialStore({ baseDir: dir, env: TEST_ENV });
    try {
      await store.saveMany({
        "oauth:active_provider": "example",
        anetonejwttoken: "old",
        "oauth:example:user_info": "same-user",
      });
      const expected = await store.loadMany([
        "oauth:active_provider",
        "anetonejwttoken",
        "oauth:example:user_info",
        "oauth:example:refresh_token",
      ]);
      await store.save("anetonejwttoken", "new");
      expect(
        await store.updateMany(
          { "oauth:active_provider": null, anetonejwttoken: null, "oauth:example:user_info": null },
          { expected },
        ),
      ).toBe(false);
      expect(await store.loadMany(Object.keys(expected))).toEqual({
        ...expected,
        anetonejwttoken: "new",
      });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("stores credentials encrypted in the shared credentials file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-"));

    try {
      const store = createSharedANetOneCredentialStore({
        baseDir: dir,
        env: TEST_ENV,
      });

      await store.save("provider:example:api-key", "example-api-key");

      const raw = JSON.parse(await readFile(store.filePath, "utf-8")) as Record<string, string>;
      expect(store.filePath).toBe(join(dir, ".anet-one", "v2", "credentials.json"));
      expect(raw["provider:example:api-key"]?.startsWith("enc:v2:")).toBe(true);
      expect(await store.load("provider:example:api-key")).toBe("example-api-key");
      expect(
        await loadSharedANetOneCredential("provider:example:api-key", {
          baseDir: dir,
          env: TEST_ENV,
        }),
      ).toBe("example-api-key");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("reads legacy plaintext credential values", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-"));
    const credentialsDir = join(dir, ".anet-one", "v2");
    const credentialsPath = join(credentialsDir, "credentials.json");

    try {
      await mkdir(credentialsDir, { recursive: true });
      await writeFile(
        credentialsPath,
        JSON.stringify({
          "provider:example:api-key": "legacy-token",
        }),
      );

      const store = createSharedANetOneCredentialStore({
        baseDir: dir,
        env: TEST_ENV,
      });

      expect(await store.load("provider:example:api-key")).toBe("legacy-token");
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("preserves every key across concurrent read-modify-write mutations", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-concurrent-"));
    const store = createSharedANetOneCredentialStore({
      baseDir: dir,
      env: TEST_ENV,
    });
    const entries = Array.from({ length: 40 }, (_, index) => [`key-${index}`, `value-${index}`]);

    try {
      await Promise.all(entries.map(([key, value]) => store.save(key!, value!)));

      await Promise.all(
        entries.map(async ([key, value]) => {
          await expect(store.load(key!)).resolves.toBe(value);
        }),
      );
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("deletes a credential only when its expected plaintext value is still current", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-compare-delete-"));
    const store = createSharedANetOneCredentialStore({
      baseDir: dir,
      env: TEST_ENV,
    });

    try {
      await store.save("oauth:snapshot", "snapshot-a");

      await expect(store.deleteIfValue("oauth:snapshot", "stale-snapshot")).resolves.toBe(false);
      await expect(store.load("oauth:snapshot")).resolves.toBe("snapshot-a");
      await expect(store.deleteIfValue("oauth:snapshot", "snapshot-a")).resolves.toBe(true);
      await expect(store.load("oauth:snapshot")).resolves.toBeNull();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("publishes a replacement credential and removes legacy keys in one mutation", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-replace-"));
    const store = createSharedANetOneCredentialStore({
      baseDir: dir,
      env: TEST_ENV,
    });

    try {
      await store.save("oauth:legacy-client", "client-a");
      await store.save("oauth:legacy-tokens", "tokens-a");

      await store.saveReplacing("oauth:canonical", "pair-a", [
        "oauth:legacy-client",
        "oauth:legacy-tokens",
      ]);

      await expect(store.load("oauth:canonical")).resolves.toBe("pair-a");
      await expect(store.load("oauth:legacy-client")).resolves.toBeNull();
      await expect(store.load("oauth:legacy-tokens")).resolves.toBeNull();
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("preserves every key across independent Node processes", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-processes-"));
    const credentialsPath = join(dir, "credentials.json");
    const processCount = 4;
    const keysPerProcess = 8;

    try {
      await runConcurrentCredentialWorkers(credentialsPath, processCount, keysPerProcess);
      const store = createSharedANetOneCredentialStore({
        env: TEST_ENV,
        filePath: credentialsPath,
      });
      await Promise.all(
        Array.from({ length: processCount }, (_, processIndex) =>
          Array.from({ length: keysPerProcess }, async (_, keyIndex) => {
            await expect(store.load(`worker-${processIndex}:key-${keyIndex}`)).resolves.toBe(
              `value-${processIndex}-${keyIndex}`,
            );
          }),
        ).flat(),
      );
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  }, 15_000);

  it("backs up corrupt JSON and refuses to overwrite it", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-corrupt-"));
    const credentialsPath = join(dir, "credentials.json");
    const store = createSharedANetOneCredentialStore({
      env: TEST_ENV,
      filePath: credentialsPath,
    });

    try {
      await writeFile(credentialsPath, "{not-json", {
        encoding: "utf-8",
        mode: 0o644,
      });

      await Promise.all(
        Array.from({ length: 8 }, () =>
          expect(store.load("safe-key")).rejects.toThrow("Shared ANet One credentials are corrupt"),
        ),
      );
      await expect(store.save("safe-key", "safe-value")).rejects.toThrow(
        "Shared ANet One credentials are corrupt",
      );
      await expect(readFile(credentialsPath, "utf-8")).resolves.toBe("{not-json");
      const backups = (await readdir(dir)).filter((file) =>
        /^credentials\.json\.corrupt-.*\.bak$/.test(file),
      );
      expect(backups).toHaveLength(1);
      await expect(readFile(join(dir, backups[0]!), "utf-8")).resolves.toBe("{not-json");
      if (process.platform !== "win32") {
        expect((await stat(join(dir, backups[0]!))).mode & 0o777).toBe(0o600);
      }
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("deduplicates corrupt credential backups across independent Node processes", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-corrupt-processes-"));
    const credentialsPath = join(dir, "credentials.json");

    try {
      await writeFile(credentialsPath, "{not-json", "utf-8");
      await runConcurrentCredentialWorkers(credentialsPath, 6, 0, "read-corrupt");

      const backups = (await readdir(dir)).filter((file) =>
        /^credentials\.json\.corrupt-.*\.bak$/.test(file),
      );
      expect(backups).toHaveLength(1);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});

// ZCT-2120452663971209216：同机 Desktop 把共享库固定为系统库来源时，Source Server Core
// 改用自有凭据库，并通过 ANET_ONE_CREDENTIALS_FILE 让其拉起的 Agent 读写同一文件。
describe("shared ANet One credentials path", () => {
  const credentialsFileEnv = "ANET_ONE_CREDENTIALS_FILE";

  it("uses the host-assigned credentials file before the data base dir", () => {
    const assigned = join(tmpdir(), "anet-one-server-root", "credentials", "credentials.json");
    expect(
      resolveSharedANetOneCredentialsPath({
        env: { [credentialsFileEnv]: assigned, ANET_ONE_DATA_BASE_DIR: join(tmpdir(), "other") },
      }),
    ).toBe(assigned);
  });

  it("keeps explicit caller paths ahead of the host-assigned file", () => {
    const assigned = join(tmpdir(), "assigned", "credentials.json");
    const baseDir = join(tmpdir(), "explicit-base");
    const filePath = join(tmpdir(), "explicit", "credentials.json");
    const env = { [credentialsFileEnv]: assigned };
    expect(resolveSharedANetOneCredentialsPath({ baseDir, env })).toBe(
      join(baseDir, ".anet-one", "v2", "credentials.json"),
    );
    expect(resolveSharedANetOneCredentialsPath({ baseDir, env, filePath })).toBe(filePath);
  });

  it("treats an empty host-assigned file as unset", () => {
    const dataBaseDir = join(tmpdir(), "anet-one-data-base");
    expect(
      resolveSharedANetOneCredentialsPath({
        env: { [credentialsFileEnv]: "  ", ANET_ONE_DATA_BASE_DIR: dataBaseDir },
      }),
    ).toBe(join(dataBaseDir, ".anet-one", "v2", "credentials.json"));
  });

  it("rejects a relative host-assigned file instead of resolving it against cwd", () => {
    const env = { [credentialsFileEnv]: join("relative", "credentials.json") };
    expect(() => resolveSharedANetOneCredentialsPath({ env })).toThrow(credentialsFileEnv);
    expect(() => createSharedANetOneCredentialStore({ env })).toThrow(credentialsFileEnv);
  });

  it("reads and writes only the host-assigned file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-auth-assigned-file-"));
    const assigned = join(dir, "server", "credentials", "credentials.json");
    const dataBaseDir = join(dir, "home");
    const env = {
      ...TEST_ENV,
      [credentialsFileEnv]: assigned,
      ANET_ONE_DATA_BASE_DIR: dataBaseDir,
    };
    try {
      await mkdir(join(dir, "server", "credentials"), { recursive: true });
      const store = createSharedANetOneCredentialStore({ env });
      expect(store.filePath).toBe(assigned);
      await store.save("anetonejwttoken", "server-owned-token");

      expect(await createSharedANetOneCredentialStore({ env }).load("anetonejwttoken")).toBe(
        "server-owned-token",
      );
      expect(JSON.parse(await readFile(assigned, "utf-8"))).toHaveProperty("anetonejwttoken");
      await expect(
        stat(join(dataBaseDir, ".anet-one", "v2", "credentials.json")),
      ).rejects.toMatchObject({ code: "ENOENT" });
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});

async function runConcurrentCredentialWorkers(
  filePath: string,
  processCount: number,
  keysPerProcess: number,
  operation: "save" | "read-corrupt" = "save",
): Promise<void> {
  const workerUrl = new URL("./fixtures/shared-credentials-concurrent-process.ts", import.meta.url);
  const children = Array.from({ length: processCount }, (_, processIndex) =>
    fork(workerUrl, {
      env: { ...process.env, NODE_NO_WARNINGS: "1" },
      execArgv: ["--import", "tsx"],
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    }),
  );

  try {
    await Promise.all(
      children.map(
        (child) =>
          new Promise<void>((resolve, reject) => {
            child.once("error", reject);
            child.once("exit", (code) =>
              reject(new Error(`credential child exited early: ${code}`)),
            );
            child.on("message", (message: { type?: unknown }) => {
              if (message.type === "ready") resolve();
            });
          }),
      ),
    );

    const results = children.map(
      (child) =>
        new Promise<void>((resolve, reject) => {
          child.once("error", reject);
          child.once("exit", (code) => {
            if (code !== 0) reject(new Error(`credential child exited with code ${code}`));
          });
          child.on("message", (message: { error?: unknown; type?: unknown }) => {
            if (message.type === "done") resolve();
            if (message.type === "error") reject(new Error(String(message.error)));
          });
        }),
    );

    children.forEach((child, processIndex) => {
      child.send({
        filePath,
        keysPerProcess,
        operation,
        processIndex,
        type: "start",
      });
    });
    await Promise.all(results);
  } finally {
    for (const child of children) {
      if (child.connected) child.disconnect();
      child.kill();
    }
  }
}
