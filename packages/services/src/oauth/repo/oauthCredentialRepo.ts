import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import type {
  OAuthLoginAttribution,
  OAuthProviderId,
  OAuthTokenSet,
  OAuthUserProfile,
} from "@anet-one/shared";
import { isCredentialDecryptError, OAUTH_SESSION_REVISION_KEY } from "@anet-one/shared";
import type { ICredentialService } from "../../credential/credential.js";
import type { LocalCredentialService } from "#src/credential/credentialService.js";
import { createServiceLogger } from "../../logger/serviceLogger.js";

const ACTIVE_PROVIDER_KEY = "oauth:active_provider";
const LOGIN_ATTRIBUTION_KEY = "oauth:login_attribution";
const ANET_ONE_JWT_TOKEN_KEY = "anetonejwttoken";
const SESSION_REVISION_KEY = OAUTH_SESSION_REVISION_KEY;
/**
 * 早期版本登录时写入凭据所用的 provider id。ANet One 不提供厂商账号登录，
 * 这些取值只用于读取与清理已存储的会话凭据，属于已存储数据，必须保持原值。
 */
const KNOWN_OAUTH_PROVIDER_IDS = ["bigmodel", "zai", "zai_cn"] as const;
/** 早期版本按上游原始结构保存 user_info 的 provider id；其余 provider 保存归一化结构。 */
const RAW_USER_INFO_PROVIDER_IDS: ReadonlySet<string> = new Set(["zai", "zai_cn"]);
/**
 * 早期版本登录时写入的关联账号凭据。键名属于已存储数据，必须保持原值；
 * 该凭据仅限 Host 内部使用，Renderer 不得读写，清理会话时一并删除。
 */
export const LINKED_ACCOUNT_CREDENTIAL_KEY = "oauth:linked_bigmodel" as const;
const log = createServiceLogger("oauthCredentialRepo");

interface OAuthCredentialRepoOptions {
  providerIds?: readonly OAuthProviderId[];
  onCorruptOAuthSessionCleared?: (providerIds: readonly OAuthProviderId[]) => Promise<void>;
}

function accessTokenKey(provider: OAuthProviderId): string {
  return `oauth:${provider}:access_token`;
}

function refreshTokenKey(provider: OAuthProviderId): string {
  return `oauth:${provider}:refresh_token`;
}

function userInfoKey(provider: OAuthProviderId): string {
  return `oauth:${provider}:user_info`;
}

/** 判断取值是否为早期版本登录写入的 provider id。 */
export function isKnownOAuthProviderId(provider: string): boolean {
  return (KNOWN_OAUTH_PROVIDER_IDS as readonly string[]).includes(provider);
}

function storesRawUserInfo(provider: OAuthProviderId | null | undefined): boolean {
  return typeof provider === "string" && RAW_USER_INFO_PROVIDER_IDS.has(provider);
}

function collectKnownOAuthProviderIds(
  providerIds: readonly OAuthProviderId[] = [],
): OAuthProviderId[] {
  const uniqueProviderIds = new Set<OAuthProviderId>(KNOWN_OAUTH_PROVIDER_IDS);
  for (const providerId of providerIds) {
    uniqueProviderIds.add(providerId);
  }
  return [...uniqueProviderIds];
}

