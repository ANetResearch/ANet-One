import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PROMPT_CATALOG, definePrompt } from "../src/prompts/index";
import {
  MAX_PROMPT_EXCHANGE_FILE_BYTES,
  PROMPT_EXCHANGE_FORMAT,
  formatPromptExchangeDocument,
  parsePromptExchangeDocument,
  promptExchangeFileName,
  reviewPromptImportEntries,
  type PromptExchangeEntry,
} from "../src/prompts/exchange";
import { MAX_PROMPT_OVERRIDE_BYTES, formatPromptOverrideFile } from "../src/prompts/overrideFile";
import {
  createPromptOverrideStore,
  promptTextHash,
  readPromptExchangeFile,
  writePromptExchangeFile,
} from "../src/prompts/node";

/* Export and Import of prompt overrides (docs/anet/developer-mode.rst, "Exporting and importing"):
   only modifications are exported; the exchange file is parsed strictly as untrusted input; the
   review states the effect of every entry; applying writes the selected entries through the store,
   each on its own. */

const GREETING = definePrompt({
  id: "test.greeting",
  title: "Greeting",
  component: "utility",
  usedIn: ["packages/shared/test/promptExchange.test.ts"],
  description: "A test entry.",
  placeholders: ["name", "place"],
  defaultText: "Hello {{name}}, welcome to {{place}}.",
});
const STATIC = definePrompt({
  id: "test.static",
  title: "Static",
  component: "system",
  usedIn: ["packages/shared/test/promptExchange.test.ts"],
  description: "A test entry without placeholders.",
  defaultText: "Always the same text.",
});
const NOTICE = definePrompt({
  id: "test.notice",
  title: "Notice",
  component: "reminders",
  usedIn: ["packages/shared/test/promptExchange.test.ts"],
  description: "A third test entry.",
  defaultText: "A notice.",
});
const OTHER = definePrompt({
  id: "test.other",
  title: "Other",
  component: "memory",
  usedIn: ["packages/shared/test/promptExchange.test.ts"],
  description: "A fourth test entry.",
  defaultText: "Another default.",
});
const CATALOG = [GREETING, STATIC, NOTICE, OTHER];
const EARLIER_DEFAULT = "An earlier default.";

const directories: string[] = [];
function temporaryDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), "prompt-exchange-"));
  directories.push(directory);
  return directory;
}

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function overrideFile(id: string, text: string, baseText?: string): string {
  return baseText === undefined
    ? text
    : formatPromptOverrideFile({ id, defaultHash: promptTextHash(baseText), text });
}

/** A store with one override of each kind. */
function populatedStore() {
  const directory = temporaryDirectory();
  mkdirSync(join(directory, ".defaults"), { recursive: true });
  // Applied, written against the current default.
  writeFileSync(
    join(directory, "test.greeting.md"),
    overrideFile(GREETING.id, "Hi {{name}} in {{place}}.", GREETING.defaultText),
  );
  writeFileSync(join(directory, ".defaults", "test.greeting.md"), GREETING.defaultText);
  // Applied, written against an earlier default that was kept.
  writeFileSync(
    join(directory, "test.static.md"),
    overrideFile(STATIC.id, "Edited static text.", EARLIER_DEFAULT),
  );
  writeFileSync(join(directory, ".defaults", "test.static.md"), EARLIER_DEFAULT);
  // A file written by hand without the header.
  writeFileSync(join(directory, "test.notice.md"), "A notice, edited by hand.");
  // Equal to the default: not a modification.
  writeFileSync(
    join(directory, "test.other.md"),
    overrideFile(OTHER.id, OTHER.defaultText, OTHER.defaultText),
  );
  return { directory, store: createPromptOverrideStore({ directory, catalog: CATALOG }) };
}

function documentOf(prompts: readonly PromptExchangeEntry[], extra: object = {}): string {
  return JSON.stringify({ format: PROMPT_EXCHANGE_FORMAT, version: 1, prompts, ...extra });
}

