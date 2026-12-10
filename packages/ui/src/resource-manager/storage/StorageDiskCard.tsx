import { HardDrive } from "lucide-react";
import { type StorageVolumeGroup } from "@anet-one/shared";
import {
  TID_RESOURCE_MANAGER_STORAGE_DISK_CARD,
  TID_RESOURCE_MANAGER_STORAGE_ROOT,
  testId,
} from "@anet-one/shared/test-ids";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { SeriesSwatch, TickBar } from "@/lieflat/index.js";
import { formatBytes } from "@/resource-manager/resourceUsageView.js";
import { storageCategoryTitleId, type StorageLegendItem } from "./storageCategoryPresentation.js";

export function StorageDiskCard({
  group,
  index,
  legend,
  selected,
  selectable,
  onSelect,
}: {
  group: StorageVolumeGroup;
  index: number;
  legend: StorageLegendItem[];
  selected: boolean;
  selectable: boolean;
  onSelect: () => void;
}) {
  const { intl } = useANetOneIntl();
  const label =
    group.volume?.mountPoint ?? intl.formatMessage({ id: "resourceManager.storage.disk" });
  const body = (
    <>
      <div className="flex items-center gap-2 text-ui-base font-medium text-foreground">
        <HardDrive className="size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
        <span className="truncate" title={label}>
          {label}
        </span>
      </div>
      {/* 构成条（lieflat 刻度条）：一刻 = 本盘 ANet One 占用的 1%，各类别按灰阶依次着墨。 */}
      <TickBar
        className="mt-4"
        segments={
          group.bytes > 0
            ? legend.map((item) => ({
                key: item.id,
                share: item.bytes / group.bytes,
                tone: item.tone,
              }))
            : []
        }
      />
      <div className="mt-2 text-ui-caption text-foreground-subtle">
        {intl.formatMessage(
          { id: "resourceManager.storage.diskUsage" },
          { used: formatBytes(group.bytes) },
        )}
        {" · "}
        {group.volume
          ? intl.formatMessage(
              { id: "resourceManager.storage.diskFree" },
              {
                free: formatBytes(group.volume.freeBytes),
                total: formatBytes(group.volume.totalBytes),
              },
            )
          : intl.formatMessage({ id: "resourceManager.storage.diskUnknown" })}
      </div>
      <ul className="mt-3 space-y-1.5">
        {legend.map((item) => (
          <li key={item.id} className="flex items-center gap-2 text-ui-base">
            <SeriesSwatch tone={item.tone} variant="block" />
            <span className="min-w-0 flex-1 truncate text-foreground-subtle">
              {item.id === "rest"
                ? intl.formatMessage(
                    { id: "resourceManager.storage.legendMore" },
                    { count: item.restCount ?? 0 },
                  )
                : intl.formatMessage({ id: storageCategoryTitleId(item.id) })}
            </span>
            <span className="tabular-nums text-foreground">{formatBytes(item.bytes)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-border pt-3">
        <div className="text-ui-caption font-medium text-foreground-subtle">
          {intl.formatMessage({ id: "resourceManager.storage.roots" })}
        </div>
        <ul className="mt-1.5 space-y-1">
          {group.roots.map((root) => (
            <li
              key={root.id}
              data-testid={testId(TID_RESOURCE_MANAGER_STORAGE_ROOT, root.id)}
              className="flex items-center gap-2 text-ui-caption"
            >
              <span
                className="min-w-0 flex-1 truncate font-mono text-foreground-subtle"
                title={root.path}
              >
                {root.path}
              </span>
              <span className="tabular-nums text-foreground">{formatBytes(root.bytes)}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
  const className = cn(
    "w-full rounded-xl border border-card-border bg-card p-4 text-left",
    selectable && "cursor-pointer transition-colors hover:bg-surface-hover",
    selected && selectable && "bg-card-selected border-brand",
  );
  return selectable ? (
    <button
      type="button"
      data-testid={testId(TID_RESOURCE_MANAGER_STORAGE_DISK_CARD, String(index))}
      data-selected={selected ? "true" : "false"}
      className={className}
      onClick={onSelect}
    >
      {body}
    </button>
  ) : (
    <div
      data-testid={testId(TID_RESOURCE_MANAGER_STORAGE_DISK_CARD, String(index))}
      className={className}
    >
      {body}
    </div>
  );
}
