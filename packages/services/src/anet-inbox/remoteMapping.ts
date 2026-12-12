import type { ANetInboxComputer, ANetInboxComputerCheck } from "./remoteContract.js";
import type { WireHello, WireMirrorTask, WireUpstreamEntry } from "./remoteWire.js";

/** Inbox 中其他电脑的应答到服务合同的纯映射；空字符串统一为 null。 */

const textOrNull = (value: string | undefined): string | null => (value ? value : null);

/** 本机加入的电脑，附镜像中未结束的任务与等待本人的请求个数。 */
export function mapComputers(
  upstreams: readonly WireUpstreamEntry[],
  openTasks: readonly WireMirrorTask[],
): ANetInboxComputer[] {
  return upstreams.map((upstream) => {
    const tasks = openTasks.filter((task) => task.inbox === upstream.aid);
    return {
      aid: upstream.aid,
      name: upstream.name || upstream.aid,
      added: upstream.added ?? 0,
      peer: upstream.peer === true,
      openTasks: tasks.length,
      waiting: tasks.reduce((sum, task) => sum + (task.waiting?.length ?? 0), 0),
    };
  });
}

/** 检查的应答：对方 Inbox 的描述与它为本机记录的合同版本。 */
export function mapComputerCheck(hello: WireHello): ANetInboxComputerCheck {
  return {
    outcome: "reachable",
    reason: null,
    detail: null,
    name: textOrNull(hello.inbox?.name),
    version: textOrNull(hello.inbox?.version),
    contract: textOrNull(hello.inbox?.contract),
    features: hello.inbox?.features ?? [],
    // 对方记录的合同版本为空表示 1.0（store.Device.Contract）。
    registeredContract: hello.device ? (textOrNull(hello.device.contract) ?? "1.0") : null,
  };
}
