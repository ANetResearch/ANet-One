import {
  isWebRemoteControlThemeSeed,
  migrateLegacyThemeId,
  type WebRemoteControlThemeSeed,
} from "@anet-one/shared";

export const WEB_REMOTE_CONTROL_DEFAULT_THEME: WebRemoteControlThemeSeed = "anet-dark";

function normalizeWebRemoteControlThemeSeed(
  theme: WebRemoteControlThemeSeed,
): WebRemoteControlThemeSeed {
  if (theme === "dark") return "anet-dark";
  if (theme === "light") return "anet-light";
  return theme;
}

export function resolveWebRemoteControlInitialTheme({
  storedTheme,
  qrTheme,
  defaultTheme = WEB_REMOTE_CONTROL_DEFAULT_THEME,
}: {
  storedTheme?: string | null;
  qrTheme?: string | null;
  defaultTheme?: WebRemoteControlThemeSeed;
}): WebRemoteControlThemeSeed {
  // 本机存储和二维码里都可能是早期版本写入的主题标识，校验前先映射到当前标识。
  const storedThemeId = migrateLegacyThemeId(storedTheme);
  if (isWebRemoteControlThemeSeed(storedThemeId)) {
    return normalizeWebRemoteControlThemeSeed(storedThemeId);
  }

  const qrThemeId = migrateLegacyThemeId(qrTheme);
  if (isWebRemoteControlThemeSeed(qrThemeId)) {
    return normalizeWebRemoteControlThemeSeed(qrThemeId);
  }

  return normalizeWebRemoteControlThemeSeed(defaultTheme);
}

export function seedWebRemoteControlThemePreference(qrTheme?: string | null): void {
  if (typeof localStorage === "undefined") {
    return;
  }

  const storedTheme = localStorage.getItem("anet-one-theme");
  const resolvedTheme = resolveWebRemoteControlInitialTheme({ storedTheme, qrTheme });
  if (!storedTheme && isWebRemoteControlThemeSeed(migrateLegacyThemeId(qrTheme))) {
    // Bugfix: 手机远控首次打开原来只用 Web 默认主题，无法继承扫码时桌面端主题。
    // 这里只在手机本地还没有主题偏好时写入一次，后续手机改主题不会反向影响桌面端。
    localStorage.setItem("anet-one-theme", resolvedTheme);
  }
}
