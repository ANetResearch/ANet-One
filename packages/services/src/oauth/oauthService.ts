import { Emitter } from "@anet-one/rpc";
import type {
  OAuthAccountAvailability,
  OAuthProviderId,
  OAuthSessionState,
  OAuthWebsiteSession,
} from "@anet-one/shared";
import type { IOAuthService } from "./oauth.js";

const SIGNED_OUT_AVAILABILITY: OAuthAccountAvailability = Object.freeze({
  loginProvider: null,
  userId: null,
  sessionRevision: null,
  families: [],
}) as OAuthAccountAvailability;

/**
 * 账号会话服务的唯一实现：始终处于未登录状态。
 *
 * ANet One 不提供厂商账号登录，也不读取早期版本保存的登录凭据（`oauth:*`、`anetonejwttoken`）。
 * 这些凭据留在本机凭据库中不再使用，不会触发提示，也不会被用于任何请求。
 */
export class OAuthService implements IOAuthService {
  private readonly sessionChanges = new Emitter<OAuthSessionState>();

  readonly onDidChangeSession = this.sessionChanges.event;

  async getActiveProvider(): Promise<OAuthProviderId | null> {
    return null;
  }

  async getAccountAvailability(): Promise<OAuthAccountAvailability> {
    return { ...SIGNED_OUT_AVAILABILITY, families: [] };
  }

  async getWebsiteSession(): Promise<OAuthWebsiteSession | null> {
    return null;
  }

  async refreshAccountProfile(): Promise<OAuthAccountAvailability> {
    return this.getAccountAvailability();
  }

  async logout(): Promise<void> {}
}

export function createOAuthService(): OAuthService {
  return new OAuthService();
}
