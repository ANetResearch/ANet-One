import type {
  ANetOnePersistedFileChange,
  ANetOneTaskChangeSummary,
  ANetOneTaskChangedFileSummary,
  ANetOneTaskMeta,
} from "@anet-one/shared";
import { computeLineChangeStat } from "@anet-one/shared";

/**
 * 按轮次分组构建文件变更摘要。
 * 每个轮次独立计算 diff，用于在每条 assistant 消息下方显示该轮的文件改动。
 */
export function buildPerTurnChangeSummaries(
  fileChanges: readonly ANetOnePersistedFileChange[] | undefined,
): Map<number, ANetOneTaskChangeSummary> {
  const result = new Map<number, ANetOneTaskChangeSummary>();
  if (!fileChanges || fileChanges.length === 0) {
    return result;
  }

  for (const turn of fileChanges) {
    if (turn.snapshots.length === 0) {
      continue;
    }

    // Aggregate snapshots by path so that the same file edited multiple times
    // within one turn produces a single entry (original before → final after).
    const turnFileMap = new Map<
      string,
      { beforeContent: string | null; afterContent: string; writeCount: number }
    >();
    for (const snapshot of turn.snapshots) {
      const existing = turnFileMap.get(snapshot.path);
      if (existing) {
        existing.afterContent = snapshot.afterContent;
        existing.writeCount += snapshot.writeCount;
      } else {
        turnFileMap.set(snapshot.path, {
          beforeContent: snapshot.beforeContent,
          afterContent: snapshot.afterContent,
          writeCount: snapshot.writeCount,
        });
      }
    }

    let added = 0;
    let removed = 0;
    const files: ANetOneTaskChangedFileSummary[] = Array.from(turnFileMap.entries())
      .map(([path, file]) => {
        const fileStat = computeLineChangeStat(file.beforeContent, file.afterContent);
        added += fileStat.added;
        removed += fileStat.removed;
        return {
          path,
          added: fileStat.added,
          removed: fileStat.removed,
          writeCount: file.writeCount,
          lastTurnIndex: turn.turnIndex,
        };
      })
      .sort((left, right) => left.path.localeCompare(right.path));

    result.set(turn.turnIndex, {
      fileCount: files.length,
      added,
      removed,
      files,
    });
  }

  return result;
}
