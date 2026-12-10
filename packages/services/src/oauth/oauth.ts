import type {
  OAuthAccountAvailability,
  OAuthWebsiteSession,
  OAuthProviderId,
  OAuthSessionState,
} from "@anet-one/shared";
import { ServiceChannels } from "@anet-one/shared";
import type { Event } from "@anet-one/rpc";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * 账号会话服务（只读）
 *
 * ANet One 不提供厂商账号登录：没有登录流程、登录回调或会话恢复。本服务只为仍读取账号状态的
 * 调用方（账号型 provider、套餐界面、远程控制状态同步）提供“未登录”的固定答案，
 * 账号型 provider 移除后可以整体删除。
 */
export interface IOAuthService {
  /** 会话状态变化事件。没有登录流程，不会触发。 */
  readonly onDidChangeSession: Event<OAuthSessionState>;

  /** 当前登录的账号来源；始终为 null。 */
  getActiveProvider(): Promise<OAuthProviderId | null>;

  /** 当前主体的套餐能力；始终为未登录。 */
  getAccountAvailability(): Promise<OAuthAccountAvailability>;

  /** 受信嵌入网页的交接材料；始终为 null。 */
  getWebsiteSession(): Promise<OAuthWebsiteSession | null>;

  /** 刷新账号关联；没有登录主体，返回未登录。 */
  refreshAccountProfile(
    expected?: Pick<OAuthAccountAvailability, "loginProvider" | "userId" | "sessionRevision">,
  ): Promise<OAuthAccountAvailability>;

  /** 退出登录；没有登录主体，不做任何事。 */
  logout(provider?: OAuthProviderId): Promise<void>;
}

export const IOAuthService = createServiceDescriptor<IOAuthService>(ServiceChannels.OAuth);
