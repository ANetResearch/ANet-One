import {
  Activity,
  Archive,
  Blocks,
  Bot,
  Database,
  FileOutput,
  FileText,
  Folder,
  KeyRound,
  PackageOpen,
  Route,
} from "lucide-react";
import type { StorageCategoryId, StorageCategoryUsage, StorageRootUsage } from "@anet-one/shared";
import { LIEFLAT_TONE_COUNT, type LieflatTone } from "@/lieflat/index.js";

export const STORAGE_CATEGORY_ICONS: Record<StorageCategoryId, typeof Folder> = {
  sessionStore: Database,
  subagentTranscripts: Bot,
  toolOutputs: FileOutput,
  modelTrajectory: Route,
  devTraces: Activity,
  logs: FileText,
  backups: Archive,
  exports: PackageOpen,
  runtimes: Blocks,
  preinstalledTools: PackageOpen,
  config: KeyRound,
  other: Folder,
};

export const STORAGE_LEGEND_MAX_ITEMS = LIEFLAT_TONE_COUNT;

export function storageCategoryTitleId(id: StorageCategoryId): string {
  return `resourceManager.storage.category.${id}`;
}

export function storageCategoryDescriptionId(id: StorageCategoryId): string {
  return `resourceManager.storage.categoryDescription.${id}`;
}

export interface StorageCategoryTotal {
  id: StorageCategoryId;
  bytes: number;
  fileCount: number;
  cleanability: StorageCategoryUsage["cleanability"];
}

/** 把多个根的同类别占用合并，按 bytes 降序（同为 0 时保持目录顺序）。 */
export function sumCategoriesAcrossRoots(roots: StorageRootUsage[]): StorageCategoryTotal[] {
  const totals = new Map<StorageCategoryId, StorageCategoryTotal>();
  for (const root of roots) {
    for (const category of root.categories) {
      const current = totals.get(category.id);
      if (current) {
        current.bytes += category.bytes;
        current.fileCount += category.fileCount;
      } else {
        totals.set(category.id, {
          id: category.id,
          bytes: category.bytes,
          fileCount: category.fileCount,
          cleanability: category.cleanability,
        });
      }
    }
  }
  return [...totals.values()].sort((a, b) => b.bytes - a.bytes);
}

export interface StorageLegendItem {
  id: StorageCategoryId | "rest";
  bytes: number;
  /** 灰阶级（按占用从重到轻）；「其余」用辅助灰。 */
  tone: LieflatTone;
  restCount?: number;
}

/** 图例与刻度条：最多 N 个类别各占一级灰阶，其余非零类别折叠成一个辅助灰的「其余」项。 */
export function buildStorageLegend(totals: StorageCategoryTotal[]): StorageLegendItem[] {
  const nonZero = totals.filter((item) => item.bytes > 0);
  const head = nonZero.slice(0, STORAGE_LEGEND_MAX_ITEMS);
  const rest = nonZero.slice(STORAGE_LEGEND_MAX_ITEMS);
  const legend: StorageLegendItem[] = head.map((item, index) => ({
    id: item.id,
    bytes: item.bytes,
    tone: index,
  }));
  if (rest.length > 0) {
    legend.push({
      id: "rest",
      bytes: rest.reduce((sum, item) => sum + item.bytes, 0),
      tone: "faint",
      restCount: rest.length,
    });
  }
  return legend;
}

/** 明细里「在文件管理器中显示」需要绝对路径；根路径来自 host，按其分隔符拼接。 */
export function joinStoragePath(rootPath: string, relativePath: string): string {
  const separator = rootPath.includes("\\") && !rootPath.includes("/") ? "\\" : "/";
  const normalizedRelative = separator === "\\" ? relativePath.replace(/\//g, "\\") : relativePath;
  return `${rootPath.replace(/[\\/]+$/, "")}${separator}${normalizedRelative}`;
}
