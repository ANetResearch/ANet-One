import type {
  ANetLocalEngines,
  ANetLocalProviderChange,
  ANetLocalProviders,
} from "@/anet-services/contract.js";

/**
 * 「模型」分区中服务商的纯逻辑（specs/anet-local-core-link.md「Models section」）。
 *
 * 密钥只写：输入框中的密钥在发送时取出并立即清空，之后只存在于发往 Host 的这一次调用中；
 * 核心从不返回密钥，界面只显示核心读回的「已配置」。
 */

/** 密钥长度上限（与 Host 的校验一致）。 */
export const ANET_LOCAL_KEY_MAX = 512;

export type ANetLocalKeyError = "empty" | "tooLong" | "invalid";

export function keyInputError(text: string): ANetLocalKeyError | null {
  const key = text.trim();
  if (key.length === 0) return "empty";
  if (key.length > ANET_LOCAL_KEY_MAX) return "tooLong";
  // 密钥中不能有控制字符或空白。
  for (const char of key) {
    const code = char.codePointAt(0) ?? 0;
    if (code <= 0x20 || code === 0x7f) return "invalid";
  }
  return null;
}

/** 接口地址：http 或 https，空为不设置。 */
export function baseUrlError(text: string): "invalid" | null {
  const value = text.trim();
  if (value === "") return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? null : "invalid";
  } catch {
    return "invalid";
  }
}

/**
 * 把输入框中的密钥变成一次修改，并给出清空后的输入框。调用方先写入 nextDraft（清空），再发送 change，
 * 因此发送期间与之后的界面状态中都没有密钥。
 */
export function keySubmissionOf(
  provider: "minimax" | "openai",
  draft: string,
): { readonly change: ANetLocalProviderChange; readonly nextDraft: "" } | null {
  if (keyInputError(draft) !== null) return null;
  return { change: { provider, key: draft.trim() }, nextDraft: "" };
}

export interface ANetLocalProviderRow {
  readonly id: "minimax" | "openai" | "apple";
  /** anetServices.engine.* */
  readonly nameId: string;
  readonly configured: boolean;
  /** 有密钥（OpenAI 兼容接口可不设密钥）。 */
  readonly hasKey: boolean | null;
}

export function providerRowsOf(providers: ANetLocalProviders): readonly ANetLocalProviderRow[] {
  const rows: ANetLocalProviderRow[] = [];
  if (providers.minimax) {
    rows.push({
      id: "minimax",
      nameId: "anetServices.engine.minimax",
      configured: providers.minimax.configured,
      hasKey: providers.minimax.configured,
    });
  }
  if (providers.openai) {
    rows.push({
      id: "openai",
      nameId: "anetServices.engine.openai",
      configured: providers.openai.configured,
      hasKey: providers.openai.hasKey,
    });
  }
  if (providers.apple) {
    rows.push({
      id: "apple",
      nameId: "anetServices.engine.apple",
      configured: true,
      hasKey: null,
    });
  }
  return rows;
}

/** 检测到的本机 OpenAI 兼容服务，逐个模型列出，供「使用」一键填入接口地址与模型。 */
export function detectedChoicesOf(
  engines: ANetLocalEngines | null,
): readonly { readonly name: string; readonly baseURL: string; readonly model: string }[] {
  if (!engines) return [];
  return engines.servers.flatMap((server) =>
    server.models.map((model) => ({ name: server.name, baseURL: server.baseURL, model })),
  );
}
