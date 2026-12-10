import { buildConfigServiceUrl, resolveConfigServiceUrl, type ApiClient } from "@anet-one/shared";
import { readApiJson } from "../providers/api/apiJson.js";
import type { ClientScenesResponse, IClientScenesService } from "./clientScenes.js";

/** 场景模板来自产品配置服务；配置服务未配置时返回空列表，不发请求。 */
export function createClientScenesService(dependencies: {
  apiClient: ApiClient;
}): IClientScenesService {
  return {
    list: async () => {
      const url = buildConfigServiceUrl(
        "/api/v1/client/scenes",
        resolveConfigServiceUrl(process.env),
      );
      if (!url) {
        return { code: 0, msg: "", data: [] };
      }
      return readApiJson<ClientScenesResponse>(dependencies.apiClient, url, { method: "GET" });
    },
  };
}
