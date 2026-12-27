import type { BidPrediction } from "@/bid-studio/contract.js";

export const signed = (value: number): string =>
  `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(1)}`;

/** 预测分差连同误差；没有可用的校准时为 null。 */
export function gapText(prediction: BidPrediction | null): string | null {
  if (!prediction || prediction.gap === null) return null;
  return prediction.margin === null
    ? signed(prediction.gap)
    : `${signed(prediction.gap)} ± ${prediction.margin.toFixed(1)}`;
}

export function base64Bytes(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
