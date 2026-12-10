/**
 * 组件版本：语义化版本 `主.次.修订[-预发布][+构建]`。比较规则与 semver 2.0 一致：
 * 预发布版本低于对应的正式版本，构建元数据不参与比较。无法解析的版本返回 null，调用方按「未知」处理。
 */

interface ParsedVersion {
  readonly core: readonly [number, number, number];
  readonly prerelease: readonly string[];
}

const VERSION_PATTERN =
  /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

/** 在命令输出中找第一个版本号（例如 `anet 0.3.9 (commit …)`、`anet-inbox 0.1.0-dev`）。 */
const VERSION_IN_TEXT =
  /(?:^|[\s(v])((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?)(?=$|[\s),;])/;

export const MAX_VERSION_LENGTH = 64;

function parseVersion(value: string): ParsedVersion | null {
  if (value.length > MAX_VERSION_LENGTH) return null;
  const match = VERSION_PATTERN.exec(value.trim());
  if (!match) return null;
  const core = [Number(match[1]), Number(match[2]), Number(match[3])] as const;
  if (!core.every(Number.isSafeInteger)) return null;
  return { core, prerelease: match[4] ? match[4].split(".") : [] };
}

export function isComponentVersion(value: unknown): value is string {
  return typeof value === "string" && parseVersion(value) !== null;
}

function compareIdentifiers(left: string, right: string): number {
  const leftNumeric = /^\d+$/.test(left);
  const rightNumeric = /^\d+$/.test(right);
  if (leftNumeric && rightNumeric) return Math.sign(Number(left) - Number(right));
  // 数字标识符低于字母数字标识符。
  if (leftNumeric) return -1;
  if (rightNumeric) return 1;
  return left < right ? -1 : left > right ? 1 : 0;
}

/** 返回 -1、0、1；任一版本无法解析时返回 null。 */
export function compareComponentVersions(left: string, right: string): -1 | 0 | 1 | null {
  const a = parseVersion(left);
  const b = parseVersion(right);
  if (!a || !b) return null;
  for (const [index, value] of a.core.entries()) {
    const diff = Math.sign(value - (b.core[index] ?? 0));
    if (diff !== 0) return diff as -1 | 1;
  }
  if (a.prerelease.length === 0 || b.prerelease.length === 0) {
    if (a.prerelease.length === b.prerelease.length) return 0;
    return a.prerelease.length === 0 ? 1 : -1;
  }
  const length = Math.max(a.prerelease.length, b.prerelease.length);
  for (let index = 0; index < length; index += 1) {
    const left = a.prerelease[index];
    const right = b.prerelease[index];
    if (left === undefined) return -1;
    if (right === undefined) return 1;
    const diff = compareIdentifiers(left, right);
    if (diff !== 0) return diff as -1 | 1;
  }
  return 0;
}

/** 从 `--version` 一类命令的输出里取版本号：只看第一行非空文字。 */
export function versionFromOutput(output: string): string | null {
  const line = output
    .split(/\r?\n/)
    .map((item) => item.trim())
    .find((item) => item.length > 0);
  if (!line) return null;
  const match = VERSION_IN_TEXT.exec(line);
  return match && isComponentVersion(match[1]) ? match[1] : null;
}
