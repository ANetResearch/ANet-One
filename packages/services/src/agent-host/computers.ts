import { hostname } from "node:os";
import type { AgentHostComputer } from "./contract.js";

/*
 * 电脑的唯一入口。CreateSession 的 computer 字段、ListComputers 与界面都经这里。本人的其他电脑
 * （spec-base 6.6）由 Inbox 0.4（合同 1.3）的 GET /v1/computers 给出；Inbox 不在或更旧时只有这台电脑。
 */

/** 本人的另一台电脑（Inbox 合同 1.3 的 owner computers）。 */
export interface AgentHostOwnerComputer {
  readonly aid: string;
  readonly name: string;
  /** 那台电脑能接收子任务（上游 Inbox，或声明了 delegate 的桌面）；开关在那台电脑上，发出时检查。 */
  readonly takesWork: boolean;
}

/** Inbox 中与电脑有关的读取（结构化端口，不依赖 anet-inbox 模块）。 */
export interface AgentHostInboxComputers {
  /** 这台电脑的 AID 与名字；Inbox 不在时为 null。 */
  thisComputer(): Promise<{ readonly aid: string; readonly name: string } | null>;
  /** 本机加入的电脑；Inbox 不在或不提供时为空。 */
  joinedComputers(): Promise<
    readonly { readonly aid: string; readonly name: string; readonly peer: boolean }[]
  >;
  /**
   * 本人的其他电脑（合同 1.3）。supported 为 false：Inbox 早于 0.4；null：Inbox 不在。缺省同 null。
   */
  ownerComputers?(): Promise<{
    readonly supported: boolean;
    readonly computers: readonly AgentHostOwnerComputer[];
  } | null>;
  /**
   * 这台电脑能否发出子任务：ready；link_inactive（ANet One 与 Inbox 的链接未运行，例如本人关闭了任务
   * 路由）；no_delegate（Inbox 不提供委托）；unsupported（Inbox 不支持这个系统）；absent（Inbox 不在）。
   * 缺省按 ready。
   */
  delegationReadiness?(): Promise<AgentHostDelegationReadiness>;
}

export type AgentHostDelegationReadiness =
  | "ready"
  | "link_inactive"
  | "no_delegate"
  | "unsupported"
  | "absent";

export type AgentHostComputerResolution =
  | { readonly kind: "local" }
  | { readonly kind: "remote"; readonly aid: string; readonly name: string }
  | { readonly kind: "unavailable"; readonly reason: string };

/** 模型可见的说明：其他电脑不可用（Inbox 不在，或没有协调器的 Host）。 */
export const OTHER_COMPUTERS_NOT_AVAILABLE =
  "Starting work on another computer is not available: ANet Inbox is not running on this computer. Leave `computer` out to start the session on this computer.";
/** Inbox 早于 0.4（合同 1.2）。 */
export const OTHER_COMPUTERS_NEED_NEWER_INBOX =
  "Starting work on another computer is not available: it needs ANet Inbox 0.4 or later on this computer. Leave `computer` out to start the session on this computer.";
/** ANet One 与本机 Inbox 的链接未运行（任务路由关闭，或 Inbox 尚未接受链接）。 */
export const OTHER_COMPUTERS_LINK_INACTIVE =
  "Starting work on another computer is not available: ANet One is not linked to ANet Inbox on this computer. Either \"Route this computer's sessions through ANet Inbox\" is switched off in ANet One's settings, or ANet Inbox has not accepted the link yet. Leave `computer` out to start the session on this computer.";
/** 本机 Inbox 不提供委托（feature delegate）。 */
export const OTHER_COMPUTERS_NO_DELEGATE =
  "Starting work on another computer is not available: ANet Inbox on this computer does not offer subtasks for other computers. Leave `computer` out to start the session on this computer.";
/** Inbox 不支持这个操作系统（例如 Windows）。 */
export const OTHER_COMPUTERS_UNSUPPORTED_PLATFORM =
  "Starting work on another computer is not available: ANet Inbox does not run on this operating system. Leave `computer` out to start the session on this computer.";
