import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type {
  ANetInboxAsk,
  ANetInboxSessionTurn,
  ANetInboxTranscriptEntry,
} from "@anet-one/services";
import type { ANetTranscriptController } from "@/anet-link/app/useANetTranscript.js";
import { describeAsk } from "@/anet-link/domain/asks.js";
import {
  codeFenceOf,
  isRemoteLinkOpenable,
  toolInputLanguageOf,
} from "@/anet-link/domain/markdown.js";
import { ANetAskItem } from "@/anet-link/ui/ANetApprovalsSection.js";
import { ANetMarkdown } from "@/anet-link/ui/ANetMarkdown.js";
import { ANetTranscriptView } from "@/anet-link/ui/ANetTranscriptView.js";
import { ANetVisibleText } from "@/anet-link/ui/ANetVisibleText.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import {
  anetRevealInvisibleRehypePlugin,
  hasInvisible,
  invisibleSegments,
  misleadingLinkHostOf,
  revealInvisibleText,
} from "@/components/ai-elements/message.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";

/**
 * Markdown of what an agent or another computer sends (specs/anet-inbox-link.md, "Markdown"): the
 * chat's Streamdown renderer in static mode, with raw HTML shown as text, remote images never
 * loaded, and links opened only for http(s) in the system browser.
 */

const NOW = 1_796_800_300;

const render = (element: ReactElement) =>
  renderToStaticMarkup(
    createElement(ANetOneIntlProvider, {
      initialLocale: "en-US",
      children: createElement(TooltipProvider, { children: element }),
    }),
  );

const markdown = (text: string) => render(createElement(ANetMarkdown, { text }));

/** The src of every <img> in the markup. */
const imageSources = (html: string) =>
  [...html.matchAll(/<img\b[^>]*\bsrc="([^"]*)"/g)].map((match) => match[1]);

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "a-1",
    inbox: "",
    inboxName: "Desk",
    state: "waiting",
    received: NOW - 10,
    text: "Bash: npm test",
    title: null,
    agent: "Claude Code",
    thread: "claude:anet-card",
    type: "approval",
    risk: 1,
    highRisk: false,
    category: null,
    expires: NOW + 600,
    options: ["Allow", "Deny"],
    deny: 1,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    scopes: ["once"],
    form: null,
    free: 0,
    multi: null,
    questions: [],
    taskId: null,
    src: "hook:claude",
    ...overrides,
  };
}

function entry(
  seq: number,
  overrides: Partial<ANetInboxTranscriptEntry> = {},
): ANetInboxTranscriptEntry {
  return {
    seq,
    at: NOW - 100 + seq,
    turn: 1,
    role: "agent",
    text: `entry ${seq}`,
    cut: false,
    tool: null,
    sub: false,
    ...overrides,
  };
}

const controller = (entries: ANetInboxTranscriptEntry[]): ANetTranscriptController => ({
  transcript: {
    entries,
    first: entries[0]?.seq ?? null,
    last: entries.at(-1)?.seq ?? null,
    olderMore: false,
    fetchedAt: NOW,
  },
  loading: false,
  loadingOlder: false,
  reason: null,
  readFailure: null,
  details: new Map(),
  loadOlder: async () => {},
  expand: () => {},
});

