import markUrl from "@/assets/brand/anet-smiley-dark.svg";
import badgeUrl from "@/assets/brand/agent-network-logo.svg";
import { cn } from "@/components/lib/utils.js";

/**
 * ANet 对话气泡标志（深色脸，品牌标准 v1.1）。标志自带颜色，深浅主题通用。
 * 装饰性图片：调用方负责在旁边给出可读的产品名，避免屏幕阅读器重复朗读。
 */
export function ANetMark({ className }: { className?: string }) {
  return (
    <img
      src={markUrl}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("shrink-0 select-none object-contain", className)}
    />
  );
}

/** Agent Network 横版铭牌；只用于宽度不小于 160 像素的位置。 */
export function ANetBadge({ className }: { className?: string }) {
  return (
    <img
      src={badgeUrl}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("shrink-0 select-none object-contain", className)}
    />
  );
}

/** 单色线框版标志，取 currentColor，用作背景图形。 */
export function ANetMarkOutline({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-0.5 -1.5 1194 1210"
      fill="none"
      stroke="currentColor"
      className={cn("shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M177 57H1016A119 119 0 0 1 1135 176V912A119 119 0 0 1 1016 1031H874L775 1150L656 1031H177A119 119 0 0 1 58 912V176A119 119 0 0 1 177 57Z"
        strokeWidth="23"
        strokeLinejoin="round"
      />
      <g fill="currentColor" stroke="none">
        <rect x="179" y="205" width="86" height="86" rx="14" />
        <rect x="467" y="205" width="86" height="86" rx="14" />
        <rect x="941" y="205" width="86" height="86" rx="14" />
        <rect x="467" y="418" width="86" height="86" rx="14" />
        <rect x="768" y="418" width="86" height="86" rx="14" />
        <rect x="179" y="598" width="86" height="86" rx="14" />
        <rect x="768" y="837" width="86" height="86" rx="14" />
        <rect x="397.5" y="620" width="82" height="82" rx="14" />
        <rect x="598.5" y="620" width="82" height="82" rx="14" />
      </g>
      <path
        d="M283 248H449M222 309V580M510 309V400M571 461H750M872 461H966A18 18 0 0 0 984 443V309M811 522V819"
        strokeWidth="23"
      />
      <path d="M357.35 754.95A272 272 0 0 0 720.65 754.95" strokeWidth="42" strokeLinecap="round" />
    </svg>
  );
}
