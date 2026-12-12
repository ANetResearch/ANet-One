/**
 * Prompt overrides on disk (docs/anet/developer-mode.rst). Node only.
 *
 * Overrides live in `<data directory>/.anet-one/v2/prompts/<id>.md`, beside `setting.json`: the
 * data directory is `ANET_ONE_DATA_BASE_DIR` when set (the desktop passes it to the processes it
 * starts), else the home directory. The location is covered by Configuration protection, so an
 * agent's change there asks for approval while that protection is on.
 *
 * Each process that builds prompts installs one file source (`installPromptOverrideFileSource`).
 * The source re-reads the directory when a prompt is built, at most once per refresh interval, so
 * a saved override applies from the next request without a restart. Files of ids the catalogue
 * does not know are ignored.
 */
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { PROMPT_CATALOG, getPromptDefinition } from "./index.js";
import {
  PROMPT_ID_PATTERN,
  setPromptOverrideSource,
  validatePromptOverride,
  type PromptDefinition,
  type PromptOverrideSource,
} from "./registry.js";
import {
  MAX_PROMPT_OVERRIDE_BYTES,
  PROMPT_OVERRIDE_DEFAULTS_DIRECTORY,
  PROMPT_OVERRIDE_FILE_EXTENSION,
  formatPromptOverrideFile,
  parsePromptOverrideFile,
  type PromptCatalogView,
  type PromptEntryView,
  type RestorePromptOverridesResult,
  type SavePromptOverrideResult,
} from "./overrideFile.js";
import {
  MAX_PROMPT_EXCHANGE_FILE_BYTES,
  reviewPromptImportEntries,
  type PromptExchangeEntry,
  type PromptExchangeFileError,
  type PromptImportApplyEntry,
  type PromptImportOutcome,
  type PromptImportReviewEntry,
  type PromptImportTarget,
} from "./exchange.js";

export { MAX_PROMPT_OVERRIDE_BYTES };
const DEFAULT_REFRESH_INTERVAL_MS = 200;

type Env = Readonly<Record<string, string | undefined>>;

/** `<data directory>/.anet-one/v2/prompts`, by the same rule as the Host's `getAppConfigDir`. */
export function resolvePromptOverridesDirectory(
  env: Env = process.env,
  homeDirectory: string = homedir(),
): string {
  const base =
    env.ANET_ONE_DATA_BASE_DIR?.trim() ||
    env.HOME?.trim() ||
    env.USERPROFILE?.trim() ||
    homeDirectory;
  return join(base, ".anet-one", "v2", "prompts");
}

export function promptTextHash(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

interface CachedOverride {
  readonly mtimeMs: number;
  readonly size: number;
  readonly ino: number;
  readonly text: string;
}

export interface PromptOverrideFileSource extends PromptOverrideSource {
  /** Re-reads the directory now, regardless of the refresh interval. */
  refresh(): void;
}

export function createPromptOverrideFileSource(options: {
  /** The overrides directory, or a function that resolves it on every read (it can move). */
  directory: string | (() => string);
  /** Ids the catalogue knows; other files are ignored. Defaults to the full catalogue. */
  knownIds?: ReadonlySet<string>;
  /** Minimum time between two directory reads; 0 reads on every build. */
  refreshIntervalMs?: number;
  now?: () => number;
}): PromptOverrideFileSource {
  const knownIds = options.knownIds ?? new Set(PROMPT_CATALOG.map((entry) => entry.id));
  const refreshIntervalMs = options.refreshIntervalMs ?? DEFAULT_REFRESH_INTERVAL_MS;
  const now = options.now ?? Date.now;
  let overrides = new Map<string, CachedOverride>();
  let digest = "";
  let checkedAt = Number.NEGATIVE_INFINITY;

  const resolveDirectory =
    typeof options.directory === "function" ? options.directory : () => options.directory as string;

  const readDirectory = (): void => {
    checkedAt = now();
    const directory = resolveDirectory();
    let names: string[];
    try {
      names = fs.readdirSync(directory);
    } catch {
      names = [];
    }
    const next = new Map<string, CachedOverride>();
    let changed = false;
    for (const name of names) {
      if (!name.endsWith(PROMPT_OVERRIDE_FILE_EXTENSION)) continue;
      const id = name.slice(0, -PROMPT_OVERRIDE_FILE_EXTENSION.length);
      if (!PROMPT_ID_PATTERN.test(id) || !knownIds.has(id)) continue;
      const path = join(directory, name);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(path);
      } catch {
        continue;
      }
      if (!stat.isFile() || stat.size > MAX_PROMPT_OVERRIDE_BYTES) continue;
      const previous = overrides.get(id);
      if (
        previous &&
        previous.mtimeMs === stat.mtimeMs &&
        previous.size === stat.size &&
        previous.ino === stat.ino
      ) {
        next.set(id, previous);
        continue;
      }
      let content: string;
      try {
        content = fs.readFileSync(path, "utf8");
      } catch {
        continue;
      }
      const text = parsePromptOverrideFile(content).text;
      if (previous?.text !== text) changed = true;
      next.set(id, { mtimeMs: stat.mtimeMs, size: stat.size, ino: stat.ino, text });
    }
    if (next.size !== overrides.size) changed = true;
    overrides = next;
    if (changed) digest = digestOf(next);
  };

  const ensureFresh = (): void => {
    if (now() - checkedAt >= refreshIntervalMs) readDirectory();
  };

  return {
    read(id) {
      ensureFresh();
      return overrides.get(id)?.text;
    },
    digest() {
      ensureFresh();
      return digest;
    },
    texts() {
      ensureFresh();
      return [...overrides.values()].map((entry) => entry.text);
    },
    refresh: readDirectory,
  };
}

