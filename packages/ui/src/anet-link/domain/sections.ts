/**
 * The ANet page's sections and where an old section id leads (ia-spec 2.8.1, 2.8.5). Pure.
 *
 * The page has no tabs: four sections in one column. Content that used to be a tab of the page
 * now lives in Settings > ANet (pages of ia-spec 2.9.2) or in Needs you; requestANetPageOpen keeps
 * its signature and maps every old id to its new place.
 */

/** The first section (This computer). The id is kept from the old Overview tab. */
export const ANET_OVERVIEW_SECTION = "overview";

/** The sections of the page, top to bottom. */
export const ANET_PAGE_SECTIONS = ["overview", "computers", "devices", "collaborators"] as const;
export type ANetPageSectionId = (typeof ANET_PAGE_SECTIONS)[number];

/** Settings > ANet pages that took over sections of the page (page ids of ia-spec 2.9.2). */
export type ANetSettingsPageId =
  | "anetDelivery"
  | "anetServices"
  | "anetComponents"
  | "anetDiagnostics";

/** Where a request to open the ANet page at an old section id leads. */
export type ANetPageDestination =
  | { readonly kind: "page"; readonly section: ANetPageSectionId | null }
  | { readonly kind: "pair" }
  | { readonly kind: "needs-you" }
  | { readonly kind: "settings"; readonly page: ANetSettingsPageId };

/** The id that opens the page with Pair a device open (`anet-one://anet/pair`, ia-spec 2.12.2). */
export const ANET_PAIR_SECTION = "pair";

/** The deep-link name of the old Tasks destination (now Needs you, or a task's detail). */
export const ANET_TASKS_SECTION = "tasks";

/** A Map, so that ids such as `constructor` never find an inherited property. */
const SETTINGS_PAGES: ReadonlyMap<string, ANetSettingsPageId> = new Map([
  ["routing", "anetDelivery"],
  ["services", "anetServices"],
  ["models", "anetServices"],
  ["components", "anetComponents"],
  ["data", "anetDiagnostics"],
  ["diagnostics", "anetDiagnostics"],
]);

/** Section id: a lower-case letter, then lower-case letters, digits and hyphens; at most 32. */
const SECTION_ID = /^[a-z][a-z0-9-]{0,31}$/;

/** Whether a section id from a deep link or another module is well formed. */
export function isANetPageSectionId(value: unknown): value is string {
  return typeof value === "string" && SECTION_ID.test(value);
}

function isPageSection(value: string): value is ANetPageSectionId {
  return (ANET_PAGE_SECTIONS as readonly string[]).includes(value);
}

/**
 * The mapping of ia-spec 2.8.5: the four sections open the page scrolled to them; `pair` opens the
 * page with Pair a device open (2.12.2); `tasks` opens Needs you; routing, services, models,
 * components, data and diagnostics open their Settings > ANet page; any other id (or none) opens
 * the page where it was.
 */
export function anetPageDestinationOf(section: string | undefined): ANetPageDestination {
  if (section === undefined || !isANetPageSectionId(section))
    return { kind: "page", section: null };
  if (section === ANET_TASKS_SECTION) return { kind: "needs-you" };
  if (section === ANET_PAIR_SECTION) return { kind: "pair" };
  const settings = SETTINGS_PAGES.get(section);
  if (settings) return { kind: "settings", page: settings };
  return { kind: "page", section: isPageSection(section) ? section : null };
}

/** The DOM id of a section, for scrolling to it. */
export function anetPageSectionElementId(section: ANetPageSectionId): string {
  return `anet-page-${section}`;
}
