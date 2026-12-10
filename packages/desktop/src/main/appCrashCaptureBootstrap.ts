import { logger } from "./logger.js";
import { initializeCrashCapture, type CrashCapturePaths } from "./desktopCrashCapture.js";

// 先由 desktopEarlyDataBaseDirBootstrap 注入 dataBaseDir，再配置 crashDumps；crashReporter 只写本地、不上传。
export const crashCapturePaths: CrashCapturePaths = initializeCrashCapture(logger);
