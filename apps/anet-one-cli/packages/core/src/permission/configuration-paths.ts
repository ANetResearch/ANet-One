// ============================================================
// Configuration protection - does a tool call change ANet One's own configuration?
// ============================================================
//
// Settings > Security and control「Configuration protection」(docs/anet/control.rst): while the
// switch is on, a write, edit, move or delete under the ANet One configuration and data
// directories always asks, in every permission mode. Without it, an agent that may write outside
// its workspace could edit `setting.json` and turn its own protections off.
//
// The decision is a pure function of the tool input, the working directory and the environment:
// no realpath, no stat. A path is protected when it lies in one of these places:
//
// - `<home>/.anet-one/v2/` and `<data directory>/.anet-one/v2/`: `setting.json` (with the
//   protections and records state), credentials, provider configuration, logs, and `prompts/`
//   (prompt overrides);
// - `<home>/.anet-one/cli/config.json`: the agent configuration (permission mode, hooks, servers);
// - `<home>/.anet-one/AGENTS.md`: the personal instructions edited in Settings;
// - the `.anet-one` directory itself, so that moving or deleting it as a whole is covered.
//
// Shell commands are covered as far as the bash permission policy can see their targets: the
// words of each command, redirection targets, and any mention of the protected locations in the
// command text. A program that computes a path while it runs is not seen.

import nodePath from "node:path";
import { homedir } from "node:os";

import { analyzeBashCommand } from "../tool/handlers/bash-command-parser.js";

/** The subset of `node:path` the decision uses; tests inject `path.win32` and `path.posix`. */
export interface ConfigurationPathModule {
  isAbsolute: (path: string) => boolean;
  join: (...paths: string[]) => string;
  relative: (from: string, to: string) => string;
  resolve: (...paths: string[]) => string;
}

export interface ConfigurationPathRoots {
  /** Directories whose whole content is protected. */
  readonly directories: readonly string[];
  /** Single protected files. */
  readonly files: readonly string[];
  /** Directories protected only as a whole (a move or delete of the directory itself). */
  readonly containers: readonly string[];
  /** Home directories, for `~` and `$HOME` in shell words. */
  readonly homes: readonly string[];
  /** Compare paths without regard to case (macOS and Windows file systems). */
  readonly caseInsensitive: boolean;
}

type ConfigurationEnv = Readonly<Record<string, string | undefined>>;

