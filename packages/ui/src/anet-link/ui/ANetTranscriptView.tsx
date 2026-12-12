import {
  Ban,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleX,
  ListTree,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type {
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptToolState,
} from "@/anet-link/contract.js";
import { InfoHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { LightweightDiffPreview } from "@/components/ui/lightweight-diff-preview.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetTranscriptController } from "@/anet-link/app/useANetTranscript.js";
import {
  ANET_INBOX_TRANSCRIPTS_COMMAND,
  diffLinesOf,
  transcriptItemsOf,
  type ANetTranscriptNotice,
} from "@/anet-link/domain/sessions.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";
import { useClockTime } from "@/anet-link/ui/ANetSessionStatus.js";

const TOOL_ICON: Record<ANetInboxTranscriptToolState, LucideIcon> = {
  running: LoaderCircle,
  done: CircleCheck,
  error: CircleX,
  denied: Ban,
};

/** Near the top or the bottom of the scrolled list, in pixels. */
const EDGE_PX = 48;
const DIFF_SETTINGS = { fontSizePx: 12, showLineNumbers: false, wrapLongLines: true } as const;

/** The line shown instead of the transcript; for a switch that is off, how to turn it on. */
export function ANetTranscriptNoticeLine({
  notice,
  computer,
}: {
  notice: ANetTranscriptNotice;
  computer: string;
}) {
  const { intl } = useANetOneIntl();
  if (notice !== "off") {
    return (
      <p
        className="text-ui-base text-foreground-subtle"
        data-testid="anet-transcript-notice"
        data-notice={notice}
      >
        {intl.formatMessage({ id: `anetLink.sessions.transcript.${notice}` }, { computer })}
      </p>
    );
  }
  return (
    <p
      className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-ui-base text-foreground-subtle"
      data-testid="anet-transcript-notice"
      data-notice="off"
    >
      <span>
        {intl.formatMessage(
          { id: "anetLink.sessions.transcript.off" },
          { computer, command: ANET_INBOX_TRANSCRIPTS_COMMAND },
        )}
      </span>
      <ANetCopyButton
        value={ANET_INBOX_TRANSCRIPTS_COMMAND}
        copyLabelId="anetLink.offline.copyCommand"
        copiedLabelId="anetLink.offline.commandCopied"
        testId="anet-transcript-copy-command"
        compact
      />
      <InfoHint>{intl.formatMessage({ id: "anetLink.sessions.transcript.offHint" })}</InfoHint>
    </p>
  );
}

function EntryDetail({ controller, seq }: { controller: ANetTranscriptController; seq: number }) {
  const { intl } = useANetOneIntl();
  const view = controller.details.get(seq);
  if (!view || view.loading) {
    return (
      <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
        <Spinner className="size-3.5" />
        {intl.formatMessage({ id: "anetLink.sessions.transcript.entry.loading" })}
      </div>
    );
  }
  const detail = view.detail;
  if (!detail) {
    return (
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "anetLink.sessions.transcript.entry.failed" })}
      </p>
    );
  }
  const heading = (id: string) => (
    <p className="text-ui-xs font-medium text-foreground-subtle">{intl.formatMessage({ id })}</p>
  );
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="anet-transcript-entry-detail">
      {detail.diff ? (
        <div className="flex min-w-0 flex-col gap-1">
          {heading("anetLink.sessions.transcript.entry.diff")}
          <LightweightDiffPreview
            className="max-h-72 rounded-lg border border-border"
            codePreviewSettings={DIFF_SETTINGS}
            lines={diffLinesOf(detail.diff)}
            data-testid="anet-transcript-diff"
          />
        </div>
      ) : detail.input ? (
        <div className="flex min-w-0 flex-col gap-1">
          {heading("anetLink.sessions.transcript.entry.input")}
          <pre className="max-h-60 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 font-mono text-ui-sm break-words whitespace-pre-wrap text-foreground">
            {detail.input}
          </pre>
          {detail.inputCut ? (
            <p className="text-ui-xs text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.sessions.transcript.entry.inputCut" })}
            </p>
          ) : null}
        </div>
      ) : null}
      {detail.output ? (
        <div className="flex min-w-0 flex-col gap-1">
          {heading("anetLink.sessions.transcript.entry.output")}
          <pre className="max-h-60 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 font-mono text-ui-sm break-words whitespace-pre-wrap text-foreground">
            {detail.output}
          </pre>
        </div>
      ) : (
        <p className="flex items-center gap-1.5 text-ui-xs text-foreground-subtle">
          {intl.formatMessage({ id: "anetLink.sessions.transcript.entry.outputHidden" })}
          <InfoHint>
            {intl.formatMessage({ id: "anetLink.sessions.transcript.entry.outputHiddenHint" })}
          </InfoHint>
        </p>
      )}
    </div>
  );
}

