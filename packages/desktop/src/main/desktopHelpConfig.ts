import { net } from "electron";
import {
  buildHelpAppConfigUrl,
  buildANetOneSourceHeadersFromContext,
  createHelpAppConfigReader,
  resolveOptionalANetOneAuthorization,
  type ANetOneJwtTokenResolver,
  ANET_ONE_ENV,
} from "@anet-one/shared";

export function createDesktopHelpConfigReader(options: {
  resolveEndpointOrigin: () => Promise<string>;
  appVersion: string;
  deviceMid: string;
  /** 当前界面语言；以前不传，X-Client-Language 固定为 unknown。 */
  getClientLanguage: () => string;
  resolveAnetOneJwtToken?: ANetOneJwtTokenResolver;
}) {
  const read = createHelpAppConfigReader({
    fetchImpl: (input, init) => net.fetch(input instanceof URL ? input.href : input, init),
  });
  return async () => {
    const endpointOrigin = await options.resolveEndpointOrigin();
    const authorization = await resolveOptionalANetOneAuthorization(options.resolveAnetOneJwtToken);
    return read(
      buildHelpAppConfigUrl(
        endpointOrigin,
        options.appVersion,
        `${process.platform}-${process.arch}`,
      ),
      {
        ...(authorization ? { Authorization: authorization } : {}),
        ...buildANetOneSourceHeadersFromContext({
          endpointOrigin,
          appVersion: options.appVersion,
          clientLanguage: options.getClientLanguage(),
          deviceMid: options.deviceMid,
          platform: process.platform,
          arch: process.arch,
          releaseChannel: ANET_ONE_ENV,
          sourceTitle: "electron",
        }),
      },
    );
  };
}
