import { hostname } from "node:os";
import type { AgentHostComputer } from "./contract.js";

/*
 * 电脑的唯一入口。CreateSession 的 computer 字段、ListComputers 与界面都经这里：现在只接受这台电脑，
 * 其他电脑的委托（spec-base 6.6）以后在 resolveTargetComputer 一处接入。
 */

/** Inbox 中与电脑有关的两次读取（结构化端口，不依赖 anet-inbox 模块）。 */
export interface AgentHostInboxComputers {
  /** 这台电脑的 AID 与名字；Inbox 不在时为 null。 */
  thisComputer(): Promise<{ readonly aid: string; readonly name: string } | null>;
  /** 本机加入的电脑；Inbox 不在或不提供时为空。 */
  joinedComputers(): Promise<
    readonly { readonly aid: string; readonly name: string; readonly peer: boolean }[]
  >;
}

export type AgentHostComputerResolution =
  | { readonly kind: "local" }
  | { readonly kind: "unavailable"; readonly reason: string };

/** 模型可见的说明：其他电脑尚未提供。 */
export const OTHER_COMPUTERS_NOT_AVAILABLE =
  "Starting work on another computer is not available yet. Leave `computer` out to start the session on this computer.";

const fold = (value: string) => value.trim().toLowerCase();

/**
 * CreateSession 的目标电脑。缺省、"this computer"、这台电脑的名字或 AID 都是这台电脑；其余一律
 * 「尚未提供」，不猜测、不退回本机。
 */
export async function resolveTargetComputer(
  computer: string | undefined,
  inbox: AgentHostInboxComputers | undefined,
): Promise<AgentHostComputerResolution> {
  if (computer === undefined || computer.trim() === "") return { kind: "local" };
  const wanted = fold(computer);
  if (wanted === "this computer" || wanted === "local" || wanted === fold(localName()))
    return { kind: "local" };
  const self = await inbox?.thisComputer().catch(() => null);
  if (self && (wanted === fold(self.name) || wanted === fold(self.aid))) return { kind: "local" };
  return { kind: "unavailable", reason: OTHER_COMPUTERS_NOT_AVAILABLE };
}

/**
 * 这台电脑与本人加入 Inbox 的其他电脑；Inbox 不在时为空（电脑由 Inbox 定义）。协作者的电脑不列出。
 */
export async function listOwnerComputers(
  inbox: AgentHostInboxComputers | undefined,
): Promise<AgentHostComputer[]> {
  const self = await inbox?.thisComputer().catch(() => null);
  if (!self) return [];
  const computers: AgentHostComputer[] = [
    {
      aid: self.aid,
      name: self.name || localName(),
      thisComputer: true,
      available: true,
      acceptsWork: true,
    },
  ];
  const joined = (await inbox?.joinedComputers().catch(() => [])) ?? [];
  for (const computer of joined) {
    if (computer.peer || computer.aid === self.aid) continue;
    computers.push({
      aid: computer.aid,
      name: computer.name,
      thisComputer: false,
      available: null,
      acceptsWork: false,
    });
  }
  return computers;
}

function localName(): string {
  try {
    return hostname().replace(/\.local$/u, "") || "This computer";
  } catch {
    return "This computer";
  }
}
