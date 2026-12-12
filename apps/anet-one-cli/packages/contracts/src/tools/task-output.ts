import { z } from "zod";
import { TOOL_TASK_OUTPUT_PROMPT } from "@anet-one/shared/prompts";
import { toToolJsonSchema } from "./json-schema.js";

export const TASK_OUTPUT_TOOL_NAME = "TaskOutput";
export const TASK_OUTPUT_ALIASES = [
  "AgentOutputTool",
  "BashOutputTool",
  "AgentOutput",
  "BashOutput",
] as const;

/** Default text of the TaskOutput description (registry entry tool.task-output). */
export const TASK_OUTPUT_PROVIDER_DESCRIPTION = TOOL_TASK_OUTPUT_PROMPT.defaultText;

export const TaskOutputInputSchema = z
  .object({
    task_id: z.string().describe("The task ID to get output from"),
    block: semanticBoolean(z.boolean().default(true)).describe("Whether to wait for completion"),
    timeout: z.number().min(0).max(600_000).default(30_000).describe("Max wait time in ms"),
  })
  .strict();

export type TaskOutputInput = z.infer<typeof TaskOutputInputSchema>;

export const TaskOutputInputJsonSchema = toToolJsonSchema(TaskOutputInputSchema);

export const TaskOutputTaskSchema = z
  .object({
    task_id: z.string(),
    task_type: z.string(),
    status: z.string(),
    description: z.string(),
    output: z.string(),
    exitCode: z.number().nullable().optional(),
    error: z.string().optional(),
    prompt: z.string().optional(),
    result: z.string().optional(),
    outputFile: z.string().optional(),
    /** 运行中的后台 Agent 的当前进展（与无进展提醒同一份事实）。 */
    activity: z
      .object({
        last_progress_at: z.string(),
        no_progress_for_ms: z.number(),
        running_tools: z.array(
          z
            .object({
              tool_name: z.string(),
              running_for_ms: z.number(),
              summary: z.string().optional(),
            })
            .strict(),
        ),
        waiting_for_permission: z.boolean(),
        /** 后台子代理 parked：这一轮已结束，在等它自己的后台工作，不是卡住。 */
        parked: z.boolean(),
      })
      .strict()
      .optional(),
  })
  .strict();

export type TaskOutputTask = z.infer<typeof TaskOutputTaskSchema>;

export const TaskOutputResultSchema = z
  .object({
    retrieval_status: z.enum(["success", "not_ready", "timeout"]),
    task: TaskOutputTaskSchema.nullable(),
  })
  .strict();

export type TaskOutputResult = z.infer<typeof TaskOutputResultSchema>;

export const TaskOutputResultJsonSchema = toToolJsonSchema(TaskOutputResultSchema);

function semanticBoolean(
  schema: z.ZodDefault<z.ZodBoolean>,
): z.ZodPreprocess<z.ZodDefault<z.ZodBoolean>> {
  return z.preprocess((value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  }, schema);
}
