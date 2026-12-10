import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

const COPIED_FEEDBACK_MS = 1_500;

/** 复制按钮：图标与无障碍标签在复制后短暂变为「已复制」。 */
export function ANetCopyButton({
  value,
  copyLabelId,
  copiedLabelId,
  testId,
  compact = false,
}: {
  value: string;
  copyLabelId: string;
  copiedLabelId: string;
  testId: string;
  compact?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch (error) {
      logger.warn("[ANet] 复制失败", { error: String(error) });
    }
  };
  const label = intl.formatMessage({ id: copied ? copiedLabelId : copyLabelId });
  const iconClass = compact ? "size-3" : "size-3.5";
  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon-sm" : "icon-md"}
      aria-label={label}
      title={label}
      data-testid={testId}
      onClick={() => void copy()}
    >
      {copied ? (
        <Check className={iconClass} aria-hidden="true" />
      ) : (
        <Copy className={iconClass} aria-hidden="true" />
      )}
    </Button>
  );
}
