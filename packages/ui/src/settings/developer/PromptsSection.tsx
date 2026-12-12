import { FolderOpen, RotateCcw, Save, Search, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DesktopPromptOverrides, SkillSummary } from "@anet-one/shared";
import type { PromptCatalogView, PromptEntryView } from "@anet-one/shared/prompt-registry";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { Button } from "@/components/ui/button.js";
import { DiffViewer } from "@/components/ui/diff-viewer.js";
import { Input } from "@/components/ui/input.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { Textarea } from "@/components/ui/textarea.js";
import { toast } from "@/components/ui/toast.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import {
  PROMPT_ENTRY_STATE_MESSAGE_IDS,
  bundledSkills,
  checkPromptDraft,
  groupPromptEntries,
  placeholderToken,
  promptComponentMessageId,
  promptEntryState,
  savedPromptText,
} from "@/settings/developer/promptsPageModel.js";

export interface PromptsSectionProps {
  promptOverrides: DesktopPromptOverrides;
  /** Lists the skills of the current workspace; absent when no workspace is open. */
  listSkills?: () => Promise<readonly SkillSummary[]>;
  openInFileManager: (path: string) => Promise<{ success: boolean; error?: string }>;
}

type Selection = { kind: "prompt"; id: string } | { kind: "skill"; path: string };

const USER_SKILLS_LOCATION = "~/.anet-one/skills/<name>/SKILL.md";

function parentDirectory(path: string): string {
  const index = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return index > 0 ? path.slice(0, index) : path;
}

function StateLabel({ label, testId }: { label: string; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className="inline-flex h-5 shrink-0 items-center rounded-md border border-border px-1.5 text-ui-xs font-medium text-foreground"
    >
      {label}
    </span>
  );
}

/**
 * Settings > Developer > Prompts (docs/anet/developer-mode.rst). Shown only in the desktop
 * application while developer mode is on. The list is grouped by component and searchable; a
 * selected prompt shows its description, where it is used, its placeholders and an editor with the
 * default beside it. Saving writes an override file through the Electron main process.
 */
