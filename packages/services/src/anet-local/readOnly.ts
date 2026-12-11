import { ANET_LOCAL_READ_METHODS, type IANetLocalService } from "./contract.js";

/** 手机远程控制调用修改方法时的错误码。 */
export const ANET_LOCAL_READ_ONLY = "anet-local.read-only";

const READ_METHODS = new Set<string>(ANET_LOCAL_READ_METHODS);

/**
 * 手机远程控制的本机核心服务：只放行读取方法，其余方法一律拒绝（specs/anet-local-core-link.md
 * 「Mobile remote control」）。用放行名单而不是逐个列出修改方法：以后新增的方法在手机上默认拒绝。
 * 配对只在电脑上进行：getDevices 对手机不含配对窗口与其中的配对码。
 */
export function scopeANetLocalServiceForMobile(service: IANetLocalService): IANetLocalService {
  const refuse = async (): Promise<never> => {
    throw Object.assign(new Error("Local core settings can be changed only on this computer"), {
      code: ANET_LOCAL_READ_ONLY,
      kind: "feature_disabled" as const,
    });
  };
  const getDevices: IANetLocalService["getDevices"] = async () => {
    const reply = await service.getDevices();
    return reply.state === "connected"
      ? { ...reply, devices: { ...reply.devices, pairing: null } }
      : reply;
  };
  return new Proxy({} as IANetLocalService, {
    get: (_target, key) => {
      // 非字符串键、thenable 探测和 on* 事件键不伪装成方法，避免被当作 Promise 或事件订阅。
      if (typeof key !== "string" || key === "then" || /^on[A-Z]/.test(key)) return undefined;
      if (!READ_METHODS.has(key)) return refuse;
      if (key === "getDevices") return getDevices;
      const method = service[key as keyof IANetLocalService] as (...args: unknown[]) => unknown;
      return (...args: unknown[]) => method.apply(service, args);
    },
  });
}