describe("export", () => {
  it("lists only applied overrides that differ from the default, with their base", async () => {
    const { store } = populatedStore();
    expect(await store.exportEntries()).toEqual([
      {
        id: GREETING.id,
        title: "Greeting",
        baseDefaultSha256: promptTextHash(GREETING.defaultText),
        text: "Hi {{name}} in {{place}}.",
      },
      {
        id: STATIC.id,
        title: "Static",
        baseDefaultSha256: promptTextHash(EARLIER_DEFAULT),
        text: "Edited static text.",
      },
      { id: NOTICE.id, title: "Notice", text: "A notice, edited by hand." },
    ]);
    expect(
      (await store.exportEntries([STATIC.id, OTHER.id, "test.missing"])).map((e) => e.id),
    ).toEqual([STATIC.id]);
  });

  it("leaves out overrides that are not applied", async () => {
    const directory = temporaryDirectory();
    writeFileSync(join(directory, "test.greeting.md"), "Hi {{who}}.");
    const store = createPromptOverrideStore({ directory, catalog: CATALOG });
    expect(await store.exportEntries()).toEqual([]);
  });

  it("writes a versioned document with a dated name, readable only by the user", async () => {
    const date = new Date(2026, 11, 3, 9, 30);
    expect(promptExchangeFileName(date)).toBe("anet-one-prompt-overrides-2026-12-03.json");
    const content = formatPromptExchangeDocument({
      application: "4.8.0",
      exported: date,
      prompts: [{ id: STATIC.id, title: "Static", text: "x" }],
    });
    expect(JSON.parse(content)).toEqual({
      format: "anet-one-prompt-overrides",
      version: 1,
      application: "4.8.0",
      exported: date.toISOString(),
      prompts: [{ id: STATIC.id, title: "Static", text: "x" }],
    });
    expect(content.endsWith("\n")).toBe(true);
    const path = join(temporaryDirectory(), "out.json");
    await writePromptExchangeFile(path, content);
    expect(readFileSync(path, "utf8")).toBe(content);
    if (process.platform !== "win32") expect(statSync(path).mode & 0o777).toBe(0o600);
    expect(readdirSync(join(path, ".."))).toEqual(["out.json"]);
  });
});

describe("round trip", () => {
  it("export then import yields identical overrides", async () => {
    const source = populatedStore().store;
    const exported = await source.exportEntries();
    const content = formatPromptExchangeDocument({
      application: "4.8.0",
      exported: new Date(),
      prompts: exported,
    });
    const parsed = parsePromptExchangeDocument(content, { maxEntries: CATALOG.length });
    expect(parsed).toMatchObject({ ok: true });
    if (!parsed.ok) return;
    expect(parsed.document.prompts).toEqual(exported);

    const targetDirectory = temporaryDirectory();
    const target = createPromptOverrideStore({ directory: targetDirectory, catalog: CATALOG });
    const review = await target.reviewImport(parsed.document.prompts);
    expect(review.map((entry) => entry.state)).toEqual(["change", "earlierDefault", "change"]);
    const outcomes = await target.importEntries(
      review.filter((entry) => entry.selectable).map(({ id, text }) => ({ id, text })),
    );
    expect(outcomes.every((outcome) => outcome.ok)).toBe(true);

    const overridesOf = async (store: typeof target) =>
      Object.fromEntries(
        (await store.list()).entries
          .filter((entry) => entry.override && entry.override.text !== entry.defaultText)
          .map((entry) => [entry.id, entry.override!.text]),
      );
    expect(await overridesOf(target)).toEqual(await overridesOf(source));
    // Applying records the current default as the base.
    const listed = await target.list();
    expect(
      listed.entries.filter((entry) => entry.override).map((e) => e.override!.baseState),
    ).toEqual(["current", "current", "current"]);
    // Importing the same file again changes nothing.
    expect((await target.reviewImport(parsed.document.prompts)).map((e) => e.state)).toEqual([
      "same",
      "same",
      "same",
    ]);
  });
});

