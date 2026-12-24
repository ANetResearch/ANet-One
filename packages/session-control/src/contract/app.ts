import { z } from "zod";
import {
  atMessageSchema,
  executionIdSchema,
  withRequestIdentity,
  appProjectRefSchema,
  appScopeSchema,
  appSessionRefSchema,
  appWorkspaceRefSchema,
  identifierSchema,
  modelSchema,
  paginationShape,
  promptSchema,
  queryShape,
  requestIdSchema,
  titleSchema,
  withSessionTarget,
  type AccessGrant,
  type AccessPort,
  type AppScope,
  type AppSessionRef,
  type AppTrustedContext,
  type DeadlinePort,
  type MutationResult,
  type OpenSessionResult,
  type ResolvedTarget,
} from "#session-control/contract/common";
import {
  type AppWaitSessionsInput,
  type OperationObservationPort,
  type WaitSessionsResult,
} from "#session-control/contract/observation";
import {
  type CreateSessionResult,
  type ForkSessionResult,
  listSessionsResultSchema,
  sessionSummarySchema,
  type ReadSessionResult,
  type SendToSessionResult,
} from "#session-control/contract/results";

// 规格 0.14：删除 host——它是已连接 Source Server 的 id，没有任何工具返回候选集；
// 不传即搜索全部已连接来源，本来就是正确行为。将来若需定向，应让回执按来源分组。
export const appListProjectsInputSchema = z.strictObject({
  query: z.string().max(4096).optional(),
});
// 规格 0.14：删除 workspace 过滤器——模型要先 ListSessions 才能拿到 workspace 引用，
// 而它正是用来过滤 ListSessions 的，发现链循环。project 有 ListProjects 这条现成的发现链。
export const appListSessionsInputSchema = z.strictObject({
  project: appProjectRefSchema
    .optional()
    .describe("A project from ListProjects, replayed exactly as that result returned it."),
  archived: z.enum(["exclude", "include", "only"]).default("exclude"),
  ...queryShape,
});
// 省略过滤条件时搜索发现范围。
export type AppResolvedListSessionsInput = z.output<typeof appListSessionsInputSchema>;
export const appReadSessionInputSchema = withSessionTarget(appSessionRefSchema, {
  view: z.enum(["summary", "messages"]),
  ...paginationShape,
});
/** 客户端类调用方新建会话时可选的权限模式（宿主权限菜单的三档，§17.12）。 */
export const appClientSessionModeSchema = z.enum(["build", "guarded", "yolo"]);
export type AppClientSessionMode = z.infer<typeof appClientSessionModeSchema>;
// `$<level>` 只由 App owner 解析（docs/plugins/extension-host.md §18.1 H10）。CLI 位置不支持，
// 所以只在 App 变体上覆盖说明，两种位置共用的 modelSchema 保持中性。
const appModelSchema = modelSchema.describe(
  "A model id from ListModels, either `modelId` or `providerId/modelId`. It must match exactly one configured model. Append `$<level>` to use one of that row's `reasoningLevels`; without the suffix the model's highest level is used. Omit the field to use the configured default.",
);
/** 交接说明的上限：12 KiB（UTF-8 字节）。 */
export const APP_BRIEF_MAX_BYTES = 12 * 1024;
const briefSchema = z
  .string()
  .refine((value) => new TextEncoder().encode(value).length <= APP_BRIEF_MAX_BYTES, {
    message: `brief must be at most ${APP_BRIEF_MAX_BYTES} bytes`,
  })
  .describe(
    "Handover text for the new session: what is already known, decided or done, and what it should deliver. It is placed before the prompt. At most 12 KiB.",
  );
