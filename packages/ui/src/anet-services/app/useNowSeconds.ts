import { useEffect, useState } from "react";

/** 当前时间（Unix 秒），按间隔刷新；enabled 为 false 时停表。用于授权的到期显示。 */
export function useNowSeconds(intervalMs: number, enabled: boolean): number {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    if (!enabled) return;
    setNow(Math.floor(Date.now() / 1000));
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), intervalMs);
    return () => clearInterval(timer);
  }, [enabled, intervalMs]);
  return now;
}
