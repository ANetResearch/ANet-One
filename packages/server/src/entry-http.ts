import {
  createServerHostServices,
  createTopicResourcePeers,
  getAppConfigDir,
} from "@anet-one/services/node";
import {
  materializeBundledANetOneBuiltinProviderConfig,
  readBundledANetOneBuiltinProviderConfig,
} from "./bundledANetOneBuiltinProviderConfig.js";
import { createHttpServer, resolveHttpServerId } from "./http.js";

async function main(): Promise<void> {
  const anetOneBuiltinProviderConfigFilePath = await materializeBundledANetOneBuiltinProviderConfig({
    environmentConfigRoot: getAppConfigDir(),
    content: readBundledANetOneBuiltinProviderConfig(),
  });
  const port = Number(process.env["PORT"]) || 3030;
  const host = process.env["ANET_ONE_SERVER_HOST"]?.trim() || process.env["HOST"]?.trim() || undefined;
  const staticRoot = process.env["ANET_ONE_WEB_STATIC_ROOT"]?.trim() || undefined;
  const authToken = process.env["ANET_ONE_SERVER_AUTH_TOKEN"]?.trim() || undefined;
  const topicResourcePeers = createTopicResourcePeers();
  const serverId = resolveHttpServerId();
  const { services, workspaceIdentityMapper, migrationFailedPathCount } =
    await createServerHostServices({
      topicResourceRelayChannel: (request) => topicResourcePeers.getChannel(request),
      sourceServerId: serverId,
      anetOneBuiltinProviderConfigFilePath,
      providerProvisioningTargetEnabled: Boolean(authToken),
    });

  createHttpServer(services, port, {
    serverId,
    workspaceIdentityMapper,
    migrationFailedPathCount,
    virtualProjects: true,
    topicResourcePeers,
    ...(host ? { host } : {}),
    ...(staticRoot ? { staticRoot, spaFallback: true } : {}),
    ...(authToken ? { authToken, authRequired: true } : {}),
  });
}

void main().catch((error: unknown) => {
  console.error("[anet-one-server:http] startup failed", error);
  process.exitCode = 1;
});
