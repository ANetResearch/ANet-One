#!/usr/bin/env bash
# Dedicated build keychain for ANet One macOS signing.
#
# Over ssh the login keychain is locked and codesign fails with errSecInternalComponent.
# This script keeps the Developer ID Application identity (and, optionally, the
# notarytool credentials) in a separate keychain that it unlocks with a password read
# from a file the owner creates on the Mac.
#
# Usage:
#   scripts/mac-signing-keychain.sh setup  [--dry-run] [--keychain <path>]
#   scripts/mac-signing-keychain.sh unlock [--dry-run] [--keychain <path>]
#   scripts/mac-signing-keychain.sh lock   [--dry-run] [--keychain <path>]
#   scripts/mac-signing-keychain.sh status [--check-notary] [--notary-profile <name> | --notary-api-key]
#
# Files (defaults; override with the environment variables in brackets):
#   ~/.config/anet-one/signing/keychain-password             [ANET_ONE_KEYCHAIN_PASSWORD_FILE] mode 600
#   ~/.config/anet-one/signing/developer-id-application.p12  [ANET_ONE_P12_FILE]               mode 600
#     (developer-id.p12 is used when only that name exists)
#   ~/.config/anet-one/signing/p12-password (optional)       [ANET_ONE_P12_PASSWORD_FILE]      mode 600
#   ~/.config/anet-one/signing/*.cer (optional intermediate certificates, e.g. DeveloperIDG2CA.cer)
#   ~/.config/anet-one/signing/notary.env and AuthKey_<KeyID>.p8 (API key notarisation) mode 600
#   ~/Library/Keychains/anet-one-build.keychain-db           [ANET_ONE_BUILD_KEYCHAIN]

set -eo pipefail

# shellcheck source=scripts/mac-signing-lib.sh
. "$(cd "$(dirname "$0")" && pwd)/mac-signing-lib.sh"
MAC_SIGNING_LOG_PREFIX="[mac-signing-keychain]"

usage() {
  sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'
}

COMMAND=""
CHECK_NOTARY=0
mac_parse_common_args "$@"
for arg in ${MAC_REST_ARGS[@]+"${MAC_REST_ARGS[@]}"}; do
  case "$arg" in
    setup | unlock | lock | status) COMMAND="$arg" ;;
    --check-notary) CHECK_NOTARY=1 ;;
    -h | --help | help)
      usage
      exit 0
      ;;
    *) mac_die "unknown argument: $arg (see --help)" ;;
  esac
done
[ -n "$COMMAND" ] || {
  usage
  exit 1
}
if [ "$MAC_SIGNING_MODE" != "keychain" ]; then
  mac_die "this script manages the build keychain only"
fi

keychain_in_search_list() {
  security list-keychains -d user | sed -e 's/^[[:space:]]*"//' -e 's/"[[:space:]]*$//' |
    grep -Fxq "$ANET_ONE_BUILD_KEYCHAIN"
}

add_to_search_list() {
  if [ "$MAC_SIGNING_DRY_RUN" != "1" ] && keychain_in_search_list; then
    mac_log "build keychain is already in the user keychain search list"
    return 0
  fi
  local existing=() line
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    existing=("$HOME/Library/Keychains/login.keychain-db")
  else
    while IFS= read -r line; do
      line="${line#"${line%%[![:space:]]*}"}"
      line="${line#\"}"
      line="${line%\"}"
      [ -n "$line" ] && existing+=("$line")
    done < <(security list-keychains -d user)
  fi
  # codesign resolves the certificate chain through the search list; the intermediate
  # certificate imported into the build keychain is found only when the keychain is listed.
  mac_run security list-keychains -d user -s "$ANET_ONE_BUILD_KEYCHAIN" ${existing[@]+"${existing[@]}"}
}

