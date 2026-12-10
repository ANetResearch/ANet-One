/**
 * 早期版本账号登录留下的凭据类型。
 *
 * ANet One 不提供厂商账号登录：本模块只保留读取旧版本凭据与账号型 provider 仍需的类型，
 * 不再包含登录流程（发起、回调、会话恢复）的类型。
 */

/** 内置 BigModel provider id */
export const BIGMODEL_PROVIDER_ID = "bigmodel" as const;

/** 内置 ZAI provider id */
export const ZAI_PROVIDER_ID = "zai" as const;
export const ZAI_CN_PROVIDER_ID = "zai_cn" as const;
export const OAUTH_LINKED_BIGMODEL_KEY = "oauth:linked_bigmodel" as const;

/** OAuth 账号可关联的站点家族。 */
export type ProviderFamilyDomain = "zai" | "bigmodel";

export function isZaiOAuthProvider(provider: string | null | undefined): boolean {
  return provider === ZAI_PROVIDER_ID || provider === ZAI_CN_PROVIDER_ID;
}

export function isBuiltinOAuthProvider(provider: string): boolean {
  return isZaiOAuthProvider(provider) || provider === BIGMODEL_PROVIDER_ID;
}

/** 同一 ANet One 主体的关联业务凭据，仅供 Host 内部使用。 */
export interface OAuthLinkedBigModel {
  customerId: string;
  accessToken: string;
}

/** 当前受支持的 Host/CLI 写入方共同维护，用于识别同账号重复登录的不同提交。 */
export const OAUTH_SESSION_REVISION_KEY = "oauth:session_revision" as const;

/** 凭据解密失败错误前缀 */
export const CREDENTIAL_DECRYPT_ERROR_PREFIX = "凭据解密失败：" as const;

/** 凭据解密失败稳定错误码 */
export const CREDENTIAL_DECRYPT_ERROR_CODE = "ANET_ONE_CREDENTIAL_DECRYPT_FAILED" as const;

/** 判断错误是否来自本地凭据解密失败 */
export function isCredentialDecryptError(error: unknown): boolean {
  const code = readCredentialErrorCode(error);
  if (code) {
    return code === CREDENTIAL_DECRYPT_ERROR_CODE;
  }

  // 兼容历史错误和跨边界丢失 code 的旧 payload；新错误应优先携带稳定 code。
  if (readCredentialErrorMessage(error).startsWith(CREDENTIAL_DECRYPT_ERROR_PREFIX)) {
    return true;
  }

  return false;
}

function readCredentialErrorCode(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code?: unknown }).code ?? "");
  }

  return "";
}

function readCredentialErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message?: unknown }).message ?? "");
  }

  return "";
}

/** OAuth provider 标识 */
export type OAuthProviderId =
  | typeof BIGMODEL_PROVIDER_ID
  | typeof ZAI_PROVIDER_ID
  | (string & { readonly __oauthProviderBrand?: never });

/** OAuth 登录归因参数：来自官网中转页或投放链接 */
export interface OAuthLoginAttribution {
  channel_id?: string;
  utm_source?: string;
  utm_campaign?: string;
}

/** 归一化 token 结构 */
export interface OAuthTokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  anetOneJwtToken?: string;
  linkedBigModel?: OAuthLinkedBigModel;
}

export interface UserInfo {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
}

/** 账号能力安全投影；不得在此加入访问 token 或原始后端响应。 */
export interface OAuthAccountAvailability {
  loginProvider: OAuthProviderId | null;
  userId: string | null;
  sessionRevision: string | null;
  families: ProviderFamilyDomain[];
}

/** 受信任嵌入网页的主会话交接。关联业务凭据仍留在 Host，不包含中国区上游 token。 */
export interface OAuthWebsiteSession {
  loginProvider: OAuthProviderId;
  userId: string;
  sessionRevision: string | null;
  anetOneJwtToken: string | null;
  legacyOAuthToken: string | null;
}

/** OAuth owner 已完成会话凭据变更；不携带用户资料或 token。 */
export type OAuthSessionState = "signed-in" | "signed-out";

/** 归一化用户信息 */
export interface OAuthUserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  rawProfile?: unknown;
}
