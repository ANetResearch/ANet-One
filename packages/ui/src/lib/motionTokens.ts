/**
 * transitions.dev 动效令牌的 JS 版本，供 motion/react 动画与依赖动画时长的计时器使用。
 * 数值与 anet-motion.css 中的 --duration-quick / --duration-fast / --ease-smooth-out /
 * --distance-base 相同，由工程测试 packages/ui/test/motionTokens.test.ts 核对。
 *
 * 品牌只允许两个时长：150 毫秒用于小元素（菜单、提示、替换、关闭），250 毫秒用于视图。
 */
export const MOTION_DURATION_QUICK_MS = 150;
export const MOTION_DURATION_FAST_MS = 250;
export const MOTION_DURATION_QUICK_S = MOTION_DURATION_QUICK_MS / 1000;
export const MOTION_DURATION_FAST_S = MOTION_DURATION_FAST_MS / 1000;
export const MOTION_EASE_SMOOTH_OUT = [0.22, 1, 0.36, 1] as const;
export const MOTION_DISTANCE_BASE_PX = 8;
