import { describe, expect, it } from "vitest";
import type { ANetInboxComputer } from "@anet-one/services";
import {
  ANET_INBOX_DOWNLOAD_COMMANDS,
  ANET_INBOX_PAIR_COMMAND,
  ANET_INBOX_REMOTE_RELEASE,
  ANET_INBOX_SETUP_COMMANDS,
  computerRefusalMessageId,
  joinTextViewOf,
  sortComputersForDisplay,
} from "@/anet-link/domain/computers.js";
import { anetLinkRemoteMessagesEnUS } from "@/anet-link/messages/remote/en-US.js";
import { anetLinkRemoteMessagesEsES } from "@/anet-link/messages/remote/es-ES.js";
import { anetLinkRemoteMessagesHiIN } from "@/anet-link/messages/remote/hi-IN.js";
import { anetLinkRemoteMessagesIdID } from "@/anet-link/messages/remote/id-ID.js";
import { anetLinkRemoteMessagesJaJP } from "@/anet-link/messages/remote/ja-JP.js";
import { anetLinkRemoteMessagesKoKR } from "@/anet-link/messages/remote/ko-KR.js";
import { anetLinkRemoteMessagesPtBR } from "@/anet-link/messages/remote/pt-BR.js";
import { anetLinkRemoteMessagesRuRU } from "@/anet-link/messages/remote/ru-RU.js";
import { anetLinkRemoteMessagesTrTR } from "@/anet-link/messages/remote/tr-TR.js";
import { anetLinkRemoteMessagesZhCN } from "@/anet-link/messages/remote/zh-CN.js";

/* The ANet page's other computers (specs/anet-inbox-link.md, "Other computers"): the installation
   instructions for another computer, the pairing text check before joining, and the list. */

const NOW = 1_796_800_300;
const aidOf = (seed: string) => `bafy${seed}${"q".repeat(55)}`.slice(0, 59);
const SELF_AID = aidOf("desk");
const SERVER_AID = aidOf("buildserver");

function computer(overrides: Partial<ANetInboxComputer> = {}): ANetInboxComputer {
  return {
    aid: SERVER_AID,
    name: "Build server",
    added: NOW - 3_600,
    peer: false,
    openTasks: 0,
    waiting: 0,
    ...overrides,
  };
}

const pairingText = (aid: string, exp: number) =>
  `anet-inbox:1;aid=${aid};code=ABCDEFGHIJ;name=Build server;exp=${exp}`;

describe("installing ANet Inbox on another computer", () => {
  it("downloads the script with the release's checksums, checks and shows it before running it", () => {
    expect(ANET_INBOX_REMOTE_RELEASE).toBe("0.3.0");
    expect(ANET_INBOX_DOWNLOAD_COMMANDS).toEqual([
      "curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.3.0/install.sh",
      "curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.3.0/SHA256SUMS",
      "sha256sum --check --ignore-missing SHA256SUMS",
      "less install.sh",
      "sh install.sh",
    ]);
    // Nothing is piped into a shell.
    expect(ANET_INBOX_DOWNLOAD_COMMANDS.some((command) => command.includes("|"))).toBe(false);
    expect(ANET_INBOX_SETUP_COMMANDS[0]).toBe("anet-inbox install");
    expect(ANET_INBOX_PAIR_COMMAND).toBe("anet-inbox pair");
  });
});

describe("the pairing text before joining", () => {
  const context = { nowSeconds: NOW, ownAid: SELF_AID, computers: [] };

  it("shows the computer's name and AID and the time left", () => {
    expect(joinTextViewOf("  ", context)).toEqual({ kind: "empty" });
    expect(joinTextViewOf(pairingText(SERVER_AID, NOW + 150), context)).toEqual({
      kind: "ready",
      aid: SERVER_AID,
      name: "Build server",
      remainingSeconds: 150,
      already: null,
    });
  });

  it("names the problem of a text that cannot be joined", () => {
    expect(joinTextViewOf("anet-inbox:1;name=x", context)).toEqual({
      kind: "problem",
      problem: "format",
    });
    expect(joinTextViewOf(pairingText(SERVER_AID, NOW - 1), context)).toEqual({
      kind: "problem",
      problem: "expired",
    });
    expect(joinTextViewOf(pairingText(SELF_AID, NOW + 60), context)).toEqual({
      kind: "problem",
      problem: "own",
    });
  });

  it("states that this computer already belongs to that computer", () => {
    const view = joinTextViewOf(pairingText(SERVER_AID, NOW + 60), {
      ...context,
      computers: [computer()],
    });
    expect(view.kind === "ready" && view.already?.name).toBe("Build server");
  });
});

describe("the list of computers", () => {
  it("shows the owner's computers before other people's, by name", () => {
    const sorted = sortComputersForDisplay([
      computer({ aid: aidOf("zed"), name: "Zed", peer: true }),
      computer({ aid: aidOf("rack"), name: "Rack" }),
      computer({ aid: aidOf("alice"), name: "Alice", peer: true }),
      computer({ aid: aidOf("attic"), name: "Attic" }),
    ]);
    expect(sorted.map((entry) => entry.name)).toEqual(["Attic", "Rack", "Alice", "Zed"]);
  });

  it("explains every refusal reason in words and others by code", () => {
    for (const reason of [
      "bad_pair",
      "bad_aid",
      "no_window",
      "node_unavailable",
      "node_refused",
      "timeout",
      "unreachable",
      "refused",
      "unknown_request",
      "unsupported",
      "remote_read_only",
    ]) {
      const id = computerRefusalMessageId(reason);
      expect(id).toBe(`anetLink.computers.refusal.${reason}`);
      expect(anetLinkRemoteMessagesEnUS[id]).toBeTruthy();
    }
    expect(computerRefusalMessageId("bad_op")).toBe("anetLink.computers.refusal.other");
    expect(computerRefusalMessageId(null)).toBe("anetLink.computers.refusal.other");
  });
});

describe("copy", () => {
  const locales: Record<string, Record<string, string>> = {
    "zh-CN": anetLinkRemoteMessagesZhCN,
    "ja-JP": anetLinkRemoteMessagesJaJP,
    "ko-KR": anetLinkRemoteMessagesKoKR,
    "es-ES": anetLinkRemoteMessagesEsES,
    "pt-BR": anetLinkRemoteMessagesPtBR,
    "ru-RU": anetLinkRemoteMessagesRuRU,
    "tr-TR": anetLinkRemoteMessagesTrTR,
    "id-ID": anetLinkRemoteMessagesIdID,
    "hi-IN": anetLinkRemoteMessagesHiIN,
  };

  it("has every English key in every language, with the same placeholders", () => {
    const keys = Object.keys(anetLinkRemoteMessagesEnUS).sort();
    const placeholders = (text: string) =>
      [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();
    for (const [locale, messages] of Object.entries(locales)) {
      expect(Object.keys(messages).sort(), locale).toEqual(keys);
      for (const key of keys) {
        expect(placeholders(messages[key]!), `${locale} ${key}`).toEqual(
          placeholders(anetLinkRemoteMessagesEnUS[key]!),
        );
      }
    }
  });

  it("is formal: no exclamation marks", () => {
    for (const messages of [anetLinkRemoteMessagesEnUS, ...Object.values(locales)]) {
      for (const text of Object.values(messages)) expect(text).not.toMatch(/[!！]/);
    }
  });
});