function inferBase64ImageMimeType(decoded: Buffer): string {
  if (
    decoded.length >= 8 &&
    decoded[0] === 0x89 &&
    decoded[1] === 0x50 &&
    decoded[2] === 0x4e &&
    decoded[3] === 0x47
  ) {
    return "image/png";
  }

  if (decoded.length >= 3 && decoded[0] === 0xff && decoded[1] === 0xd8 && decoded[2] === 0xff) {
    return "image/jpeg";
  }

  if (decoded.length >= 6 && decoded.toString("ascii", 0, 3) === "GIF") {
    return "image/gif";
  }

  if (
    decoded.length >= 12 &&
    decoded.toString("ascii", 0, 4) === "RIFF" &&
    decoded.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return "image/png";
}

function toBase64ImageDataUrl(raw: string): string | null {
  const normalized = raw.replace(/\s/g, "");
  if (normalized.length < 16 || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    return null;
  }

  const decoded = Buffer.from(normalized, "base64");
  if (decoded.length === 0) {
    return null;
  }

  const encoded = decoded.toString("base64").replace(/=+$/, "");
  if (encoded !== normalized.replace(/=+$/, "")) {
    return null;
  }

  return `data:${inferBase64ImageMimeType(decoded)};base64,${normalized}`;
}

function normalizeStoredAvatarUrl(avatar: string | undefined): string | undefined {
  const trimmed = avatar?.trim();
  if (!trimmed) {
    return undefined;
  }

  if (/^data:image\/[^;]+;base64,/i.test(trimmed) || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const dataUrl = toBase64ImageDataUrl(trimmed);
  if (dataUrl) {
    return dataUrl;
  }

  return trimmed;
}

function toOAuthUserProfileFromRawUserInfo(raw: Record<string, unknown>): OAuthUserProfile | null {
  const id = typeof raw.user_id === "string" ? raw.user_id : "unknown";
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const email = typeof raw.email === "string" ? raw.email : "";
  const username = name || email || id;
  const avatarUrl = normalizeStoredAvatarUrl(
    typeof raw.avatar === "string" ? raw.avatar : undefined,
  );

  if (!name && !email && id === "unknown") {
    return null;
  }

  return {
    id,
    username,
    displayName: username,
    ...(avatarUrl ? { avatarUrl } : {}),
    rawProfile: raw,
  };
}

/** Host 内部身份快照，不含套餐选择；仅主业务 JWT 可用于 ANet One 请求。 */
export interface OAuthIdentityMaterial {
  loginProvider: OAuthProviderId;
  anetOneUserId: string;
  sessionRevision: string | null;
  anetOneJwtToken: string;
}

/** OAuth 凭据仓储：统一 provider 命名空间 */
export class OAuthCredentialRepo {
  private readonly knownProviderIds: OAuthProviderId[];

  constructor(
    private credentialService: ICredentialService,
    options: OAuthCredentialRepoOptions = {},
  ) {
    this.knownProviderIds = collectKnownOAuthProviderIds(options.providerIds);
    this.onCorruptOAuthSessionCleared = options.onCorruptOAuthSessionCleared;
  }

  private readonly onCorruptOAuthSessionCleared?: (
    providerIds: readonly OAuthProviderId[],
  ) => Promise<void>;

  private get localStore(): Pick<
    LocalCredentialService,
    "loadMany" | "updateMany" | "deleteUnreadable"
  > {
    const store = this.credentialService as Partial<LocalCredentialService>;
    if (
      typeof store.loadMany !== "function" ||
      typeof store.updateMany !== "function" ||
      typeof store.deleteUnreadable !== "function"
    )
      throw new Error("OAuth 会话提交需要 Host 私有批量凭据存储");
    return store as Pick<LocalCredentialService, "loadMany" | "updateMany" | "deleteUnreadable">;
  }

  private sessionKeys(): string[] {
    return [
      ACTIVE_PROVIDER_KEY,
      ANET_ONE_JWT_TOKEN_KEY,
      SESSION_REVISION_KEY,
      LINKED_ACCOUNT_CREDENTIAL_KEY,
      ...this.knownProviderIds.flatMap((provider) => [
        accessTokenKey(provider),
        refreshTokenKey(provider),
        userInfoKey(provider),
      ]),
    ];
  }

  async loadSessionSnapshot(): Promise<Record<string, string | null>> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      let identity: Record<string, string | null>;
      try {
        identity = await this.localStore.loadMany([ACTIVE_PROVIDER_KEY, SESSION_REVISION_KEY]);
      } catch (error) {
        if (!isCredentialDecryptError(error)) throw error;
        await this.clearCorruptOAuthSession([ACTIVE_PROVIDER_KEY, SESSION_REVISION_KEY]);
        continue;
      }
      const provider = identity[ACTIVE_PROVIDER_KEY];
      const keys = [
        ACTIVE_PROVIDER_KEY,
        ANET_ONE_JWT_TOKEN_KEY,
        SESSION_REVISION_KEY,
        ...(provider
          ? [accessTokenKey(provider), refreshTokenKey(provider), userInfoKey(provider)]
          : []),
      ];
      try {
        const snapshot = await this.localStore.loadMany(keys);
        if (
          snapshot[ACTIVE_PROVIDER_KEY] === provider &&
          snapshot[SESSION_REVISION_KEY] === identity[SESSION_REVISION_KEY]
        )
          return snapshot;
      } catch (error) {
        if (!isCredentialDecryptError(error)) throw error;
        // 清理也比较原身份与 revision；旧渠道的坏密文不能删除已切换的新登录。
        await this.clearCorruptOAuthSession(keys, identity);
      }
    }
    throw new Error("OAuth session changed while reading credentials");
  }

  tokenSetFromSnapshot(
    snapshot: Readonly<Record<string, string | null>>,
    provider: OAuthProviderId,
  ): OAuthTokenSet | null {
    const accessToken = snapshot[accessTokenKey(provider)];
    if (!accessToken) return null;
    const refreshToken = snapshot[refreshTokenKey(provider)];
    const anetOneJwtToken = snapshot[ANET_ONE_JWT_TOKEN_KEY];
    return {
      accessToken,
      ...(refreshToken ? { refreshToken } : {}),
      ...(anetOneJwtToken ? { anetOneJwtToken } : {}),
    };
  }

  profileFromSnapshot(
    snapshot: Readonly<Record<string, string | null>>,
    provider: OAuthProviderId,
  ): OAuthUserProfile | null {
    return this.parseStoredUserProfile(snapshot[userInfoKey(provider)] ?? null, provider);
  }

  async loadIdentityMaterial(): Promise<OAuthIdentityMaterial | null> {
    const snapshot = await this.loadSessionSnapshot();
    const provider = snapshot[ACTIVE_PROVIDER_KEY];
    const profile = provider ? this.profileFromSnapshot(snapshot, provider) : null;
    const jwt = snapshot[ANET_ONE_JWT_TOKEN_KEY]?.trim();
    if (!provider || !profile || !jwt) return null;
    return {
      loginProvider: provider,
      anetOneUserId: profile.id,
      sessionRevision: snapshot[SESSION_REVISION_KEY] ?? null,
      anetOneJwtToken: jwt,
    };
  }

  async commitSession(
    expected: Readonly<Record<string, string | null>>,
    provider: OAuthProviderId,
    tokenSet: OAuthTokenSet,
    profile: OAuthUserProfile,
    assertCurrent?: () => void,
  ): Promise<boolean> {
    const changes: Record<string, string | null> = Object.fromEntries(
      this.sessionKeys().map((key) => [key, null]),
    );
    Object.assign(changes, {
      [ACTIVE_PROVIDER_KEY]: provider,
      [SESSION_REVISION_KEY]: randomUUID(),
      [ANET_ONE_JWT_TOKEN_KEY]: tokenSet.anetOneJwtToken ?? null,
      [accessTokenKey(provider)]: tokenSet.accessToken,
      [refreshTokenKey(provider)]: tokenSet.refreshToken ?? null,
      [userInfoKey(provider)]: JSON.stringify(
        storesRawUserInfo(provider) && profile.rawProfile ? profile.rawProfile : profile,
      ),
    });
    return this.localStore.updateMany(changes, { expected, assertCurrent });
  }

  async clearSession(expected: Readonly<Record<string, string | null>>): Promise<boolean> {
    return this.localStore.updateMany(
      {
        ...Object.fromEntries(this.sessionKeys().map((key) => [key, null])),
        [SESSION_REVISION_KEY]: randomUUID(),
      },
      { expected },
    );
  }

  async getActiveProvider(): Promise<OAuthProviderId | null> {
    return this.loadActiveProvider();
  }

  async setActiveProvider(provider: OAuthProviderId | null): Promise<void> {
    await this.saveActiveProvider(provider);
  }

  async loadActiveProvider(): Promise<OAuthProviderId | null> {
    try {
      return await this.credentialService.load(ACTIVE_PROVIDER_KEY);
    } catch (error) {
      if (!isCredentialDecryptError(error)) {
        throw error;
      }

      await this.clearCorruptOAuthSession([ACTIVE_PROVIDER_KEY]);
      return this.credentialService.load(ACTIVE_PROVIDER_KEY);
    }
  }

  async saveActiveProvider(provider: OAuthProviderId | null): Promise<void> {
    const snapshot = await this.loadSessionSnapshot();
    if (!provider) {
      if (!(await this.clearSession(snapshot)))
        throw new Error("OAuth session changed before clearing provider");
      return;
    }
    if (
      !(await this.localStore.updateMany(
        {
          [ACTIVE_PROVIDER_KEY]: provider,
          [SESSION_REVISION_KEY]: randomUUID(),
        },
        { expected: snapshot },
      ))
    )
      throw new Error("OAuth session changed before updating provider");
  }

  async loadActiveTokenSet(): Promise<OAuthTokenSet | null> {
    const snapshot = await this.loadSessionSnapshot();
    const provider = snapshot[ACTIVE_PROVIDER_KEY];
    return provider ? this.tokenSetFromSnapshot(snapshot, provider) : null;
  }

  async saveActiveTokenSet(tokenSet: OAuthTokenSet): Promise<void> {
    const snapshot = await this.loadSessionSnapshot();
    const provider = snapshot[ACTIVE_PROVIDER_KEY];
    if (!provider) throw new Error("保存当前登录 token 前缺少 active provider");
    if (!(await this.saveTokenSet(provider, tokenSet, snapshot)))
      throw new Error("OAuth session changed before token update");
  }

  async loadActiveUserProfile(): Promise<OAuthUserProfile | null> {
    const snapshot = await this.loadSessionSnapshot();
    const provider = snapshot[ACTIVE_PROVIDER_KEY];
    return provider ? this.profileFromSnapshot(snapshot, provider) : null;
  }

  async saveActiveUserProfile(profile: OAuthUserProfile): Promise<void> {
    const snapshot = await this.loadSessionSnapshot();
    const provider = snapshot[ACTIVE_PROVIDER_KEY];
    if (!provider) throw new Error("保存当前登录 user 前缺少 active provider");
    if (!(await this.saveUserProfile(provider, profile, snapshot)))
      throw new Error("OAuth session changed before profile update");
  }

  async saveLoginAttribution(attribution: OAuthLoginAttribution): Promise<void> {
    const persistAttribution = Object.fromEntries(
      Object.entries(attribution).flatMap(([key, value]) => {
        const trimmed = typeof value === "string" ? value.trim() : "";
        return trimmed ? [[key, trimmed]] : [];
      }),
    );

    if (Object.keys(persistAttribution).length === 0) {
      return;
    }

    await this.credentialService.save(LOGIN_ATTRIBUTION_KEY, JSON.stringify(persistAttribution));
  }

  async loadLoginAttribution(): Promise<OAuthLoginAttribution | null> {
    let raw: string | null;
    try {
      raw = await this.credentialService.load(LOGIN_ATTRIBUTION_KEY);
    } catch (error) {
      if (!isCredentialDecryptError(error)) {
        throw error;
      }
      return null;
    }

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      // 兼容本分支早期保存过的 { params, expiresAt } 结构；取消 TTL 后只读取 params。
      const storedParams =
        parsed.params && typeof parsed.params === "object"
          ? (parsed.params as Record<string, unknown>)
          : parsed;

      const params = Object.fromEntries(
        Object.entries(storedParams).flatMap(([key, value]) =>
          (key === "channel_id" || key === "utm_source" || key === "utm_campaign") &&
          typeof value === "string" &&
          value.trim()
            ? [[key, value.trim()]]
            : [],
        ),
      ) as OAuthLoginAttribution;
      if (Object.keys(params).length === 0) {
        await this.credentialService.delete(LOGIN_ATTRIBUTION_KEY);
        return null;
      }
      return params;
    } catch {
      await this.credentialService.delete(LOGIN_ATTRIBUTION_KEY);
      return null;
    }
  }

  async clearActiveSession(expected?: Readonly<Record<string, string | null>>): Promise<boolean> {
    return this.clearSession(expected ?? (await this.loadSessionSnapshot()));
  }

  async loadTokenSet(provider: OAuthProviderId): Promise<OAuthTokenSet | null> {
    return this.tokenSetFromSnapshot(await this.loadSessionSnapshot(), provider);
  }

  async loadCachedSessionTokens(
    provider: OAuthProviderId,
  ): Promise<{ key: string; value: string }[] | null> {
    const snapshot = await this.loadSessionSnapshot();
    if (snapshot[ACTIVE_PROVIDER_KEY] !== provider) return null;
    return [ANET_ONE_JWT_TOKEN_KEY, accessTokenKey(provider)].map((key) => ({
      key,
      value: snapshot[key]?.trim() ?? "",
    }));
  }

  async saveTokenSet(
    provider: OAuthProviderId,
    tokenSet: OAuthTokenSet,
    expected?: Readonly<Record<string, string | null>>,
  ): Promise<boolean> {
    return this.localStore.updateMany(
      {
        [accessTokenKey(provider)]: tokenSet.accessToken,
        [refreshTokenKey(provider)]: tokenSet.refreshToken ?? null,
        [ANET_ONE_JWT_TOKEN_KEY]: tokenSet.anetOneJwtToken ?? null,
        [SESSION_REVISION_KEY]: randomUUID(),
      },
      { expected: expected ?? (await this.loadSessionSnapshot()) },
    );
  }

  async loadUserProfile(provider: OAuthProviderId): Promise<OAuthUserProfile | null> {
    return this.profileFromSnapshot(await this.loadSessionSnapshot(), provider);
  }

  private parseStoredUserProfile(
    raw: string | null,
    provider?: OAuthProviderId,
  ): OAuthUserProfile | null {
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<OAuthUserProfile>;
      if (
        typeof parsed.id === "string" &&
        typeof parsed.username === "string" &&
        typeof parsed.displayName === "string"
      ) {
        const avatarUrl = typeof parsed.avatarUrl === "string" ? parsed.avatarUrl : undefined;
        const rawProfile =
          typeof parsed.rawProfile === "object" && parsed.rawProfile !== null
            ? parsed.rawProfile
            : undefined;
        return {
          id: parsed.id,
          username: parsed.username,
          displayName: parsed.displayName,
          ...(avatarUrl ? { avatarUrl } : {}),
          ...(rawProfile ? { rawProfile } : {}),
        };
      }

      if (storesRawUserInfo(provider) && typeof parsed === "object" && parsed !== null) {
        // 早期版本对这类 provider 按上游返回的 data.user 原样持久化 user_info，
        // 读取时需要从 user_id/name/avatar 重新映射展示字段。
        const rawProfile = toOAuthUserProfileFromRawUserInfo(parsed as Record<string, unknown>);
        if (rawProfile) {
          return rawProfile;
        }
      }
    } catch {
      // ignore parse error and fallback to null
    }

    return null;
  }

  async saveUserProfile(
    provider: OAuthProviderId,
    profile: OAuthUserProfile,
    expected?: Readonly<Record<string, string | null>>,
  ): Promise<boolean> {
    // 按原始结构保存 user_info 的 provider 继续写入原始结构，与已存储数据及读取逻辑保持一致，
    // 避免只保存归一化展示字段而丢失 email/name/avatar 原始结构。
    const persistProfile =
      storesRawUserInfo(provider) && profile.rawProfile ? profile.rawProfile : profile;

    return this.localStore.updateMany(
      {
        [userInfoKey(provider)]: JSON.stringify(persistProfile),
        [SESSION_REVISION_KEY]: randomUUID(),
      },
      { expected: expected ?? (await this.loadSessionSnapshot()) },
    );
  }

  async clearUserProfile(provider: OAuthProviderId): Promise<void> {
    const snapshot = await this.loadSessionSnapshot();
    if (
      !(await this.localStore.updateMany(
        {
          [userInfoKey(provider)]: null,
          [SESSION_REVISION_KEY]: randomUUID(),
        },
        { expected: snapshot },
      ))
    )
      throw new Error("OAuth session changed before clearing profile");
  }

  async clearProvider(provider: OAuthProviderId): Promise<void> {
    const snapshot = await this.loadSessionSnapshot();
    if (snapshot[ACTIVE_PROVIDER_KEY] === provider) {
      await this.clearSession(snapshot);
      return;
    }
    await this.localStore.updateMany(
      {
        [accessTokenKey(provider)]: null,
        [refreshTokenKey(provider)]: null,
        [userInfoKey(provider)]: null,
        [SESSION_REVISION_KEY]: randomUUID(),
      },
      { expected: snapshot },
    );
  }

  async clearAll(_providers: OAuthProviderId[]): Promise<void> {
    if (!(await this.clearSession(await this.loadSessionSnapshot())))
      throw new Error("OAuth session changed before logout");
  }

  private async clearCorruptOAuthSession(
    keys: readonly string[],
    expected?: Readonly<Record<string, string | null>>,
  ): Promise<void> {
    const deleted = await this.localStore.deleteUnreadable(keys, {
      expected,
      removeKeys: this.sessionKeys(),
      replacements: { [SESSION_REVISION_KEY]: randomUUID() },
    });
    if (!deleted) return;
    try {
      await this.onCorruptOAuthSessionCleared?.(this.knownProviderIds);
    } catch (error) {
      // 派生模型 provider 清理失败不能阻断 OAuth 损坏态恢复。
      // 主 OAuth 凭据已经删除，用户必须能回到可重新登录的未登录态。
      log.warn(undefined, "clear derived provider keys after corrupt OAuth session failed", error);
    }
  }
}
