#!/usr/bin/env bash
# Shared helpers for the ANet One macOS signing scripts (sourced, not executed).
#
# Compatible with the bash 3.2 that ships with macOS: no associative arrays, no
# mapfile, and no expansion of possibly empty arrays under `set -u`.
#
# Secrets: the keychain and .p12 passwords are read from files that the owner creates
# under ~/.config/anet-one/signing/ (mode 600). They are never echoed; every command
# line that is printed has those values replaced by <redacted>. In --dry-run mode the
# password files are not read at all.

# shellcheck disable=SC2034 # Variables are consumed by the scripts that source this file.

MAC_SIGNING_LIB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANET_ONE_REPO_ROOT="$(cd "$MAC_SIGNING_LIB_DIR/.." && pwd)"
ANET_ONE_DESKTOP_ROOT="$ANET_ONE_REPO_ROOT/packages/desktop"

ANET_ONE_SIGNING_DIR="${ANET_ONE_SIGNING_DIR:-$HOME/.config/anet-one/signing}"
ANET_ONE_BUILD_KEYCHAIN="${ANET_ONE_BUILD_KEYCHAIN:-$HOME/Library/Keychains/anet-one-build.keychain-db}"
ANET_ONE_KEYCHAIN_PASSWORD_FILE="${ANET_ONE_KEYCHAIN_PASSWORD_FILE:-$ANET_ONE_SIGNING_DIR/keychain-password}"
# The exported identity: developer-id-application.p12, or developer-id.p12 when only that
# name exists (both names appear in owner instructions).
if [ -z "${ANET_ONE_P12_FILE:-}" ]; then
  ANET_ONE_P12_FILE="$ANET_ONE_SIGNING_DIR/developer-id-application.p12"
  if [ ! -f "$ANET_ONE_P12_FILE" ] && [ -f "$ANET_ONE_SIGNING_DIR/developer-id.p12" ]; then
    ANET_ONE_P12_FILE="$ANET_ONE_SIGNING_DIR/developer-id.p12"
  fi
fi
ANET_ONE_P12_PASSWORD_FILE="${ANET_ONE_P12_PASSWORD_FILE:-$ANET_ONE_SIGNING_DIR/p12-password}"
# Notary credentials, two modes:
#   api-key: notary.env (NOTARY_KEY_ID, NOTARY_ISSUER_ID, optional NOTARY_KEY_FILE) and the
#            App Store Connect API key AuthKey_<NOTARY_KEY_ID>.p8, passed to notarytool with
#            --key/--key-id/--issuer; needs no keychain;
#   profile: a profile stored with `xcrun notarytool store-credentials` (in the build
#            keychain in keychain mode).
# auto (default) selects api-key when notary.env exists, otherwise profile.
ANET_ONE_NOTARY_AUTH="${ANET_ONE_NOTARY_AUTH:-auto}"
ANET_ONE_NOTARY_ENV_FILE="${ANET_ONE_NOTARY_ENV_FILE:-$ANET_ONE_SIGNING_DIR/notary.env}"
ANET_ONE_NOTARY_PROFILE="${ANET_ONE_NOTARY_PROFILE:-anet-one-notary}"
ANET_ONE_APP_ENTITLEMENTS="$ANET_ONE_DESKTOP_ROOT/build/entitlements.mac.plist"
ANET_ONE_RUNTIME_ENTITLEMENTS="$ANET_ONE_DESKTOP_ROOT/build/entitlements.helper.plist"
ANET_ONE_CLI_ENTITLEMENTS="$ANET_ONE_REPO_ROOT/apps/anet-one-cli/packages/cli/entitlements.mac.plist"

MAC_SIGNING_DRY_RUN=0
# keychain: dedicated build keychain (default, works over ssh);
# login: identities already reachable through the user's keychain search list (GUI session);
# adhoc: ad-hoc signature, no Apple credentials, not distributable.
MAC_SIGNING_MODE="keychain"
MAC_SIGNING_IDENTITY="${APPLE_SIGNING_IDENTITY:-${CSC_NAME:-}}"
MAC_SIGNING_KEYCHAIN_PASSWORD=""
MAC_SIGNING_P12_PASSWORD=""
MAC_NOTARY_KEY_ID=""
MAC_NOTARY_ISSUER_ID=""
MAC_NOTARY_KEY_FILE=""
MAC_SIGNING_LOG_PREFIX="${MAC_SIGNING_LOG_PREFIX:-[mac-signing]}"

