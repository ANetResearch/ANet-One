/**
 * 大模型客户端：OpenAI 兼容的 chat/completions。
 *
 * 评委、驱动与旁证席位都经这里调用。只做三件事：并发上限、可恢复错误的退避重试、把应答解析成 JSON。
 * 密钥只出现在请求头，不进入日志、错误说明或返回值。
 */
export interface LlmEndpoint {
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
}

export interface LlmUsage {
  readonly calls: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface LlmRequest {
  readonly system: string;
  readonly user: string;
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly signal?: AbortSignal;
}

const DEFAULT_MAX_TOKENS = 16_000;

export class LlmError extends Error {
  constructor(
    readonly code: "auth" | "quota" | "model" | "network" | "bad-output" | "aborted",
    message: string,
    /** 回答被输出上限截断。 */
    readonly truncated = false,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

const RETRYABLE = new Set([408, 409, 425, 429, 500, 502, 503, 504, 520, 522, 524]);
/** 推理模型的长请求经网关时会被静默挂起：流式接收，按「多久没有新数据」判定，而不是按总时长。 */
const IDLE_TIMEOUT_MS = 90_000;
const FIRST_BYTE_TIMEOUT_MS = 150_000;

export function chatCompletionsUrl(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/u, "");
  if (base.endsWith("/chat/completions")) return base;
  // 裸域名补 /v1；带路径的地址（/v1、/v4、/compatible-mode/v1）原样使用。
  const path = new URL(base).pathname;
  return `${base}${path === "/" || path === "" ? "/v1" : ""}/chat/completions`;
}

/** 从应答中取出 JSON 对象：容忍代码围栏与前后说明文字。 */
export function parseJsonObject(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/u.exec(text)?.[1];
  for (const candidate of [fenced, text]) {
    if (!candidate) continue;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start < 0 || end <= start) continue;
    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch {
      // 换下一种取法。
    }
  }
  throw new LlmError("bad-output", "The model did not return valid JSON");
}

function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(new LlmError("aborted", "Stopped"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    if (signal?.aborted) abort();
    else signal?.addEventListener("abort", abort, { once: true });
  });
}

interface StreamedAnswer {
  readonly content: string;
  readonly finish: string;
  readonly usage?: { prompt_tokens?: number; completion_tokens?: number };
}

interface Delta {
  choices?: {
    delta?: { content?: string | null };
    message?: { content?: string | null };
    finish_reason?: string | null;
  }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
  error?: { message?: string };
}

/** 读取 SSE；不支持流式的服务会直接返回一个 JSON，同样接受。 */
async function readAnswer(response: Response, onData: () => void): Promise<StreamedAnswer> {
  let content = "";
  let finish = "";
  let usage: StreamedAnswer["usage"];
  const take = (json: string) => {
    const data = JSON.parse(json) as Delta;
    if (data.error)
      throw new LlmError("network", (data.error.message ?? "Stream error").slice(0, 300));
    const choice = data.choices?.[0];
    content += choice?.delta?.content ?? choice?.message?.content ?? "";
    finish = choice?.finish_reason ?? finish;
    usage = data.usage ?? usage;
  };
  if (!response.body || !(response.headers.get("content-type") ?? "").includes("event-stream")) {
    take(await response.text());
    return { content, finish, usage };
  }
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    onData();
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (data && data !== "[DONE]") take(data);
    }
  }
  if (!finish) throw new LlmError("network", "The answer ended early");
  return { content, finish, usage };
}

export class LlmClient {
  private active = 0;
  private readonly waiting: (() => void)[] = [];
  private readonly totals = new Map<string, { calls: number; input: number; output: number }>();

  constructor(
    private readonly options: {
      readonly concurrency?: number;
      readonly fetch?: FetchLike;
      readonly retries?: number;
    } = {},
  ) {}

  usage(): Readonly<Record<string, LlmUsage>> {
    return Object.fromEntries(
      [...this.totals].map(([model, t]) => [
        model,
        { calls: t.calls, inputTokens: t.input, outputTokens: t.output },
      ]),
    );
  }