export const appCreateSessionInputSchema = withRequestIdentity(
  {
    project: appProjectRefSchema.describe(
      "A project from ListProjects, replayed exactly as that result returned it.",
    ),
    prompt: promptSchema,
    model: appModelSchema.optional(),
    brief: briefSchema.optional(),
    notify: z
      .boolean()
      .optional()
      .describe(
        "Defaults to true: you receive a notice when the new session finishes, fails or needs the owner. Set false only when you will not follow it.",
      ),
    computer: z
      .string()
      .trim()
      .min(1)
      .max(256)
      .optional()
      .describe(
        "The computer to work on, by name from ListComputers. Leave it out to use this computer. On another of the owner's computers the work runs as a subtask in that computer's ANet Tasks folder: `project` is not used there, and the subtask cannot read this project or any of this computer's files, so the prompt and brief must contain everything it needs. The result is `delegated`, with no session on this computer, and its progress and result arrive as notices.",
      ),
    requestId: requestIdSchema,
  },
  // mode 只给客户端（扩展，docs/plugins/extension-host.md §17.12）：只进端口，不进工具面；会话类带它由 App owner 拒绝。
  { mode: appClientSessionModeSchema.optional() },
);
export const appForkSessionInputSchema = withSessionTarget(appSessionRefSchema, {
  atMessage: atMessageSchema,
  requestId: requestIdSchema,
});
// model 只给客户端类调用方（扩展，§18.1 H10）：只进端口，不进工具面；会话类带它由 App owner 拒绝。
export const appSendToSessionInputSchema = withSessionTarget(
  appSessionRefSchema,
  {
    prompt: promptSchema,
    behaviour: z
      .enum(["join", "after"])
      .optional()
      .describe(
        "When the session is working: join (default) adds the message to its current work, read at its next step, where its provider allows that, and otherwise waits until the current step ends; after always waits until the current step ends.",
      ),
    requestId: requestIdSchema,
  },
  { model: appModelSchema.optional() },
);
export const appListComputersInputSchema = z.strictObject({});
export const listComputersResultSchema = z.strictObject({
  computers: z.array(
    z.strictObject({
      name: z.string(),
      aid: z.string().optional(),
      thisComputer: z.boolean(),
      // null：可达状态尚不可知。
      available: z.boolean().nullable(),
      acceptsWork: z.boolean(),
    }),
  ),
});
export type ListComputersResult = z.infer<typeof listComputersResultSchema>;
export type AppListComputersInput = z.infer<typeof appListComputersInputSchema>;
export const appInterruptSessionInputSchema = withSessionTarget(appSessionRefSchema, {
  expectedExecutionId: executionIdSchema,
  requestId: requestIdSchema,
});
export const appRenameSessionInputSchema = withSessionTarget(appSessionRefSchema, {
  title: titleSchema,
  requestId: requestIdSchema,
});
// 规格 0.14：删除 uiTarget——它是 Electron 窗口 id（window:<id>），模型无从得知合法值；
// 不传即打开在发起方绑定的窗口，本来就是正确行为。按绑定窗口路由属于可信上下文的职责。
export const appOpenSessionInputSchema = withSessionTarget(appSessionRefSchema, {});
export const appSetSessionArchivedInputSchema = withSessionTarget(appSessionRefSchema, {
  archived: z.boolean(),
  requestId: requestIdSchema,
});
export const appSetSessionPinnedInputSchema = withSessionTarget(appSessionRefSchema, {
  pinned: z.boolean(),
  requestId: requestIdSchema,
});
export const appSearchScopeSchema = z.strictObject({
  scopes: z.array(appScopeSchema),
  unavailableSources: z.array(
    z.strictObject({ sourceServerId: identifierSchema, reason: z.string() }),
  ),
});
export type AppSearchScope = z.infer<typeof appSearchScopeSchema>;
export const listProjectsResultSchema = z.strictObject({
  projects: z.array(z.strictObject({ project: appProjectRefSchema, title: z.string() })),
  searchScope: appSearchScopeSchema,
});
// App 列表必须解释真实搜索范围；CLI 继续使用原有列表 schema。
export const appListSessionsResultSchema = listSessionsResultSchema.extend({
  sessions: z.array(sessionSummarySchema.extend({ session: appSessionRefSchema })),
  searchScope: appSearchScopeSchema,
});
export type AppListSessionsResult = z.infer<typeof appListSessionsResultSchema>;
export type AppListProjectsInput = z.infer<typeof appListProjectsInputSchema>;
export type AppListSessionsInput = z.input<typeof appListSessionsInputSchema>;
export type AppCreateSessionInput = z.infer<typeof appCreateSessionInputSchema>;
// 端口收到的输入已由用例解析为完整引用；工具层输入另见 *InputSchema。
type Resolved<S extends z.ZodType> = ResolvedTarget<z.infer<S>, AppSessionRef>;
export type AppReadSessionInput = Resolved<typeof appReadSessionInputSchema>;
export type AppForkSessionInput = Resolved<typeof appForkSessionInputSchema>;
export type AppSendToSessionInput = Resolved<typeof appSendToSessionInputSchema>;
export type AppInterruptSessionInput = Resolved<typeof appInterruptSessionInputSchema>;
export type AppRenameSessionInput = Resolved<typeof appRenameSessionInputSchema>;
export type AppOpenSessionInput = Resolved<typeof appOpenSessionInputSchema>;
export type AppSetSessionArchivedInput = Resolved<typeof appSetSessionArchivedInputSchema>;
export type AppSetSessionPinnedInput = Resolved<typeof appSetSessionPinnedInputSchema>;
export type ListProjectsResult = z.infer<typeof listProjectsResultSchema>;

