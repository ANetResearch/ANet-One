export const CODING_PLAN_TEAM_MOCK_BASE_URL_ENV = "ANET_ONE_CODING_PLAN_TEAM_MOCK_BASE_URL";

type MutableEnvironment = Record<string, string | undefined>;

const CODING_PLAN_COMMON_ENV_KEYS = [
  "ANET_ONE_BASE_URL",
  "ANET_ONE_ENDPOINT_ORIGIN",
  "ANET_ONE_TEST_BASE_URL",
  // mock 同时提供 /api/v1/client/configs；该接口只从产品配置服务读取。
  "ANET_ONE_CONFIG_SERVICE_URL",
  "ANET_ONE_E2E_CODING_PLAN_MOCK_URL",
] as const;

const CODING_PLAN_TEAM_SPEC_MARKERS = [
  "conversation-session-toolsearch",
  // Native MCP 回归使用模拟计划登录态，账号控制面必须同样留在本地。
  "conversation-session-mcp-async-startup-wait.test.ts",
  "conversation-session-tool-discovery-card.test.ts",
  // 远程导航验收不依赖线上公告；隔离账号控制面，避免营销弹窗遮挡连接交互。
  "conversation-session-rpn-project-navigation.test.ts",
  "conversation-session-ssh-disconnect-experience.test.ts",
  "conversation-session-ssh-remote-cold-reconnect.test.ts",
  "conversation-session-r3-mixed-entries.test.ts",
  "conversation-session-r3-mobile.test.ts",
  // 模拟登录态访问线上账号接口会触发 401 弹窗，遮挡 Logo 的真实 hover 和截图。
  "settings-ui-polish.test.ts",
  "settings-ui-polish-ssh.test.ts",
  "side-pane-tabs-responsive-interactions.test.ts",
  "conversation-session-share-tool-presentation.test.ts",
  // 分享入口要求已配置分享服务；team mock 同时提供分享服务地址，遗漏此用例则分享按钮不会出现。
  "conversation-session-share-publish-import.test.ts",
  // 分享浮窗仅测 Desktop 交互，账号与套餐旁路请求必须留在本地。
  "conversation-session-share-popover.test.ts",
  "conversation-session-automation-run-title-stable.test.ts",
  "provider-builtin-refresh-failure.test.ts",
  "conversation-session-model-provider-restart-recovery.test.ts",
  "conversation-session-model-provider-turbo-recovery.test.ts",
  // Bug 原因：连续切模回放也播种了模拟登录态；未隔离控制面时，线上 401
  // 会触发登录过期弹窗，遮住第二轮的模型菜单，导致与切模无关的失败。
  "conversation-session-active-model-context.test.ts",
] as const;

export function shouldPrepareCodingPlanTeamMock(specs: readonly string[]) {
  return specs.some((spec) => {
    const normalized = spec.replaceAll("\\", "/").replace(/^\.\//u, "");
    return (
      // 场景 glob 在 launcher 尚未展开，需提前启动共用 mock；worker 仍按具体用例决定是否使用。
      (/^test\/e2e\/(?:\*\*\/|conversation-session\/|settings\/providers\/|automations\/|ui-shell\/)/u.test(
        normalized,
      ) &&
        /[*?[{]/u.test(normalized)) ||
      CODING_PLAN_TEAM_SPEC_MARKERS.some((marker) => normalized.includes(marker))
    );
  });
}

/**
 * team mock 同时承载分享 API（conversation-share-mock-route）。分享服务地址缺省为空、功能关闭，
 * 用例需要显式配置分享服务源与分享页地址，桌面端才注册真实分享服务并显示入口。
 */
const CONVERSATION_SHARE_SERVICE_ORIGIN_ENV = "ANET_ONE_SHARE_SERVICE_ORIGIN";
const CONVERSATION_SHARE_WEB_URL_ENV = "ANET_ONE_SHARE_WEB_URL";

export function applyCodingPlanTeamMockEnv(environment: MutableEnvironment, baseUrl: string) {
  environment[CODING_PLAN_TEAM_MOCK_BASE_URL_ENV] = baseUrl;
  environment.ANET_ONE_ENV = "test";
  for (const key of CODING_PLAN_COMMON_ENV_KEYS) {
    environment[key] = baseUrl;
  }
  environment[CONVERSATION_SHARE_SERVICE_ORIGIN_ENV] = baseUrl;
  environment[CONVERSATION_SHARE_WEB_URL_ENV] = `${baseUrl}/cn/share`;
}

export function clearCodingPlanTeamMockEnv(environment: MutableEnvironment, baseUrl: string) {
  clearOwnedEnvironmentValues(environment, baseUrl, [
    ...CODING_PLAN_COMMON_ENV_KEYS,
    CONVERSATION_SHARE_SERVICE_ORIGIN_ENV,
    CONVERSATION_SHARE_WEB_URL_ENV,
  ]);
  if (environment[CODING_PLAN_TEAM_MOCK_BASE_URL_ENV] === baseUrl) {
    delete environment[CODING_PLAN_TEAM_MOCK_BASE_URL_ENV];
  }
}

export function shouldReuseDesktopE2EBuild(environment: MutableEnvironment): boolean {
  // 构建决策和源码证据必须共用这个判据。
  return environment.ANET_ONE_E2E_SKIP_BUILD === "1";
}

function clearOwnedEnvironmentValues(
  environment: MutableEnvironment,
  baseUrl: string,
  keys: readonly string[],
) {
  const ownedValues = new Set([baseUrl, `${baseUrl}/cn/share`]);
  for (const key of keys) {
    if (ownedValues.has(environment[key] ?? "")) {
      delete environment[key];
    }
  }
}
