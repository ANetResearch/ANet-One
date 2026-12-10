import type { ProviderConfigLayerSnapshot, ProviderSource } from "@anet-one/provider";
import { buildConfigServiceUrl } from "@anet-one/shared";
import {
  normalizeANetOneBuiltinConfigServiceUrl,
  resolveANetOneBuiltinCachePaths,
} from "./anet-one-builtin-cache-paths.js";
import { NodeANetOneBuiltinProviderConfigSource } from "./anet-one-builtin-provider-config-source.js";
import {
  ANetOneBuiltinRemoteSynchronizer,
  type ANetOneBuiltinRefreshResult,
  type ANetOneBuiltinRemoteSynchronizerOptions,
} from "./anet-one-builtin-remote-synchronizer.js";

export interface EndpointScopedANetOneBuiltinSourceOptions {
  readonly bundledFilePath: string;
  readonly environmentConfigRoot: string;
  readonly platform: string;
  readonly appVersion: string;
  /** 产品配置服务基址；为空（或不是 http(s) 地址）时只用随包目录，不刷新。 */
  readonly resolveConfigServiceUrl: () => string | Promise<string>;
  readonly fetchRelease: ANetOneBuiltinRemoteSynchronizerOptions["fetchRelease"];
  readonly onRefreshResult?: ANetOneBuiltinRemoteSynchronizerOptions["onRefreshResult"];
  readonly watch?: boolean;
}

/**
 * 让产品配置服务地址同时决定 Active/LKG 与刷新控制路径。
 * 地址切换只替换当前 Source，不读取上一地址的缓存。未配置时落在固定的未配置缓存段，
 * 只读随包目录，不建立刷新。
 */
export class EndpointScopedANetOneBuiltinSource implements ProviderSource<ProviderConfigLayerSnapshot> {
  readonly #options: EndpointScopedANetOneBuiltinSourceOptions;
  readonly #listeners = new Set<(reason: string) => void>();
  #current: CurrentEndpointSource | null = null;
  #ensureInFlight: Promise<CurrentEndpointSource> | null = null;
  #disposed = false;

  constructor(options: EndpointScopedANetOneBuiltinSourceOptions) {
    this.#options = options;
  }

  async read(): Promise<ProviderConfigLayerSnapshot> {
    return (await this.#ensureCurrent()).source.read();
  }

  onDidChange(listener: (reason: string) => void): () => void {
    this.#assertNotDisposed();
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  async refresh(options?: { readonly force?: boolean }): Promise<ANetOneBuiltinRefreshResult> {
    const { synchronizer } = await this.#ensureCurrent();
    return synchronizer ? synchronizer.refresh(options) : "skipped";
  }

  /** 返回当前 Environment Endpoint 对应、已完成物化的 Active Config 路径。 */
  async resolveActiveFilePath(): Promise<string> {
    return (await this.#ensureCurrent()).activeFilePath;
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#current?.dispose();
    this.#current = null;
    this.#listeners.clear();
  }

  async #ensureCurrent(): Promise<CurrentEndpointSource> {
    this.#assertNotDisposed();
    if (this.#ensureInFlight) return this.#ensureInFlight;
    const ensure = this.#resolveCurrent().finally(() => {
      if (this.#ensureInFlight === ensure) this.#ensureInFlight = null;
    });
    this.#ensureInFlight = ensure;
    return ensure;
  }

  /** 规范化后的配置服务基址；未配置或不可用时为空串，不抛出。 */
  async #resolveConfigServiceUrl(): Promise<string> {
    const raw = await this.#options.resolveConfigServiceUrl();
    return buildConfigServiceUrl("/", raw) ? normalizeANetOneBuiltinConfigServiceUrl(raw) : "";
  }

  async #resolveCurrent(): Promise<CurrentEndpointSource> {
    const configServiceUrl = await this.#resolveConfigServiceUrl();
    const paths = resolveANetOneBuiltinCachePaths({
      environmentConfigRoot: this.#options.environmentConfigRoot,
      platform: this.#options.platform,
      appVersion: this.#options.appVersion,
      configServiceUrl,
    });
    if (this.#current?.activeFilePath === paths.activeFilePath) return this.#current;

    const source = new NodeANetOneBuiltinProviderConfigSource({
      bundledFilePath: this.#options.bundledFilePath,
      activeFilePath: paths.activeFilePath,
      watch: this.#options.watch,
    });
    const sourceDispose = source.onDidChange((reason) => this.#emit(reason));
    const synchronizer = configServiceUrl
      ? new ANetOneBuiltinRemoteSynchronizer({
          source,
          controlFilePath: paths.controlFilePath,
          resolveEndpointKey: () => this.#resolveConfigServiceUrl(),
          fetchRelease: this.#options.fetchRelease,
          onRefreshResult: this.#options.onRefreshResult,
        })
      : null;
    try {
      await source.read();
      this.#assertNotDisposed();
    } catch (error) {
      sourceDispose();
      synchronizer?.dispose();
      source.dispose();
      throw error;
    }

    const previous = this.#current;
    const current = new CurrentEndpointSource(
      paths.activeFilePath,
      source,
      synchronizer,
      sourceDispose,
    );
    this.#current = current;
    previous?.dispose();
    if (previous) this.#emit("endpoint-changed");
    return current;
  }

  #emit(reason: string): void {
    if (this.#disposed) return;
    for (const listener of this.#listeners) listener(reason);
  }

  #assertNotDisposed(): void {
    if (this.#disposed) throw new Error("EndpointScopedANetOneBuiltinSource 已 dispose");
  }
}

class CurrentEndpointSource {
  constructor(
    readonly activeFilePath: string,
    readonly source: NodeANetOneBuiltinProviderConfigSource,
    readonly synchronizer: ANetOneBuiltinRemoteSynchronizer | null,
    readonly sourceDispose: () => void,
  ) {}

  dispose(): void {
    this.sourceDispose();
    this.synchronizer?.dispose();
    this.source.dispose();
  }
}
