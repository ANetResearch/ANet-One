import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createOnboardingRecordService } from "../../services/src/onboarding/onboardingRecordService.js";
import { getAppConfigDir, setDataBaseDir } from "../../services/src/paths.js";
import { seedRemoteOnboardingFixture } from "./e2e/helpers/remote-startup-profile.js";

const homes: string[] = [];
const remoteSpec = "conversation-session-ssh-remote-connection-p0.test.ts";

// E2E 冷启动的 profile 里没有本地任务；只验证引导记录 fixture 本身是否生效。
function createService(hasExistingLocalTask = false) {
  return createOnboardingRecordService({
    hasExistingLocalTask: async () => hasExistingLocalTask,
  });
}

async function prepareTemporaryHome(): Promise<void> {
  const home = await mkdtemp(join(tmpdir(), "anet-one-remote-startup-"));
  homes.push(home);
  setDataBaseDir(home);
}

async function prepare(enabled: boolean, spec = remoteSpec) {
  await prepareTemporaryHome();
  await seedRemoteOnboardingFixture({
    enabled,
    specs: [spec],
    appConfigDir: getAppConfigDir(),
  });
}

function recordPath(): string {
  return join(getAppConfigDir(), "onboarding-record.json");
}

async function writeRecord(value: unknown): Promise<void> {
  await mkdir(getAppConfigDir(), { recursive: true });
  await writeFile(recordPath(), JSON.stringify(value, null, 2));
}

async function readRecord(): Promise<unknown> {
  return JSON.parse(await readFile(recordPath(), "utf8"));
}

afterEach(async () => {
  setDataBaseDir(null);
  await Promise.all(homes.splice(0).map((home) => rm(home, { recursive: true, force: true })));
});

describe("远程 E2E 的已完成引导前置", () => {
  it("真实记录服务认可预置的完成记录", async () => {
    await prepare(true);
    expect(await createService().shouldOnboard()).toBe(false);
  });

  it("不改变普通 E2E 的首次引导", async () => {
    await prepare(false);
    expect(await createService().shouldOnboard()).toBe(true);
  });

  it("项目导航 case 保留真实完成引导及冷重启的验收路径", async () => {
    await prepare(true, "conversation-session-rpn-project-navigation.test.ts");
    expect(await createService().shouldOnboard()).toBe(true);
  });
});

describe("首次引导结论记录", () => {
  it("完成、关闭与老用户判定只写结论，不含身份或作答字段", async () => {
    await prepareTemporaryHome();
    const service = createService();
    await service.dismissOnboarding();
    expect(await readRecord()).toEqual({
      version: 3,
      outcome: "dismissed",
      decidedAt: expect.any(String),
    });
    await service.completeOnboarding();
    expect(await readRecord()).toMatchObject({ version: 3, outcome: "completed" });
    await service.dismissOnboarding();
    expect(await readRecord()).toMatchObject({ outcome: "completed" });

    await service.clearRecords();
    expect(await createService(true).shouldOnboard()).toBe(false);
    expect(await readRecord()).toMatchObject({ version: 3, outcome: "existing_local_user" });
  });

  it("旧版作答记录折算为已完成并改写，丢弃设备、账号、职业与上传字段", async () => {
    await prepareTemporaryHome();
    await writeRecord({
      version: 2,
      deviceMid: "legacy-device",
      entries: [
        {
          userId: "legacy-user",
          occupation: "developer",
          interfaceMode: "coding",
          memoryEnabled: false,
          proactiveSuggestionsEnabled: false,
          completedAt: "2026-09-01T00:00:00.000Z",
          uploadState: "pending",
        },
      ],
      decisions: [],
    });
    expect(await createService().shouldOnboard()).toBe(false);
    expect(await readRecord()).toEqual({
      version: 3,
      outcome: "completed",
      decidedAt: "2026-09-01T00:00:00.000Z",
    });
  });

  it("旧版只有决策时沿用最后一条决策；版本 1 与无结论文件同样可读", async () => {
    await prepareTemporaryHome();
    await writeRecord({
      version: 2,
      deviceMid: "legacy-device",
      entries: [],
      decisions: [
        {
          userId: null,
          status: "dismissed",
          reason: "user_closed",
          decidedAt: "2026-09-02T00:00:00.000Z",
        },
      ],
    });
    expect(await createService().shouldOnboard()).toBe(false);
    expect(await readRecord()).toEqual({
      version: 3,
      outcome: "dismissed",
      decidedAt: "2026-09-02T00:00:00.000Z",
    });

    await writeRecord({ version: 1, deviceMid: "legacy-device", entries: [] });
    expect(await createService().shouldOnboard()).toBe(true);

    await writeRecord({ version: 7, unexpected: true });
    expect(await createService().shouldOnboard()).toBe(true);
  });
});