import_intermediate_certificates() {
  local cer found=0
  for cer in "$ANET_ONE_SIGNING_DIR"/*.cer; do
    [ -f "$cer" ] || continue
    found=1
    if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
      mac_run security import "$cer" -k "$ANET_ONE_BUILD_KEYCHAIN"
    elif ! security import "$cer" -k "$ANET_ONE_BUILD_KEYCHAIN" >/dev/null 2>&1; then
      mac_log "certificate already present or not importable: $(basename "$cer")"
    else
      mac_log "imported certificate: $(basename "$cer")"
    fi
  done
  if [ "$found" = "0" ]; then
    mac_log "no intermediate certificate (*.cer) in $ANET_ONE_SIGNING_DIR; the system copy is used if present"
  fi
}

cmd_setup() {
  mac_require_macos
  mac_require_command security
  mac_load_keychain_password
  if [ "$MAC_SIGNING_DRY_RUN" != "1" ]; then
    if [ ! -f "$ANET_ONE_P12_FILE" ]; then
      mac_die "Developer ID Application certificate not found: $ANET_ONE_P12_FILE (export it from Keychain Access as .p12 to $ANET_ONE_SIGNING_DIR/developer-id-application.p12 or developer-id.p12, or set ANET_ONE_P12_FILE)"
    fi
    mac_check_secret_file ".p12 file" "$ANET_ONE_P12_FILE"
  fi

  if [ "$MAC_SIGNING_DRY_RUN" = "1" ] || [ ! -f "$ANET_ONE_BUILD_KEYCHAIN" ]; then
    mac_run security create-keychain -p "$MAC_SIGNING_KEYCHAIN_PASSWORD" "$ANET_ONE_BUILD_KEYCHAIN"
  else
    mac_log "build keychain exists: $ANET_ONE_BUILD_KEYCHAIN"
  fi
  mac_unlock_build_keychain

  # Intermediate certificates first: without them the identity is not reported as valid.
  import_intermediate_certificates
  local count=0 output
  if [ "$MAC_SIGNING_DRY_RUN" != "1" ]; then
    count="$(mac_count_developer_id_identities "$ANET_ONE_BUILD_KEYCHAIN")"
  fi
  if [ "$count" != "0" ]; then
    mac_log "build keychain already holds $count Developer ID Application identity(ies); .p12 import skipped"
  else
    mac_load_p12_password
    if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
      mac_run security import "$ANET_ONE_P12_FILE" -k "$ANET_ONE_BUILD_KEYCHAIN" -f pkcs12 \
        -P "$MAC_SIGNING_P12_PASSWORD" -T /usr/bin/codesign -T /usr/bin/security
    else
      printf '%s > %s\n' "$MAC_SIGNING_LOG_PREFIX" "$(mac_format_command security import \
        "$ANET_ONE_P12_FILE" -k "$ANET_ONE_BUILD_KEYCHAIN" -f pkcs12 -P "$MAC_SIGNING_P12_PASSWORD" \
        -T /usr/bin/codesign -T /usr/bin/security)"
      if ! output="$(security import "$ANET_ONE_P12_FILE" -k "$ANET_ONE_BUILD_KEYCHAIN" -f pkcs12 \
        -P "$MAC_SIGNING_P12_PASSWORD" -T /usr/bin/codesign -T /usr/bin/security 2>&1)"; then
        case "$output" in
          *"already exists"*) mac_log "the .p12 contents are already in the build keychain" ;;
          *"MAC verification failed"* | *"passphrase"*)
            mac_die "the .p12 password does not match. Put the export password in $ANET_ONE_P12_PASSWORD_FILE (mode 600)."
            ;;
          *) mac_die "security import failed: $output" ;;
        esac
      fi
    fi
  fi

  # Allows codesign and the security tool to use the private key without a GUI prompt.
  mac_run_quiet security set-key-partition-list -S apple-tool:,apple:,codesign: -s \
    -k "$MAC_SIGNING_KEYCHAIN_PASSWORD" "$ANET_ONE_BUILD_KEYCHAIN"
  add_to_search_list

  if [ "$MAC_SIGNING_DRY_RUN" != "1" ]; then
    count="$(mac_count_developer_id_identities "$ANET_ONE_BUILD_KEYCHAIN")"
    if [ "$count" = "0" ]; then
      mac_die "no valid Developer ID Application identity in the build keychain after import. Check that the .p12 contains the private key and that the Developer ID intermediate certificate is installed."
    fi
    mac_log "build keychain ready: $count valid Developer ID Application identity(ies)"
  fi
}

cmd_unlock() {
  mac_require_macos
  mac_require_command security
  mac_unlock_build_keychain
}

cmd_lock() {
  mac_require_macos
  mac_require_command security
  mac_run security lock-keychain "$ANET_ONE_BUILD_KEYCHAIN"
}

status_line() {
  printf '  %-44s %s\n' "$1" "$2"
}

cmd_status() {
  mac_require_macos
  local value mode
  echo "ANet One macOS signing status"
  if xcode-select -p >/dev/null 2>&1; then value="present"; else value="missing (xcode-select --install)"; fi
  status_line "Xcode Command Line Tools" "$value"
  if xcrun notarytool --version >/dev/null 2>&1; then value="present"; else value="missing"; fi
  status_line "notarytool" "$value"
  if xcrun --find stapler >/dev/null 2>&1; then value="present"; else value="missing"; fi
  status_line "stapler" "$value"

  if [ -f "$ANET_ONE_KEYCHAIN_PASSWORD_FILE" ]; then
    mode="$(mac_file_mode "$ANET_ONE_KEYCHAIN_PASSWORD_FILE")"
    if [ "$mode" = "600" ] || [ "$mode" = "400" ]; then value="present (mode $mode)"; else value="present, mode $mode: run chmod 600"; fi
  else
    value="missing"
  fi
  status_line "Keychain password file" "$value"
  if [ -f "$ANET_ONE_P12_FILE" ]; then
    mode="$(mac_file_mode "$ANET_ONE_P12_FILE")"
    value="present (mode $mode)"
  else
    value="missing"
  fi
  status_line "Developer ID Application .p12" "$value"
  if [ -f "$ANET_ONE_BUILD_KEYCHAIN" ]; then
    value="present"
    if keychain_in_search_list; then value="$value, in search list"; else value="$value, not in search list (run setup)"; fi
  else
    value="missing (run setup)"
  fi
  status_line "Build keychain" "$value"
  if [ -f "$ANET_ONE_BUILD_KEYCHAIN" ]; then
    status_line "Developer ID identities (build keychain)" "$(mac_count_developer_id_identities "$ANET_ONE_BUILD_KEYCHAIN")"
  fi
  status_line "Developer ID identities (search list)" "$(mac_count_developer_id_identities)"
  if security find-certificate -a -c "Developer ID Certification Authority" >/dev/null 2>&1 ||
    security find-certificate -a -c "Developer ID Certification Authority" \
      /Library/Keychains/System.keychain >/dev/null 2>&1; then
    value="present"
  else
    value="not found (place DeveloperIDG2CA.cer in $ANET_ONE_SIGNING_DIR and run setup)"
  fi
  status_line "Developer ID intermediate certificate" "$value"

  mac_notary_auth_mode
  if [ "$MAC_NOTARY_AUTH_MODE" = "api-key" ]; then
    status_line "Notary credentials" "App Store Connect API key (notary.env)"
    mode="$(mac_file_mode "$ANET_ONE_NOTARY_ENV_FILE" 2>/dev/null || true)"
    if [ -z "$mode" ]; then
      value="missing"
    elif [ "$mode" = "600" ] || [ "$mode" = "400" ]; then
      value="present (mode $mode)"
    else
      value="present, mode $mode: run chmod 600"
    fi
    status_line "Notary settings file (notary.env)" "$value"
    # Validates notary.env and the .p8 in a subshell, so that a problem is reported, not fatal.
    if value="$( (mac_load_notary_env) 2>&1 >/dev/null)"; then
      value="present"
    else
      value="${value#*error: }"
    fi
    status_line "App Store Connect API key (.p8)" "$value"
  else
    status_line "Notary credentials" "keychain profile $ANET_ONE_NOTARY_PROFILE (no notary.env)"
  fi

  if [ "$CHECK_NOTARY" = "1" ]; then
    if (
      mac_notary_auth_args >/dev/null 2>&1 &&
        xcrun notarytool history "${MAC_NOTARY_AUTH[@]}" >/dev/null 2>&1
    ); then
      value="usable"
    elif [ "$MAC_NOTARY_AUTH_MODE" = "api-key" ]; then
      value="not usable (check notary.env, the .p8 file and the key role in App Store Connect)"
    else
      value="not usable (unlock the build keychain, then run notarytool store-credentials)"
    fi
    status_line "Notary access (notarytool history)" "$value"
  fi
}

case "$COMMAND" in
  setup) cmd_setup ;;
  unlock) cmd_unlock ;;
  lock) cmd_lock ;;
  status) cmd_status ;;
esac
