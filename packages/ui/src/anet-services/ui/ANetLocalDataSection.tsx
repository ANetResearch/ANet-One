import { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import type {
  ANetLocalMemoryMatch,
  ANetLocalSectionProps,
  ANetLocalStorage,
} from "@/anet-services/contract.js";
import { InfoHint, TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { Textarea } from "@/components/ui/textarea.js";
import { useANetOneIntl, useRelativeTime } from "@/i18n/IntlProvider.js";
import { useANetLocal, type ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  ANET_LOCAL_MEMORY_TEXT_MAX,
  bytesText,
  memoryTextError,
} from "@/anet-services/domain/diagnostics.js";
import { refusalMessageOf, type ANetLocalConfirmation } from "@/anet-services/domain/services.js";
import { ANetLocalConfirmDialog } from "@/anet-services/ui/ANetLocalConfirmDialog.js";
import {
  ANetLocalLoading,
  ANetLocalSectionFrame,
} from "@/anet-services/ui/ANetLocalSectionFrame.js";
import { ANetLocalField } from "@/anet-services/ui/ANetLocalStatus.js";
import { useMessageText, useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

function StorageCard({ storage }: { storage: ANetLocalStorage | null }) {
  const { intl, locale } = useANetOneIntl();
  return (
    <Card data-testid="anet-local-storage">
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.data.storage.description" })}>
            {intl.formatMessage({ id: "anetServices.data.storage.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {storage === null ? (
          <ANetLocalLoading />
        ) : (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.data.memory" })}>
              {intl.formatMessage(
                { id: "anetServices.data.memoryCount" },
                { count: storage.memory.count, chars: storage.memory.chars },
              )}
            </ANetLocalField>
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.data.files" })}>
              {intl.formatMessage(
                { id: "anetServices.data.filesCount" },
                { count: storage.files.count, size: bytesText(storage.files.bytes, locale) },
              )}
            </ANetLocalField>
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.data.database" })}>
              {bytesText(storage.databaseBytes, locale)}
            </ANetLocalField>
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.data.models" })}>
              {bytesText(storage.modelsBytes, locale)}
            </ANetLocalField>
            {storage.path ? (
              <div className="sm:col-span-2">
                <ANetLocalField label={intl.formatMessage({ id: "anetServices.data.path" })}>
                  <code className="truncate font-mono text-ui-xs" title={storage.path}>
                    {storage.path}
                  </code>
                </ANetLocalField>
              </div>
            ) : null}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

function MemoryCard({
  storage,
  controller,
  onDelete,
}: {
  storage: ANetLocalStorage | null;
  controller: ANetLocalController;
  onDelete: (id: number) => void;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const text = useMessageText();
  const relativeTime = useRelativeTime();
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<readonly ANetLocalMemoryMatch[] | null>(null);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const problem = draft === "" ? null : memoryTextError(draft);
  const busy = controller.pending.has("storage");

  const add = async () => {
    if (memoryTextError(draft) !== null) return;
    if (feedback(await controller.changeStorage({ kind: "memory-add", text: draft.trim() }))) {
      setDraft("");
    }
  };
  const search = async () => {
    const value = query.trim();
    if (value === "") return;
    setSearchNote(null);
    const reply = await controller.searchMemory(value);
    if (reply.kind === "failed") {
      setSearchNote(intl.formatMessage({ id: "anetServices.change.failed" }));
      return;
    }
    if (reply.kind !== "done") return;
    if (reply.result.outcome === "done") {
      setMatches(reply.result.items);
    } else {
      setMatches(null);
      setSearchNote(text(refusalMessageOf(reply.result.refusal)));
    }
  };

  return (
    <Card data-testid="anet-local-memory">
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.data.memory.description" })}>
            {intl.formatMessage({ id: "anetServices.data.memory.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {controller.readOnly ? null : (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="anet-local-memory-add" className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetServices.data.memory.add" })}
            </Label>
            <Textarea
              id="anet-local-memory-add"
              value={draft}
              rows={2}
              aria-invalid={problem !== null}
              onChange={(event) => setDraft(event.target.value)}
            />
            {problem === "tooLong" ? (
              <p className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage(
                  { id: "anetServices.try.tooLong" },
                  { max: ANET_LOCAL_MEMORY_TEXT_MAX },
                )}
              </p>
            ) : null}
            <Button
              type="button"
              size="sm"
              className="w-fit"
              disabled={busy || draft.trim() === "" || problem !== null}
              data-testid="anet-local-memory-add-submit"
              onClick={() => void add()}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.data.memory.addAction" })}
            </Button>
          </div>
        )}
        {controller.readOnly ? null : (
          <div className="flex flex-col gap-1.5 border-t border-border pt-3">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Label
                htmlFor="anet-local-memory-search"
                className="text-ui-sm text-foreground-subtle"
              >
                {intl.formatMessage({ id: "anetServices.data.memory.search" })}
              </Label>
              <InfoHint>
                {intl.formatMessage({ id: "anetServices.data.memory.searchHint" })}
              </InfoHint>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="anet-local-memory-search"
                className="min-w-0 flex-1"
                value={query}
                placeholder={intl.formatMessage({
                  id: "anetServices.data.memory.searchPlaceholder",
                })}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void search();
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={controller.pending.has("search") || query.trim() === ""}
                data-testid="anet-local-memory-search-run"
                onClick={() => void search()}
              >
                <Search className="size-3.5" aria-hidden="true" />
                {intl.formatMessage({ id: "anetServices.data.memory.searchAction" })}
              </Button>
            </div>
            {searchNote ? <p className="text-ui-sm text-foreground-subtle">{searchNote}</p> : null}
            {matches !== null ? (
              matches.length === 0 ? (
                <p className="text-ui-sm text-foreground-subtle">
                  {intl.formatMessage({ id: "anetServices.data.memory.noMatches" })}
                </p>
              ) : (
                <ul className="flex flex-col gap-1" data-testid="anet-local-memory-matches">
                  {matches.map((match) => (
                    <li key={match.id} className="flex justify-between gap-3 text-ui-sm">
                      <span className="min-w-0 break-words text-foreground">{match.text}</span>
                      <span className="shrink-0 font-mono text-ui-xs text-foreground-subtle">
                        {match.score.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </div>
        )}
        {storage === null ? (
          <ANetLocalLoading />
        ) : storage.memories.length === 0 ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.data.memory.empty" })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border border-t border-border">
            {storage.memories.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-ui-base break-words text-foreground">{item.text}</span>
                  <span className="text-ui-xs text-foreground-subtle">
                    {[item.at !== null ? relativeTime(item.at * 1000) : null, item.source || null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
                {controller.readOnly ? null : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    aria-label={intl.formatMessage({ id: "anetServices.data.delete" })}
                    onClick={() => onDelete(item.id)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function RecordingsCard({
  storage,
  controller,
  onDelete,
}: {
  storage: ANetLocalStorage | null;
  controller: ANetLocalController;
  onDelete: (cid: string, name: string) => void;
}) {
  const { intl, locale } = useANetOneIntl();
  const relativeTime = useRelativeTime();
  return (
    <Card data-testid="anet-local-recordings">
      <CardHeader>
        <CardTitle>
          <TitleWithHint
            hint={intl.formatMessage({ id: "anetServices.data.recordings.description" })}
          >
            {intl.formatMessage({ id: "anetServices.data.recordings.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {storage === null ? (
          <ANetLocalLoading />
        ) : storage.recordings.length === 0 ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.data.recordings.empty" })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {storage.recordings.map((item) => (
              <li key={item.cid} className="flex items-center justify-between gap-3 py-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-ui-base text-foreground">
                    {item.name || item.cid}
                  </span>
                  <span className="text-ui-xs text-foreground-subtle">
                    {[
                      bytesText(item.size, locale),
                      item.mime || null,
                      item.at !== null ? relativeTime(item.at * 1000) : null,
                      item.source || null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
                {controller.readOnly ? null : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={controller.pending.has("storage")}
                    aria-label={intl.formatMessage({ id: "anetServices.data.delete" })}
                    onClick={() => onDelete(item.cid, item.name || item.cid)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * 「数据」分区（specs/anet-local-core-link.md「Data section」）：存储用量、个人记忆（添加、检索试用、
 * 删除）、录音与附件。删除需要确认。手机远控只读。
 */
export function ANetLocalDataSection({ service, active, readOnly = false }: ANetLocalSectionProps) {
  const controller = useANetLocal(service, { section: "data", active, readOnly });
  const feedback = useOutcomeFeedback();
  const [confirmation, setConfirmation] = useState<ANetLocalConfirmation | null>(null);
  const storage = controller.state.storage;
  return (
    <ANetLocalSectionFrame testId="anet-data-section" controller={controller}>
      <StorageCard storage={storage} />
      <MemoryCard
        storage={storage}
        controller={controller}
        onDelete={(id) => setConfirmation({ kind: "delete-memory", id })}
      />
      <RecordingsCard
        storage={storage}
        controller={controller}
        onDelete={(cid, name) => setConfirmation({ kind: "delete-recording", cid, name })}
      />
      <ANetLocalConfirmDialog
        confirmation={confirmation}
        onCancel={() => setConfirmation(null)}
        onConfirm={(confirmed) => {
          setConfirmation(null);
          if (confirmed.kind === "delete-memory") {
            void controller
              .changeStorage({ kind: "memory-delete", id: confirmed.id })
              .then(feedback);
          } else if (confirmed.kind === "delete-recording") {
            void controller
              .changeStorage({ kind: "recording-delete", cid: confirmed.cid })
              .then(feedback);
          }
        }}
      />
    </ANetLocalSectionFrame>
  );
}