mac_log() {
  printf '%s %s\n' "$MAC_SIGNING_LOG_PREFIX" "$*"
}

mac_warn() {
  printf '%s warning: %s\n' "$MAC_SIGNING_LOG_PREFIX" "$*" >&2
}

mac_die() {
  printf '%s error: %s\n' "$MAC_SIGNING_LOG_PREFIX" "$*" >&2
  exit 1
}

# Prints a command with secrets replaced and every argument shell-quoted.
mac_format_command() {
  local out="" arg shown prefix value
  for arg in "$@"; do
    prefix=""
    value="$arg"
    # Environment assignments (NAME=value) are checked on their value.
    case "$arg" in
      [A-Za-z_]*=*)
        prefix="${arg%%=*}="
        value="${arg#*=}"
        ;;
    esac
    shown="$value"
    if [ -n "$MAC_SIGNING_KEYCHAIN_PASSWORD" ] && [ "$value" = "$MAC_SIGNING_KEYCHAIN_PASSWORD" ]; then
      shown="<redacted>"
    elif [ -n "$MAC_SIGNING_P12_PASSWORD" ] && [ "$value" = "$MAC_SIGNING_P12_PASSWORD" ]; then
      shown="<redacted>"
    elif [ -n "$MAC_SIGNING_IDENTITY" ] && [ "$MAC_SIGNING_IDENTITY" != "-" ] && [ "$value" = "$MAC_SIGNING_IDENTITY" ]; then
      # The identity is not secret, but logs are shared; print a placeholder instead.
      shown="<signing-identity>"
    elif [ -n "$MAC_NOTARY_KEY_FILE" ] && [ "$value" = "$MAC_NOTARY_KEY_FILE" ]; then
      # API key identifiers are not secret either; logs show placeholders.
      shown="<notary-api-key>"
    elif [ -n "$MAC_NOTARY_KEY_ID" ] && [ "$value" = "$MAC_NOTARY_KEY_ID" ]; then
      shown="<key-id>"
    elif [ -n "$MAC_NOTARY_ISSUER_ID" ] && [ "$value" = "$MAC_NOTARY_ISSUER_ID" ]; then
      shown="<issuer-id>"
    fi
    case "$shown" in
      "<redacted>" | "<signing-identity>" | "<keychain-password>" | "<p12-password>" | "<notary-api-key>" | "<key-id>" | "<issuer-id>") ;;
      "") shown="''" ;;
      *[!A-Za-z0-9_./:=@%+,-]*) shown="$(printf '%q' "$shown")" ;;
    esac
    out="$out $prefix$shown"
  done
  printf '%s' "${out# }"
}

# Runs a command, or only prints it in --dry-run mode.
mac_run() {
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    printf '%s [dry-run] %s\n' "$MAC_SIGNING_LOG_PREFIX" "$(mac_format_command "$@")"
    return 0
  fi
  printf '%s > %s\n' "$MAC_SIGNING_LOG_PREFIX" "$(mac_format_command "$@")"
  "$@"
}

# Same as mac_run but discards standard output (used for commands that print key details).
mac_run_quiet() {
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    printf '%s [dry-run] %s >/dev/null\n' "$MAC_SIGNING_LOG_PREFIX" "$(mac_format_command "$@")"
    return 0
  fi
  printf '%s > %s >/dev/null\n' "$MAC_SIGNING_LOG_PREFIX" "$(mac_format_command "$@")"
  "$@" >/dev/null
}

mac_require_macos() {
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    return 0
  fi
  if [ "$(uname -s)" != "Darwin" ]; then
    mac_die "this step runs on macOS only (use --dry-run elsewhere to print the commands)"
  fi
}

mac_require_command() {
  local name="$1" hint="${2:-}"
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    return 0
  fi
  if ! command -v "$name" >/dev/null 2>&1; then
    if [ -n "$hint" ]; then
      mac_die "missing command: $name. $hint"
    fi
    mac_die "missing command: $name"
  fi
}

mac_require_xcode_tools() {
  mac_require_command xcrun "Install the Xcode Command Line Tools: xcode-select --install"
  mac_require_command codesign "Install the Xcode Command Line Tools: xcode-select --install"
  if [ "$MAC_SIGNING_DRY_RUN" != "1" ] && ! xcode-select -p >/dev/null 2>&1; then
    mac_die "no developer directory is selected. Install the Xcode Command Line Tools: xcode-select --install"
  fi
}

# Prints the octal permission bits of a file (macOS and GNU stat).
mac_file_mode() {
  if [ "$(uname -s)" = "Darwin" ]; then stat -f '%Lp' "$1"; else stat -c '%a' "$1"; fi
}

