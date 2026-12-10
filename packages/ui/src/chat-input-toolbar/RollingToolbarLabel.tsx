import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/components/lib/utils.js";
import {
  MOTION_DISTANCE_BASE_PX,
  MOTION_DURATION_QUICK_S,
  MOTION_EASE_SMOOTH_OUT,
} from "@/lib/motionTokens.js";

// transitions.dev 04 Text states swap：150 毫秒，位移 8 像素。
const LABEL_ROLL_TRANSITION = {
  duration: MOTION_DURATION_QUICK_S,
  ease: MOTION_EASE_SMOOTH_OUT,
} as const;

function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setPrefersReducedMotion(query.matches);
    };
    update();

    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", update);
      return () => {
        query.removeEventListener("change", update);
      };
    }

    query.addListener(update);
    return () => {
      query.removeListener(update);
    };
  }, []);

  return prefersReducedMotion;
}

export function RollingToolbarLabel({
  label,
  className,
  prefix,
  prefixClassName,
  value,
}: {
  label: string;
  className?: string;
  prefix?: string;
  prefixClassName?: string;
  value?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const content =
    prefix !== undefined && value !== undefined ? (
      <>
        <span className={prefixClassName}>{prefix}</span>
        <span>{value}</span>
      </>
    ) : (
      label
    );

  return (
    <span
      className={cn(
        "relative inline-flex h-[1.3em] min-w-0 items-center overflow-hidden leading-[1.25]",
        className,
      )}
      title={label}
    >
      {/* 减少动画也保留同一层文字行：模型触发器的截断样式不能落到供应商／模型片段上。 */}
      {reducedMotion ? (
        <span className="inline-flex min-w-0 whitespace-nowrap leading-[1.25]">{content}</span>
      ) : (
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={label}
            className="inline-flex min-w-0 whitespace-nowrap leading-[1.25]"
            initial={{ y: MOTION_DISTANCE_BASE_PX, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -MOTION_DISTANCE_BASE_PX, opacity: 0 }}
            transition={LABEL_ROLL_TRANSITION}
          >
            {content}
          </motion.span>
        </AnimatePresence>
      )}
    </span>
  );
}
