import { useMemo } from "react";
import { DiffViewer } from "@/components/ui/diff-viewer.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/**
 * Parts shared by Settings > Developer > Prompts and its Export and Import dialogs
 * (docs/anet/developer-mode.rst): the state label, the text comparison and the three-way
 * comparison of an override written against an earlier default.
 */

export function StateLabel({ label, testId }: { label: string; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className="inline-flex h-5 shrink-0 items-center rounded-md border border-border px-1.5 text-ui-xs font-medium text-foreground"
    >
      {label}
    </span>
  );
}

export function TextDiff({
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

/**
 * The default at the time of editing (`baseText`, when it was kept) compared with the current
 * default and with the text, and the current default compared with the text.
 */
export function ThreeWayComparison({
  id,
  baseText,
  defaultText,
  text,
}: {
  id: string;
  baseText: string | undefined;
  defaultText: string;
  text: string;
}) {
  const { intl } = useANetOneIntl();
  return (
    <>
      {baseText !== undefined ? (
        <>
          <section className="space-y-1.5">
            <h4 className="text-ui-sm font-medium text-foreground-subtle">
              {intl.formatMessage({ id: "settings.developer.prompts.threeWay.defaultChanges" })}
            </h4>
            <TextDiff
              before={baseText}
              after={defaultText}
              beforeName={`${id}.earlier-default.md`}
              afterName={`${id}.default.md`}
            />
          </section>
          <section className="space-y-1.5">
            <h4 className="text-ui-sm font-medium text-foreground-subtle">
              {intl.formatMessage({ id: "settings.developer.prompts.threeWay.overrideChanges" })}
            </h4>
            <TextDiff
              before={baseText}
              after={text}
              beforeName={`${id}.earlier-default.md`}
              afterName={`${id}.md`}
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
          before={defaultText}
          after={text}
          beforeName={`${id}.default.md`}
          afterName={`${id}.md`}
        />
      </section>
    </>
  );
}