export function PromptsSection({
  promptOverrides,
  listSkills,
  openInFileManager,
}: PromptsSectionProps) {
  const { intl } = useANetOneIntl();
  const [catalog, setCatalog] = useState<PromptCatalogView | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [skills, setSkills] = useState<readonly SkillSummary[] | null>(null);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setCatalog(await promptOverrides.list());
    } catch (error) {
      logger.warn("[settings] failed to read prompt overrides", error);
      setLoadFailed(true);
    }
  }, [promptOverrides]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!listSkills) return;
    let cancelled = false;
    void listSkills()
      .then((result) => {
        if (!cancelled) setSkills(result);
      })
      .catch((error: unknown) => logger.warn("[settings] failed to list skills", error));
    return () => {
      cancelled = true;
    };
  }, [listSkills]);

  const groups = useMemo(
    () => (catalog ? groupPromptEntries(catalog.entries, query) : []),
    [catalog, query],
  );
  const shownSkills = useMemo(() => bundledSkills(skills ?? [], query), [skills, query]);
  const overrideCount = catalog?.entries.filter((entry) => entry.override).length ?? 0;
  const selectedEntry =
    selection?.kind === "prompt"
      ? catalog?.entries.find((entry) => entry.id === selection.id)
      : undefined;
  const selectedSkill =
    selection?.kind === "skill"
      ? skills?.find((skill) => skill.path === selection.path)
      : undefined;

  const replaceEntry = (entry: PromptEntryView) => {
    setCatalog((current) =>
      current
        ? {
            ...current,
            entries: current.entries.map((candidate) =>
              candidate.id === entry.id ? entry : candidate,
            ),
          }
        : current,
    );
  };

  const clearDraft = (id: string) => {
    setDrafts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  if (loadFailed) {
    return (
      <Alert role="alert">
        <AlertDescription className="flex items-center justify-between gap-3">
          {intl.formatMessage({ id: "settings.developer.prompts.loadFailed" })}
          <Button variant="outline" size="sm" onClick={() => void load()}>
            {intl.formatMessage({ id: "settings.developer.prompts.retry" })}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-5" data-testid="settings-developer-prompts">
      <div className="space-y-2 text-ui-base leading-6 text-foreground-subtle">
        <p>{intl.formatMessage({ id: "settings.developer.prompts.intro" })}</p>
        {catalog ? (
          <p className="break-all">
            {intl.formatMessage(
              { id: "settings.developer.prompts.directory" },
              { path: catalog.directory },
            )}
          </p>
        ) : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-foreground-subtle"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={intl.formatMessage({ id: "settings.developer.prompts.search" })}
              aria-label={intl.formatMessage({ id: "settings.developer.prompts.search" })}
              className="pl-7"
              data-testid="settings-developer-prompts-search"
            />
          </div>
          {catalog ? (
            <p className="px-1 text-ui-sm text-foreground-subtle">
              {intl.formatMessage(
                { id: "settings.developer.prompts.summary" },
                { count: catalog.entries.length, overrides: overrideCount },
              )}
            </p>
          ) : (
            <p className="px-1 text-ui-sm text-foreground-subtle" role="status">
              {intl.formatMessage({ id: "settings.developer.prompts.loading" })}
            </p>
          )}
          <nav
            aria-label={intl.formatMessage({ id: "settings.developer.prompts.title" })}
            className="max-h-[36rem] min-h-0 space-y-3 overflow-y-auto rounded-lg border border-border p-1.5"
          >
            {groups.map((group) => {
              const groupLabel = intl.formatMessage({
                id: promptComponentMessageId(group.component),
              });
              return (
                <div key={group.component} role="group" aria-label={groupLabel}>
                  <div className="px-2 pt-1 pb-1 text-ui-sm font-medium text-foreground-subtle">
                    {groupLabel}
                  </div>
                  {group.entries.map((entry) => {
                    const state = promptEntryState(entry);
                    const active = selection?.kind === "prompt" && selection.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        aria-current={active ? "true" : undefined}
                        data-testid={`settings-developer-prompt-${entry.id}`}
                        onClick={() => setSelection({ kind: "prompt", id: entry.id })}
                        className={cn(
                          "flex w-full min-w-0 flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors duration-quick ease-smooth-out hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none",
                          active && "bg-hover",
                        )}
                      >
                        <span className="flex w-full min-w-0 items-center gap-2">
                          <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">
                            {entry.title}
                          </span>
                          {drafts[entry.id] !== undefined ? (
                            <StateLabel
                              label={intl.formatMessage({
                                id: "settings.developer.prompts.state.unsaved",
                              })}
                            />
                          ) : null}
                        </span>
                        <span className="flex w-full min-w-0 items-center gap-2">
                          <span className="min-w-0 flex-1 truncate font-mono text-ui-xs text-foreground-subtle">
                            {entry.id}
                          </span>
                          {state !== "default" ? (
                            <StateLabel
                              label={intl.formatMessage({
                                id: PROMPT_ENTRY_STATE_MESSAGE_IDS[state],
                              })}
                            />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {shownSkills.length > 0 ? (
              <div
                role="group"
                aria-label={intl.formatMessage({ id: promptComponentMessageId("skills") })}
              >
                <div className="px-2 pt-1 pb-1 text-ui-sm font-medium text-foreground-subtle">
                  {intl.formatMessage({ id: promptComponentMessageId("skills") })}
                </div>
                {shownSkills.map((skill) => {
                  const active = selection?.kind === "skill" && selection.path === skill.path;
                  return (
                    <button
                      key={skill.path}
                      type="button"
                      aria-current={active ? "true" : undefined}
                      onClick={() => setSelection({ kind: "skill", path: skill.path })}
                      className={cn(
                        "flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors duration-quick ease-smooth-out hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none",
                        active && "bg-hover",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">
                        {skill.name}
                      </span>
                      <StateLabel
                        label={intl.formatMessage({
                          id: "settings.developer.prompts.state.readOnly",
                        })}
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}
            {catalog && groups.length === 0 && shownSkills.length === 0 ? (
              <p className="px-2 py-3 text-ui-base text-foreground-subtle">
                {intl.formatMessage({ id: "settings.developer.prompts.empty" })}
              </p>
            ) : null}
          </nav>
        </div>
        <div className="min-w-0">
          {selectedEntry ? (
            <PromptDetail
              key={selectedEntry.id}
              entry={selectedEntry}
              draft={drafts[selectedEntry.id]}
              onDraftChange={(text) => {
                setDrafts((current) =>
                  text === savedPromptText(selectedEntry)
                    ? Object.fromEntries(
                        Object.entries(current).filter(([id]) => id !== selectedEntry.id),
                      )
                    : { ...current, [selectedEntry.id]: text },
                );
              }}
              onSaved={(entry) => {
                replaceEntry(entry);
                clearDraft(entry.id);
              }}
              onRestored={() => {
                replaceEntry({ ...selectedEntry, override: undefined });
                clearDraft(selectedEntry.id);
              }}
              promptOverrides={promptOverrides}
            />
          ) : selectedSkill ? (
            <SkillDetail skill={selectedSkill} openInFileManager={openInFileManager} />
          ) : (
            <div className="flex h-full min-h-40 flex-col justify-center gap-3 rounded-lg border border-dashed border-border p-6 text-ui-base text-foreground-subtle">
              <p>{intl.formatMessage({ id: "settings.developer.prompts.select" })}</p>
              <p>{intl.formatMessage({ id: "settings.developer.prompts.skills.intro" })}</p>
              {!listSkills ? (
                <p>{intl.formatMessage({ id: "settings.developer.prompts.skills.noWorkspace" })}</p>
              ) : skills !== null && bundledSkills(skills, "").length === 0 ? (
                <p>{intl.formatMessage({ id: "settings.developer.prompts.skills.empty" })}</p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-ui-sm font-medium text-foreground-subtle">{label}</dt>
      <dd className="min-w-0 text-ui-base text-foreground">{children}</dd>
    </div>
  );
}

function TextDiff({
  before,
  after,
  beforeName,
  afterName,
}: {
  before: string;
  after: string;
  beforeName: string;
  afterName: string;
}) {
  const { intl } = useANetOneIntl();
  const files = useMemo(
    () => ({
      oldFile: { name: beforeName, contents: before },
      newFile: { name: afterName, contents: after },
    }),
    [after, afterName, before, beforeName],
  );
  if (before === after) {
    return (
      <p className="rounded-lg border border-border px-3 py-2 text-ui-base text-foreground-subtle">
        {intl.formatMessage({ id: "settings.developer.prompts.noChanges" })}
      </p>
    );
  }
  return (
    <div className="max-h-[32rem] overflow-auto rounded-lg border border-border">
      <DiffViewer oldFile={files.oldFile} newFile={files.newFile} diffClassName="block" />
    </div>
  );
}

function PromptDetail({
  entry,
  draft,
  onDraftChange,
  onSaved,
  onRestored,
  promptOverrides,
}: {
  entry: PromptEntryView;
  draft: string | undefined;
  onDraftChange: (text: string) => void;
  onSaved: (entry: PromptEntryView) => void;
  onRestored: () => void;
  promptOverrides: DesktopPromptOverrides;
}) {
  const { intl } = useANetOneIntl();
  const saved = savedPromptText(entry);
  const text = draft ?? saved;
  const dirty = draft !== undefined && draft !== saved;
  const check = checkPromptDraft(entry, text);
  const state = promptEntryState(entry);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const override = entry.override;
  const names = (values: readonly string[]) => values.map(placeholderToken).join(", ");

  const save = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const result = await promptOverrides.save(entry.id, text);
      if (result.ok) {
        setRejected(false);
        setStatus(
          intl.formatMessage({
            id: result.entry.override
              ? "settings.developer.prompts.saved"
              : "settings.developer.prompts.savedDefault",
          }),
        );
        onSaved(result.entry);
      } else if (result.code === "placeholders") {
        setRejected(true);
      } else {
        toast(intl.formatMessage({ id: "settings.developer.prompts.saveFailed" }));
      }
    } catch (error) {
      logger.warn("[settings] failed to save prompt override", error);
      toast(intl.formatMessage({ id: "settings.developer.prompts.saveFailed" }));
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const result = await promptOverrides.restore(entry.id);
      if (result.ok) {
        setRejected(false);
        setStatus(intl.formatMessage({ id: "settings.developer.prompts.restored" }));
        onRestored();
      } else {
        toast(intl.formatMessage({ id: "settings.developer.prompts.restoreFailed" }));
      }
    } catch (error) {
      logger.warn("[settings] failed to restore prompt default", error);
      toast(intl.formatMessage({ id: "settings.developer.prompts.restoreFailed" }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      className="space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-quick motion-safe:ease-smooth-out"
      data-testid="settings-developer-prompt-detail"
      aria-labelledby="settings-developer-prompt-title"
    >
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            id="settings-developer-prompt-title"
            className="text-ui-lg font-semibold text-foreground"
          >
            {entry.title}
          </h3>
          <StateLabel
            testId="settings-developer-prompt-state"
            label={intl.formatMessage({ id: PROMPT_ENTRY_STATE_MESSAGE_IDS[state] })}
          />
        </div>
        <p className="text-ui-base leading-6 text-foreground-subtle">{entry.description}</p>
      </header>
      <dl className="space-y-2">
        <MetaRow label={intl.formatMessage({ id: "settings.developer.prompts.id" })}>
          <code className="font-mono text-ui-sm">{entry.id}</code>
        </MetaRow>
        <MetaRow label={intl.formatMessage({ id: "settings.developer.prompts.usedIn" })}>
          <ul className="space-y-0.5">
            {entry.usedIn.map((path) => (
              <li key={path} className="font-mono text-ui-sm break-all">
                {path}
              </li>
            ))}
          </ul>
        </MetaRow>
        <MetaRow label={intl.formatMessage({ id: "settings.developer.prompts.placeholders" })}>
          {entry.placeholders.length > 0 ? (
            <div className="space-y-1">
              <div className="flex flex-wrap gap-1.5">
                {entry.placeholders.map((name) => (
                  <code
                    key={name}
                    className="rounded-md border border-border px-1.5 py-0.5 font-mono text-ui-sm"
                  >
                    {placeholderToken(name)}
                  </code>
                ))}
              </div>
              <p className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage(
                  { id: "settings.developer.prompts.placeholdersHint" },
                  { example: placeholderToken("name") },
                )}
              </p>
            </div>
          ) : (
            <span className="text-foreground-subtle">
              {intl.formatMessage({ id: "settings.developer.prompts.placeholdersNone" })}
            </span>
          )}
        </MetaRow>
      </dl>

      {state === "earlier" ? (
        <Alert role="status">
          <AlertDescription>
            {intl.formatMessage({ id: "settings.developer.prompts.notice.earlier" })}
          </AlertDescription>
        </Alert>
      ) : state === "unknownBase" ? (
        <Alert role="status">
          <AlertDescription>
            {intl.formatMessage({ id: "settings.developer.prompts.notice.unknownBase" })}
          </AlertDescription>
        </Alert>
      ) : state === "notApplied" ? (
        <Alert role="status">
          <AlertDescription>
            {intl.formatMessage({ id: "settings.developer.prompts.notice.notApplied" })}
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs defaultValue={state === "earlier" ? "threeWay" : "edit"}>
        <TabsList>
          <TabsTrigger value="edit">
            {intl.formatMessage({ id: "settings.developer.prompts.view.edit" })}
          </TabsTrigger>
          <TabsTrigger value="diff">
            {intl.formatMessage({ id: "settings.developer.prompts.view.diff" })}
          </TabsTrigger>
          <TabsTrigger value="default">
            {intl.formatMessage({ id: "settings.developer.prompts.view.default" })}
          </TabsTrigger>
          {state === "earlier" ? (
            <TabsTrigger value="threeWay" data-testid="settings-developer-prompt-three-way">
              {intl.formatMessage({ id: "settings.developer.prompts.view.threeWay" })}
            </TabsTrigger>
          ) : null}
        </TabsList>
        <TabsContent value="edit" className="space-y-2">
          <Textarea
            aria-label={intl.formatMessage({ id: "settings.developer.prompts.editor" })}
            aria-invalid={!check.ok || undefined}
            data-testid="settings-developer-prompt-editor"
            spellCheck={false}
            value={text}
            onChange={(event) => {
              setStatus(null);
              setRejected(false);
              onDraftChange(event.target.value);
            }}
            className="field-sizing-fixed h-[28rem] resize-y font-mono text-ui-sm leading-5"
          />
          {!check.ok ? (
            <div
              className="space-y-0.5 text-ui-sm text-foreground"
              role={rejected ? "alert" : "status"}
              data-testid="settings-developer-prompt-placeholder-check"
            >
              {rejected ? (
                <p className="font-medium">
                  {intl.formatMessage({ id: "settings.developer.prompts.invalid" })}
                </p>
              ) : null}
              {check.missing.length > 0 ? (
                <p>
                  {intl.formatMessage(
                    { id: "settings.developer.prompts.missing" },
                    { names: names(check.missing) },
                  )}
                </p>
              ) : null}
              {check.unknown.length > 0 ? (
                <p>
                  {intl.formatMessage(
                    { id: "settings.developer.prompts.unknown" },
                    { names: names(check.unknown) },
                  )}
                </p>
              ) : null}
            </div>
          ) : null}
        </TabsContent>
        <TabsContent value="diff">
          <TextDiff
            before={entry.defaultText}
            after={text}
            beforeName={`${entry.id}.default.md`}
            afterName={`${entry.id}.md`}
          />
        </TabsContent>
        <TabsContent value="default">
          <pre className="max-h-[32rem] overflow-auto rounded-lg border border-border bg-surface p-3 font-mono text-ui-sm leading-5 whitespace-pre-wrap text-foreground">
            {entry.defaultText}
          </pre>
        </TabsContent>
        {state === "earlier" && override ? (
          <TabsContent value="threeWay" className="space-y-4">
            {override.baseText !== undefined ? (
              <>
                <section className="space-y-1.5">
                  <h4 className="text-ui-sm font-medium text-foreground-subtle">
                    {intl.formatMessage({
                      id: "settings.developer.prompts.threeWay.defaultChanges",
                    })}
                  </h4>
                  <TextDiff
                    before={override.baseText}
                    after={entry.defaultText}
                    beforeName={`${entry.id}.earlier-default.md`}
                    afterName={`${entry.id}.default.md`}
                  />
                </section>
                <section className="space-y-1.5">
                  <h4 className="text-ui-sm font-medium text-foreground-subtle">
                    {intl.formatMessage({
                      id: "settings.developer.prompts.threeWay.overrideChanges",
                    })}
                  </h4>
                  <TextDiff
                    before={override.baseText}
                    after={text}
                    beforeName={`${entry.id}.earlier-default.md`}
                    afterName={`${entry.id}.md`}
                  />
                </section>
              </>
            ) : (
              <p className="text-ui-base text-foreground-subtle">
                {intl.formatMessage({ id: "settings.developer.prompts.threeWay.unavailable" })}
              </p>
            )}
            <section className="space-y-1.5">
              <h4 className="text-ui-sm font-medium text-foreground-subtle">
                {intl.formatMessage({ id: "settings.developer.prompts.threeWay.current" })}
              </h4>
              <TextDiff
                before={entry.defaultText}
                after={text}
                beforeName={`${entry.id}.default.md`}
                afterName={`${entry.id}.md`}
              />
            </section>
          </TabsContent>
        ) : null}
      </Tabs>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          data-testid="settings-developer-prompt-save"
          // An override based on an earlier or unrecorded default can be saved unchanged: saving
          // records the current default as its base.
          disabled={busy || !(dirty || state === "earlier" || state === "unknownBase")}
          onClick={() => void save()}
        >
          <Save aria-hidden="true" />
          {intl.formatMessage({ id: "settings.developer.prompts.save" })}
        </Button>
        <Button
          variant="outline"
          data-testid="settings-developer-prompt-discard"
          disabled={busy || !dirty}
          onClick={() => {
            setStatus(null);
            setRejected(false);
            onDraftChange(saved);
          }}
        >
          <Undo2 aria-hidden="true" />
          {intl.formatMessage({ id: "settings.developer.prompts.discard" })}
        </Button>
        <Button
          variant="outline"
          data-testid="settings-developer-prompt-restore"
          disabled={busy || !override}
          onClick={() => setRestoreOpen(true)}
        >
          <RotateCcw aria-hidden="true" />
          {intl.formatMessage({ id: "settings.developer.prompts.restore" })}
        </Button>
        {status ? (
          <p
            role="status"
            data-testid="settings-developer-prompt-status"
            className="text-ui-sm text-foreground-subtle motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-quick motion-safe:ease-smooth-out"
          >
            {status}
          </p>
        ) : null}
      </div>

      <AlertDialog open={restoreOpen} onOpenChange={setRestoreOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage({ id: "settings.developer.prompts.restoreConfirm.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "settings.developer.prompts.restoreConfirm.description" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "settings.developer.prompts.restoreConfirm.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setRestoreOpen(false);
                void restore();
              }}
            >
              {intl.formatMessage({ id: "settings.developer.prompts.restoreConfirm.action" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}

function SkillDetail({
  skill,
  openInFileManager,
}: {
  skill: SkillSummary;
  openInFileManager: PromptsSectionProps["openInFileManager"];
}) {
  const { intl } = useANetOneIntl();
  return (
    <article
      className="space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-quick motion-safe:ease-smooth-out"
      aria-labelledby="settings-developer-skill-title"
    >
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            id="settings-developer-skill-title"
            className="text-ui-lg font-semibold text-foreground"
          >
            {skill.name}
          </h3>
          <StateLabel
            label={intl.formatMessage({ id: "settings.developer.prompts.state.readOnly" })}
          />
        </div>
        <p className="text-ui-base leading-6 text-foreground-subtle">{skill.description}</p>
      </header>
      <dl className="space-y-2">
        {skill.pluginName ? (
          <MetaRow label={intl.formatMessage({ id: "settings.developer.prompts.skills.plugin" })}>
            {skill.pluginName}
          </MetaRow>
        ) : null}
        <MetaRow label={intl.formatMessage({ id: "settings.developer.prompts.skills.path" })}>
          <span className="font-mono text-ui-sm break-all">{skill.path}</span>
        </MetaRow>
      </dl>
      <p className="text-ui-sm leading-5 text-foreground-subtle">
        {intl.formatMessage(
          { id: "settings.developer.prompts.skills.overrideNote" },
          { path: USER_SKILLS_LOCATION },
        )}
      </p>
      <Button
        variant="outline"
        onClick={() => {
          void openInFileManager(parentDirectory(skill.path))
            .then((result) => {
              if (!result.success) {
                toast(intl.formatMessage({ id: "settings.developer.prompts.skills.openFailed" }));
              }
            })
            .catch(() =>
              toast(intl.formatMessage({ id: "settings.developer.prompts.skills.openFailed" })),
            );
        }}
      >
        <FolderOpen aria-hidden="true" />
        {intl.formatMessage({ id: "settings.developer.prompts.skills.openFolder" })}
      </Button>
      <section className="space-y-1.5">
        <h4 className="text-ui-sm font-medium text-foreground-subtle">
          {intl.formatMessage({ id: "settings.developer.prompts.skills.text" })}
        </h4>
        <pre className="max-h-[32rem] overflow-auto rounded-lg border border-border bg-surface p-3 font-mono text-ui-sm leading-5 whitespace-pre-wrap text-foreground">
          {skill.body}
        </pre>
      </section>
    </article>
  );
}
