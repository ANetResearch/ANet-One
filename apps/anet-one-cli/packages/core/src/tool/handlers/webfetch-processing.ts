import { promptText, TOOL_WEBFETCH_EXTRACTION_PROMPT } from "@anet-one/shared/prompts";
import {
  CoreErrorType,
  createCoreError,
  runWithModelInvocationContext,
  type ModelInputMessage,
  type WebFetchInput,
} from "@anet-one/contracts";
import type { ToolExecutionContext } from "../types.js";
import { auxiliaryModelOptions } from "../../model/auxiliary-model-options.js";
import { MAX_MODEL_INPUT_CHARS, WEBFETCH_TOOL_NAME } from "./webfetch-constants.js";
import { truncateContentForModel } from "./webfetch-content.js";
import { webFetchError } from "./webfetch-errors.js";
import { traceFromContext } from "./webfetch-trace.js";
import type { CachedFetchContent } from "./webfetch-types.js";

interface WebFetchProcessingOptions {
  preapprovedUrl?: boolean;
}

export async function processFetchedContent(
  input: WebFetchInput,
  fetched: CachedFetchContent,
  context: ToolExecutionContext,
  options: WebFetchProcessingOptions = {},
): Promise<{ result: string; truncated: boolean }> {
  if (shouldReturnMarkdownDirectly(fetched, options)) {
    return { result: fetched.content, truncated: false };
  }

  const model = context.model;
  if (!model) {
    throw createCoreError(
      CoreErrorType.ConfigurationError,
      "Model is not configured for WebFetch prompt processing",
      {
        context: {
          toolCallId: context.toolCallId,
          toolName: WEBFETCH_TOOL_NAME,
        },
        recoverable: false,
      },
    );
  }

  const { content, truncated } = truncateContentForModel(fetched.content);
  const messages: ModelInputMessage[] = [
    {
      role: "user",
      content: buildProcessingPrompt(content, input.prompt),
    },
  ];

  try {
    const result = await runWithModelInvocationContext(
      {
        metadata: {
          querySource: "web_fetch_processing",
          traceId: context.traceId,
          toolCallId: context.toolCallId,
          toolName: WEBFETCH_TOOL_NAME,
        },
        traceContext: traceFromContext(context),
      },
      () =>
        model.generateText({
          messages,
          tools: [],
          options: {
            ...auxiliaryModelOptions(model),
            maxOutputTokens: Math.min(4096, model.optionSpecs.maxOutputTokens.max),
          },
          abortSignal: context.abortSignal,
        }),
    );

    return {
      result:
        result.text.trim() || "WebFetch completed, but the extraction model returned no text.",
      truncated,
    };
  } catch (error) {
    throw webFetchError(
      "ProcessingFailed",
      error instanceof Error ? error.message : "WebFetch prompt processing failed",
      {
        url: fetched.finalUrl,
      },
      error,
    );
  }
}

function shouldReturnMarkdownDirectly(
  fetched: CachedFetchContent,
  options: WebFetchProcessingOptions,
): boolean {
  return (
    options.preapprovedUrl === true &&
    fetched.contentType.toLowerCase().includes("text/markdown") &&
    fetched.content.length < MAX_MODEL_INPUT_CHARS
  );
}

function buildProcessingPrompt(content: string, prompt: string): string {
  return promptText(TOOL_WEBFETCH_EXTRACTION_PROMPT, { content, prompt });
}
