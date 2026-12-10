import { execFile } from "node:child_process";
import { readdir, readlink } from "node:fs/promises";
import { request } from "node:http";

/**
 * 安装器与外部世界之间的端口：运行外部命令、读进程表、调用 ANet Local 的本机接口。
 * 工程测试注入替身，因此安装逻辑可以在临时 home 目录中完整运行，而不触碰本机的真实组件。
 */

export interface ANetComponentsCommandResult {
  /** 退出码；被信号终止或无法启动时为 null。 */
  readonly code: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly timedOut: boolean;
  /** 无法启动时的系统错误码（ENOENT、EACCES 等）。 */
  readonly error: string | null;
}

export interface ANetComponentsLocalApiReply {
  readonly status: number;
  readonly body: unknown;
}

export interface ANetComponentsSystem {
  /** 运行一个外部命令（不经 shell）；超时后结束本次启动的子进程。 */
  run(
    file: string,
    args: readonly string[],
    options: { readonly timeoutMs: number; readonly env: NodeJS.ProcessEnv },
  ): Promise<ANetComponentsCommandResult>;
  /** 正在运行的可执行文件的绝对路径；无法无副作用地读取时为 null。 */
  listExecutables(): Promise<ReadonlySet<string> | null>;
  /** 经 Unix 套接字向 ANet Local 的本机接口发一个 HTTP/JSON 请求。 */
  requestLocalApi(
    socketPath: string,
    method: "GET" | "POST",
    path: string,
    body: unknown,
    timeoutMs: number,
  ): Promise<ANetComponentsLocalApiReply>;
  sleep(ms: number): Promise<void>;
  now(): number;
}

/** 命令输出上限：版本与安装命令的输出都很短，超出部分截断。 */
const MAX_OUTPUT_BYTES = 256 * 1024;
const MAX_API_RESPONSE_BYTES = 1024 * 1024;

function runCommand(
  file: string,
  args: readonly string[],
  options: { readonly timeoutMs: number; readonly env: NodeJS.ProcessEnv },
): Promise<ANetComponentsCommandResult> {
  return new Promise((resolvePromise) => {
    execFile(
      file,
      [...args],
      {
        env: options.env,
        timeout: options.timeoutMs,
        maxBuffer: MAX_OUTPUT_BYTES,
        windowsHide: true,
        encoding: "utf8",
      },
      (error, stdout, stderr) => {
        if (!error) {
          resolvePromise({ code: 0, stdout, stderr, timedOut: false, error: null });
          return;
        }
        const failure = error as NodeJS.ErrnoException & {
          code?: number | string;
          killed?: boolean;
          signal?: NodeJS.Signals | null;
        };
        const spawnError = typeof failure.code === "string" ? failure.code : null;
        resolvePromise({
          code: typeof failure.code === "number" ? failure.code : null,
          stdout: stdout ?? "",
          stderr: stderr ?? "",
          timedOut: failure.killed === true && failure.signal != null && spawnError === null,
          error: spawnError,
        });
      },
    );
  });
}

/** macOS：`ps -Ax -o comm=` 给出每个进程的可执行文件路径。只读，不向任何进程发信号。 */
async function listDarwinExecutables(): Promise<ReadonlySet<string> | null> {
  const result = await runCommand("/bin/ps", ["-Ax", "-o", "comm="], {
    timeoutMs: 5_000,
    env: { PATH: "/usr/bin:/bin", LANG: "C" },
  });
  if (result.code !== 0) return null;
  return new Set(
    result.stdout
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("/")),
  );
}

/** Linux：读 /proc/<pid>/exe；其他用户的进程读不到，跳过。 */
async function listLinuxExecutables(): Promise<ReadonlySet<string> | null> {
  let entries: string[];
  try {
    entries = await readdir("/proc");
  } catch {
    return null;
  }
  const paths = new Set<string>();
  await Promise.all(
    entries
      .filter((name) => /^\d+$/.test(name))
      .map(async (pid) => {
        try {
          const target = await readlink(`/proc/${pid}/exe`);
          paths.add(target.replace(/ \(deleted\)$/, ""));
        } catch {
          // 进程已退出或不属于本用户。
        }
      }),
  );
  return paths;
}

function requestLocalApi(
  socketPath: string,
  method: "GET" | "POST",
  path: string,
  body: unknown,
  timeoutMs: number,
): Promise<ANetComponentsLocalApiReply> {
  return new Promise((resolvePromise, reject) => {
    const payload = method === "POST" ? Buffer.from(JSON.stringify(body ?? {})) : null;
    const req = request(
      {
        socketPath,
        method,
        path,
        headers: payload
          ? { "Content-Type": "application/json", "Content-Length": payload.length }
          : undefined,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_API_RESPONSE_BYTES) {
            req.destroy(new Error("response too large"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let parsed: unknown = null;
          try {
            parsed = text ? JSON.parse(text) : null;
          } catch {
            parsed = null;
          }
          resolvePromise({ status: res.statusCode ?? 0, body: parsed });
        });
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

export function createDefaultANetComponentsSystem(
  platform: NodeJS.Platform = process.platform,
): ANetComponentsSystem {
  return {
    run: runCommand,
    listExecutables: () =>
      platform === "darwin"
        ? listDarwinExecutables()
        : platform === "linux"
          ? listLinuxExecutables()
          : Promise.resolve(null),
    requestLocalApi,
    sleep: (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms)),
    now: () => Date.now(),
  };
}