mac_file_owner() {
  if [ "$(uname -s)" = "Darwin" ]; then stat -f '%u' "$1"; else stat -c '%u' "$1"; fi
}

# Verifies that a secret file exists, belongs to the current user and is not readable by others.
mac_check_secret_file() {
  local label="$1" path="$2" mode owner
  if [ ! -f "$path" ]; then
    mac_die "$label not found: $path. See packages/desktop/docs/macos-signing.md, section \"Files on the build Mac\"."
  fi
  owner="$(mac_file_owner "$path")"
  if [ "$owner" != "$(id -u)" ]; then
    mac_die "$label must belong to the current user: $path"
  fi
  mode="$(mac_file_mode "$path")"
  case "$mode" in
    600 | 400) ;;
    *) mac_die "$label must have mode 600 (found $mode): chmod 600 '$path'" ;;
  esac
  if [ ! -s "$path" ]; then
    mac_die "$label is empty: $path"
  fi
}

# Reads the first line of a secret file into the named variable without printing it.
mac_read_secret() {
  local __target="$1" __path="$2" __value=""
  IFS= read -r __value <"$__path" || true
  if [ -z "$__value" ]; then
    mac_die "the first line of $__path is empty"
  fi
  eval "$__target=\$__value"
}

mac_load_keychain_password() {
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    MAC_SIGNING_KEYCHAIN_PASSWORD="<keychain-password>"
    return 0
  fi
  mac_check_secret_file "Keychain password file" "$ANET_ONE_KEYCHAIN_PASSWORD_FILE"
  mac_read_secret MAC_SIGNING_KEYCHAIN_PASSWORD "$ANET_ONE_KEYCHAIN_PASSWORD_FILE"
}

mac_load_p12_password() {
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    MAC_SIGNING_P12_PASSWORD="<p12-password>"
    return 0
  fi
  if [ -f "$ANET_ONE_P12_PASSWORD_FILE" ]; then
    mac_check_secret_file ".p12 password file" "$ANET_ONE_P12_PASSWORD_FILE"
    mac_read_secret MAC_SIGNING_P12_PASSWORD "$ANET_ONE_P12_PASSWORD_FILE"
  else
    # The guide recommends exporting the .p12 with the keychain password.
    mac_load_keychain_password
    MAC_SIGNING_P12_PASSWORD="$MAC_SIGNING_KEYCHAIN_PASSWORD"
  fi
}

# Unlocks the dedicated build keychain so that codesign, electron-builder and notarytool
# can use it from an ssh session (the login keychain stays locked there and codesign
# fails with errSecInternalComponent).
mac_unlock_build_keychain() {
  if [ "$MAC_SIGNING_DRY_RUN" != "1" ] && [ ! -f "$ANET_ONE_BUILD_KEYCHAIN" ]; then
    mac_die "build keychain not found: $ANET_ONE_BUILD_KEYCHAIN. Run: scripts/mac-signing-keychain.sh setup"
  fi
  mac_load_keychain_password
  mac_run security unlock-keychain -p "$MAC_SIGNING_KEYCHAIN_PASSWORD" "$ANET_ONE_BUILD_KEYCHAIN"
  # Re-locks after two hours of inactivity and on sleep.
  mac_run security set-keychain-settings -l -u -t 7200 "$ANET_ONE_BUILD_KEYCHAIN"
}

# Counts valid Developer ID Application identities; prints only the number.
mac_count_developer_id_identities() {
  local keychain="${1:-}"
  if [ -n "$keychain" ]; then
    security find-identity -v -p codesigning "$keychain" 2>/dev/null | grep -c '"Developer ID Application: ' || true
  else
    security find-identity -v -p codesigning 2>/dev/null | grep -c '"Developer ID Application: ' || true
  fi
}

