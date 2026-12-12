import { randomUUID } from "node:crypto";
import { posix } from "node:path";
import type { OutgoingHttpHeaders } from "node:http";
import type { CustomPublishOptions, PackageFileInfo } from "builder-util-runtime";
import type { ElectronReleaseChannel } from "@anet-one/shared";
import {
  Provider,
  AppImageUpdater,
  DebUpdater,
  RpmUpdater,
  PacmanUpdater,
  type AppUpdater,
  type ResolvedUpdateFileInfo,
  type UpdateFileInfo,
  type UpdateInfo,
} from "electron-updater";
import type { ProviderRuntimeOptions } from "electron-updater/out/providers/Provider.js";
import { parse as parseYaml } from "yaml";
import { admitManifestFileWithoutChecksum } from "./updateVerificationPolicy.js";

const MANIFEST_ACCEPT_HEADER = "application/x-yaml,text/yaml,text/plain,*/*";
const UPDATER_STAGING_ID_HEADER = "x-user-staging-id";

/**
 * electron-updater keeps a per-installation id in `<userData>/.updaterId` and sends it as
 * `x-user-staging-id` on every update request. The id is replaced by one held in memory for
 * this process only, so nothing is written to disk; the provider drops the header.
 */
export function keepUpdaterStagingIdInMemory(updater: AppUpdater): void {
  const value = Promise.resolve(randomUUID());
  Object.defineProperty(updater, "stagingUserIdPromise", {
    configurable: true,
    value: { hasValue: true, value },
  });
}

function withoutStagingIdHeader(headers: OutgoingHttpHeaders | null): OutgoingHttpHeaders | null {
  if (!headers) return headers;
  const next = Object.fromEntries(
    Object.entries(headers).filter(([name]) => name.toLowerCase() !== UPDATER_STAGING_ID_HEADER),
  );
  return Object.keys(next).length > 0 ? next : null;
}

/**
 * 发布源（manifest）地址由产品配置给出，不再指向上游厂商的服务，也不携带登录凭据或设备标识。
 * 地址中的 `{platform}` 与 `{channel}` 会被替换为平台（如 `darwin-aarch64`）与通道
 * （`stable` / `preview`），便于用静态文件托管；同时仍以查询参数 platform、channel 传递。
 */
export interface ManifestUpdateProviderOptions extends CustomPublishOptions {
  /** 必填；electron-updater 的构造签名要求可选，缺失时构造即失败。 */
  manifestUrl?: string;
  releasePlatform?: string;
  releaseChannel?: ElectronReleaseChannel;
  resolveReleaseChannel?: () => ElectronReleaseChannel | Promise<ElectronReleaseChannel>;
}

function normalizeReleaseChannel(channel: string | null | undefined): ElectronReleaseChannel {
  return channel === "preview" ? "preview" : "stable";
}

function mapReleaseChannelToApiValue(channel: ElectronReleaseChannel): string {
  return channel === "preview" ? "3" : "1";
}

function mapElectronReleaseArch(arch: string): string {
  switch (arch) {
    case "arm64":
      return "aarch64";
    case "x64":
      return "x86_64";
    case "ia32":
      return "x86";
    default:
      return arch;
  }
}

function mapElectronReleasePlatform(platform: NodeJS.Platform): string {
  switch (platform) {
    case "win32":
      return "windows";
    case "darwin":
      return "darwin";
    case "linux":
      return "linux";
    default:
      return platform;
  }
}

export function getElectronReleasePlatform(
  platform: NodeJS.Platform = process.platform,
  arch = process.env["TEST_UPDATER_ARCH"] || process.arch,
): string {
  return `${mapElectronReleasePlatform(platform)}-${mapElectronReleaseArch(arch)}`;
}