function digestOf(overrides: ReadonlyMap<string, CachedOverride>): string {
  if (overrides.size === 0) return "";
  const pairs = [...overrides.entries()]
    .map(([id, entry]) => [id, entry.text] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return createHash("sha256").update(JSON.stringify(pairs), "utf8").digest("hex");
}

/** Installs the file source for this process; returns it so a caller can force a refresh. */
export function installPromptOverrideFileSource(
  directory: string | (() => string) = resolvePromptOverridesDirectory(),
  options: { refreshIntervalMs?: number } = {},
): PromptOverrideFileSource {
  const source = createPromptOverrideFileSource({ directory, ...options });
  setPromptOverrideSource(source);
  return source;
}

// ---------------------------------------------------------------------------
// The store behind Settings > Developer > Prompts (Electron main process).
// ---------------------------------------------------------------------------

export interface PromptOverrideStore {
  readonly directory: string;
  list(): Promise<PromptCatalogView>;
  save(id: string, text: string): Promise<SavePromptOverrideResult>;
  restore(id: string): Promise<RestorePromptOverridesResult>;
  restoreAll(): Promise<RestorePromptOverridesResult>;
  /** Number of override files of known prompts on disk. */
  count(): Promise<number>;
  /** Number of registry entries; also the most entries an exchange file may hold. */
  readonly promptCount: number;
  /**
   * The modified prompts for an export, in registry order: overrides that are applied and whose
   * text differs from the current default, with the default they were written against. `ids`
   * restricts the result to those prompts.
   */
  exportEntries(ids?: readonly string[]): Promise<PromptExchangeEntry[]>;
  /** The effect of each entry of an exchange file on this computer. Writes nothing. */
  reviewImport(prompts: readonly PromptExchangeEntry[]): Promise<PromptImportReviewEntry[]>;
  /**
   * Saves each entry through `save`, one at a time. An entry that fails leaves its prompt as it
   * was and does not stop the others; every entry has an outcome.
   */
  importEntries(entries: readonly PromptImportApplyEntry[]): Promise<PromptImportOutcome[]>;
}

function overridePath(directory: string, id: string): string {
  return join(directory, `${id}${PROMPT_OVERRIDE_FILE_EXTENSION}`);
}

function basePath(directory: string, id: string): string {
  return join(
    directory,
    PROMPT_OVERRIDE_DEFAULTS_DIRECTORY,
    `${id}${PROMPT_OVERRIDE_FILE_EXTENSION}`,
  );
}

async function readOptional(path: string): Promise<string | undefined> {
  try {
    const stat = await fsp.stat(path);
    if (!stat.isFile() || stat.size > MAX_PROMPT_OVERRIDE_BYTES) return undefined;
    return await fsp.readFile(path, "utf8");
  } catch {
    return undefined;
  }
}

async function writeAtomically(path: string, content: string): Promise<void> {
  const temporary = `${path}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await fsp.writeFile(temporary, content, { encoding: "utf8", mode: 0o600 });
    await fsp.rename(temporary, path);
  } catch (error) {
    await fsp.rm(temporary, { force: true }).catch(() => undefined);
    throw error;
  }
}

async function buildEntryView(
  directory: string,
  definition: PromptDefinition,
): Promise<PromptEntryView> {
  const base: PromptEntryView = {
    id: definition.id,
    title: definition.title,
    component: definition.component,
    usedIn: definition.usedIn,
    description: definition.description,
    placeholders: definition.placeholders,
    defaultText: definition.defaultText,
  };
  const content = await readOptional(overridePath(directory, definition.id));
  if (content === undefined) return base;
  const parsed = parsePromptOverrideFile(content);
  const validation = validatePromptOverride(definition, parsed.text);
  const baseText = await readOptional(basePath(directory, definition.id));
  const baseState =
    parsed.baseHash === undefined
      ? "unknown"
      : parsed.baseHash === promptTextHash(definition.defaultText)
        ? "current"
        : "earlier";
  return {
    ...base,
    override: {
      text: parsed.text,
      baseState,
      ...(baseText === undefined ? {} : { baseText }),
      applied: validation.ok,
      missing: validation.ok ? [] : validation.missing,
      unknown: validation.ok ? [] : validation.unknown,
    },
  };
}

export function createPromptOverrideStore(
  options: {
    directory?: string;
    catalog?: readonly PromptDefinition[];
    lookup?: (id: string) => PromptDefinition | undefined;
  } = {},
): PromptOverrideStore {
  const directory = options.directory ?? resolvePromptOverridesDirectory();
  const catalog = options.catalog ?? PROMPT_CATALOG;
  const lookup =
    options.lookup ??
    (options.catalog
      ? (id: string) => catalog.find((entry) => entry.id === id)
      : getPromptDefinition);

  // A registry entry for an id taken from a file or a request; the comparison guards a lax lookup.
  const registryEntry = (id: string): PromptDefinition | undefined => {
    const definition = lookup(id);
    return definition && definition.id === id ? definition : undefined;
  };

  const remove = async (id: string): Promise<boolean> => {
    const path = overridePath(directory, id);
    const existed = (await readOptional(path)) !== undefined;
    await fsp.rm(path, { force: true });
    await fsp.rm(basePath(directory, id), { force: true });
    return existed;
  };

  const store: PromptOverrideStore = {
    directory,
    promptCount: catalog.length,
    async list() {
      return {
        directory,
        entries: await Promise.all(
          catalog.map((definition) => buildEntryView(directory, definition)),
        ),
      };
    },
    async save(id, text) {
      const definition = lookup(id);
      if (!definition) return { ok: false, code: "unknown-prompt" };
      const normalised = text.replace(/\r\n/g, "\n");
      const validation = validatePromptOverride(definition, normalised);
      if (!validation.ok) {
        return {
          ok: false,
          code: "placeholders",
          missing: validation.missing,
          unknown: validation.unknown,
        };
      }
      // Paths are built from the registry entry's own id, never from the caller's string.
      const registryId = definition.id;
      const content = formatPromptOverrideFile({
        id: registryId,
        defaultHash: promptTextHash(definition.defaultText),
        text: normalised,
      });
      if (
        normalised !== definition.defaultText &&
        Buffer.byteLength(content, "utf8") > MAX_PROMPT_OVERRIDE_BYTES
      ) {
        // The file source would ignore a larger file; it is not written.
        return { ok: false, code: "too-large" };
      }
      try {
        if (normalised === definition.defaultText) {
          // Saving the default text is the same as restoring it: no file is kept.
          await remove(registryId);
        } else {
          await fsp.mkdir(join(directory, PROMPT_OVERRIDE_DEFAULTS_DIRECTORY), {
            recursive: true,
            mode: 0o700,
          });
          await writeAtomically(basePath(directory, registryId), definition.defaultText);
          await writeAtomically(overridePath(directory, registryId), content);
        }
      } catch (error) {
        return {
          ok: false,
          code: "write-failed",
          message: error instanceof Error ? error.message : String(error),
        };
      }
      return { ok: true, entry: await buildEntryView(directory, definition) };
    },
    async restore(id) {
      if (!lookup(id)) return { ok: false, code: "unknown-prompt" };
      try {
        return { ok: true, removed: (await remove(id)) ? 1 : 0 };
      } catch (error) {
        return {
          ok: false,
          code: "write-failed",
          message: error instanceof Error ? error.message : String(error),
        };
      }
    },
    async restoreAll() {
      let removed = 0;
      try {
        for (const definition of catalog) {
          if (await remove(definition.id)) removed += 1;
        }
      } catch (error) {
        return {
          ok: false,
          code: "write-failed",
          message: error instanceof Error ? error.message : String(error),
        };
      }
      return { ok: true, removed };
    },
    async count() {
      let names: string[];
      try {
        names = await fsp.readdir(directory);
      } catch {
        return 0;
      }
      const known = new Set(catalog.map((entry) => entry.id));
      return names.filter(
        (name) =>
          name.endsWith(PROMPT_OVERRIDE_FILE_EXTENSION) &&
          known.has(name.slice(0, -PROMPT_OVERRIDE_FILE_EXTENSION.length)),
      ).length;
    },
    async exportEntries(ids) {
      const wanted = ids === undefined ? undefined : new Set(ids);
      const entries: PromptExchangeEntry[] = [];
      for (const definition of catalog) {
        if (wanted && !wanted.has(definition.id)) continue;
        const content = await readOptional(overridePath(directory, definition.id));
        if (content === undefined) continue;
        const parsed = parsePromptOverrideFile(content);
        // Only modifications are exported: not the defaults, and not overrides that are not applied.
        if (parsed.text === definition.defaultText) continue;
        if (!validatePromptOverride(definition, parsed.text).ok) continue;
        entries.push({
          id: definition.id,
          title: definition.title,
          ...(parsed.baseHash === undefined ? {} : { baseDefaultSha256: parsed.baseHash }),
          text: parsed.text,
        });
      }
      return entries;
    },
    async reviewImport(prompts) {
      const targets = new Map<string, PromptImportTarget>();
      for (const entry of prompts) {
        if (targets.has(entry.id)) continue;
        const definition = registryEntry(entry.id);
        if (!definition) continue;
        const view = await buildEntryView(directory, definition);
        const keptBase = view.override?.baseText;
        targets.set(definition.id, {
          definition,
          defaultSha256: promptTextHash(definition.defaultText),
          savedText: view.override?.text ?? definition.defaultText,
          ...(keptBase === undefined
            ? {}
            : { keptBase: { text: keptBase, sha256: promptTextHash(keptBase) } }),
        });
      }
      return reviewPromptImportEntries(prompts, (id) => targets.get(id));
    },
    async importEntries(entries) {
      const occurrences = new Map<string, number>();
      for (const entry of entries) {
        occurrences.set(entry.id, (occurrences.get(entry.id) ?? 0) + 1);
      }
      const outcomes: PromptImportOutcome[] = [];
      for (const entry of entries) {
        const definition = registryEntry(entry.id);
        if (!definition) {
          outcomes.push({ id: entry.id, ok: false, code: "unknown-prompt" });
          continue;
        }
        if ((occurrences.get(entry.id) ?? 0) > 1) {
          outcomes.push({ id: entry.id, ok: false, code: "duplicate" });
          continue;
        }
        const result = await store.save(definition.id, entry.text);
        if (result.ok) {
          outcomes.push({
            id: entry.id,
            ok: true,
            result: result.entry.override ? "written" : "removed",
          });
        } else if (result.code === "placeholders") {
          outcomes.push({
            id: entry.id,
            ok: false,
            code: "placeholders",
            missing: result.missing,
            unknown: result.unknown,
          });
        } else if (result.code === "write-failed") {
          outcomes.push({ id: entry.id, ok: false, code: "write-failed", message: result.message });
        } else {
          outcomes.push({ id: entry.id, ok: false, code: result.code });
        }
      }
      return outcomes;
    },
  };
  return store;
}

// ---------------------------------------------------------------------------
// Exchange files (Export and Import on Settings > Developer > Prompts).
// ---------------------------------------------------------------------------

export type PromptExchangeFileReadResult =
  | { readonly ok: true; readonly content: string }
  | { readonly ok: false; readonly error: PromptExchangeFileError };

/**
 * Reads an exchange file chosen by the user: a regular file of at most `limit` bytes of UTF-8. The
 * size is checked before reading and again while reading, since the file can change in between.
 */
export async function readPromptExchangeFile(
  path: string,
  limit: number = MAX_PROMPT_EXCHANGE_FILE_BYTES,
): Promise<PromptExchangeFileReadResult> {
  try {
    // A named pipe or device would block or never end; only regular files are opened.
    if (!(await fsp.stat(path)).isFile()) return { ok: false, error: { code: "not-a-file" } };
  } catch {
    return { ok: false, error: { code: "read-failed" } };
  }
  let handle: fsp.FileHandle;
  try {
    handle = await fsp.open(path, "r");
  } catch {
    return { ok: false, error: { code: "read-failed" } };
  }
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) return { ok: false, error: { code: "not-a-file" } };
    if (stat.size > limit) return { ok: false, error: { code: "too-large", limit } };
    const buffer = Buffer.alloc(limit + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length);
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    if (length > limit) return { ok: false, error: { code: "too-large", limit } };
    try {
      return {
        ok: true,
        content: new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, length)),
      };
    } catch {
      return { ok: false, error: { code: "encoding" } };
    }
  } catch {
    return { ok: false, error: { code: "read-failed" } };
  } finally {
    await handle.close().catch(() => undefined);
  }
}

/** Writes an exchange file atomically, readable only by this user account (mode 0600). */
export async function writePromptExchangeFile(path: string, content: string): Promise<void> {
  await writeAtomically(path, content);
}
