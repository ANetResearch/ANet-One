import type { ProviderEndpointRoutingPort } from "@anet-one/contracts";

/**
 * 模型请求地址的路由端口。
 *
 * 上游在这里把发往特定厂商端点的请求改写到厂商自己的网关（包括用户自行配置的 Provider）。
 * 本分发不改写任何请求地址：用户配置的服务地址就是请求地址。
 */
export function createProviderEndpointRoutingPort(): ProviderEndpointRoutingPort {
  return {
    async resolve(requestUrl) {
      return { routed: false, url: requestUrl };
    },
  };
}
