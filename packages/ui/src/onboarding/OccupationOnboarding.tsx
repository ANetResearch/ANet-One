import { OnboardingHeader } from "@/onboarding/OnboardingHeader.js";
import { OccupationOnboardingVisual } from "@/onboarding/OccupationOnboardingVisual.js";
import { OnboardingModeSelector } from "@/onboarding/OnboardingModeSelector.js";
import { useOnboardingTrigger } from "@/onboarding/useOnboardingTrigger.js";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSettings } from "@/hooks/useSettingService.js";
import { useOnboardingRecordService } from "@/hooks/useOnboardingRecordService.js";
import { useEffectiveShortcutBindings } from "@/shortcuts/useShortcutBindings.js";
import { matchesShortcutBinding } from "@/shortcuts/bindings.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { useANetOneStore } from "@/store/StoreProvider.js";
import {
  registerCodingToolsToggle,
  setPendingCodingToolsChoice,
  useAdvancedFeatures,
  useSetCodingTools,
  type FirstRunChoice,
} from "@/advanced-features/index.js";
import { hasStoredAdvancedFeatures } from "@anet-one/shared";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import {
  interfaceModeOfCodingTools,
  readLegacyInterfaceMode,
  removeLegacyInterfaceMode,
} from "@/lib/interfaceMode.js";
import {
  firstRunSaveOf,
  initialFirstRunChoice,
  legacyFirstRunChoiceOf,
  toggledFirstRunChoice,
} from "@/onboarding/firstRunChoice.js";
import { useAdvancedFeaturesStartup } from "@/onboarding/useAdvancedFeaturesStartup.js";
import { logger } from "@/logger.js";
import { DesktopWindowControls } from "@/DesktopWindowControls.js";

/** 记录本机已完成首次引导；channel 缺失挂起时 5 秒超时按写失败处理。 */
async function completeOnboardingRecord(
  service: NonNullable<ReturnType<typeof useOnboardingRecordService>>,
): Promise<void> {
  await Promise.race([
    service.completeOnboarding(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("completeOnboarding timeout")), 5000),
    ),
  ]);
}