describe("import review", () => {
  it("states the effect of every entry and selects only valid changes", async () => {
    const { store } = populatedStore();
    const review = await store.reviewImport([
      { id: OTHER.id, text: "Changed other." },
      { id: GREETING.id, text: GREETING.defaultText },
      { id: STATIC.id, text: "Edited static text." },
      { id: "test.unknown", text: "x" },
      { id: NOTICE.id, text: "One." },
      { id: NOTICE.id, text: "Two." },
    ]);
    expect(review.map(({ state, selectable, selected }) => [state, selectable, selected])).toEqual([
      ["change", true, true],
      ["default", true, true],
      ["same", false, false],
      ["unknownId", false, false],
      ["duplicate", false, false],
      ["duplicate", false, false],
    ]);
    expect(review[0]).toMatchObject({
      index: 0,
      title: "Other",
      currentText: OTHER.defaultText,
      defaultText: OTHER.defaultText,
      missing: [],
      unknown: [],
    });
    expect(review[3]).not.toHaveProperty("title");
    expect(review[3]).not.toHaveProperty("currentText");
  });

  it("names missing and unknown placeholders", async () => {
    const { store } = populatedStore();
    const [entry] = await store.reviewImport([{ id: GREETING.id, text: "Hi {{name}} {{city}}." }]);
    expect(entry).toMatchObject({
      state: "placeholders",
      selectable: false,
      missing: ["place"],
      unknown: ["city"],
    });
  });

  it("marks text written for a different default and offers the kept base", async () => {
    const { store } = populatedStore();
    const [kept, unknownBase, current, noBase] = await store.reviewImport([
      {
        id: STATIC.id,
        text: "Newer static text.",
        baseDefaultSha256: promptTextHash(EARLIER_DEFAULT),
      },
      { id: NOTICE.id, text: "Changed notice.", baseDefaultSha256: "0".repeat(64) },
      {
        id: GREETING.id,
        text: "Yo {{name}} {{place}}",
        baseDefaultSha256: promptTextHash(GREETING.defaultText),
      },
      { id: OTHER.id, text: "No base recorded." },
    ]);
    expect(kept).toMatchObject({
      state: "earlierDefault",
      selectable: true,
      selected: false,
      baseText: EARLIER_DEFAULT,
      currentText: "Edited static text.",
    });
    expect(unknownBase).toMatchObject({ state: "earlierDefault", selected: false });
    expect(unknownBase).not.toHaveProperty("baseText");
    expect(current?.state).toBe("change");
    expect(noBase?.state).toBe("change");
  });

  it("decides in a fixed order", () => {
    const target = {
      definition: STATIC,
      defaultSha256: promptTextHash(STATIC.defaultText),
      savedText: STATIC.defaultText,
    };
    const review = reviewPromptImportEntries(
      [{ id: STATIC.id, text: STATIC.defaultText, baseDefaultSha256: "1".repeat(64) }],
      (id) => (id === STATIC.id ? target : undefined),
    );
    // Equal to the saved text wins over a different base.
    expect(review[0]?.state).toBe("same");
  });

  it("treats traversal-like and prototype ids as unknown and never writes for them", async () => {
    const parent = temporaryDirectory();
    const directory = join(parent, "prompts");
    mkdirSync(directory);
    const store = createPromptOverrideStore({ directory, catalog: CATALOG });
    const ids = [
      "../escape",
      "../../etc/passwd",
      "test.static/../../escape",
      "..\\escape",
      "/tmp/escape",
      "__proto__",
      "constructor",
      "TEST.STATIC",
      " test.static",
    ];
    const review = await store.reviewImport(ids.map((id) => ({ id, text: "x" })));
    expect(review.every((entry) => entry.state === "unknownId" && !entry.selectable)).toBe(true);
    const outcomes = await store.importEntries(ids.map((id) => ({ id, text: "x" })));
    expect(outcomes).toEqual(ids.map((id) => ({ id, ok: false, code: "unknown-prompt" })));
    expect(readdirSync(directory)).toEqual([]);
    expect(readdirSync(parent)).toEqual(["prompts"]);

    // A lookup that returns an entry for another id is not trusted either.
    const lax = createPromptOverrideStore({ directory, catalog: CATALOG, lookup: () => STATIC });
    expect(await lax.importEntries([{ id: "../escape", text: "x" }])).toEqual([
      { id: "../escape", ok: false, code: "unknown-prompt" },
    ]);
    expect(readdirSync(directory)).toEqual([]);
  });
});