function nonEmpty(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

/**
 * The protected locations for this process. The rules follow the Host: the desktop's settings home
 * is `ANET_ONE_DESKTOP_HOME_DIR`, else `HOME` or `USERPROFILE`; the data directory is
 * `ANET_ONE_DATA_BASE_DIR`, else the home directory; the agent's storage is `ANET_ONE_STORAGE_DIR`,
 * else `<home>/.anet-one`. Every candidate is protected, so a mismatch between the processes errs
 * towards asking.
 */
export function resolveConfigurationPathRoots(
  options: {
    env?: ConfigurationEnv;
    homeDirectory?: string;
    platform?: NodeJS.Platform;
    pathModule?: ConfigurationPathModule;
  } = {},
): ConfigurationPathRoots {
  const env = options.env ?? process.env;
  const path = options.pathModule ?? nodePath;
  const platform = options.platform ?? process.platform;
  const homes = unique(
    [
      env.ANET_ONE_DESKTOP_HOME_DIR,
      env.HOME,
      env.USERPROFILE,
      options.homeDirectory ?? homedir(),
    ].filter(nonEmpty),
  ).map((home) => path.resolve(home.trim()));
  const dataBases = unique([
    ...[env.ANET_ONE_DATA_BASE_DIR].filter(nonEmpty).map((dir) => path.resolve(dir.trim())),
    ...homes,
  ]);
  const anetRoots = unique(dataBases.map((base) => path.join(base, ".anet-one")));
  const storageRoots = unique([
    ...[env.ANET_ONE_STORAGE_DIR].filter(nonEmpty).map((dir) => path.resolve(dir.trim())),
    ...homes.map((home) => path.join(home, ".anet-one")),
  ]);
  return {
    directories: anetRoots.map((root) => path.join(root, "v2")),
    files: unique([
      ...storageRoots.map((root) => path.join(root, "cli", "config.json")),
      ...homes.map((home) => path.join(home, ".anet-one", "AGENTS.md")),
    ]),
    containers: unique([...anetRoots, ...storageRoots]),
    homes,
    caseInsensitive: platform === "darwin" || platform === "win32",
  };
}

function comparable(value: string, roots: ConfigurationPathRoots): string {
  return roots.caseInsensitive ? value.toLowerCase() : value;
}

function isInside(
  candidate: string,
  directory: string,
  roots: ConfigurationPathRoots,
  path: ConfigurationPathModule,
): boolean {
  const relative = path.relative(comparable(directory, roots), comparable(candidate, roots));
  // Empty: the directory itself. Absolute (another drive on Windows) or `..`: outside.
  return relative.length === 0 || (!path.isAbsolute(relative) && !relative.startsWith(".."));
}

function same(a: string, b: string, roots: ConfigurationPathRoots, path: ConfigurationPathModule) {
  return path.relative(comparable(a, roots), comparable(b, roots)).length === 0;
}

/** Whether one resolved path is a protected location. */
export function isConfigurationPath(
  resolvedPath: string,
  roots: ConfigurationPathRoots,
  pathModule: ConfigurationPathModule = nodePath,
): boolean {
  return (
    roots.directories.some((directory) =>
      isInside(resolvedPath, directory, roots, pathModule),
    ) ||
    roots.files.some((file) => same(resolvedPath, file, roots, pathModule)) ||
    roots.containers.some((container) => same(resolvedPath, container, roots, pathModule))
  );
}

/** Expands `~`, `$HOME` and `${HOME}` at the start of a word and resolves it against `cwd`. */
function resolveWord(
  word: string,
  workingDirectory: string,
  roots: ConfigurationPathRoots,
  path: ConfigurationPathModule,
): string[] {
  const trimmed = word.trim();
  if (trimmed.length === 0) return [];
  const homePrefix = /^(?:~|\$HOME|\$\{HOME\})(?=$|[/\\])/.exec(trimmed);
  if (homePrefix) {
    const rest = trimmed.slice(homePrefix[0].length).replace(/^[/\\]+/, "");
    return roots.homes.map((home) => (rest ? path.resolve(home, rest) : home));
  }
  if (path.isAbsolute(trimmed)) return [path.resolve(trimmed)];
  if (workingDirectory.length === 0) return [];
  return [path.resolve(workingDirectory, trimmed)];
}

/** Text markers of the protected locations, as written in a command with either separator. */
const COMMAND_TEXT_MARKERS = [
  /\.anet-one[/\\]+v2(?:$|[/\\\s'"`;|&)<>])/i,
  /\.anet-one[/\\]+cli[/\\]+config\.json/i,
  /\.anet-one[/\\]+agents\.md/i,
];

function shellWords(command: string): string[] {
  const words = new Set<string>();
  const analysis = analyzeBashCommand(command);
  for (const invocation of analysis.commands) {
    for (const word of invocation.argv) {
      words.add(word);
      // `--output=/path`, `of=/path`: the value after the first `=` is a target as well.
      const equals = word.indexOf("=");
      if (equals > 0) words.add(word.slice(equals + 1));
    }
    for (const redirect of invocation.redirects) words.add(redirect.target);
    for (const assignment of invocation.envAssignments) {
      if (assignment.value) words.add(assignment.value);
    }
  }
  // The parser does not unfold every construct (subshells, command substitution, heredocs);
  // splitting the raw text as well keeps the decision on the side of asking.
  for (const word of command.split(/[\s;|&()<>`'"]+/)) {
    if (word.length > 0) words.add(word);
  }
  return [...words];
}

export interface ConfigurationTargetInput {
  toolName: string;
  input: unknown;
  workingDirectory?: string;
  roots: ConfigurationPathRoots;
  pathModule?: ConfigurationPathModule;
}

function readString(input: unknown, key: string): string | undefined {
  if (!input || typeof input !== "object") return undefined;
  const value = (input as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

/** Target paths named in an ApplyPatch body: added, updated, deleted and moved files. */
function patchTargets(patchText: string): string[] {
  const targets: string[] = [];
  for (const line of patchText.split(/\r?\n/)) {
    const match = /^\*\*\* (?:Add File|Update File|Delete File|Move to):\s*(.+?)\s*$/.exec(line);
    if (match?.[1]) targets.push(match[1]);
  }
  return targets;
}

/**
 * Whether a tool call writes, edits, moves or deletes a protected location. Only tools that change
 * files are considered (Write, Edit, ApplyPatch, Bash); the caller excludes read-only calls.
 */
export function targetsConfiguration(input: ConfigurationTargetInput): boolean {
  const path = input.pathModule ?? nodePath;
  const workingDirectory = input.workingDirectory ?? "";
  const words: string[] = [];
  switch (input.toolName) {
    case "Write":
    case "Edit": {
      const filePath = readString(input.input, "file_path");
      if (filePath) words.push(filePath);
      break;
    }
    case "ApplyPatch": {
      const patchText = readString(input.input, "patch_text");
      if (patchText) words.push(...patchTargets(patchText));
      break;
    }
    case "Bash": {
      const command = readString(input.input, "command");
      if (!command) return false;
      if (COMMAND_TEXT_MARKERS.some((marker) => marker.test(command))) return true;
      // A command run inside a protected directory changes what its relative words name.
      if (
        workingDirectory.length > 0 &&
        isConfigurationPath(path.resolve(workingDirectory), input.roots, path)
      ) {
        return true;
      }
      words.push(...shellWords(command));
      break;
    }
    default:
      return false;
  }
  return words.some((word) =>
    resolveWord(word, workingDirectory, input.roots, path).some((resolved) =>
      isConfigurationPath(resolved, input.roots, path),
    ),
  );
}
