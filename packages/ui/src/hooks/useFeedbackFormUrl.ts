import { useEffect, useState } from "react";
import { usePlatform } from "@/hooks/usePlatform.js";

/** 产品配置的反馈表单地址；未配置或读取失败时为 null，调用方隐藏入口。 */
export function useFeedbackFormUrl(): string | null {
  const platform = usePlatform();
  const [feedbackFormUrl, setFeedbackFormUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void platform.getFeedbackFormUrl().then(
      (url) => {
        if (active) setFeedbackFormUrl(url);
      },
      () => {
        if (active) setFeedbackFormUrl(null);
      },
    );
    return () => {
      active = false;
    };
  }, [platform]);
  return feedbackFormUrl;
}
