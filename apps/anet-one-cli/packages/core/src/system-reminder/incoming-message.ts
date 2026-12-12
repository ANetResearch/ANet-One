import type { RuntimeInputPresentation } from "@anet-one/contracts";
import { isProtectionEnabled } from "@anet-one/shared";
import {
  promptText,
  REMINDER_INCOMING_COORDINATOR_PROMPT,
  REMINDER_INCOMING_PEER_PERMISSION_PROMPT,
  REMINDER_INCOMING_PEER_PROMPT,
  REMINDER_INCOMING_PEER_REPLY_PROMPT,
  REMINDER_INCOMING_PEER_STEER_PROMPT,
  REMINDER_INCOMING_TASK_NOTIFICATION_PROMPT,
  REMINDER_INCOMING_TASK_NOTIFICATION_WITH_USER_PROMPT,
  REMINDER_INCOMING_USER_PROMPT,
} from "@anet-one/shared/prompts";

// 各段文字与措辞理由见 registry 的 reminder.incoming.*：其他会话的回信来自本会话派生的子 agent；
// 中途通知与真实用户消息同轮送达时，只否认通知本身。

export function formatIncomingMessage(
  body: string,
  presentation: RuntimeInputPresentation,
  options: { inHumanTurn?: boolean } = {},
): string {
  // Security and control「Untrusted-content framing」关闭时，其他会话的回信不附权限提醒，后台通知不附
  // 「不是用户输入」的声明；来源说明（谁发来的消息）保留。
  const framing = isProtectionEnabled("promptInjectionFraming");
  switch (presentation) {
    case "user_steer":
      return promptText(REMINDER_INCOMING_USER_PROMPT, { body });
    case "coordinator_steer":
      return promptText(REMINDER_INCOMING_COORDINATOR_PROMPT, { body });
    case "coordinator_input":
      return body;
    case "subagent_reply_steer": {
      const reply = promptText(REMINDER_INCOMING_PEER_REPLY_PROMPT);
      const guidance = framing
        ? `${promptText(REMINDER_INCOMING_PEER_PERMISSION_PROMPT)} ${reply}`
        : reply;
      return `${promptText(REMINDER_INCOMING_PEER_STEER_PROMPT, { body })}\n\n${guidance}`;
    }
    case "subagent_reply": {
      const message = promptText(REMINDER_INCOMING_PEER_PROMPT, { body });
      return framing
        ? `${message}\n\n${promptText(REMINDER_INCOMING_PEER_PERMISSION_PROMPT)}`
        : message;
    }
    case "task_notification_steer": {
      if (!framing) return body;
      const banner = promptText(
        options.inHumanTurn
          ? REMINDER_INCOMING_TASK_NOTIFICATION_WITH_USER_PROMPT
          : REMINDER_INCOMING_TASK_NOTIFICATION_PROMPT,
      );
      return `${banner}\n\n${body}`;
    }
    case "task_notification":
      return framing
        ? `${promptText(REMINDER_INCOMING_TASK_NOTIFICATION_PROMPT)}\n\n${body}`
        : body;
  }
}

/**
 * 插入输入的角色，唯一定义处：
 * - prompt：child 任务，投影位置等同真实用户 prompt；
 * - new_turn：开启新一轮的通知，首个请求不收集输入附件，请求前公告照常；
 * - mid_turn：轮内插入，按 attachment 投影并随 attachment 冒泡；MCS 下并入 run 的 system。
 */
export type InputPresentationRole = "prompt" | "new_turn" | "mid_turn";

const INPUT_PRESENTATION_ROLES: Record<RuntimeInputPresentation, InputPresentationRole> = {
  coordinator_input: "prompt",
  task_notification: "new_turn",
  subagent_reply: "new_turn",
  user_steer: "mid_turn",
  coordinator_steer: "mid_turn",
  subagent_reply_steer: "mid_turn",
  task_notification_steer: "mid_turn",
};

export function inputPresentationRole(
  presentation: RuntimeInputPresentation,
): InputPresentationRole {
  return INPUT_PRESENTATION_ROLES[presentation];
}

export function isMidTurnInputPresentation(presentation: RuntimeInputPresentation): boolean {
  return inputPresentationRole(presentation) === "mid_turn";
}