describe("applying an import", () => {
  it("validates placeholders, removes overrides equal to the default and refuses duplicates", async () => {
    const { directory, store } = populatedStore();
    const outcomes = await store.importEntries([
      { id: GREETING.id, text: "Hi {{name}}" },
      { id: STATIC.id, text: STATIC.defaultText },
      { id: OTHER.id, text: "A" },
      { id: OTHER.id, text: "B" },
      { id: NOTICE.id, text: "New notice.\r\nSecond line." },
    ]);
    expect(outcomes).toEqual([
      { id: GREETING.id, ok: false, code: "placeholders", missing: ["place"], unknown: [] },
      { id: STATIC.id, ok: true, result: "removed" },
      { id: OTHER.id, ok: false, code: "duplicate" },
      { id: OTHER.id, ok: false, code: "duplicate" },
      { id: NOTICE.id, ok: true, result: "written" },
    ]);
    expect(existsSync(join(directory, "test.static.md"))).toBe(false);
    expect(readFileSync(join(directory, "test.greeting.md"), "utf8")).toContain(
      "Hi {{name}} in {{place}}.",
    );
    expect(readFileSync(join(directory, "test.notice.md"), "utf8")).toBe(
      formatPromptOverrideFile({
        id: NOTICE.id,
        defaultHash: promptTextHash(NOTICE.defaultText),
        text: "New notice.\nSecond line.",
      }),
    );
    if (process.platform !== "win32") {
      expect(statSync(join(directory, "test.notice.md")).mode & 0o777).toBe(0o600);
    }
  });

  it("reports a failed entry and applies the others", async () => {
    const directory = temporaryDirectory();
    // The override path of test.static is a directory, so writing it fails.
    mkdirSync(join(directory, "test.static.md", "blocker"), { recursive: true });
    const store = createPromptOverrideStore({ directory, catalog: CATALOG });
    const outcomes = await store.importEntries([
      { id: GREETING.id, text: "Hi {{name}} at {{place}}." },
      { id: STATIC.id, text: "Cannot be written." },
      { id: NOTICE.id, text: "Written notice." },
    ]);
    expect(outcomes[0]).toEqual({ id: GREETING.id, ok: true, result: "written" });
    expect(outcomes[1]).toMatchObject({ id: STATIC.id, ok: false, code: "write-failed" });
    expect(outcomes[2]).toEqual({ id: NOTICE.id, ok: true, result: "written" });
    expect(statSync(join(directory, "test.static.md")).isDirectory()).toBe(true);
    const listed = await store.list();
    expect(listed.entries.find((entry) => entry.id === NOTICE.id)?.override?.text).toBe(
      "Written notice.",
    );
    expect(readdirSync(directory).filter((name) => name.endsWith(".tmp"))).toEqual([]);
  });

  it("refuses text that would make the override file too large", async () => {
    const directory = temporaryDirectory();
    const store = createPromptOverrideStore({ directory, catalog: CATALOG });
    const text = "x".repeat(MAX_PROMPT_OVERRIDE_BYTES - 10);
    expect(await store.importEntries([{ id: STATIC.id, text }])).toEqual([
      { id: STATIC.id, ok: false, code: "too-large" },
    ]);
    expect(existsSync(join(directory, "test.static.md"))).toBe(false);
  });
});