  /** 请求一个 JSON 对象，并用 validate 校验；格式不合格时重新请求。 */
  async json<T>(
    endpoint: LlmEndpoint,
    request: LlmRequest,
    validate: (value: unknown) => T,
  ): Promise<T> {
    let last: unknown;
    let maxTokens = request.maxTokens ?? DEFAULT_MAX_TOKENS;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return validate(parseJsonObject(await this.text(endpoint, { ...request, maxTokens })));
      } catch (error) {
        if (error instanceof LlmError && error.code !== "bad-output") throw error;
        // 推理模型偶尔把输出上限用在推理上：放宽上限再试，而不是让整个作业失败。
        if (error instanceof LlmError && error.truncated)
          maxTokens = Math.min(96_000, maxTokens * 2);
        last = error;
      }
    }
    if (last instanceof LlmError) throw last;
    throw new LlmError("bad-output", last instanceof Error ? last.message : String(last));
  }

  async text(endpoint: LlmEndpoint, request: LlmRequest): Promise<string> {
    await this.acquire(request.signal);
    try {
      return await this.send(endpoint, request);
    } finally {
      this.release();
    }
  }

  private async acquire(signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) throw new LlmError("aborted", "Stopped");
    if (this.active >= (this.options.concurrency ?? 8)) {
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    } else {
      this.active += 1;
    }
    // 名额由 release 直接移交；拿到名额后才发现已停止时要还回去。
    if (signal?.aborted) {
      this.release();
      throw new LlmError("aborted", "Stopped");
    }
  }

  private release(): void {
    const next = this.waiting.shift();
    if (next) next();
    else this.active -= 1;
  }

  private async send(endpoint: LlmEndpoint, request: LlmRequest): Promise<string> {
    const doFetch = this.options.fetch ?? fetch;
    const retries = this.options.retries ?? 5;
    const body = JSON.stringify({
      model: endpoint.model,
      temperature: request.temperature ?? 0,
      max_tokens: request.maxTokens ?? DEFAULT_MAX_TOKENS,
      stream: true,
      stream_options: { include_usage: true },
      messages: [
        { role: "system", content: request.system },
        { role: "user", content: request.user },
      ],
    });
    for (let attempt = 0; ; attempt += 1) {
      const idle = new AbortController();
      let timer = setTimeout(() => idle.abort(), FIRST_BYTE_TIMEOUT_MS);
      const touch = () => {
        clearTimeout(timer);
        timer = setTimeout(() => idle.abort(), IDLE_TIMEOUT_MS);
      };
      let failure: LlmError;
      try {
        const response = await doFetch(chatCompletionsUrl(endpoint.baseUrl), {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${endpoint.apiKey}`,
          },
          body,
          signal: request.signal ? AbortSignal.any([request.signal, idle.signal]) : idle.signal,
        });
        if (response.ok) {
          touch();
          const answer = await readAnswer(response, touch);
          this.count(endpoint.model, answer.usage);
          if (answer.finish === "length")
            throw new LlmError("bad-output", "The answer was cut off at the length limit", true);
          if (answer.content.trim()) return answer.content;
          failure = new LlmError("bad-output", `Empty answer (${answer.finish || "unknown"})`);
        } else {
          const detail = (await response.text()).slice(0, 300);
          if (response.status === 401 || response.status === 403)
            throw new LlmError("auth", `The service refused the key (${response.status})`);
          if (response.status === 402) throw new LlmError("quota", "The account has no balance");
          failure = new LlmError("network", `HTTP ${response.status}: ${detail}`);
          if (!RETRYABLE.has(response.status))
            throw new LlmError("model", `HTTP ${response.status}: ${detail}`);
        }
      } catch (error) {
        if (request.signal?.aborted) throw new LlmError("aborted", "Stopped");
        // 流中断可以重试；密钥、余额、模型名与截断重试也不会成功。
        if (error instanceof LlmError && error.code !== "network") throw error;
        failure =
          error instanceof LlmError
            ? error
            : new LlmError("network", error instanceof Error ? error.message : String(error));
      } finally {
        clearTimeout(timer);
      }
      if (attempt >= retries) throw failure;
      await pause(
        Math.min(30_000, 1500 * 2 ** attempt) * (0.7 + Math.random() * 0.6),
        request.signal,
      );
    }
  }

  private count(model: string, usage?: { prompt_tokens?: number; completion_tokens?: number }) {
    const t = this.totals.get(model) ?? { calls: 0, input: 0, output: 0 };
    t.calls += 1;
    t.input += usage?.prompt_tokens ?? 0;
    t.output += usage?.completion_tokens ?? 0;
    this.totals.set(model, t);
  }
}