export interface AppSessionQueryPort {
  /** 只在调用者绑定的 Host 中按会话 ID 解析产品会话；不跨来源搜索，找不到返回 undefined。 */
  resolveSession(ctx: AppTrustedContext, sessionId: string): Promise<AppSessionRef | undefined>;
  listSessions(
    ctx: AppTrustedContext,
    input: AppResolvedListSessionsInput,
    grants: readonly AccessGrant<AppScope>[],
  ): Promise<AppListSessionsResult>;
  readSession(
    ctx: AppTrustedContext,
    input: AppReadSessionInput,
    grant: AccessGrant<AppScope>,
  ): Promise<ReadSessionResult<AppSessionRef>>;
}
export interface AppSessionExecutionPort {
  createSession(
    ctx: AppTrustedContext,
    input: AppCreateSessionInput,
    grant: AccessGrant<AppScope>,
  ): Promise<CreateSessionResult<AppSessionRef>>;
  forkSession(
    ctx: AppTrustedContext,
    input: AppForkSessionInput,
    grant: AccessGrant<AppScope>,
  ): Promise<ForkSessionResult<AppSessionRef>>;
  sendToSession(
    ctx: AppTrustedContext,
    input: AppSendToSessionInput,
    grant: AccessGrant<AppScope>,
  ): Promise<SendToSessionResult<AppSessionRef>>;
  interruptSession(
    ctx: AppTrustedContext,
    input: AppInterruptSessionInput,
    grant: AccessGrant<AppScope>,
  ): Promise<MutationResult>;
  renameSession(
    ctx: AppTrustedContext,
    input: AppRenameSessionInput,
    grant: AccessGrant<AppScope>,
  ): Promise<MutationResult>;
}
export interface AppProjectPort {
  listProjects(
    ctx: AppTrustedContext,
    input: AppListProjectsInput,
    grants: readonly AccessGrant<AppScope>[],
  ): Promise<ListProjectsResult>;
}
export interface AppOrganizationPort {
  setSessionArchived(
    ctx: AppTrustedContext,
    input: AppSetSessionArchivedInput,
    grant: AccessGrant<AppScope>,
  ): Promise<MutationResult>;
  setSessionPinned(
    ctx: AppTrustedContext,
    input: AppSetSessionPinnedInput,
    grant: AccessGrant<AppScope>,
  ): Promise<MutationResult>;
}
/** 本人的电脑（ListComputers）。 */
export interface AppComputerPort {
  listComputers(ctx: AppTrustedContext): Promise<ListComputersResult>;
}
/** 订阅（WaitSessions subscribe）：调用者在目标完成、失败或等待本人时收到通知。 */
export interface AppSubscriptionPort {
  subscribe(
    ctx: AppTrustedContext,
    sessions: readonly AppSessionRef[],
    grants: readonly AccessGrant<AppScope>[],
  ): Promise<{ feedback: string }>;
}
export interface UiNavigationPort {
  openSession(
    ctx: AppTrustedContext,
    input: AppOpenSessionInput,
    grant: AccessGrant<AppScope>,
  ): Promise<OpenSessionResult>;
}
export interface AppSessionControlDependencies {
  access: AccessPort<AppSessionRef, AppScope>;
  sessions: AppSessionQueryPort;
  execution: AppSessionExecutionPort;
  observations: OperationObservationPort<AppSessionRef, AppScope>;
  projects: AppProjectPort;
  organization: AppOrganizationPort;
  navigation?: UiNavigationPort;
  computers?: AppComputerPort;
  subscriptions?: AppSubscriptionPort;
  deadlines: DeadlinePort;
}
/** 用例入口接受工具层输入：目标会话可为完整引用或只传 sessionId。 */
export interface AppSessionControl {
  listProjects(ctx: AppTrustedContext, input: AppListProjectsInput): Promise<ListProjectsResult>;
  listSessions(ctx: AppTrustedContext, input: AppListSessionsInput): Promise<AppListSessionsResult>;
  readSession(
    ctx: AppTrustedContext,
    input: z.input<typeof appReadSessionInputSchema>,
  ): Promise<ReadSessionResult<AppSessionRef>>;
  createSession(
    ctx: AppTrustedContext,
    input: AppCreateSessionInput,
  ): Promise<CreateSessionResult<AppSessionRef>>;
  forkSession(
    ctx: AppTrustedContext,
    input: z.input<typeof appForkSessionInputSchema>,
  ): Promise<ForkSessionResult<AppSessionRef>>;
  sendToSession(
    ctx: AppTrustedContext,
    input: z.input<typeof appSendToSessionInputSchema>,
  ): Promise<SendToSessionResult<AppSessionRef>>;
  waitSessions(
    ctx: AppTrustedContext,
    input: AppWaitSessionsInput,
  ): Promise<WaitSessionsResult<AppSessionRef>>;
  interruptSession(
    ctx: AppTrustedContext,
    input: z.input<typeof appInterruptSessionInputSchema>,
  ): Promise<MutationResult>;
  renameSession(
    ctx: AppTrustedContext,
    input: z.input<typeof appRenameSessionInputSchema>,
  ): Promise<MutationResult>;
  openSession(
    ctx: AppTrustedContext,
    input: z.input<typeof appOpenSessionInputSchema>,
  ): Promise<OpenSessionResult>;
  setSessionArchived(
    ctx: AppTrustedContext,
    input: z.input<typeof appSetSessionArchivedInputSchema>,
  ): Promise<MutationResult>;
  setSessionPinned(
    ctx: AppTrustedContext,
    input: z.input<typeof appSetSessionPinnedInputSchema>,
  ): Promise<MutationResult>;
  listComputers(ctx: AppTrustedContext, input: AppListComputersInput): Promise<ListComputersResult>;
}
