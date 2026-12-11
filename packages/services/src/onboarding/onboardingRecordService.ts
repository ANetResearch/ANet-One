import { mkdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { onboardingRecordFileSchema } from "@anet-one/shared";
import type { OnboardingOutcome, OnboardingRecordFile } from "@anet-one/shared";
import { atomicWriteText } from "../fs/atomicFileUtils.js";
import { getAppConfigDir } from "../paths.js";
import { createServiceLogger } from "../logger/serviceLogger.js";
import type {
  CreateOnboardingRecordServiceOptions,
  IOnboardingRecordService,
} from "./onboardingRecord.js";

const logger = createServiceLogger("onboardingRecordService");

function getRecordFile(): string {
  // 记录是本机数据，必须跟随 dataBaseDir（用户自定义数据目录时落在其 .anet-one/v2 下），
  // 不能学 setting.json 固定写 home——setting.json 留在 home 只是启动引导需要固定位置
  // 读取 dataBaseDir，不代表其他本机数据的落点。
  return join(getAppConfigDir(), "onboarding-record.json");
}

/**
 * 版本 1、2 的旧文件按用户记录作答与关闭决策。这里只取"本机是否已有结论"：
 * 任一作答即视为已完成，否则取最后一条决策；其余字段读后丢弃，不再写回磁盘。
 */
const legacyRecordFileSchema = z.object({
  version: z.union([z.literal(1), z.literal(2)]),
  entries: z.array(z.unknown()).catch([]),
  decisions: z.array(z.unknown()).catch([]),
});
const legacyEntrySchema = z.object({ completedAt: z.string().min(1) });
const legacyDecisionSchema = z.object({
  status: z.enum(["dismissed", "existing_local_user"]),
  decidedAt: z.string().min(1),
});

function fromLegacyRecord(raw: unknown): OnboardingRecordFile | null {
  const legacy = legacyRecordFileSchema.safeParse(raw);
  if (!legacy.success) return null;
  for (const item of [...legacy.data.entries].reverse()) {
    const entry = legacyEntrySchema.safeParse(item);
    if (entry.success) {
      return { version: 3, outcome: "completed", decidedAt: entry.data.completedAt };
    }
  }
  for (const item of [...legacy.data.decisions].reverse()) {
    const decision = legacyDecisionSchema.safeParse(item);
    if (decision.success) {
      return { version: 3, outcome: decision.data.status, decidedAt: decision.data.decidedAt };
    }
  }
  return null;
}

interface StoredRecord {
  file: OnboardingRecordFile;
  /** 来自旧版本文件，需要改写为当前版本。 */
  legacy: boolean;
}

/**
 * 读取记录文件；文件不存在返回 null，内容损坏（手改/写坏）时同样返回 null 并 warn——
 * 损坏文件等价于"从未记录"，重新触发判定后在下次写入时重建。
 */
async function readRecordFile(filePath: string): Promise<StoredRecord | null> {
  let raw: string;
  try {
    raw = await readFile(filePath, "utf-8");
  } catch (err) {
    if ((err as { code?: string }).code === "ENOENT") return null;
    logger.warn(undefined, "read onboarding record failed:", err);
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    logger.warn(undefined, "invalid onboarding record json, treating as missing. error:", cause);
    return null;
  }
  const current = onboardingRecordFileSchema.safeParse(parsed);
  if (current.success) return { file: current.data, legacy: false };
  const legacy = fromLegacyRecord(parsed);
  if (legacy) return { file: legacy, legacy: true };
  logger.warn(undefined, "unrecognized onboarding record, treating as missing");
  return null;
}

async function writeRecordFile(filePath: string, file: OnboardingRecordFile): Promise<void> {
  await mkdir(join(filePath, ".."), { recursive: true });
  await atomicWriteText(filePath, JSON.stringify(onboardingRecordFileSchema.parse(file), null, 2));
}

export function createOnboardingRecordService(
  options: CreateOnboardingRecordServiceOptions,
): IOnboardingRecordService {
  // 串行化写：引导保存与并发触发判定同时发生时不丢结论。
  let writeQueue: Promise<unknown> = Promise.resolve();
  const enqueueWrite = <T>(task: () => Promise<T>): Promise<T> => {
    const queued = writeQueue.then(task, task) as Promise<T>;
    writeQueue = queued.catch(() => {});
    return queued;
  };
  const recordOutcome = (outcome: OnboardingOutcome): OnboardingRecordFile => ({
    version: 3,
    outcome,
    decidedAt: new Date().toISOString(),
  });
  /** 读取当前结论；旧版本文件在这里改写为当前版本，身份与作答字段随之从磁盘移除。 */
  const loadRecord = (): Promise<OnboardingRecordFile | null> =>
    enqueueWrite(async () => {
      const filePath = getRecordFile();
      const stored = await readRecordFile(filePath);
      if (!stored) return null;
      if (stored.legacy) {
        try {
          await writeRecordFile(filePath, stored.file);
        } catch (cause) {
          logger.warn(undefined, "rewrite legacy onboarding record failed:", cause);
        }
      }
      return stored.file;
    });

  return {
    async completeOnboarding(): Promise<void> {
      await enqueueWrite(() => writeRecordFile(getRecordFile(), recordOutcome("completed")));
    },

    async shouldOnboard(): Promise<boolean> {
      if (await loadRecord()) return false;
      if (!(await options.hasExistingLocalTask())) return true;
      await enqueueWrite(async () => {
        const filePath = getRecordFile();
        if (await readRecordFile(filePath)) return;
        await writeRecordFile(filePath, recordOutcome("existing_local_user"));
      });
      return false;
    },

    async dismissOnboarding(): Promise<void> {
      const existing = await loadRecord();
      if (existing?.outcome === "completed") return;
      await enqueueWrite(async () => {
        const filePath = getRecordFile();
        const current = await readRecordFile(filePath);
        if (current?.file.outcome === "completed") return;
        await writeRecordFile(filePath, recordOutcome("dismissed"));
      });
    },

    async clearRecords(): Promise<void> {
      await enqueueWrite(async () => {
        await rm(getRecordFile(), { force: true });
      });
    },
  };
}
