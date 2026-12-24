import { describe, expect, it } from "vitest";
import {
  foldSentenceOf,
  formatFoldSentence,
  FOLD_COUNT_ORDER,
} from "@/task-screen/domain/foldSentence.js";
import { formatMessagePlurals } from "@/i18n/messagePlurals.js";
import { taskScreenMessagesEnUS } from "@/task-screen/messages/en-US.js";
import { taskScreenMessagesJaJP } from "@/task-screen/messages/ja-JP.js";
import { taskScreenMessagesRuRU } from "@/task-screen/messages/ru-RU.js";
import { taskScreenMessagesZhCN } from "@/task-screen/messages/zh-CN.js";

/**
 * The fold sentence of a finished turn (ia-spec 4.1): up to three counts in a fixed order, then
 * "and more"; singular forms; each language's own join.
 */
function formatterOf(messages: Record<string, string>, locale: string) {
  return (id: string, values: Record<string, string | number>) => {
    let message = messages[id] ?? id;
    message = formatMessagePlurals(message, values, locale);
    for (const [key, value] of Object.entries(values)) {
      message = message.replaceAll(`{${key}}`, String(value));
    }
    return message;
  };
}

const en = formatterOf(taskScreenMessagesEnUS, "en-US");
const zh = formatterOf(taskScreenMessagesZhCN, "zh-CN");

describe("fold sentence", () => {
  it("names the counts in the order Read, Searched, Ran, Changed, Started, Used", () => {
    expect(FOLD_COUNT_ORDER).toEqual(["read", "searched", "ran", "changed", "started", "used"]);
    const sentence = foldSentenceOf({ used: 2, ran: 3, read: 12 });
    expect(sentence.parts.map((part) => part.kind)).toEqual(["read", "ran", "used"]);
    expect(sentence.more).toBe(false);
    expect(formatFoldSentence(sentence, en)).toBe("Read 12 files, ran 3 commands, used 2 tools");
  });

  it("names at most three counts, then says and more", () => {
    const sentence = foldSentenceOf({ read: 12, searched: 4, ran: 3, changed: 2, started: 1 });
    expect(sentence.parts).toEqual([
      { kind: "read", count: 12 },
      { kind: "searched", count: 4 },
      { kind: "ran", count: 3 },
    ]);
    expect(sentence.more).toBe(true);
    expect(formatFoldSentence(sentence, en)).toBe(
      "Read 12 files, searched the web 4 times, ran 3 commands and more",
    );
  });

  it("uses singular forms for one", () => {
    expect(formatFoldSentence(foldSentenceOf({ read: 1 }), en)).toBe("Read 1 file");
    expect(formatFoldSentence(foldSentenceOf({ searched: 1 }), en)).toBe("Searched the web once");
    expect(
      formatFoldSentence(foldSentenceOf({ ran: 1, changed: 1, started: 1, used: 1 }), en),
    ).toBe("Ran 1 command, changed 1 file, started 1 subtask and more");
    expect(formatFoldSentence(foldSentenceOf({ used: 1 }), en)).toBe("Used 1 tool");
  });

  it("joins with the Chinese comma and appends 等", () => {
    expect(formatFoldSentence(foldSentenceOf({ read: 12, searched: 4 }), zh)).toBe(
      "读取了 12 个文件，搜索了 4 次网页",
    );
    expect(
      formatFoldSentence(foldSentenceOf({ read: 1, searched: 1, ran: 1, changed: 1 }), zh),
    ).toBe("读取了 1 个文件，搜索了 1 次网页，运行了 1 条命令等");
    const ja = formatterOf(taskScreenMessagesJaJP, "ja-JP");
    expect(formatFoldSentence(foldSentenceOf({ read: 2, ran: 1 }), ja)).toBe(
      "2 件のファイルを読み取りました、1 件のコマンドを実行しました",
    );
  });

  it("starts the parts after the first in lower case, in the rules of the language", () => {
    const ru = formatterOf(taskScreenMessagesRuRU, "ru-RU");
    expect(formatFoldSentence(foldSentenceOf({ read: 2, ran: 1 }), ru, "ru-RU")).toMatch(
      /^Прочитано 2 файла, [а-яё]/u,
    );
    expect(formatFoldSentence(foldSentenceOf({ read: 1 }), en, "en-US")).toBe("Read 1 file");
  });

  it("follows the plural rules of the language", () => {
    const ru = formatterOf(taskScreenMessagesRuRU, "ru-RU");
    expect(formatFoldSentence(foldSentenceOf({ read: 1 }), ru)).toBe("Прочитан 1 файл");
    expect(formatFoldSentence(foldSentenceOf({ read: 3 }), ru)).toBe("Прочитано 3 файла");
    expect(formatFoldSentence(foldSentenceOf({ read: 5 }), ru)).toBe("Прочитано 5 файлов");
  });

  it("has no parts for a turn without tool calls, and ignores zero and invalid counts", () => {
    expect(foldSentenceOf({})).toEqual({ parts: [], more: false });
    expect(formatFoldSentence(foldSentenceOf({}), en)).toBe("");
    expect(foldSentenceOf({ read: 0, ran: -1, used: Number.NaN, changed: 2 }).parts).toEqual([
      { kind: "changed", count: 2 },
    ]);
  });
});