# Resolves MAC_SIGNING_IDENTITY. With no explicit identity, the single Developer ID
# Application identity in the build keychain is used by its SHA-1 hash (never printed).
mac_resolve_identity() {
  if [ "$MAC_SIGNING_MODE" = "adhoc" ]; then
    MAC_SIGNING_IDENTITY="-"
    return 0
  fi
  if [ -n "$MAC_SIGNING_IDENTITY" ]; then
    return 0
  fi
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    MAC_SIGNING_IDENTITY="<signing-identity>"
    return 0
  fi
  local keychain="" count
  if [ "$MAC_SIGNING_MODE" = "keychain" ]; then
    keychain="$ANET_ONE_BUILD_KEYCHAIN"
  fi
  count="$(mac_count_developer_id_identities "$keychain")"
  if [ "$count" = "0" ]; then
    mac_die "no valid \"Developer ID Application\" identity found${keychain:+ in $keychain}. Import the .p12 with: scripts/mac-signing-keychain.sh setup"
  fi
  if [ "$count" != "1" ]; then
    mac_die "$count Developer ID Application identities found; set APPLE_SIGNING_IDENTITY to the one to use"
  fi
  if [ -n "$keychain" ]; then
    MAC_SIGNING_IDENTITY="$(security find-identity -v -p codesigning "$keychain" | awk '/"Developer ID Application: /{print $2; exit}')"
  else
    MAC_SIGNING_IDENTITY="$(security find-identity -v -p codesigning | awk '/"Developer ID Application: /{print $2; exit}')"
  fi
  if [ -z "$MAC_SIGNING_IDENTITY" ]; then
    mac_die "could not read the Developer ID Application identity"
  fi
  mac_log "using the Developer ID Application identity${keychain:+ from the build keychain}"
}

# Prepares signing for the selected mode: unlocks the build keychain and resolves the identity.
mac_prepare_signing() {
  case "$MAC_SIGNING_MODE" in
    adhoc)
      mac_log "ad-hoc signing: the result runs on this Mac only and cannot be notarised"
      ;;
    keychain)
      mac_require_command security
      mac_unlock_build_keychain
      ;;
    login)
      mac_require_command security
      mac_warn "login keychain mode: over ssh codesign fails with errSecInternalComponent; use the build keychain instead"
      ;;
    *) mac_die "unknown signing mode: $MAC_SIGNING_MODE" ;;
  esac
  mac_resolve_identity
}

# Base codesign arguments for the selected mode, written into MAC_CODESIGN_BASE (array).
mac_codesign_base_args() {
  MAC_CODESIGN_BASE=(codesign --force --options runtime --sign "$MAC_SIGNING_IDENTITY")
  if [ "$MAC_SIGNING_MODE" = "adhoc" ]; then
    MAC_CODESIGN_BASE+=(--timestamp=none)
  else
    MAC_CODESIGN_BASE+=(--timestamp)
  fi
  if [ "$MAC_SIGNING_MODE" = "keychain" ]; then
    MAC_CODESIGN_BASE+=(--keychain "$ANET_ONE_BUILD_KEYCHAIN")
  fi
}

# Parses the options shared by every script. Unknown arguments are left in MAC_REST_ARGS.
mac_parse_common_args() {
  MAC_REST_ARGS=()
  while [ "$#" -gt 0 ]; do
    case "$1" in
      --dry-run) MAC_SIGNING_DRY_RUN=1 ;;
      --ad-hoc | --adhoc) MAC_SIGNING_MODE="adhoc" ;;
      --login-keychain) MAC_SIGNING_MODE="login" ;;
      --build-keychain) MAC_SIGNING_MODE="keychain" ;;
      --keychain)
        [ "$#" -ge 2 ] || mac_die "--keychain needs a path"
        ANET_ONE_BUILD_KEYCHAIN="$2"
        MAC_SIGNING_MODE="keychain"
        shift
        ;;
      --identity)
        [ "$#" -ge 2 ] || mac_die "--identity needs a value"
        MAC_SIGNING_IDENTITY="$2"
        shift
        ;;
      --notary-profile)
        [ "$#" -ge 2 ] || mac_die "--notary-profile needs a name"
        ANET_ONE_NOTARY_PROFILE="$2"
        ANET_ONE_NOTARY_AUTH="profile"
        shift
        ;;
      --notary-api-key) ANET_ONE_NOTARY_AUTH="api-key" ;;
      *) MAC_REST_ARGS+=("$1") ;;
    esac
    shift
  done
}

# Resolves the notary credential mode into MAC_NOTARY_AUTH_MODE (api-key or profile).
mac_notary_auth_mode() {
  case "$ANET_ONE_NOTARY_AUTH" in
    api-key | profile) MAC_NOTARY_AUTH_MODE="$ANET_ONE_NOTARY_AUTH" ;;
    auto)
      if [ -f "$ANET_ONE_NOTARY_ENV_FILE" ]; then
        MAC_NOTARY_AUTH_MODE="api-key"
      else
        MAC_NOTARY_AUTH_MODE="profile"
      fi
      ;;
    *) mac_die "ANET_ONE_NOTARY_AUTH must be auto, api-key or profile (found $ANET_ONE_NOTARY_AUTH)" ;;
  esac
}