describe("parsing an exchange file", () => {
  const limit = { maxEntries: CATALOG.length };
  const entry = { id: STATIC.id, text: "x" };
  const refuse = (content: string) => {
    const result = parsePromptExchangeDocument(content, limit);
    return result.ok ? undefined : result.error;
  };

  it("accepts the documented members, a BOM and CRLF line endings", () => {
    const result = parsePromptExchangeDocument(
      `﻿${documentOf(
        [
          {
            id: STATIC.id,
            title: "Static",
            baseDefaultSha256: "a".repeat(64),
            text: "one\r\ntwo",
          },
        ],
        { application: "4.8.0", exported: "2026-12-12T00:00:00.000Z" },
      )}`,
      limit,
    );
    expect(result).toEqual({
      ok: true,
      document: {
        format: PROMPT_EXCHANGE_FORMAT,
        version: 1,
        application: "4.8.0",
        exported: "2026-12-12T00:00:00.000Z",
        prompts: [
          { id: STATIC.id, title: "Static", baseDefaultSha256: "a".repeat(64), text: "one\ntwo" },
        ],
      },
    });
  });

  it("refuses files that are not exports", () => {
    expect(refuse("{")).toEqual({ code: "not-json" });
    expect(refuse("")).toEqual({ code: "not-json" });
    expect(refuse("[]")).toEqual({ code: "not-an-export" });
    expect(refuse("null")).toEqual({ code: "not-an-export" });
    expect(refuse(JSON.stringify({ format: "other", version: 1, prompts: [entry] }))).toEqual({
      code: "not-an-export",
    });
  });

  it("refuses other versions and malformed members", () => {
    expect(
      refuse(JSON.stringify({ format: PROMPT_EXCHANGE_FORMAT, version: 2, prompts: [] })),
    ).toEqual({ code: "unsupported-version", version: "2" });
    for (const version of ["1", 1.5, 0, null, undefined]) {
      expect(
        refuse(JSON.stringify({ format: PROMPT_EXCHANGE_FORMAT, version, prompts: [entry] })),
      ).toEqual({ code: "malformed", member: "version" });
    }
    expect(refuse(documentOf([entry], { extra: true }))).toEqual({
      code: "malformed",
      member: "extra",
    });
    expect(refuse(documentOf([entry], { application: 4 }))).toEqual({
      code: "malformed",
      member: "application",
    });
    expect(refuse(documentOf([entry], { exported: "x".repeat(201) }))).toEqual({
      code: "malformed",
      member: "exported",
    });
    expect(refuse(JSON.stringify({ format: PROMPT_EXCHANGE_FORMAT, version: 1 }))).toEqual({
      code: "malformed",
      member: "prompts",
    });
    expect(
      refuse(JSON.stringify({ format: PROMPT_EXCHANGE_FORMAT, version: 1, prompts: {} })),
    ).toEqual({ code: "malformed", member: "prompts" });
  });

  it("refuses malformed entries and names the member", () => {
    const cases: Array<[unknown, string]> = [
      ["text", "prompts[0]"],
      [null, "prompts[0]"],
      [[], "prompts[0]"],
      [{ id: STATIC.id }, "prompts[0].text"],
      [{ id: STATIC.id, text: 1 }, "prompts[0].text"],
      [{ text: "x" }, "prompts[0].id"],
      [{ id: "", text: "x" }, "prompts[0].id"],
      [{ id: 3, text: "x" }, "prompts[0].id"],
      [{ id: "a".repeat(129), text: "x" }, "prompts[0].id"],
      [{ ...entry, title: 1 }, "prompts[0].title"],
      [{ ...entry, baseDefaultSha256: "A".repeat(64) }, "prompts[0].baseDefaultSha256"],
      [{ ...entry, baseDefaultSha256: "a".repeat(63) }, "prompts[0].baseDefaultSha256"],
      [{ ...entry, path: "../x" }, "prompts[0].path"],
      [{ ...entry, ["k".repeat(100)]: 1 }, `prompts[0].${"k".repeat(64)}...`],
      [{ id: STATIC.id, text: "x".repeat(MAX_PROMPT_OVERRIDE_BYTES + 1) }, "prompts[0].text"],
    ];
    for (const [candidate, member] of cases) {
      expect(refuse(documentOf([candidate as PromptExchangeEntry])), member).toEqual({
        code: "malformed",
        member,
      });
    }
    expect(
      refuse(
        `{"format":"${PROMPT_EXCHANGE_FORMAT}","version":1,"prompts":[{"id":"a","text":"x","__proto__":{}}]}`,
      ),
    ).toEqual({ code: "malformed", member: "prompts[0].__proto__" });
  });

  it("refuses an empty file and more entries than the registry has", () => {
    expect(refuse(documentOf([]))).toEqual({ code: "empty" });
    expect(refuse(documentOf(Array.from({ length: 5 }, () => entry)))).toEqual({
      code: "too-many-entries",
      limit: 4,
    });
    expect(
      parsePromptExchangeDocument(documentOf([entry, entry]), { maxEntries: PROMPT_CATALOG.length })
        .ok,
    ).toBe(true);
  });
});

