import { SendHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { ANetInboxPanel, ANetInboxDevice } from "@/anet-link/contract.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Textarea } from "@/components/ui/textarea.js";
import { toast } from "@/components/ui/toast.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl, useRelativeTime, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import { ANetMarkdown } from "@/anet-link/ui/ANetMarkdown.js";
import {
  ANET_MESSAGE_MAX_CHARACTERS,
  buildConversations,
  buildRecipients,
  checkDraft,
  recipientKeyOf,
  type ANetConversation,
  type ANetConversationEntry,
  type ANetRecipientOption,
} from "@/anet-link/domain/conversations.js";
import { ANetVisibleText } from "@/anet-link/ui/ANetVisibleText.js";

/** 有专门标签的消息类型；文字、快捷回复与本人的提问不加标签。 */
const LABELLED_KINDS = new Set(["notice", "result", "status", "ask", "task", "voice"]);
const KNOWN_PROGRESS = new Set(["queued", "running", "waiting", "done", "failed", "cancelled"]);

function recipientLabel(option: ANetRecipientOption, intl: IntlInstance): string {
  switch (option.target) {
    case "local-agent":
    case "upstream-agent":
      return intl.formatMessage({ id: "anetLink.compose.agentOn" }, { name: option.name });
    case "devices":
      return intl.formatMessage({ id: "anetLink.compose.devices" });
  }
}

function progressText(
  progress: NonNullable<ANetConversationEntry["progress"]>,
  intl: IntlInstance,
) {
  const state = KNOWN_PROGRESS.has(progress.state)
    ? intl.formatMessage({ id: `anetLink.progress.${progress.state}` })
    : progress.state;
  return progress.step ? `${state}: ${progress.step}` : state;
}

function EntryRow({ entry, nowMs }: { entry: ANetConversationEntry; nowMs: number }) {
  const { intl } = useANetOneIntl();
  const relativeTime = useRelativeTime();
  const author =
    entry.author ??
    intl.formatMessage({
      id: entry.from === "owner" ? "anetLink.conversations.you" : "anetLink.conversations.agent",
    });
  const body =
    entry.text.trim() !== ""
      ? entry.text
      : entry.kind === "voice"
        ? intl.formatMessage({ id: "anetLink.conversations.kind.voice" })
        : "";
  return (
    <li
      className={cn(
        "flex min-w-0 flex-col gap-0.5 rounded-lg px-3 py-2",
        entry.from === "owner" ? "bg-surface" : "",
      )}
      data-testid="anet-message"
      data-from={entry.from}
    >
      <div className="flex min-w-0 items-center gap-2 text-ui-sm text-foreground-subtle">
        <span className="min-w-0 truncate font-medium text-foreground">{author}</span>
        {LABELLED_KINDS.has(entry.kind) ? (
          <span className="shrink-0">
            {intl.formatMessage({ id: `anetLink.conversations.kind.${entry.kind}` })}
          </span>
        ) : null}
        <span className="ml-auto shrink-0">{relativeTime(entry.receivedMs, nowMs)}</span>
      </div>
      {entry.title ? (
        <p className="text-ui-base font-medium text-foreground">
          <ANetVisibleText text={entry.title} />
        </p>
      ) : null}
      {body ? <ANetMarkdown className="text-foreground" text={body} /> : null}
      {entry.progress ? (
        <p className="text-ui-sm text-foreground-subtle">{progressText(entry.progress, intl)}</p>
      ) : null}
    </li>
  );
}

function ConversationList({
  conversations,
  selectedKey,
  onSelect,
}: {
  conversations: readonly ANetConversation[];
  selectedKey: string;
  onSelect: (key: string) => void;
}) {
  const { intl } = useANetOneIntl();
  return (
    <nav
      aria-label={intl.formatMessage({ id: "anetLink.conversations.list" })}
      className="flex min-w-0 flex-col gap-0.5 md:w-56 md:shrink-0"
    >
      {conversations.map((conversation) => {
        const selected = conversation.key === selectedKey;
        return (
          <Button
            key={conversation.key}
            type="button"
            variant="ghost"
            size="lg"
            aria-pressed={selected}
            className={cn(
              "h-auto w-full flex-col items-start gap-0 py-1.5 text-left",
              selected ? "bg-selected" : "",
            )}
            data-testid="anet-conversation"
            onClick={() => onSelect(conversation.key)}
          >
            <span className="w-full truncate text-ui-base text-foreground">
              <ANetVisibleText text={conversation.title} />
            </span>
            <span className="w-full truncate text-ui-sm text-foreground-subtle">
              {conversation.inbox === ""
                ? intl.formatMessage({ id: "anetLink.conversations.thisComputer" })
                : intl.formatMessage({ id: "anetLink.conversations.otherInbox" })}
            </span>
          </Button>
        );
      })}
    </nav>
  );
}

function Composer({
  panel,
  defaultRecipientKey,
  send,
}: {
  panel: ANetInboxPanel;
  defaultRecipientKey: string;
  send: ANetInboxController["send"];
}) {
  const { intl } = useANetOneIntl();
  const recipients = useMemo(() => buildRecipients(panel), [panel]);
  // 手动选择只对选择时的会话有效：切换会话后接收方重新跟随会话。
  const [chosen, setChosen] = useState<{ key: string; base: string } | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const chosenKey = chosen && chosen.base === defaultRecipientKey ? chosen.key : null;
  const recipient =
    recipients.find((option) => option.key === chosenKey) ??
    recipients.find((option) => option.key === defaultRecipientKey) ??
    recipients[0]!;
  const check = checkDraft(draft);

  const submit = async () => {
    if (!check.ok || sending) return;
    setSending(true);
    const outcome = await send(recipient.recipient, check.text);
    setSending(false);
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.compose.failed" }));
      return;
    }
    if (outcome.kind !== "done") return;
    const result = outcome.result;
    if (result.outcome === "refused") {
      toast(
        intl.formatMessage(
          { id: "anetLink.compose.refused" },
          { reason: result.reason ?? "unknown" },
        ),
      );
      return;
    }
    setDraft("");
    toast(
      result.devices !== null
        ? intl.formatMessage({ id: "anetLink.compose.sentToDevices" }, { count: result.devices })
        : intl.formatMessage({ id: "anetLink.compose.sent" }),
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3" data-testid="anet-composer">
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetLink.compose.to" })}
        </span>
        <Select
          value={recipient.key}
          onValueChange={(key) => setChosen({ key, base: defaultRecipientKey })}
        >
          <SelectTrigger
            size="sm"
            className="min-w-0 flex-1 sm:max-w-80"
            aria-label={intl.formatMessage({ id: "anetLink.compose.to" })}
            data-testid="anet-recipient"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {recipients.map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {recipientLabel(option, intl)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={intl.formatMessage({ id: "anetLink.compose.placeholder" })}
        aria-label={intl.formatMessage({ id: "anetLink.compose.placeholder" })}
        aria-invalid={!check.ok && check.reason === "too-long"}
        className="max-h-40 min-h-16"
        data-testid="anet-draft"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-ui-sm text-foreground-subtle">
          {!check.ok && check.reason === "too-long"
            ? intl.formatMessage(
                { id: "anetLink.compose.tooLong" },
                { max: ANET_MESSAGE_MAX_CHARACTERS },
              )
            : null}
        </span>
        <Button
          type="button"
          size="lg"
          disabled={!check.ok || sending}
          data-testid="anet-send"
          onClick={() => void submit()}
        >
          {sending ? (
            <Spinner className="size-3.5" />
          ) : (
            <SendHorizontal className="size-3.5" aria-hidden="true" />
          )}
          {intl.formatMessage({ id: "anetLink.compose.send" })}
        </Button>
      </div>
    </div>
  );
}

/** 与 Agent 的会话：左侧会话列表，右侧最近消息与消息框。 */
export function ANetConversationsSection({
  panel,
  devices,
  selfAid,
  nowSeconds,
  send,
}: {
  panel: ANetInboxPanel | null;
  devices: readonly ANetInboxDevice[] | null;
  selfAid: string | null;
  nowSeconds: number;
  send: ANetInboxController["send"];
}) {
  const { intl } = useANetOneIntl();
  const conversations = useMemo(
    () => (panel ? buildConversations({ panel, devices, selfAid }) : null),
    [panel, devices, selfAid],
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected =
    conversations?.find((conversation) => conversation.key === selectedKey) ??
    conversations?.[0] ??
    null;
  const listRef = useRef<HTMLOListElement>(null);
  const lastEntryKey = selected?.entries.at(-1)?.key ?? null;
  useEffect(() => {
    const list = listRef.current;
    if (list && lastEntryKey) list.scrollTop = list.scrollHeight;
  }, [lastEntryKey]);

  return (
    <Card data-testid="anet-conversations">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "anetLink.conversations.title" })}</CardTitle>
      </CardHeader>
      <CardContent>
        {panel === null || conversations === null ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetLink.conversations.loading" })}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {conversations.length === 0 ? (
              <p className="text-ui-base text-foreground-subtle">
                {intl.formatMessage({ id: "anetLink.conversations.empty" })}
              </p>
            ) : (
              <div className="flex min-w-0 flex-col gap-3 md:flex-row">
                <ConversationList
                  conversations={conversations}
                  selectedKey={selected?.key ?? ""}
                  onSelect={setSelectedKey}
                />
                <ol
                  ref={listRef}
                  className="flex max-h-96 min-w-0 flex-1 flex-col gap-1 overflow-y-auto"
                  aria-label={selected?.title}
                >
                  {selected && selected.entries.length > 0 ? (
                    selected.entries.map((entry) => (
                      <EntryRow key={entry.key} entry={entry} nowMs={nowSeconds * 1000} />
                    ))
                  ) : (
                    <li className="px-3 py-2 text-ui-base text-foreground-subtle">
                      {intl.formatMessage({ id: "anetLink.conversations.noEntries" })}
                    </li>
                  )}
                </ol>
              </div>
            )}
            <Composer
              panel={panel}
              defaultRecipientKey={recipientKeyOf(selected?.inbox ?? "")}
              send={send}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
