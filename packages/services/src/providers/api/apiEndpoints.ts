import { buildRuntimeANetOneApiUrl, resolveZaiBusinessBaseUrl } from "@anet-one/shared";

export const ANET_ONE_CLIENT_SCENES_URL = buildRuntimeANetOneApiUrl(
  process.env,
  "/api/v1/client/scenes",
);

export const ZAI_API_HOST = resolveZaiBusinessBaseUrl(process.env);
