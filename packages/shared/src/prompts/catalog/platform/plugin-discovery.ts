// Platform region: messages of the SuggestPluginInstall tool result, which tell the model what
// happened to a suggested official plugin and whether it may recommend the plugin again.
//
// Default texts are copied byte for byte from the code that used to hold them.
import { definePrompt } from "../../registry.js";

const PLUGIN_DISCOVERY_PORT = "apps/anet-one-cli/packages/bootstrap/src/plugin-discovery/port.ts";

export const PLATFORM_PLUGIN_DISCOVERY_NOT_DISCOVERABLE_PROMPT = definePrompt({
  id: "plugin-discovery.not-discoverable",
  title: "Plugin not in the official catalog",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the suggested plugin id is not a visible official marketplace entry.",
  defaultText: "Plugin is not a visible official marketplace entry.",
});

export const PLATFORM_PLUGIN_DISCOVERY_SKIPPED_BEFORE_PROMPT = definePrompt({
  id: "plugin-discovery.skipped-before",
  title: "Plugin skipped earlier",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the user skipped this plugin earlier and the model did not reconsider at the user's explicit request.",
  defaultText:
    "The user skipped this plugin. Do not recommend it again unless a new user message explicitly asks to reconsider.",
});

export const PLATFORM_PLUGIN_DISCOVERY_REFRESH_FAILED_PROMPT = definePrompt({
  id: "plugin-discovery.refresh-failed",
  title: "Marketplace refresh failed",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin is not known locally and the official marketplace could not be refreshed.",
  defaultText: "Official marketplace could not be refreshed.",
});

export const PLATFORM_PLUGIN_DISCOVERY_ABSENT_PROMPT = definePrompt({
  id: "plugin-discovery.absent",
  title: "Plugin absent from the catalog",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin is missing from the refreshed official catalog or its identity is ambiguous.",
  defaultText: "Plugin is absent from the official catalog or has conflicting identities.",
});

export const PLATFORM_PLUGIN_DISCOVERY_ALREADY_ENABLED_PROMPT = definePrompt({
  id: "plugin-discovery.already-enabled",
  title: "Plugin already enabled",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the suggested plugin is already installed and enabled.",
  defaultText: "Plugin is installed and enabled; check activation before using it.",
});

export const PLATFORM_PLUGIN_DISCOVERY_USER_SKIPPED_PROMPT = definePrompt({
  id: "plugin-discovery.user-skipped",
  title: "Installation skipped by the user",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the user declines the installation confirmation.",
  defaultText:
    "The user skipped installation. Continue without this plugin and do not repeat the recommendation.",
});

export const PLATFORM_PLUGIN_DISCOVERY_FORCED_REFRESH_FAILED_PROMPT = definePrompt({
  id: "plugin-discovery.forced-refresh-failed",
  title: "Refresh after confirmation failed",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the marketplace refresh after the user's confirmation fails, so nothing is installed.",
  defaultText: "Official marketplace refresh failed. Nothing was installed.",
});

export const PLATFORM_PLUGIN_DISCOVERY_NO_LONGER_AVAILABLE_PROMPT = definePrompt({
  id: "plugin-discovery.no-longer-available",
  title: "Plugin no longer available",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin disappeared from the catalog while the user was confirming.",
  defaultText: "Plugin is no longer available.",
});

export const PLATFORM_PLUGIN_DISCOVERY_STATE_CHANGED_PROMPT = definePrompt({
  id: "plugin-discovery.state-changed",
  title: "Plugin state changed during confirmation",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin's install state or scope changed while the user was confirming.",
  defaultText: "Plugin state changed during confirmation. Request a new confirmation.",
});

export const PLATFORM_PLUGIN_DISCOVERY_INSTALL_FAILED_PROMPT = definePrompt({
  id: "plugin-discovery.install-failed",
  title: "Plugin installation failed",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the installation failed without an error message of its own.",
  defaultText: "Plugin installation failed.",
});

export const PLATFORM_PLUGIN_DISCOVERY_READY_PROMPT = definePrompt({
  id: "plugin-discovery.ready",
  title: "Plugin ready",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin was installed or enabled and is active in this session.",
  defaultText: "Plugin is ready in this session.",
});

export const PLATFORM_PLUGIN_DISCOVERY_DISABLED_PROMPT = definePrompt({
  id: "plugin-discovery.disabled",
  title: "Plugin installed but disabled",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin is installed but disabled in this workspace.",
  defaultText:
    "Plugin is installed but disabled in this workspace. Enabling it requires separate confirmation.",
});

export const PLATFORM_PLUGIN_DISCOVERY_NEEDS_CONFIGURATION_PROMPT = definePrompt({
  id: "plugin-discovery.needs-configuration",
  title: "Plugin needs configuration",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin is installed but needs configuration or authorization.",
  defaultText: "Plugin is installed. Complete configuration or authorization in plugin settings.",
});

/**
 * Skills and MCP listings are refreshed together with the installation record, so the older
 * wording ("do not use the new capability in this turn") misled the model into giving up a
 * capability that was already available; only the installation result is reported. Hooks and the
 * like still take effect with the automatic reload after the turn.
 */
export const PLATFORM_PLUGIN_DISCOVERY_INSTALLED_PROMPT = definePrompt({
  id: "plugin-discovery.installed",
  title: "Plugin installed",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin was installed and the session reloads its capabilities after the turn.",
  defaultText: "Plugin is installed.",
});

export const PLATFORM_PLUGIN_DISCOVERY_INSTALLED_UNVERIFIED_PROMPT = definePrompt({
  id: "plugin-discovery.installed-unverified",
  title: "Plugin installed, capability not verified",
  component: "tools",
  usedIn: [PLUGIN_DISCOVERY_PORT],
  description:
    "SuggestPluginInstall: message when the plugin is installed but its capability could not be checked in this session.",
  defaultText: "Plugin is installed. Its capability has not been verified in this session.",
});