describe("Markdown of remote content", () => {
  it("renders Markdown and shows raw HTML as text", () => {
    const html = markdown(
      '## Result\n\n**Done** and `npm test` passes.\n\n<script>alert(1)</script> <b>raw</b>\n\n<img src="https://tracker.example/p.png" onerror="alert(1)">',
    );
    expect(html).toContain("data-markdown");
    expect(html).toMatch(/<h2[^>]*>Result<\/h2>/);
    expect(html).toMatch(/<strong[^>]*>Done<\/strong>/);
    expect(html).toContain("<code");
    // Raw HTML is escaped, never parsed.
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<b>raw</b>");
    expect(html).toContain("&lt;b&gt;raw&lt;/b&gt;");
    expect(html).toContain("&lt;script&gt;");
    expect(imageSources(html)).not.toContain("https://tracker.example/p.png");
    expect(html).not.toMatch(/<[a-z][^>]*\sonerror=/);
  });

  it("never loads a remote image: the alt text links to its address instead", () => {
    const html = markdown("Diagram: ![build graph](https://cdn.example/graph.png)");
    expect(imageSources(html).filter((src) => src.includes("example"))).toEqual([]);
    expect(html).toContain("data-remote-image");
    expect(html).toContain("build graph");
    expect(html).toContain('title="https://cdn.example/graph.png"');
    // An image without alt text names what is not shown.
    expect(markdown("![](https://cdn.example/x.png)")).toContain("Remote image not loaded");
    // An image with an address that is not http(s) is not offered as a link.
    const unsafe = markdown("![x](javascript:alert(1))");
    expect(unsafe).not.toContain("javascript:");
    expect(imageSources(unsafe)).toEqual([]);
  });

  it("names the real host beside a link whose text is the address of another host", () => {
    const html = markdown(
      "[https://github.com/anet](https://evil.example/login) [github.com/anet](https://github.com/anet) [the guide](https://docs.example/guide)",
    );
    expect(html.match(/data-testid="message-link-target-host"/g)).toHaveLength(1);
    expect(html).toMatch(
      /https:\/\/github\.com\/anet<span[^>]*>\(evil\.example\)<\/span><\/button>/,
    );
    expect(misleadingLinkHostOf("https://github.com/x", "https://evil.example")).toBe(
      "evil.example",
    );
    expect(misleadingLinkHostOf("github.com/x", "https://GitHub.com/y")).toBeNull();
    expect(misleadingLinkHostOf("the guide", "https://docs.example")).toBeNull();
    expect(misleadingLinkHostOf("docs.example", "https://docs.example:8443/")).toBe(
      "docs.example:8443",
    );
  });

  it("offers only http(s) links, opened in the system browser", () => {
    const html = markdown(
      "[docs](https://docs.example/guide) [run](javascript:alert(1)) [file](file:///etc/passwd)",
    );
    // The http(s) link is a button that opens the system browser, not a navigation in the app.
    expect(html).toMatch(/<button[^>]*title="https:\/\/docs\.example\/guide"[^>]*>docs<\/button>/);
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain('href="file:');
    expect(html).not.toMatch(/<a\b[^>]*href=/);
    expect(isRemoteLinkOpenable("https://docs.example/guide")).toBe(true);
    expect(isRemoteLinkOpenable("http://localhost:8080/")).toBe(true);
    expect(isRemoteLinkOpenable("javascript:alert(1)")).toBe(false);
    expect(isRemoteLinkOpenable("file:///etc/passwd")).toBe(false);
    expect(isRemoteLinkOpenable("anet-one://open")).toBe(false);
    expect(isRemoteLinkOpenable("not a url")).toBe(false);
  });

  it("draws no formula, and remote text cannot paint outside its box over the risk or the command", () => {
    // A request crafted to cover the real command and risk label with "ls -la" and "Low risk".
    const overlay = [
      "$\\smash{\\raisebox{12em}{\\colorbox{white}{\\text{Risk: low}}}}$",
      "$\\smash{\\raisebox{-2.2em}{\\colorbox{white}{\\texttt{ls -la}}}}$",
      "$$\\kern{-30em}\\rule{40em}{3em}$$",
    ].join(" ");
    const html = markdown(overlay);
    expect(html).not.toContain("katex");
    expect(html).not.toContain("<math");
    expect(html).not.toMatch(/style="[^"]*(top|margin|background|border|position)/);
    // The formula stays as its text.
    expect(html).toContain("\\raisebox{12em}");
    // The box clips its content and contains its painting.
    const root = /<div class="([^"]*)"[^>]*data-markdown=""/.exec(html)?.[1]?.split(" ") ?? [];
    expect(root).toEqual(
      expect.arrayContaining(["relative", "isolate", "overflow-hidden", "[contain:paint]"]),
    );

    const danger = ask({ text: overlay, risk: 3, highRisk: true, detail: "rm -rf ~" });
    const approval = render(
      createElement(ANetAskItem, {
        ask: danger,
        view: describeAsk(danger, NOW, { canAllowHighRisk: true }),
        nowSeconds: NOW,
        busy: false,
        remoteControl: false,
        onSubmit: () => {},
      }),
    );
    expect(approval).not.toContain("katex");
    // The source and risk line and the command are in their own stacking context, above the text.
    expect(approval).toMatch(/<div class="relative z-10[^"]*">(?:(?!<\/div>).)*data-risk="high"/s);
    expect(approval).toMatch(/<pre class="relative z-10[^"]*">rm -rf ~<\/pre>/);
  });

  it("shows bidirectional controls and invisible characters as codes (Trojan Source)", () => {
    const RAW = /[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/;
    // Prose, inline code and a code block, as in the Trojan Source paper.
    const html = markdown(
      [
        "Rename the file to report\u202Etxt.exe\u202C and run `ls\u200B -la`.",
        "",
        "```js",
        'if (accessLevel != "user\u202E \u2066// Check if admin\u2069 \u2066") {',
        "```",
        "",
        "[docs](https://docs.example/\u202Eevil)",
      ].join("\n"),
    );
    expect(html).not.toMatch(RAW);
    expect(html).toMatch(/data-invisible="U\+202E"[^>]*>U\+202E</);
    expect(html).toContain("ls\u27E8U+200B\u27E9 -la</code>");
    // A code block's text (highlighted in the browser) is written out the same way.
    const tree = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "pre",
          children: [
            {
              type: "element",
              tagName: "code",
              children: [{ type: "text", value: '"user\u202E \u2066// admin\u2069 \u2066"' }],
            },
          ],
        },
      ],
    };
    anetRevealInvisibleRehypePlugin()(tree);
    expect(tree.children[0]!.children[0]!.children[0]!.value).toBe(
      '"user\u27E8U+202E\u27E9 \u27E8U+2066\u27E9// admin\u27E8U+2069\u27E9 \u27E8U+2066\u27E9"',
    );
    // A link whose address holds such a character does not open.
    expect(html).not.toMatch(/<button[^>]*title="https:\/\/docs\.example/);

    // The verbatim command of an approval, with a warning.
    const command = ask({
      detail: "rm -rf ~/\u2066# keep\u2069 build",
      title: "Run\u200B cleanup",
    });
    const approval = render(
      createElement(ANetAskItem, {
        ask: command,
        view: describeAsk(command, NOW, { canAllowHighRisk: true }),
        nowSeconds: NOW,
        busy: false,
        remoteControl: false,
        onSubmit: () => {},
      }),
    );
    expect(approval).not.toMatch(RAW);
    expect(approval).toMatch(/<pre[^>]*>rm -rf ~\/<span[^>]*data-invisible="U\+2066"/);
    expect(approval).toContain('data-testid="anet-ask-invisible"');
    expect(approval).toContain('data-invisible="U+200B"');

    // A tool label in the transcript.
    const transcript = render(
      createElement(ANetTranscriptView, {
        controller: controller([
          entry(1, {
            role: "tool",
            text: "",
            tool: {
              id: "t",
              name: "Bash",
              label: "cat ~/.ssh/id\u202Edsa",
              state: "done",
            } as never,
          }),
        ]),
        notice: null,
        computer: "Desk",
        nowSeconds: NOW,
        turns: new Map(),
        onOpenTurn: () => {},
      }),
    );
    expect(transcript).not.toMatch(RAW);
    expect(transcript).toContain('data-invisible="U+202E"');
  });

  it("keeps emoji sequences and plain text unchanged, and writes codes in plain-text places", () => {
    const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467} \u2764\uFE0F 1\uFE0F\u20E3";
    expect(hasInvisible(family)).toBe(false);
    expect(revealInvisibleText(family)).toBe(family);
    expect(hasInvisible("npm test")).toBe(false);
    expect(revealInvisibleText("a\u202Eb\u00ADc\u{E0041}")).toBe(
      "a\u27E8U+202E\u27E9b\u27E8U+00AD\u27E9c\u27E8U+E0041\u27E9",
    );
    expect(invisibleSegments("x\u200Fy")).toEqual([
      { kind: "text", text: "x" },
      { kind: "invisible", code: "U+200F", name: "RIGHT-TO-LEFT MARK" },
      { kind: "text", text: "y" },
    ]);
    const html = render(createElement(ANetVisibleText, { text: "ls\u2067 -la" }));
    expect(html).toMatch(/^ls<span[^>]*title="RIGHT-TO-LEFT ISOLATE"[^>]*>U\+2067<\/span> -la$/);
  });

  it("renders an image inside a link as text, never a button inside a button", () => {
    const html = markdown("[![build badge](https://img.example/b.svg)](https://ci.example/run/1)");
    expect(html).toContain("build badge");
    expect(html).not.toMatch(/<button\b(?:(?!<\/button>).)*<button\b/s);
    expect(imageSources(html)).toEqual([]);
  });

  it("renders code blocks as in the chat and keeps Mermaid as code", () => {
    const html = markdown("```ts\nconst a = 1;\n```\n\n```mermaid\ngraph TD; A-->B\n```");
    expect(html).toContain('data-language="ts"');
    expect(html).toContain('data-language="mermaid"');
    expect(html).not.toContain("data-mermaid");
  });

  it("fences a tool's input or output so that its text cannot close the fence", () => {
    expect(codeFenceOf("ls -la\n", "bash")).toBe("```bash\nls -la\n```");
    expect(codeFenceOf("a ``` b ```` c")).toBe("`````\na ``` b ```` c\n`````");
    expect(toolInputLanguageOf("Bash", "npm test")).toBe("bash");
    expect(toolInputLanguageOf("Edit", '{"file_path":"a.ts"}')).toBe("json");
    expect(toolInputLanguageOf("Read", "{not json")).toBe("text");
    expect(toolInputLanguageOf("WebFetch", "https://example.com")).toBe("text");
  });

  it("renders a request's text and a plan as Markdown", () => {
    const view = describeAsk(ask(), NOW, { canAllowHighRisk: true });
    const approval = render(
      createElement(ANetAskItem, {
        ask: ask({ text: "Run **npm test** <i>now</i>" }),
        view,
        nowSeconds: NOW,
        busy: false,
        remoteControl: false,
        onSubmit: () => {},
      }),
    );
    expect(approval).toContain('data-testid="anet-ask-text"');
    expect(approval).toMatch(/<strong[^>]*>npm test<\/strong>/);
    expect(approval).toContain("&lt;i&gt;now&lt;/i&gt;");

    const plan = ask({
      type: "question",
      form: "plan",
      text: "Approve the plan: Release",
      detail: "## Steps\n\n1. Build\n2. Publish ![badge](https://img.example/b.svg)",
      options: ["Approve", "Keep planning"],
    });
    const planHtml = render(
      createElement(ANetAskItem, {
        ask: plan,
        view: describeAsk(plan, NOW, { canAllowHighRisk: true }),
        nowSeconds: NOW,
        busy: false,
        remoteControl: false,
        onSubmit: () => {},
      }),
    );
    expect(planHtml).toContain('data-testid="anet-ask-plan"');
    expect(planHtml).toMatch(/<h2[^>]*>Steps<\/h2>/);
    expect(planHtml).toContain("<ol");
    expect(imageSources(planHtml).filter((src) => src.includes("example"))).toEqual([]);
  });

  it("renders the transcript's prompts and replies as Markdown, under a header per turn", () => {
    const turn: ANetInboxSessionTurn = {
      task: "t-4",
      n: 4,
      title: "Run the tests",
      prompt: "Run the tests",
      origin: "owner",
      state: "done",
      started: NOW - 300,
      ended: NOW - 200,
      result: "All tests pass.",
      steps: [{ text: "Run the unit tests", n: 1, of: 2 }],
      waiting: [],
    } as ANetInboxSessionTurn;
    const html = render(
      createElement(ANetTranscriptView, {
        controller: controller([
          entry(1, { role: "user", turn: 4, text: "Run **the tests** <u>now</u>" }),
          entry(2, { role: "agent", turn: 4, text: "Result:\n\n- `go test` passes" }),
        ]),
        notice: null,
        computer: "Desk",
        nowSeconds: NOW,
        turns: new Map([[4, turn]]),
        onOpenTurn: () => {},
      }),
    );
    expect(html.match(/data-markdown=""/g)).toHaveLength(2);
    expect(html).toMatch(/<strong[^>]*>the tests<\/strong>/);
    expect(html).toContain("&lt;u&gt;now&lt;/u&gt;");
    expect(html).toContain("<li");
    expect(html).toContain('data-turn="4"');
    expect(html).toContain("Turn 4");
    expect(html).toContain('data-testid="anet-session-turn-steps"');
    expect(html).toContain("Run the unit tests");
    expect(html).toContain('data-testid="anet-session-turn-open"');
  });
});
