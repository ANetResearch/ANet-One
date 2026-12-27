/** 模型服务与席位的缺省值和校验。 */
import type { BidSeat, BidSettingsChange } from "./types.js";

export interface StoredProvider {
  readonly id: string;
  readonly label: string;
  readonly baseUrl: string;
}

export interface StoredSettings {
  readonly providers: readonly StoredProvider[];
  readonly seats: readonly BidSeat[];
}

export const DEFAULT_SETTINGS: StoredSettings = {
  providers: [
    { id: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com" },
    { id: "gravitex", label: "Gravitex", baseUrl: "https://api.gravitex.ai/v1" },
  ],
  seats: [
    { id: "driver", role: "driver", providerId: "deepseek", model: "deepseek-flash" },
    { id: "judge-1", role: "judge", providerId: "gravitex", model: "glm-5.4" },
    { id: "judge-2", role: "judge", providerId: "gravitex", model: "glm-5.3-flash" },
    { id: "holdout", role: "holdout", providerId: "deepseek", model: "deepseek-v4-pro" },
  ],
};

const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/u;

function isLoopback(host: string): boolean {
  return host === "localhost" || host === "[::1]" || host.startsWith("127.");
}

/** 内网私有化部署允许 http；公网地址必须是 https，否则标书与密钥会明文传输。 */
function isPrivateHost(host: string): boolean {
  return (
    isLoopback(host) ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./u.test(host) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./u.test(host)
  );
}

export function checkSettings(change: BidSettingsChange): StoredSettings {
  const providers = change.providers.map((provider) => {
    if (!SLUG.test(provider.id)) throw new Error("Invalid provider id");
    const url = new URL(provider.baseUrl.trim());
    if (url.protocol !== "https:" && !(url.protocol === "http:" && isPrivateHost(url.hostname)))
      throw new Error("The address must use https, or http inside a private network");
    if (url.username || url.password)
      throw new Error("Put the key in the key field, not in the address");
    return {
      id: provider.id,
      label: provider.label.trim().slice(0, 60) || provider.id,
      baseUrl: provider.baseUrl.trim(),
    };
  });
  const known = new Set(providers.map((p) => p.id));
  if (known.size !== providers.length) throw new Error("Two model services have the same id");
  const seats = change.seats.map((seat) => {
    if (!SLUG.test(seat.id)) throw new Error("Invalid seat id");
    if (!known.has(seat.providerId)) throw new Error("A seat uses an unknown model service");
    if (!["judge", "holdout", "driver"].includes(seat.role)) throw new Error("Invalid seat role");
    const model = seat.model.trim();
    if (!model || model.length > 120) throw new Error("A seat has no model");
    return { id: seat.id, role: seat.role, providerId: seat.providerId, model };
  });
  return { providers, seats };
}
