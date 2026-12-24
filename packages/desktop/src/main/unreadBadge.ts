type AppBadgeSetter = (count: number) => void;

export function parseWindowUnreadCount(payload: unknown): number | null {
  if (typeof payload !== "number" || !Number.isInteger(payload) || payload < 0) {
    return null;
  }

  return payload;
}

/** A window's report: the Needs you count (tray and Dock menu) and the badge count (Dock badge). */
export interface WindowNeedsYouReport {
  readonly count: number;
  readonly badge: number;
}

/**
 * A window's report: a number (count and badge alike, older renderers) or `{count, badge}` (the
 * badge may be 0 while Show notifications is off). Null for anything else.
 */
export function parseWindowNeedsYouReport(payload: unknown): WindowNeedsYouReport | null {
  const single = parseWindowUnreadCount(payload);
  if (single !== null) return { count: single, badge: single };
  if (typeof payload !== "object" || payload === null) return null;
  const { count, badge } = payload as { count?: unknown; badge?: unknown };
  const parsedCount = parseWindowUnreadCount(count);
  const parsedBadge = parseWindowUnreadCount(badge);
  if (parsedCount === null || parsedBadge === null) return null;
  return { count: parsedCount, badge: parsedBadge };
}

// 各窗口汇报的是同一个「需要你」计数（ia-spec 2.4.3，ui:task-list 的 needsYouCount），并非窗口私有值：
// 多窗口时所有窗口上报同一个数，取 max 而不是求和，避免多主窗口时角标翻倍。
export function maxWindowUnreadCounts(windowUnreadCountMap: ReadonlyMap<number, number>): number {
  let maxUnreadCount = 0;

  for (const unreadCount of windowUnreadCountMap.values()) {
    maxUnreadCount = Math.max(maxUnreadCount, unreadCount);
  }

  return maxUnreadCount;
}

// 应用级 badge：macOS Dock / Linux LauncherEntry。spec 见 docs/desktop/windows-taskbar-unread-badge.md
export function supportsAppUnreadBadge(platform: NodeJS.Platform): boolean {
  return platform === "darwin" || platform === "linux";
}

// Windows 的 app.setBadgeCount 是 no-op，任务栏角标要走窗口级 overlay（setOverlayIcon）。
export function supportsWindowOverlayBadge(platform: NodeJS.Platform): boolean {
  return platform === "win32";
}

// 任务栏 overlay 图由主进程自绘，只认字符串文案；0 返回 null 表示移除角标。
export function resolveBadgeOverlayLabel(totalUnreadCount: number): string | null {
  if (!Number.isInteger(totalUnreadCount) || totalUnreadCount <= 0) {
    return null;
  }

  return totalUnreadCount > 9 ? "9+" : String(totalUnreadCount);
}

export function syncUnreadBadgeForPlatform(options: {
  platform: NodeJS.Platform;
  totalUnreadCount: number;
  setBadgeCount: AppBadgeSetter;
  applyOverlay: (label: string | null) => void;
}): void {
  if (supportsAppUnreadBadge(options.platform)) {
    options.setBadgeCount(options.totalUnreadCount);
    return;
  }

  if (supportsWindowOverlayBadge(options.platform)) {
    options.applyOverlay(resolveBadgeOverlayLabel(options.totalUnreadCount));
  }
}

// ---- 「需要你」计数的进程内状态：托盘与 Dock 菜单的「需要你（n）」读它，计数变化时重建菜单 ----

let currentNeedsYouCount = 0;
const needsYouCountListeners = new Set<(count: number) => void>();

/** 当前「需要你」计数（各窗口上报值的最大值）。 */
export function getNeedsYouCount(): number {
  return currentNeedsYouCount;
}

/** 记下新的计数；只有变化时通知监听者（托盘、Dock 菜单重建）。 */
export function setNeedsYouCount(count: number): void {
  const next = Number.isInteger(count) && count > 0 ? count : 0;
  if (next === currentNeedsYouCount) return;
  currentNeedsYouCount = next;
  for (const listener of needsYouCountListeners) listener(next);
}

/** 订阅计数变化，返回取消订阅。 */
export function onNeedsYouCountChanged(listener: (count: number) => void): () => void {
  needsYouCountListeners.add(listener);
  return () => needsYouCountListeners.delete(listener);
}

// ---- Windows 任务栏 overlay 徽章图（纯像素渲染，不依赖 electron，便于单测）----
// ia-spec 2.4.3 / 8.4：中性 #3D4146 圆点，白色数字（1-9、9+）；红色只用于强调，不作状态色。

export const BADGE_CIRCLE_COLOR = { red: 0x3d, green: 0x41, blue: 0x46 } as const;
const BADGE_TEXT_COLOR = { red: 255, green: 255, blue: 255 } as const;

