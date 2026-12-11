import { execFile } from "node:child_process";
import { readdir, readlink } from "node:fs/promises";

/**
 * 安装器与外部世界之间的端口：运行外部命令（含 launchctl）、读进程表、调用本机核心的本机接口。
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

export interface ANetComponentsSystem {
  /** 运行一个外部命令（不经 shell）；超时后结束本次启动的子进程。 */
  run(
    file: string,
    args: readonly string[],
    options: { readonly timeoutMs: number; readonly env: NodeJS.ProcessEnv },
  ): Promise<ANetComponentsCommandResult>;
  /** 正在运行的可执行文件的绝对路径；无法无副作用地读取时为 null。 */
  listExecutables(): Promise<ReadonlySet<string> | null>;
  sleep(ms: number): Promise<void>;
  now(): number;
  /** 本人的用户 ID：launchctl 的 GUI 域为 gui/<uid>。 */
  userId(): number;
}

/** 命令输出上限：版本与安装命令的输出都很短，超出部分截断。 */
const MAX_OUTPUT_BYTES = 256 * 1024;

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
    sleep: (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms)),
    now: () => Date.now(),
    userId: () => (typeof process.getuid === "function" ? process.getuid() : -1),
  };
}