describe("the documented example", () => {
  it("parses and reviews as documented against the registry of this version", async () => {
    const rst = readFileSync(
      join(import.meta.dirname, "..", "..", "..", "docs", "anet", "developer-mode.rst"),
      "utf8",
    );
    const start = rst.indexOf(".. code-block:: json");
    expect(start).toBeGreaterThan(0);
    const lines = rst.slice(start).split("\n").slice(1);
    const block: string[] = [];
    for (const line of lines) {
      if (line.trim() !== "" && !line.startsWith("    ")) break;
      block.push(line);
    }
    const parsed = parsePromptExchangeDocument(block.join("\n"), {
      maxEntries: PROMPT_CATALOG.length,
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = createPromptOverrideStore({ directory: temporaryDirectory() });
    const review = await store.reviewImport(parsed.document.prompts);
    expect(review.map((entry) => [entry.id, entry.state])).toEqual([
      ["utility.title.language", "change"],
      ["command.skill.request", "change"],
    ]);
  });
});

describe("reading an exchange file", () => {
  it("reads UTF-8 files up to the size limit", async () => {
    const directory = temporaryDirectory();
    const path = join(directory, "in.json");
    writeFileSync(path, documentOf([{ id: STATIC.id, text: "naïve" }]));
    expect(await readPromptExchangeFile(path)).toEqual({
      ok: true,
      content: documentOf([{ id: STATIC.id, text: "naïve" }]),
    });

    const large = join(directory, "large.json");
    writeFileSync(large, Buffer.alloc(MAX_PROMPT_EXCHANGE_FILE_BYTES + 1, 0x20));
    expect(await readPromptExchangeFile(large)).toEqual({
      ok: false,
      error: { code: "too-large", limit: MAX_PROMPT_EXCHANGE_FILE_BYTES },
    });
    const small = join(directory, "small.json");
    writeFileSync(small, "0123456789");
    expect(await readPromptExchangeFile(small, 5)).toEqual({
      ok: false,
      error: { code: "too-large", limit: 5 },
    });

    const latin1 = join(directory, "latin1.json");
    writeFileSync(latin1, Buffer.from([0x7b, 0xe9, 0x7d]));
    expect(await readPromptExchangeFile(latin1)).toEqual({
      ok: false,
      error: { code: "encoding" },
    });
    expect(await readPromptExchangeFile(directory)).toEqual({
      ok: false,
      error: { code: "not-a-file" },
    });
    expect(await readPromptExchangeFile(join(directory, "missing.json"))).toEqual({
      ok: false,
      error: { code: "read-failed" },
    });
  });
});
