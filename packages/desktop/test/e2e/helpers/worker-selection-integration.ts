import type { ProjectRepositoryContract } from "../../../../services/src/project-storage/contract.js";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { ModelSelectionViewInput } from "@anet-one/provider";
import { NodeProviderRegistryRuntime, createNodeModelSelectionFacade } from "@anet-one/provider-node";
import {
  createANetOneAgentService,
  createANetOneTaskServiceAdapter,
  getDataBaseDir,
  setDataBaseDir,
} from "@anet-one/services/node";
import { TaskIndexRepo } from "../../../../services/src/session/taskIndexRepo.js";
import { createANetOneTaskIndexSyncer } from "../../../../services/src/anet-one-agent/anetOneTaskIndexSyncer.js";
import { getE2EAppDataPaths } from "./desktop-app.js";

/** 独立测试 Host + 真实 stdio Worker；模型 HTTP 使用隔离 fixture。 */
export async function createWorkerSelectionIntegration(
  directory = "worker-selection-host",
  options: { workspacePath?: string; cliNodeArgs?: string[] } = {},
) {
  const paths = getE2EAppDataPaths();
  const home = join(paths.homeDir, directory);
  const workspacePath = options.workspacePath ?? join(home, "workspace");
  await mkdir(workspacePath, { recursive: true });
  const previousDataDir = getDataBaseDir();
  setDataBaseDir(home);
  const runtimePaths = {
    anetOneBuiltinFilePath: resolve("../../config/provider/anet-one-builtin.json"),
    personalFilePath: join(home, ".anet-one/v2/provider_config.json"),
  };
  // 独立 Host 不继承 Electron 设置。保持内建 HTTPS endpoint，
  // 将显式网络出口接到本轮数据面代理，避免假凭据直连或 HTTP 被官方请求安全校验拒绝。
  const httpProxy = process.env.ANET_ONE_HTTP_PROXY?.trim();
  const caCertFile = process.env.ANET_ONE_AGENT_CA_CERT?.trim();
  if (!httpProxy || !caCertFile) throw new Error("Worker 选择回归缺少隔离 HTTPS 数据面代理");
  await mkdir(join(home, ".anet-one/cli"), { recursive: true });
  await writeFile(
    join(home, ".anet-one/cli/config.json"),
    JSON.stringify({
      network: { httpProxy, caCertFile, noProxy: process.env.ANET_ONE_NO_PROXY },
    }),
  );
  const runtime = new NodeProviderRegistryRuntime({
    ...runtimePaths,
    watch: false,
    personalPollingIntervalMs: false,
  });
  await runtime.start();
  const facade = createNodeModelSelectionFacade(runtime.registryService);
  const modelSelectionService = {
    getView: async (input?: ModelSelectionViewInput) => facade.getView(undefined, undefined, input),
    onDidChange: (listener: Parameters<typeof facade.onDidChange>[0]) => ({
      dispose: facade.onDidChange(listener),
    }),
  };
  const repo = new TaskIndexRepo();
  const projects: ProjectRepositoryContract = await repo.getProjectRepository();
  const agent = createANetOneAgentService({
    // 真实 Host 创建端口必须预留任务归属；旧夹具漏装配，Worker 启动前即报 creation-unavailable。
    prepareSessionCreation: async (target) => {
      const prepared = projects.reserveCreatedTask({
        task: { ...target, taskId: target.sessionId },
        projectId: target.projectId,
        creationCommand: target.creationCommand,
        additionalDirectories: target.additionalDirectories,
      });
      return { sessionId: prepared.taskId, additionalDirectories: prepared.additionalDirectories };
    },
    commandResolver: () => ({
      command: process.execPath,
      args: [
        ...(options.cliNodeArgs ?? []),
        resolve("../../apps/anet-one-cli/packages/cli/dist/anet-one.cjs"),
        "app-server",
        "--stdio",
      ],
      env: {
        HOME: home,
        USERPROFILE: home,
        ANET_ONE_DATA_BASE_DIR: home,
        ANET_ONE_RUNTIME_ENV: "development",
        ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE: runtimePaths.anetOneBuiltinFilePath,
        ANET_ONE_PERSONAL_PROVIDER_CONFIG_FILE: runtimePaths.personalFilePath,
      },
    }),
    modelSelectionReadinessSource: modelSelectionService,
  });
  const syncer = createANetOneTaskIndexSyncer({ agentService: agent, taskIndexRepo: repo });
  const task = createANetOneTaskServiceAdapter({
    anetOneAgentService: agent,
    taskIndexRepo: repo,
    taskIndexSyncer: syncer,
  });
  return {
    home,
    repo,
    projects,
    workspacePath,
    agent,
    task,
    modelSelectionService,
    async dispose() {
      syncer.disposeAll();
      await agent.disposeWorkspace({ workspacePath });
      await agent.disposeAllAndWait();
      repo.close();
      runtime.dispose();
      setDataBaseDir(previousDataDir);
    },
  };
}