export const unknownComputer = (name: string) =>
  `There is no computer named ${JSON.stringify(name)} among the owner's computers. Use ListComputers, or leave \`computer\` out to start the session on this computer.`;
export const computerTakesNoWork = (name: string) =>
  `${name} cannot take subtasks from this computer: it needs ANet One with ANet Inbox 0.4 or later. Leave \`computer\` out to start the session on this computer.`;

const fold = (value: string) => value.trim().toLowerCase();

/**
 * CreateSession 的目标电脑。缺省、"this computer"、这台电脑的名字或 AID 都是这台电脑；本人的另一台
 * 电脑（按名字或 AID，且接受这台电脑的工作）为 remote；其余说明原因，不猜测、不退回本机。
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
  if (!self) {
    const platform = await readinessOf(inbox);
    return {
      kind: "unavailable",
      reason: readinessReason(platform === "ready" ? "absent" : platform),
    };
  }
  // 没有合同 1.3 的读取（更旧的装配）等同于更旧的 Inbox。
  const owned = inbox?.ownerComputers
    ? await inbox.ownerComputers().catch(() => null)
    : { supported: false, computers: [] };
  if (!owned) return { kind: "unavailable", reason: OTHER_COMPUTERS_NOT_AVAILABLE };
  if (!owned.supported) return { kind: "unavailable", reason: OTHER_COMPUTERS_NEED_NEWER_INBOX };
  const match =
    owned.computers.find((candidate) => fold(candidate.aid) === wanted) ??
    owned.computers.find((candidate) => fold(candidate.name) === wanted);
  if (!match || match.aid === self.aid)
    return { kind: "unavailable", reason: unknownComputer(computer.trim()) };
  // 这台电脑自己的条件先于那台电脑的能力：原因不推给另一台电脑。
  const local = await readinessOf(inbox);
  if (local !== "ready") return { kind: "unavailable", reason: readinessReason(local) };
  if (!match.takesWork) return { kind: "unavailable", reason: computerTakesNoWork(match.name) };
  return { kind: "remote", aid: match.aid, name: match.name };
}

async function readinessOf(
  inbox: AgentHostInboxComputers | undefined,
): Promise<AgentHostDelegationReadiness> {
  if (!inbox?.delegationReadiness) return "ready";
  return inbox.delegationReadiness().catch(() => "absent" as const);
}

/** 这台电脑不能发出子任务时给模型的一句话。 */
export function readinessReason(readiness: Exclude<AgentHostDelegationReadiness, "ready">): string {
  if (readiness === "link_inactive") return OTHER_COMPUTERS_LINK_INACTIVE;
  if (readiness === "no_delegate") return OTHER_COMPUTERS_NO_DELEGATE;
  if (readiness === "unsupported") return OTHER_COMPUTERS_UNSUPPORTED_PLATFORM;
  return OTHER_COMPUTERS_NOT_AVAILABLE;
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
  // 合同 1.3：本人的其他电脑与它们能否接收这台电脑的子任务；更旧的 Inbox 只有加入的电脑，不接受工作。
  // acceptsWork 是「现在能发出」：这台电脑的链接就绪且那台电脑能接收。那台电脑上为这台电脑设的开关
  // 在这里看不到，发出时才检查。
  const owned = await inbox?.ownerComputers?.().catch(() => null);
  const ready = (await readinessOf(inbox)) === "ready";
  const takes = new Map(
    (owned?.supported ? owned.computers : []).map((computer) => [computer.aid, computer]),
  );
  const joined = (await inbox?.joinedComputers().catch(() => [])) ?? [];
  const listed = new Set<string>([self.aid]);
  for (const computer of [...joined.filter((entry) => !entry.peer), ...takes.values()]) {
    if (listed.has(computer.aid)) continue;
    listed.add(computer.aid);
    computers.push({
      aid: computer.aid,
      name: computer.name,
      thisComputer: false,
      available: null,
      acceptsWork: ready && takes.get(computer.aid)?.takesWork === true,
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
