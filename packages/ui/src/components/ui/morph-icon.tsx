import type { ComponentProps } from "react";
import {
  ArrowLeftFromLine,
  ArrowRightToLine,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  CornerDownLeft,
  Eye,
  EyeOff,
  Folder,
  FolderOpen,
  ListChevronsDownUp,
  ListChevronsUpDown,
  Maximize2,
  Mic,
  Minimize2,
  Moon,
  Pause,
  Pencil,
  Pin,
  PinOff,
  Play,
  RotateCcw,
  Square,
  Sun,
  Trash2,
  X,
} from "lucide";
import { useLucideContext } from "lucide-react";
import { MorphIcon as MorphiconsIcon, type IconNode } from "morphicons/react";
import {
  PANEL_FULL_VIEW_ENTER_NODE,
  PANEL_FULL_VIEW_EXIT_NODE,
  PANEL_LEFT_COLLAPSED_NODE,
  PANEL_LEFT_EXPANDED_NODE,
  PANEL_RIGHT_COLLAPSED_NODE,
  PANEL_RIGHT_EXPANDED_NODE,
} from "@/components/icons/windowIcons.js";
import { cn } from "@/components/lib/utils.js";

/*
 * 状态图标：同一个控件在两个或多个状态之间换图标时（复制与已复制、展开与收起、显示与隐藏、
 * 固定与取消固定、侧栏开与关、浅色与深色……），图标用 morphicons 从一个形状形变到另一个形状，
 * 而不是瞬间替换。图形数据取自 lucide 包（与 lucide-react 组件是同一套图形），面板图形取自
 * windowIcons。每个名称对应 lucide-react 的图标名，用来生成同样的 `lucide-*` 类名。
 */
const MORPH_ICONS = {
  arrowLeftFromLine: ["arrow-left-from-line", ArrowLeftFromLine],
  arrowRightToLine: ["arrow-right-to-line", ArrowRightToLine],
  check: ["check", Check],
  chevronDown: ["chevron-down", ChevronDown],
  chevronRight: ["chevron-right", ChevronRight],
  chevronUp: ["chevron-up", ChevronUp],
  copy: ["copy", Copy],
  cornerDownLeft: ["corner-down-left", CornerDownLeft],
  eye: ["eye", Eye],
  eyeOff: ["eye-off", EyeOff],
  folder: ["folder", Folder],
  folderOpen: ["folder-open", FolderOpen],
  listChevronsDownUp: ["list-chevrons-down-up", ListChevronsDownUp],
  listChevronsUpDown: ["list-chevrons-up-down", ListChevronsUpDown],
  maximize: ["maximize-2", Maximize2],
  mic: ["mic", Mic],
  minimize: ["minimize-2", Minimize2],
  moon: ["moon", Moon],
  panelFullViewEnter: ["PanelFullViewEnter", PANEL_FULL_VIEW_ENTER_NODE],
  panelFullViewExit: ["PanelFullViewExit", PANEL_FULL_VIEW_EXIT_NODE],
  panelLeftCollapsed: ["PanelLeftCollapsed", PANEL_LEFT_COLLAPSED_NODE],
  panelLeftExpanded: ["PanelLeftExpanded", PANEL_LEFT_EXPANDED_NODE],
  panelRightCollapsed: ["PanelRightCollapsed", PANEL_RIGHT_COLLAPSED_NODE],
  panelRightExpanded: ["PanelRightExpanded", PANEL_RIGHT_EXPANDED_NODE],
  pause: ["pause", Pause],
  pencil: ["pencil", Pencil],
  pin: ["pin", Pin],
  pinOff: ["pin-off", PinOff],
  play: ["play", Play],
  rotateCcw: ["rotate-ccw", RotateCcw],
  square: ["square", Square],
  sun: ["sun", Sun],
  trash: ["trash-2", Trash2],
  x: ["x", X],
} as const satisfies Record<string, readonly [string, IconNode]>;

export type MorphIconName = keyof typeof MORPH_ICONS;

/**
 * 临界阻尼弹簧（ζ = 1，ω ≈ 26.5 rad/s）：形变在 250 毫秒（--motion-duration-view）时完成 99%，
 * 没有回弹。系统要求减少动态效果时直接换成目标图形（reducedMotion="user"）。
 */
const MORPH_SPRING = { stiffness: 700, damping: 53 } as const;

function lucideClassNames(name: string): string {
  const pascal = name.replace(/(^\w|-\w)/g, (part) => part.replace("-", "").toUpperCase());
  const kebab = pascal.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  return kebab === name ? `lucide-${name}` : `lucide-${kebab} lucide-${name}`;
}

export type MorphIconProps = Omit<ComponentProps<"svg">, "ref" | "children" | "from" | "to"> & {
  /** 当前状态的图标；换成另一个名称时图标形变过去。 */
  icon: MorphIconName;
  size?: number | string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
  /** 可访问名称；不给时图标对辅助技术隐藏，与 lucide-react 图标相同。 */
  label?: string;
};

/** 状态图标：在 lucide-react 图标的位置使用，尺寸、线宽与类名的规则与之相同。 */
export function MorphIcon({
  icon,
  className,
  size,
  strokeWidth,
  absoluteStrokeWidth,
  ...props
}: MorphIconProps) {
  const context = useLucideContext() ?? {};
  const [name, node] = MORPH_ICONS[icon];
  return (
    <MorphiconsIcon
      icon={node}
      spring={MORPH_SPRING}
      reducedMotion="user"
      size={size ?? context.size ?? 24}
      strokeWidth={strokeWidth ?? context.strokeWidth ?? 2}
      absoluteStrokeWidth={absoluteStrokeWidth ?? context.absoluteStrokeWidth ?? false}
      color={props.color ?? context.color ?? "currentColor"}
      className={cn("lucide", lucideClassNames(name), context.className, className)}
      data-morph-icon={icon}
      {...props}
    />
  );
}
