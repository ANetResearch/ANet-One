/**
 * Built-in theme identifiers and the read-side mapping for identifiers stored by
 * earlier releases.
 *
 * ANet One 4.2.0 and 4.3.0 stored the two built-in themes under identifiers that
 * carried the upstream vendor's name. Every reader of a theme identifier that comes
 * from storage (the `anet-one-theme` local storage entry), from another window (the
 * `state:theme` broadcast) or from another device or installation (the web remote
 * control theme seed) passes the value through {@link migrateLegacyThemeId} before
 * validating it. Writers only write the current identifiers, so a stored legacy value
 * is replaced at the next ordinary write. Legacy identifiers stay readable
 * indefinitely.
 *
 * This module is the only place that names the legacy identifiers.
 */

export const ANET_LIGHT_THEME_ID = "anet-light";
export const ANET_DARK_THEME_ID = "anet-dark";

export type BuiltInThemeId = typeof ANET_LIGHT_THEME_ID | typeof ANET_DARK_THEME_ID;

const LEGACY_THEME_IDS: ReadonlyMap<string, BuiltInThemeId> = new Map<string, BuiltInThemeId>([
  ["zai-light", ANET_LIGHT_THEME_ID],
  ["zai-dark", ANET_DARK_THEME_ID],
]);

/**
 * Maps a theme identifier written by an earlier release to the current identifier.
 * Any other value, including unknown identifiers, `null` and `undefined`, is returned
 * unchanged so that each reader keeps its own fallback.
 */
export function migrateLegacyThemeId(value: string): string;
export function migrateLegacyThemeId(value: string | null): string | null;
export function migrateLegacyThemeId(value: string | null | undefined): string | null | undefined;
export function migrateLegacyThemeId(value: string | null | undefined): string | null | undefined {
  if (typeof value !== "string") {
    return value;
  }
  return LEGACY_THEME_IDS.get(value) ?? value;
}