# Reads NOTARY_KEY_ID, NOTARY_ISSUER_ID and NOTARY_KEY_FILE from notary.env without
# sourcing it (only NAME=value lines are recognised; quotes are removed).
mac_load_notary_env() {
  local line name value
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    MAC_NOTARY_KEY_ID="<key-id>"
    MAC_NOTARY_ISSUER_ID="<issuer-id>"
    MAC_NOTARY_KEY_FILE="$ANET_ONE_SIGNING_DIR/AuthKey_<key-id>.p8"
    return 0
  fi
  mac_check_secret_file "Notary settings file (notary.env)" "$ANET_ONE_NOTARY_ENV_FILE"
  MAC_NOTARY_KEY_ID=""
  MAC_NOTARY_ISSUER_ID=""
  MAC_NOTARY_KEY_FILE=""
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    line="${line#"${line%%[![:space:]]*}"}"
    line="${line#export }"
    case "$line" in
      "" | "#"*) continue ;;
      *=*) ;;
      *) continue ;;
    esac
    name="${line%%=*}"
    value="${line#*=}"
    value="${value%"${value##*[![:space:]]}"}"
    case "$value" in
      \"*\") value="${value#\"}"; value="${value%\"}" ;;
      \'*\') value="${value#\'}"; value="${value%\'}" ;;
    esac
    case "$name" in
      NOTARY_KEY_ID) MAC_NOTARY_KEY_ID="$value" ;;
      NOTARY_ISSUER_ID) MAC_NOTARY_ISSUER_ID="$value" ;;
      NOTARY_KEY_FILE) MAC_NOTARY_KEY_FILE="$value" ;;
    esac
  done <"$ANET_ONE_NOTARY_ENV_FILE"
  [ -n "$MAC_NOTARY_KEY_ID" ] || mac_die "NOTARY_KEY_ID is missing in $ANET_ONE_NOTARY_ENV_FILE"
  [ -n "$MAC_NOTARY_ISSUER_ID" ] || mac_die "NOTARY_ISSUER_ID is missing in $ANET_ONE_NOTARY_ENV_FILE"
  case "$MAC_NOTARY_KEY_ID" in
    *[!A-Z0-9]*) mac_die "NOTARY_KEY_ID in $ANET_ONE_NOTARY_ENV_FILE is not a Key ID (10 letters and digits)" ;;
  esac
  case "$MAC_NOTARY_ISSUER_ID" in
    *[!0-9a-fA-F-]*) mac_die "NOTARY_ISSUER_ID in $ANET_ONE_NOTARY_ENV_FILE is not an Issuer ID (UUID)" ;;
  esac
  if [ -z "$MAC_NOTARY_KEY_FILE" ]; then
    MAC_NOTARY_KEY_FILE="$ANET_ONE_SIGNING_DIR/AuthKey_$MAC_NOTARY_KEY_ID.p8"
  fi
  case "$MAC_NOTARY_KEY_FILE" in
    \~/*) MAC_NOTARY_KEY_FILE="$HOME/${MAC_NOTARY_KEY_FILE#\~/}" ;;
    /*) ;;
    *) MAC_NOTARY_KEY_FILE="$ANET_ONE_SIGNING_DIR/$MAC_NOTARY_KEY_FILE" ;;
  esac
  mac_check_secret_file "App Store Connect API key (.p8)" "$MAC_NOTARY_KEY_FILE"
}

# notarytool arguments that select the credentials, written into MAC_NOTARY_AUTH (array).
mac_notary_auth_args() {
  mac_notary_auth_mode
  if [ "$MAC_NOTARY_AUTH_MODE" = "api-key" ]; then
    mac_load_notary_env
    MAC_NOTARY_AUTH=(--key "$MAC_NOTARY_KEY_FILE" --key-id "$MAC_NOTARY_KEY_ID" --issuer "$MAC_NOTARY_ISSUER_ID")
    mac_log "notary credentials: App Store Connect API key from $ANET_ONE_NOTARY_ENV_FILE"
    return 0
  fi
  MAC_NOTARY_AUTH=(--keychain-profile "$ANET_ONE_NOTARY_PROFILE")
  if [ "$MAC_SIGNING_MODE" = "keychain" ]; then
    MAC_NOTARY_AUTH+=(--keychain "$ANET_ONE_BUILD_KEYCHAIN")
  fi
  mac_log "notary credentials: keychain profile $ANET_ONE_NOTARY_PROFILE"
}
