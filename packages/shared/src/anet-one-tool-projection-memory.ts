import type { ANetOneStreamingToolInputState } from "./streaming-tool-input-preview.js";

export interface ANetOneToolProjectionMemory {
  completeToolInputById?: Map<string, unknown>;
  streamingToolInputById?: Map<string, ANetOneStreamingToolInputState>;
  toolNameById?: Map<string, string>;
}

export interface ANetOneToolProjectionMetadata {
  hasInput: boolean;
  input?: unknown;
  toolName?: string;
}

export function createANetOneToolProjectionMemory(): ANetOneToolProjectionMemory {
  return {
    completeToolInputById: new Map<string, unknown>(),
    streamingToolInputById: new Map<string, ANetOneStreamingToolInputState>(),
    toolNameById: new Map<string, string>(),
  };
}

export function ensureANetOneToolProjectionMemory(
  memory: ANetOneToolProjectionMemory,
): ANetOneToolProjectionMemory {
  memory.completeToolInputById ??= new Map<string, unknown>();
  memory.streamingToolInputById ??= new Map<string, ANetOneStreamingToolInputState>();
  memory.toolNameById ??= new Map<string, string>();
  return memory;
}

export function resolveANetOneToolProjectionMetadata(
  payload: Record<string, unknown>,
  toolId: string,
  memory: ANetOneToolProjectionMemory,
): ANetOneToolProjectionMetadata {
  const toolName = readNonEmptyString(payload.toolName) ?? memory.toolNameById?.get(toolId);
  if (toolName) {
    memory.toolNameById?.set(toolId, toolName);
  }

  if ("input" in payload) {
    return {
      hasInput: payload.input !== undefined,
      input: payload.input,
      toolName,
    };
  }

  if (memory.completeToolInputById?.has(toolId)) {
    return {
      hasInput: true,
      input: memory.completeToolInputById.get(toolId),
      toolName,
    };
  }

  return {
    hasInput: false,
    toolName,
  };
}

export function finalizeANetOneToolProjectionInput(
  toolId: string,
  input: unknown,
  memory: ANetOneToolProjectionMemory,
): void {
  memory.completeToolInputById ??= new Map<string, unknown>();
  memory.completeToolInputById.set(toolId, input);
  const streamingState = memory.streamingToolInputById?.get(toolId);
  if (streamingState) {
    streamingState.lastPreviewRawInputLength = streamingState.rawInput.length;
    streamingState.rawInput = "";
  }
}

export function forgetANetOneToolProjectionMetadata(
  toolId: string,
  memory: ANetOneToolProjectionMemory,
): void {
  memory.completeToolInputById?.delete(toolId);
  memory.streamingToolInputById?.delete(toolId);
  memory.toolNameById?.delete(toolId);
}

function readNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
