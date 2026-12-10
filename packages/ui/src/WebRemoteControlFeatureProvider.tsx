import { createContext, useContext } from "react";
import type { ReactNode } from "react";
// 远程控制依赖产品配置的中继与手机网页地址；宿主未声明已配置时按关闭处理。
const DEFAULT_WEB_REMOTE_CONTROL_FEATURE_ENABLED = false;

const WebRemoteControlFeatureContext = createContext(
  DEFAULT_WEB_REMOTE_CONTROL_FEATURE_ENABLED,
);

export function WebRemoteControlFeatureProvider({
  enabled = DEFAULT_WEB_REMOTE_CONTROL_FEATURE_ENABLED,
  children,
}: {
  enabled?: boolean;
  children: ReactNode;
}) {
  return (
    <WebRemoteControlFeatureContext.Provider value={enabled}>
      {children}
    </WebRemoteControlFeatureContext.Provider>
  );
}

export function useWebRemoteControlFeatureEnabled(): boolean {
  return useContext(WebRemoteControlFeatureContext);
}