/** 5×7 点阵数字与「+」：每行 5 位，高位在左。 */
const BADGE_GLYPHS: Readonly<Record<string, readonly number[]>> = {
  "0": [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  "1": [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  "2": [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b01000, 0b11111],
  "3": [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  "4": [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  "5": [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  "6": [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  "7": [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  "8": [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  "9": [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
  "+": [0b00000, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0b00000],
};
const GLYPH_WIDTH = 5;
const GLYPH_HEIGHT = 7;

export interface AntialiasedDotOptions {
  size: number;
  centerX: number;
  centerY: number;
  radius: number;
  supersample?: number;
  color?: { red: number; green: number; blue: number };
}

/** 4× 超采样的预乘 BGRA 圆点（默认中性色）；任务栏 overlay 使用。 */
export function renderAntialiasedStatusDotPixels(options: AntialiasedDotOptions): Uint8Array {
  const supersample = options.supersample ?? 4;
  const pixels = new Uint8Array(options.size * options.size * 4);
  const samplesPerPixel = supersample * supersample;

  for (let y = 0; y < options.size; y += 1) {
    for (let x = 0; x < options.size; x += 1) {
      let coveredSamples = 0;
      for (let sy = 0; sy < supersample; sy += 1) {
        for (let sx = 0; sx < supersample; sx += 1) {
          const sampleX = x + (sx + 0.5) / supersample;
          const sampleY = y + (sy + 0.5) / supersample;
          const dx = sampleX - options.centerX;
          const dy = sampleY - options.centerY;
          if (dx * dx + dy * dy <= options.radius * options.radius) coveredSamples += 1;
        }
      }

      if (coveredSamples === 0) continue;
      const coverage = coveredSamples / samplesPerPixel;
      const offset = (y * options.size + x) * 4;
      // 预乘 alpha：抗锯齿边缘保持同一颜色，不与底图混成白边或脏边。
      const color = options.color ?? BADGE_CIRCLE_COLOR;
      pixels[offset] = Math.round(color.blue * coverage);
      pixels[offset + 1] = Math.round(color.green * coverage);
      pixels[offset + 2] = Math.round(color.red * coverage);
      pixels[offset + 3] = Math.round(coverage * 255);
    }
  }

  return pixels;
}

/**
 * 带数字的任务栏 overlay（ia-spec 8.4）：整张 16×16（或 32×32）画布上的中性圆点，居中白色数字。
 * 数字用 5×7 点阵按 scale 放大；字符之间空一列。不认识的字符跳过。
 */
export function renderTaskbarBadgePixels(label: string, scale: 1 | 2 = 1): Uint8Array {
  const size = 16 * scale;
  const pixels = renderAntialiasedStatusDotPixels({
    size,
    centerX: 8 * scale,
    centerY: 8 * scale,
    radius: 7.5 * scale,
  });
  const glyphs = Array.from(label)
    .map((character) => BADGE_GLYPHS[character])
    .filter((glyph): glyph is readonly number[] => glyph !== undefined);
  if (glyphs.length === 0) return pixels;
  const textWidth = (glyphs.length * GLYPH_WIDTH + (glyphs.length - 1)) * scale;
  const left = Math.floor((size - textWidth) / 2);
  const top = Math.floor((size - GLYPH_HEIGHT * scale) / 2);
  glyphs.forEach((glyph, index) => {
    const glyphLeft = left + index * (GLYPH_WIDTH + 1) * scale;
    for (let row = 0; row < GLYPH_HEIGHT; row += 1) {
      for (let column = 0; column < GLYPH_WIDTH; column += 1) {
        if (((glyph[row] ?? 0) >> (GLYPH_WIDTH - 1 - column)) & 1) {
          for (let dy = 0; dy < scale; dy += 1) {
            for (let dx = 0; dx < scale; dx += 1) {
              const x = glyphLeft + column * scale + dx;
              const y = top + row * scale + dy;
              if (x < 0 || y < 0 || x >= size || y >= size) continue;
              const offset = (y * size + x) * 4;
              pixels[offset] = BADGE_TEXT_COLOR.blue;
              pixels[offset + 1] = BADGE_TEXT_COLOR.green;
              pixels[offset + 2] = BADGE_TEXT_COLOR.red;
              pixels[offset + 3] = 255;
            }
          }
        }
      }
    }
  });
  return pixels;
}

// 只要求"有任务栏按钮的窗口"能力，方便单测注入假窗口；
// skipTaskbar 窗口（CUA 指示器等）设置 overlay 无副作用，不必逐一排除。
export type TaskbarOverlayWindow = {
  isDestroyed(): boolean;
  setOverlayIcon(overlay: unknown, description: string): void;
};

export function applyTaskbarOverlayToWindows(options: {
  label: string | null;
  windows: Iterable<TaskbarOverlayWindow>;
  badgeImageForLabel: (label: string) => unknown;
  /** 无障碍 description（本地化的「需要你：n」）；缺省英文。 */
  describeLabel?: (label: string) => string;
}): void {
  const image = options.label ? options.badgeImageForLabel(options.label) : null;
  const description = options.label
    ? (options.describeLabel?.(options.label) ?? `Needs you: ${options.label}`)
    : "";

  for (const win of options.windows) {
    if (win.isDestroyed()) {
      continue;
    }

    win.setOverlayIcon(image, description);
  }
}

// 角标只在任务完成/查看任务时变化，更新频率为事件级；徽章图按 label 缓存避免重复渲染。
// electron 侧（BrowserWindow.getAllWindows / nativeImage.createFromBitmap）由 desktopWindowLifecycle 注入。
export function createWindowsTaskbarOverlayApplier(deps: {
  getAllWindows: () => Iterable<TaskbarOverlayWindow>;
  createBadgeImage: (label: string) => unknown;
  describeLabel?: (label: string) => string;
}): (label: string | null) => void {
  const badgeImageCache = new Map<string, unknown>();

  return (label) => {
    applyTaskbarOverlayToWindows({
      label,
      windows: deps.getAllWindows(),
      describeLabel: deps.describeLabel,
      badgeImageForLabel: (cachedLabel) => {
        const cachedImage = badgeImageCache.get(cachedLabel);
        if (cachedImage) {
          return cachedImage;
        }

        const image = deps.createBadgeImage(cachedLabel);
        badgeImageCache.set(cachedLabel, image);
        return image;
      },
    });
  };
}
