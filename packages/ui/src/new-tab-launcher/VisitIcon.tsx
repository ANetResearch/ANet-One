import { useState } from "react";
import { GlobeIcon } from "lucide-react";
import { isCachedFaviconDataUrl } from "@/store/browserRecentVisitsStore.js";

export function VisitIcon({
  url,
  className = "size-4",
}: {
  url: string | null;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  // 只渲染访问时缓存的 data URL 图标，新标签页不向访问过的网站重新请求图标。
  return isCachedFaviconDataUrl(url) && failedUrl !== url ? (
    <img
      src={url}
      draggable={false}
      alt=""
      className={`${className} shrink-0 object-contain`}
      onError={() => setFailedUrl(url)}
    />
  ) : (
    <GlobeIcon className={`${className} shrink-0 text-foreground-subtle`} aria-hidden="true" />
  );
}
