import { ApiError, type ApiClient, type ApiRequestInit } from "@anet-one/shared";
import { withRequestIdHeader } from "./requestIdHeaders.js";

interface NodeApiClientOptions {
  fetchImpl?: typeof fetch;
}

function resolveMethod(init?: ApiRequestInit): string {
  return (init?.method ?? "GET").toUpperCase();
}

function resolveUrl(input: string | URL): string {
  return typeof input === "string" ? input : input.toString();
}

export class NodeApiClient implements ApiClient {
  private readonly fetchImpl?: typeof fetch;
  constructor(options: NodeApiClientOptions = {}) {
    this.fetchImpl = options.fetchImpl;
  }

  async request(input: string | URL, init?: ApiRequestInit): Promise<Response> {
    const url = resolveUrl(input);
    const method = resolveMethod(init);
    const timeoutMs = init?.timeoutMs;
    const controller = timeoutMs && timeoutMs > 0 ? new AbortController() : null;
    let didTimeout = false;
    const timer =
      controller && timeoutMs
        ? setTimeout(() => {
            didTimeout = true;
            controller.abort();
          }, timeoutMs)
        : null;

    try {
      const signal = controller
        ? init?.signal
          ? AbortSignal.any([init.signal, controller.signal])
          : controller.signal
        : init?.signal;
      if (signal?.aborted) {
        throw new DOMException("The operation was aborted.", "AbortError");
      }
      const fetchImpl = this.fetchImpl ?? globalThis.fetch;
      const requestHeaders = withRequestIdHeader(init?.headers);
      // authFailurePolicy 只对调用方有意义，不随请求发出。
      const { authFailurePolicy: _authFailurePolicy, ...fetchInit } = init ?? {};
      const response = await fetchImpl(input, {
        ...fetchInit,
        headers: requestHeaders,
        ...(signal ? { signal } : {}),
      });
      if (signal?.aborted) throw new DOMException("The operation was aborted.", "AbortError");
      return response;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiError({
          message:
            didTimeout && timeoutMs ? `Request timed out after ${timeoutMs}ms` : error.message,
          url,
          method,
          cause: error,
        });
      }

      const message = error instanceof Error ? error.message : String(error);
      throw new ApiError({
        message,
        url,
        method,
        cause: error,
      });
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }
}

export function createNodeApiClient(options: NodeApiClientOptions = {}): ApiClient {
  return new NodeApiClient(options);
}