export function OccupationOnboarding({
  children,
  showWindowControls = false,
  showChildrenWhileLoading = false,
  isMacDesktop,
  isWindowsDesktop,
}: {
  children: ReactNode;
  /** Windows/Linux 自绘窗控：引导全屏覆盖主界面（含标题栏），需在此补最小化/最大化/关闭。 */
  showWindowControls?: boolean;
  /** 独立设置页不依赖引导设置加载，避免应用级引导外层遮住设置内容。 */
  showChildrenWhileLoading?: boolean;
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
}) {
  const { settings, update } = useSettings();
  const onboardingRecord = useOnboardingRecordService();
  const shortcutBindings = useEffectiveShortcutBindings();
  const requested = useANetOneStore((state) => state.newUserOnboardingOpen);
  const setRequested = useANetOneStore((state) => state.setNewUserOnboardingOpen);
  const { intl } = useANetOneIntl();
  const t = (key: string) => intl.formatMessage({ id: `occupationOnboarding.${key}` });
  const message = (id: string) => intl.formatMessage({ id });
  const setInterfaceMode = useANetOneStore((state) => state.setInterfaceMode);
  // Advanced features (ia-spec 2.10, 2.11): the first-run choice writes the four switches; the
  // interface mode is the mirror of Coding tools.
  const advancedFeatures = useAdvancedFeatures();
  const setCodingTools = useSetCodingTools();
  const desktopWindow = typeof useOptionalPlatform()?.syncAppSettings === "function";
  const currentChoice: FirstRunChoice = advancedFeatures.codingTools ? "coding" : "everyday";
  const savedInterfaceMode = currentChoice === "coding" ? "coding" : "office";
  // 首次运行预选 Everyday（ia-spec 2.11）；尚未迁移的存量安装（旧界面模式键仍在）预选它用过的
  // 模式。mode 为 null 表示选择页被"跳过"：首次运行按预选，再次打开时不改开关。
  const [legacyChoice] = useState(() => legacyFirstRunChoiceOf(readLegacyInterfaceMode()));
  const [mode, setMode] = useState<FirstRunChoice | null>(() =>
    initialFirstRunChoice(legacyChoice),
  );
  const [step, setStep] = useState<0 | 1>(0);
  const preferences = step === 1;
  const requestOnboardingDialog = useANetOneStore((state) => state.requestOnboardingDialog);
  const [migration, setMigration] = useState(false);
  const [memory, setMemory] = useState(true);
  const [suggestions, setSuggestions] = useState(true);
  const suggestionsEditedRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [needsOnboarding, markOnboarded] = useOnboardingTrigger({ onboardingRecord });
  const onboardingVisible = requested || (needsOnboarding === true && !dismissed);
  useAdvancedFeaturesStartup({ settings, needsOnboarding, onboardingVisible });
  const closeOnboarding = useCallback(() => {
    if (savingRef.current) return;
    setStep(0);
    setDismissed(true);
    setRequested(false);
    if (onboardingRecord) {
      void onboardingRecord.dismissOnboarding().catch((cause: unknown) => {
        logger.warn("[occupation-onboarding] 写入关闭决策失败", { error: String(cause) });
      });
    }
  }, [onboardingRecord, setRequested]);
  useEffect(() => {
    // ⇧⌘U from the keyboard or from the application menu (registerCodingToolsToggle).
    const toggleCodingTools = () => {
      if (saving) return;
      if (onboardingVisible) {
        // On the introduction ⇧⌘U flips the selected card only; Continue writes the choice.
        const firstRunDraft =
          settings !== null && settings !== undefined && !hasStoredAdvancedFeatures(settings);
        const draft = mode ?? (firstRunDraft ? initialFirstRunChoice(legacyChoice) : currentChoice);
        const nextDraft = toggledFirstRunChoice(draft);
        setMode(nextDraft);
        setMemory(nextDraft === "everyday");
        if (nextDraft === "everyday" && !suggestionsEditedRef.current) setSuggestions(true);
        return;
      }
      // ⇧⌘U (menu "Toggle coding tools") flips Coding tools and keeps the other switches; before
      // the migration has written them, the migration takes the choice (useSetCodingTools).
      const nextChoice: FirstRunChoice = advancedFeatures.codingTools ? "everyday" : "coding";
      void setCodingTools(nextChoice === "coding").catch((cause: unknown) => {
        logger.warn("[occupation-onboarding] toggling coding tools failed", {
          error: String(cause),
        });
      });
      setMode(nextChoice);
      if (nextChoice !== mode) {
        setMemory(nextChoice === "everyday");
        if (nextChoice === "everyday" && !suggestionsEditedRef.current) setSuggestions(true);
      }
    };
    const disposeToggle = registerCodingToolsToggle(toggleCodingTools);
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        shortcutBindings.toggleInterfaceMode.some((binding) =>
          matchesShortcutBinding(event, binding),
        )
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleCodingTools();
        return;
      }
      if (event.key === "Escape" && onboardingVisible && !saving) {
        // 直接退出不改偏好；首次引导会持久化 dismissed，避免下次启动重复展示。
        event.preventDefault();
        event.stopImmediatePropagation();
        closeOnboarding();
        return;
      }
      if (
        !shortcutBindings.openOnboarding.some((binding) => matchesShortcutBinding(event, binding))
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (saving) return;
      // 关闭调试引导不保存偏好，也不把首次引导标记为已完成。
      if (onboardingVisible) {
        closeOnboarding();
      } else {
        setRequested(true);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      disposeToggle();
    };
  }, [
    closeOnboarding,
    shortcutBindings,
    setRequested,
    onboardingVisible,
    saving,
    advancedFeatures,
    setCodingTools,
    settings,
    legacyChoice,
    currentChoice,
    mode,
  ]);
  // 引导再次打开（快捷键或设置页手动打开）时，用当前设置预填，而不是从写死的默认选项开始。
  const savedMemoryEnabled = settings?.memoryEnabled;
  const savedSuggestionsEnabled = settings?.proactiveSuggestionsEnabled;
  const applySavedPreferences = () => {
    setStep(0);
    // The introduction opened again starts from the current switches.
    setMode(settings && hasStoredAdvancedFeatures(settings) ? currentChoice : "everyday");
    // 编程模式默认关闭主动工作记忆；办公模式才沿用已保存的勾选。
    setMemory(savedInterfaceMode === "office" && (savedMemoryEnabled ?? true));
    setSuggestions(savedSuggestionsEnabled ?? savedInterfaceMode === "office");
    setMigration(false);
    setError(false);
  };
  useEffect(() => {
    if (!requested) return;
    suggestionsEditedRef.current = false;
    applySavedPreferences();
  }, [requested]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!settings) return showChildrenWhileLoading ? <>{children}</> : null;
  // 判定进行中先不渲染，避免引导闪现后立即消失（判定为需引导）或先闪引导再进主界面。
  // 只有疑似首跑（settings 里也没有引导写入过的推荐偏好）才等待记录判定；存量用户
  // 不等 RPC 直接进主界面，杜绝黑屏。
  if (!requested && needsOnboarding === null && settings.proactiveSuggestionsEnabled === undefined)
    return null;
  if (!onboardingVisible) return <>{children}</>;
  // First run: no switches stored yet. The choice (Everyday when skipped) writes all four.
  const firstRun = !hasStoredAdvancedFeatures(settings);
  const effectiveChoice: FirstRunChoice =
    mode ?? (firstRun ? initialFirstRunChoice(legacyChoice) : currentChoice);
  const save = async (skip = false) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(false);
    try {
      // 卡片是草稿；保存时才应用所选设置。再次打开引导时只有选择改变才写开关。
      const plan = firstRunSaveOf({
        firstRun,
        legacy: legacyChoice,
        choice: effectiveChoice,
        current: currentChoice,
      });
      const preset = plan.kind === "preset" ? plan.features : null;
      if (preset) setInterfaceMode(interfaceModeOfCodingTools(preset.codingTools));
      if (plan.kind === "migration") {
        // An existing installation: the migration writes all four switches (rules A and C) once
        // the introduction closes, with Coding tools as chosen here.
        if (desktopWindow) setPendingCodingToolsChoice(plan.codingTools);
        setInterfaceMode(interfaceModeOfCodingTools(plan.codingTools));
      }
      logger.info("[occupation-onboarding] 保存偏好", { choice: effectiveChoice });
      await update({
        // 跳过偏好页落保守默认值（偏好关）。
        memoryEnabled: skip ? false : memory,
        proactiveSuggestionsEnabled: !skip && effectiveChoice === "everyday" && suggestions,
        // Only this computer's desktop window writes the switches (ia-spec 2.10.3).
        ...(preset && desktopWindow ? { advancedFeatures: { ...preset } } : {}),
      });
      if (preset && desktopWindow) removeLegacyInterfaceMode();
      // 保存成功就是本次引导的终点；本地记录失败不应留下引导页面。
      setStep(0);
      setDismissed(true);
      setRequested(false);
      if (!skip && migration) requestOnboardingDialog();
      logger.info("[occupation-onboarding] 偏好保存完成", { choice: effectiveChoice });
      if (onboardingRecord) {
        try {
          // completeOnboarding 走 RPC，channel 缺失时会挂起导致保存按钮永远转圈，加超时保护。
          await completeOnboardingRecord(onboardingRecord);
          markOnboarded();
        } catch (cause) {
          // 偏好已保存成功，记录写失败只留 warn 日志，不打断用户；下次启动按记录会再次触发引导。
          logger.warn("[occupation-onboarding] 写入引导记录失败", { error: String(cause) });
        }
      }
    } catch (cause) {
      logger.warn("[occupation-onboarding] 保存偏好失败", { error: String(cause) });
      setError(true);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return (
    <main
      aria-label={preferences ? t("preferences") : message("firstRun.title")}
      data-testid="onboarding-page"
      className="relative flex h-dvh w-full min-h-0 flex-col overflow-hidden bg-background text-foreground"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-12 [app-region:drag]" />
      {/* 与 Settings 相同，计入 Workspace 的 4px 外层留白、1px 边框和 8px 内边距。 */}
      {showWindowControls ? (
        <div className="absolute right-1 top-1 z-30 mt-px mr-px flex h-12 items-center px-2">
          <DesktopWindowControls />
        </div>
      ) : null}
      <div className="relative grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-2 lg:gap-1 lg:p-1">
        <div className="flex min-h-0 flex-col pt-12 [@media(max-height:740px)]:pt-10">
          <OnboardingHeader
            step={step}
            saving={saving}
            t={t}
            onBack={() => setStep(0)}
            onClose={closeOnboarding}
          />
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-4 sm:px-10">
            {/* 自动外边距让短内容居中，长内容从顶部正常滚动，不影响固定导航。 */}
            <div className="mx-auto my-auto w-full max-w-lg shrink-0">
              <section className="flex w-full flex-col">
                <div className="w-full">
                  <h1 className="text-ui-xl font-semibold tracking-tight text-center">
                    {preferences ? t("preferences") : message("firstRun.title")}
                  </h1>
                  <p className="mx-auto mt-3 max-w-md text-center text-ui-base leading-relaxed text-foreground-subtle">
                    {preferences ? t("preferencesDescription") : message("firstRun.question")}
                  </p>
                  {!preferences ? (
                    <OnboardingModeSelector
                      mode={mode}
                      saving={saving}
                      onSelect={(value) => {
                        // 重选当前编程选择也应清除已保存设置带来的默认勾选。
                        setMemory(value === "everyday");
                        if (value !== mode) {
                          if (value === "everyday" && !suggestionsEditedRef.current)
                            setSuggestions(true);
                        }
                        setMode(value);
                      }}
                      label={message("firstRun.question")}
                      formatLabel={message}
                    />
                  ) : preferences ? (
                    <div className="mt-8 space-y-3">
                      {(["suggestions", "memory", "migration"] as const)
                        .filter((key) => key !== "suggestions" || effectiveChoice === "everyday")
                        .map((key) => (
                          <label
                            key={key}
                            className="grid cursor-pointer grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 rounded-xl border border-card-border bg-card dark:bg-surface/40 p-5 text-ui-base transition-colors hover:bg-surface-hover"
                          >
                            <Checkbox
                              checked={
                                key === "migration"
                                  ? migration
                                  : key === "memory"
                                    ? memory
                                    : suggestions
                              }
                              disabled={saving}
                              onCheckedChange={(checked) => {
                                if (key === "migration") setMigration(checked === true);
                                else if (key === "memory") setMemory(checked === true);
                                else {
                                  suggestionsEditedRef.current = true;
                                  setSuggestions(checked === true);
                                }
                              }}
                            />
                            <span className="font-medium">{t(key)}</span>
                            <span className="col-start-2 text-ui-sm font-normal text-foreground-subtle">
                              {t(`${key}Description`)}
                            </span>
                          </label>
                        ))}
                    </div>
                  ) : null}
                  {!preferences ? (
                    <p
                      data-testid="onboarding-choice-later"
                      className="mt-4 text-center text-ui-sm text-foreground-subtle"
                    >
                      {message("firstRun.later")}
                    </p>
                  ) : null}
                  {error ? (
                    <p role="alert" className="mt-4 text-ui-sm text-destructive">
                      {t("error")}
                    </p>
                  ) : null}
                </div>
                <footer className="mt-6 flex flex-col gap-3 [@media(max-height:740px)]:mt-4 [@media(max-height:740px)]:gap-1">
                  <Button
                    variant="link"
                    disabled={saving}
                    className="order-2 h-9 self-center rounded-xl px-3 text-ui-base text-foreground-subtle"
                    onClick={() => {
                      if (preferences) void save(true);
                      else {
                        setMode(null);
                        setStep(1);
                      }
                    }}
                  >
                    {t("skip")}
                  </Button>
                  <div className="flex w-full gap-3">
                    <Button
                      disabled={saving}
                      className="h-11 flex-1 rounded-xl px-5 text-ui-base"
                      onClick={() => {
                        if (!preferences) setStep(1);
                        else void save();
                      }}
                    >
                      {saving
                        ? t("saving")
                        : preferences
                          ? t("start")
                          : message("firstRun.continue")}
                    </Button>
                  </div>
                </footer>
              </section>
            </div>
          </div>
        </div>
        <OccupationOnboardingVisual
          isMacDesktop={isMacDesktop}
          isWindowsDesktop={isWindowsDesktop}
        />
      </div>
    </main>
  );
}
