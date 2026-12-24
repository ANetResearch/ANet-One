import { useEffect, useRef } from "react";
import {
  SHORTCUT_COMMANDS,
  isDesktopMenuCommand,
  type DesktopMenuCommand,
  type ShortcutCommandId,
} from "@anet-one/shared";
import {
  isEditableShortcutEventTarget,
  isShiftOnlyPrintableBinding,
  isShortcutRecordingActive,
  matchesShortcutBinding,
  type EffectiveShortcutBindings,
  type ShortcutBindingEvent,
} from "@/shortcuts/bindings.js";
import type { KeyboardShortcutPlatformInfo } from "@/lib/keyboardShortcuts.js";
import { useEffectiveShortcutBindings } from "@/shortcuts/useShortcutBindings.js";

/**
 * window 通道快捷键的处理器表：命令 ID → 回调；null/缺失表示该命令当前不可用。
 * 桌面应用菜单、托盘与 Dock 的同名命令（DesktopMenuCommand，ia-spec 2.14）走同一张表；
 * openAutomations 只有菜单入口，没有快捷键。
 */
export type AppKeyboardHandlers = Partial<
  Record<ShortcutCommandId | Extract<DesktopMenuCommand, "openAutomations">, (() => void) | null>
>;

const APP_MENU_COMMAND_EVENT = "anet-one:app-menu-command";

/** Root 把桌面菜单命令转给各工作区的键盘分发表（与按键同一处理器）。 */
export function dispatchAppMenuCommand(command: DesktopMenuCommand): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(APP_MENU_COMMAND_EVENT, { detail: command }));
}

/** A keydown as the window dispatch reads it. */
export type AppKeydownEvent = ShortcutBindingEvent & { readonly target: EventTarget | null };

/**
 * What a keydown does: `prevent` (the window takes the key; the native menu then does not run the
 * same command) and `run` (the handler, or null). A held key (repeat) and a key pressed during an
 * input method's composition never run a command, but a key bound to an available command is still
 * taken, so the macOS menu, which registers the same accelerator (ia-spec 2.14), does not run it
 * either. Keys of the composition without a modifier belong to the input method and are left alone.
 * A command whose handler is null or absent leaves the key to the default behaviour, as before.
 */
export function resolveAppKeydown(
  event: AppKeydownEvent,
  handlers: AppKeyboardHandlers,
  effective: Partial<EffectiveShortcutBindings>,
  platformInfo?: KeyboardShortcutPlatformInfo,
): { readonly prevent: boolean; readonly run: (() => void) | null } {
  const none = { prevent: false, run: null } as const;
  if (event.isComposing && !event.metaKey && !event.ctrlKey && !event.altKey) return none;
  const passive = event.repeat === true || event.isComposing === true;
  // The matcher ignores repeats and composition; a passive key is matched as a plain press.
  const matched: ShortcutBindingEvent = passive
    ? {
        key: event.key,
        ...(event.code !== undefined ? { code: event.code } : {}),
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
      }
    : event;
  // 纯 Shift+可打印键绑定（如 Shift+f）与「输入大写字母」是同一物理事件，
  // 焦点在可编辑元素（聊天输入框/搜索框/终端）时跳过这类绑定，否则用户打不出对应大写字母。
  const editableTarget = isEditableShortcutEventTarget(event.target);
  for (const entry of SHORTCUT_COMMANDS) {
    if (entry.channel !== "window") {
      continue;
    }
    // composer 作用域命令由输入框的 Lexical 插件消费，全局分发零感知
    if (entry.scope === "composer") {
      continue;
    }
    const handler = handlers[entry.id];
    if (!handler) {
      continue;
    }
    const bindings = effective[entry.id];
    if (!bindings || bindings.length === 0) {
      continue;
    }
    for (const binding of bindings) {
      if (editableTarget && isShiftOnlyPrintableBinding(binding)) {
        continue;
      }
      if (matchesShortcutBinding(matched, binding, platformInfo)) {
        return { prevent: true, run: passive ? null : handler };
      }
    }
  }
  return none;
}

/**
 * Runs a command of the native menus, the tray or the Dock with the window's handler; false when
 * the command is not a menu command or not available here (null or absent handler).
 */
export function runAppMenuCommand(command: unknown, handlers: AppKeyboardHandlers): boolean {
  if (!isDesktopMenuCommand(command)) return false;
  const handler = handlers[command as keyof AppKeyboardHandlers];
  if (!handler) return false;
  handler();
  return true;
}

/**
 * 全局键盘分发薄壳：window keydown capture → 内核通用匹配 → 命令 handler。
 *
 * - 键位知识全部在 shortcuts 内核（生效表 + 匹配器），本 hook 不认识任何具体按键；
 * - handler 为 null/缺失时不 preventDefault（功能不可用时放行浏览器默认行为，如历史导航）；
 * - 交互说明：capture 阶段拦截，保证焦点落在普通页面区域时不会被浏览器或桌面壳默认行为抢走；
 * - 监听只挂一次，handlers/生效表经 ref 透传 —— 设置页改键后下一次按键即按新键位分发。
 */
export function useAppKeyboard(handlers: AppKeyboardHandlers) {
  const effective = useEffectiveShortcutBindings();
  const stateRef = useRef({ handlers, effective });
  stateRef.current = { handlers, effective };

  // 菜单、托盘与 Dock 发来的命令（Root 收到 PlatformChannels.MenuCommand 后经窗口事件转发）：
  // 与按键同一个处理器；表里没有或当前不可用（null）的命令不处理。
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleMenuCommand = (event: Event) => {
      runAppMenuCommand((event as CustomEvent<unknown>).detail, stateRef.current.handlers);
    };
    window.addEventListener(APP_MENU_COMMAND_EVENT, handleMenuCommand);
    return () => window.removeEventListener(APP_MENU_COMMAND_EVENT, handleMenuCommand);
  }, []);

  useEffect(() => {
    function handleWindowKeydown(event: KeyboardEvent) {
      // 录制态短路：录制监听注册晚于本监听（同阶段先注册先执行），不短路的话
      // 录制按下的组合会先触发原命令，改键永远不成功（见 setShortcutRecordingActive 注释）。
      if (isShortcutRecordingActive()) {
        return;
      }
      const { handlers: currentHandlers, effective: currentEffective } = stateRef.current;
      const { prevent, run } = resolveAppKeydown(event, currentHandlers, currentEffective);
      if (prevent) event.preventDefault();
      run?.();
    }

    window.addEventListener("keydown", handleWindowKeydown, true);
    return () => {
      window.removeEventListener("keydown", handleWindowKeydown, true);
    };
  }, []);
}