export function buildElectronManifestUrl(options: {
  manifestUrl: string | undefined;
  platform: string;
  channel: ElectronReleaseChannel;
}): URL {
  const template = options.manifestUrl?.trim() ?? "";
  if (!template) {
    throw new Error("No release feed is configured");
  }
  const url = new URL(
    template
      .replaceAll("{platform}", encodeURIComponent(options.platform))
      .replaceAll("{channel}", options.channel),
  );
  url.searchParams.set("platform", options.platform);
  url.searchParams.set("channel", mapReleaseChannelToApiValue(options.channel));
  return url;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function readManifestFileList(updateInfo: UpdateInfo): UpdateFileInfo[] {
  if (Array.isArray(updateInfo.files) && updateInfo.files.length > 0) {
    return updateInfo.files;
  }

  const legacyInfo = updateInfo as UpdateInfo & {
    path?: unknown;
    sha2?: unknown;
    sha512?: unknown;
  };
  if (typeof legacyInfo.path === "string") {
    return [
      {
        url: legacyInfo.path,
        ...(typeof legacyInfo.sha2 === "string" ? { sha2: legacyInfo.sha2 } : {}),
        ...(typeof legacyInfo.sha512 === "string" ? { sha512: legacyInfo.sha512 } : {}),
      } as UpdateFileInfo,
    ];
  }

  throw new Error("Manifest update info does not contain files or path");
}

function resolveManifestUrl(pathname: string, baseUrl: URL): URL {
  return new URL(pathname, baseUrl);
}

function getLinuxUpdateExtensions(updater: AppUpdater): readonly string[] | null {
  // Linux 的实际更新器由安装包类型决定，不能把 deb/rpm/pacman 统一当作
  // 不支持更新的产物删除；复用已有 updater 实例，避免再次读取安装类型产生分歧。
  if (updater instanceof AppImageUpdater) return [".appimage"];
  if (updater instanceof DebUpdater) return [".deb"];
  if (updater instanceof RpmUpdater) return [".rpm"];
  if (updater instanceof PacmanUpdater) return [".pkg.tar.zst", ".pacman"];
  return null;
}

function resolveManifestFiles(
  updateInfo: UpdateInfo,
  baseUrl: URL,
  linuxExtensions: readonly string[] | null,
): ResolvedUpdateFileInfo[] {
  const updateFiles = readManifestFileList(updateInfo).filter((file) => {
    const pathname = resolveManifestUrl(file.url, baseUrl).pathname.toLowerCase();
    return !linuxExtensions || linuxExtensions.some((extension) => pathname.endsWith(extension));
  });
  // 缺少当前格式时，上游 findFile 会回退其他包或返回 undefined，
  // 随后报非法缓存路径/TypeError；在解析边界失败，禁止跨安装格式更新。
  if (updateFiles.length === 0) {
    throw new Error(`Manifest contains no update file for ${linuxExtensions?.join(" / ")}`);
  }
  const resolved: ResolvedUpdateFileInfo[] = updateFiles.map((fileInfo) => {
    // Security and control「Update verification」关闭时接受并记下该版本未校验，安装前再由对话框确认。
    if (
      !fileInfo.sha512 &&
      !("sha2" in fileInfo && fileInfo.sha2) &&
      !admitManifestFileWithoutChecksum(updateInfo.version)
    ) {
      throw new Error(`Manifest file is missing checksum: ${fileInfo.url}`);
    }

    const url = resolveManifestUrl(fileInfo.url, baseUrl);
    // PacmanUpdater 仍用 .pacman 后缀识别缓存名，.pkg.tar.zst 会退回
    // info.url；只给缓存提供文件名，避免完整 URL 被拼进 pending/temp-https:/...。
    const info = linuxExtensions?.includes(".pkg.tar.zst")
      ? { ...fileInfo, url: posix.basename(decodeURIComponent(url.pathname)) }
      : fileInfo;
    return {
      url,
      info,
    } satisfies ResolvedUpdateFileInfo;
  });

  const packages = isRecord((updateInfo as { packages?: unknown }).packages)
    ? ((updateInfo as { packages?: Record<string, PackageFileInfo> }).packages ?? null)
    : null;
  const packageInfo = packages?.[process.arch] ?? packages?.ia32;
  if (packageInfo && resolved[0]) {
    resolved[0].packageInfo = {
      ...packageInfo,
      path: resolveManifestUrl(packageInfo.path, baseUrl).href,
    };
  }

  return resolved;
}

export class ManifestUpdateProvider extends Provider<UpdateInfo> {
  private readonly options: ManifestUpdateProviderOptions;
  private readonly releasePlatform: string;
  private readonly linuxExtensions: readonly string[] | null;
  private resolveBaseUrl: URL;

  constructor(
    options: ManifestUpdateProviderOptions,
    updater: AppUpdater,
    runtimeOptions: ProviderRuntimeOptions,
  ) {
    super(runtimeOptions);
    this.options = options;
    this.linuxExtensions = getLinuxUpdateExtensions(updater);
    this.releasePlatform = options.releasePlatform?.trim() || getElectronReleasePlatform();
    this.resolveBaseUrl = new URL(
      "./",
      buildElectronManifestUrl({
        manifestUrl: options.manifestUrl,
        platform: this.releasePlatform,
        channel: normalizeReleaseChannel(options.releaseChannel),
      }),
    );
  }

  override get isUseMultipleRangeRequest(): boolean {
    return false;
  }

  override setRequestHeaders(value: OutgoingHttpHeaders | null): void {
    super.setRequestHeaders(withoutStagingIdHeader(value));
  }

  override async getLatestVersion(): Promise<UpdateInfo> {
    const releaseChannel = await this.resolveReleaseChannel();
    const manifestUrl = buildElectronManifestUrl({
      manifestUrl: this.options.manifestUrl,
      platform: this.releasePlatform,
      channel: releaseChannel,
    });
    // manifest 中的相对文件路径相对 manifest 所在目录解析，静态托管时安装包与 manifest 同目录。
    this.resolveBaseUrl = new URL("./", manifestUrl);
    const releaseChannelApiValue = mapReleaseChannelToApiValue(releaseChannel);

    const raw = await this.httpRequest(manifestUrl, {
      accept: MANIFEST_ACCEPT_HEADER,
      "X-Platform": this.releasePlatform,
      "X-Release-Channel": releaseChannelApiValue,
    });
    if (!raw) {
      throw new Error(`Empty electron update manifest: ${manifestUrl.toString()}`);
    }

    const parsed = parseYaml(raw);
    if (!isRecord(parsed) || typeof parsed.version !== "string") {
      throw new Error(`Invalid electron update manifest: ${manifestUrl.toString()}`);
    }

    return {
      ...(parsed as unknown as UpdateInfo),
      // Bugfix: preview/stable 切换时旧 manifest 请求可能晚于新请求返回。
      // electron-updater 的 update-available 事件默认不带请求通道，main 进程无法识别过期结果；
      // 这里把本次请求通道随 UpdateInfo 带回去，避免旧通道覆盖更新弹窗内容。
      anetOneReleaseChannel: releaseChannel,
    } as UpdateInfo;
  }

  override resolveFiles(updateInfo: UpdateInfo): ResolvedUpdateFileInfo[] {
    return resolveManifestFiles(updateInfo, this.resolveBaseUrl, this.linuxExtensions);
  }

  private async resolveReleaseChannel(): Promise<ElectronReleaseChannel> {
    const resolved =
      (await this.options.resolveReleaseChannel?.()) ?? this.options.releaseChannel ?? "stable";
    return normalizeReleaseChannel(resolved);
  }
}