/** Subagent entries, folded; one line each when unfolded. */
function SubagentFold({
  entries,
  controller,
}: {
  entries: readonly ANetInboxTranscriptEntry[];
  controller: ANetTranscriptController;
}) {
  const { intl } = useANetOneIntl();
  const [open, setOpen] = useState(false);
  if (entries.length === 0) return null;
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <div className="flex min-w-0 flex-col gap-1.5" data-testid="anet-transcript-subagent">
      <button
        type="button"
        className="inline-flex w-fit items-center gap-1.5 rounded-md px-1 text-ui-sm text-foreground-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Chevron className="size-3.5" aria-hidden="true" />
        <ListTree className="size-3.5" aria-hidden="true" />
        {intl.formatMessage(
          { id: "anetLink.sessions.transcript.subagent" },
          { count: entries.length },
        )}
      </button>
      {open ? (
        <ul className="ml-3 flex min-w-0 flex-col gap-1.5 border-l border-border pl-3">
          {entries.map((entry) => (
            <EntryItem key={entry.seq} entry={entry} sub={[]} controller={controller} compact />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ToolEntry({
  entry,
  sub,
  controller,
}: {
  entry: ANetInboxTranscriptEntry;
  sub: readonly ANetInboxTranscriptEntry[];
  controller: ANetTranscriptController;
}) {
  const { intl } = useANetOneIntl();
  const [open, setOpen] = useState(false);
  const tool = entry.tool!;
  const Icon = TOOL_ICON[tool.state];
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <button
        type="button"
        className="flex w-full min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-ui-sm text-foreground-subtle transition-colors duration-fast ease-smooth-out hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={open}
        onClick={() => {
          if (!open) controller.expand(entry.seq);
          setOpen((value) => !value);
        }}
        data-testid="anet-transcript-tool"
        data-state={tool.state}
      >
        <Chevron className="size-3.5 shrink-0" aria-hidden="true" />
        <Icon
          className={`size-3.5 shrink-0 ${tool.state === "running" ? "motion-safe:animate-spin" : ""}`}
          aria-hidden="true"
        />
        <span className="sr-only">
          {intl.formatMessage({ id: `anetLink.sessions.transcript.tool.${tool.state}` })}
        </span>
        <span className="shrink-0 font-medium text-foreground">{tool.name}</span>
        {tool.label ? <span className="min-w-0 truncate font-mono">{tool.label}</span> : null}
      </button>
      {open ? (
        <div className="ml-5 flex min-w-0 flex-col gap-2">
          <EntryDetail controller={controller} seq={entry.seq} />
        </div>
      ) : null}
      {sub.length > 0 ? (
        <div className="ml-5">
          <SubagentFold entries={sub} controller={controller} />
        </div>
      ) : null}
    </div>
  );
}

function EntryItem({
  entry,
  sub,
  controller,
  compact = false,
}: {
  entry: ANetInboxTranscriptEntry;
  sub: readonly ANetInboxTranscriptEntry[];
  controller: ANetTranscriptController;
  compact?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const cut = entry.cut ? (
    <span className="text-ui-xs text-foreground-subtle">
      {intl.formatMessage({ id: "anetLink.sessions.transcript.cut" })}
    </span>
  ) : null;
  switch (entry.role) {
    case "tool":
      return (
        <li className="min-w-0" data-role="tool">
          <ToolEntry entry={entry} sub={sub} controller={controller} />
        </li>
      );
    case "user":
      return (
        <li className="flex min-w-0 flex-col items-end gap-1" data-role="user">
          <span className="max-w-[85%] rounded-lg bg-surface px-3 py-2 text-ui-base break-words whitespace-pre-wrap text-foreground">
            {entry.text}
          </span>
          {cut}
        </li>
      );
    case "event":
      return (
        <li
          className="flex min-w-0 justify-center text-ui-xs text-foreground-subtle"
          data-role="event"
        >
          <span className="truncate">{entry.text}</span>
        </li>
      );
    default:
      return (
        <li className="flex min-w-0 flex-col gap-1" data-role="agent">
          <span
            className={`min-w-0 break-words whitespace-pre-wrap text-foreground ${compact ? "text-ui-sm" : "text-ui-base"}`}
          >
            {entry.text}
          </span>
          {cut}
        </li>
      );
  }
}

/**
 * The compact transcript of a session (contract 1.2): the newest page first, older pages when the
 * owner scrolls to the top, newer entries appended while the session works. Tool calls are one
 * collapsed line each; expanding one reads its input or edit diff (and output where ANet Inbox
 * shares it). Subagent work is folded under its Task or Agent line.
 */
export function ANetTranscriptView({
  controller,
  notice,
  computer,
  nowSeconds,
}: {
  controller: ANetTranscriptController;
  notice: ANetTranscriptNotice | null;
  /** The computer's name, for the notices. */
  computer: string;
  nowSeconds: number;
}) {
  const { intl } = useANetOneIntl();
  const clock = useClockTime();
  const scroller = useRef<HTMLDivElement | null>(null);
  const atBottom = useRef(true);
  const anchor = useRef<{ height: number; top: number } | null>(null);
  const { transcript } = controller;

  // Older entries keep the visible ones in place; newer ones follow when the list was at the end.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (anchor.current) {
      element.scrollTop = element.scrollHeight - anchor.current.height + anchor.current.top;
      anchor.current = null;
      return;
    }
    if (atBottom.current) element.scrollTop = element.scrollHeight;
  }, [transcript.first, transcript.last]);

  if (notice) return <ANetTranscriptNoticeLine notice={notice} computer={computer} />;

  const loadOlder = () => {
    const element = scroller.current;
    if (element) anchor.current = { height: element.scrollHeight, top: element.scrollTop };
    void controller.loadOlder();
  };
  const items = transcriptItemsOf(transcript.entries);
  const asOf =
    controller.readFailure && transcript.fetchedAt !== null ? (
      <p className="text-ui-sm text-foreground-subtle" data-testid="anet-transcript-as-of">
        {intl.formatMessage(
          { id: "anetLink.sessions.asOf" },
          { time: clock(transcript.fetchedAt, nowSeconds) },
        )}
      </p>
    ) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2" data-testid="anet-transcript">
      {asOf}
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto pr-1"
        onScroll={(event) => {
          const element = event.currentTarget;
          atBottom.current =
            element.scrollHeight - element.scrollTop - element.clientHeight < EDGE_PX;
          if (element.scrollTop < EDGE_PX && transcript.olderMore && !controller.loadingOlder) {
            loadOlder();
          }
        }}
      >
        {transcript.olderMore ? (
          <div className="flex justify-center pb-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={controller.loadingOlder}
              onClick={loadOlder}
              data-testid="anet-transcript-older"
            >
              {controller.loadingOlder ? <Spinner className="size-3" /> : null}
              {intl.formatMessage({ id: "anetLink.sessions.transcript.older" })}
            </Button>
          </div>
        ) : null}
        {controller.loading && transcript.entries.length === 0 ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetLink.sessions.transcript.loading" })}
          </div>
        ) : items.length === 0 ? (
          <p className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.sessions.transcript.empty" })}
          </p>
        ) : (
          <ul className="flex min-w-0 flex-col gap-2.5" data-testid="anet-transcript-entries">
            {items.map((item) => {
              if (item.kind === "turn") {
                return (
                  <li
                    key={item.key}
                    className="flex items-center gap-2 pt-1 text-ui-xs text-foreground-subtle"
                    data-testid="anet-transcript-turn"
                  >
                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                    {intl.formatMessage({ id: "anetLink.sessions.turn" }, { n: item.turn })}
                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                  </li>
                );
              }
              if (item.kind === "sub") {
                return (
                  <li key={item.key} className="min-w-0">
                    <SubagentFold entries={item.entries} controller={controller} />
                  </li>
                );
              }
              return (
                <EntryItem
                  key={item.key}
                  entry={item.entry}
                  sub={item.sub}
                  controller={controller}
                />
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
