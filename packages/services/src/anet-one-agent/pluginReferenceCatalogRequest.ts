import {
  anetOneProtocolMethods,
  anetOnePluginsReferenceCatalogResultSchema,
  type ANetOnePluginsReferenceCatalogParams,
} from "@anet-one/shared";
import type { ANetOneProtocolClient } from "#src/anet-one-agent/anetOneProtocolClient.js";

/** 旧协议严格校验响应；新展示字段走独立入口，只有 -32601 能证明旧 Agent 不支持。 */
export async function requestPluginReferenceCatalog(
  client: Pick<ANetOneProtocolClient, "request">,
  params: ANetOnePluginsReferenceCatalogParams,
) {
  try {
    return await client.request(
      anetOneProtocolMethods.pluginsReferenceCatalogWithCategory,
      params,
      anetOnePluginsReferenceCatalogResultSchema,
    );
  } catch (error) {
    if (!(typeof error === "object" && error !== null && "code" in error && error.code === -32601))
      throw error;
    return client.request(
      anetOneProtocolMethods.pluginsReferenceCatalog,
      params,
      anetOnePluginsReferenceCatalogResultSchema,
    );
  }
}
