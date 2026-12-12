// ============================================================
// Workflow Actor Identity Section Builder
// ============================================================
//
// 动态工作流子代理（workflow child）的身份段。
//
// 它替换的是主会话面向用户目标的 Agent Identity：子代理的读者是脚本，不是人。
// 它**不**替换基座的其他段——`# Harness` 块从 identity 逐字复用，memory / skills / 项目指令由 builder 照常追加。
// 作者写的 persona 叠加在开场句之后、契约之前：角色比通用规则更靠前、更醒目，但开场句先把
// 「你是谁的谁、输出给谁」说死，persona 不能推翻它。
//
// 契约曾按 persona 的工具档位分支，后来收为一份文本；「说死工具面」与证据标准的措辞理由
// 随文字放在 registry 的 workflow.actor.contract 旁。

import {
  promptText,
  WORKFLOW_ACTOR_CONTRACT_PROMPT,
  WORKFLOW_ACTOR_NAME_PROMPT,
  WORKFLOW_ACTOR_OPENING_PROMPT,
} from "@anet-one/shared/prompts";
import type { ContextSection, WorkflowActorContext } from "../types.js";
import { estimateTokens } from "../utils.js";
import { buildHarnessBlock } from "./identity.js";

function buildWorkflowActorIdentityPrompt(
  actor: WorkflowActorContext,
  midConversationSystem: boolean,
): string {
  const name = actor.name?.trim();
  const nameClause = name ? promptText(WORKFLOW_ACTOR_NAME_PROMPT, { name }) : "";
  const opening = [promptText(WORKFLOW_ACTOR_OPENING_PROMPT, { nameClause })];
  const persona = actor.persona?.trim();
  // 工作流子代理不使用面向用户交互的产品前缀，
  // 所以这一段就是 system 的第一行，不再以空行起头。
  const parts = [
    opening.join("\n"),
    ...(persona ? ["", persona] : []),
    "",
    buildHarnessBlock(midConversationSystem),
    "",
    promptText(WORKFLOW_ACTOR_CONTRACT_PROMPT),
  ];
  return parts.join("\n");
}

export function buildWorkflowActorIdentitySection(
  actor: WorkflowActorContext,
  midConversationSystem = true,
): ContextSection {
  const content = buildWorkflowActorIdentityPrompt(actor, midConversationSystem);
  return {
    name: "Workflow Actor Identity",
    source: "workflow_actor_identity",
    injectionTarget: "system",
    cacheHint: "stable",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
