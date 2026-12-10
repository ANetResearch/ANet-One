#!/usr/bin/env bash
# Notarises, staples and verifies a signed ANet One macOS build.
#
#   1. checks that the .app carries a Developer ID signature with hardened runtime,
#   2. signs the .dmg (electron-builder leaves it unsigned),
#   3. submits the .dmg with `xcrun notarytool submit --wait` and the notary credentials,
#   4. staples the ticket to the .dmg and the .app (`xcrun stapler staple`),
#   5. verifies with `spctl -a -vvv`, `codesign --verify --deep --strict` and `stapler validate`,
#   6. refreshes the .dmg size and sha512 in the update manifests (latest-mac.yml), since
#      signing and stapling change the file.
#
# Notary credentials (see packages/desktop/docs/macos-signing.md): with
# ~/.config/anet-one/signing/notary.env present, the App Store Connect API key named there
# is passed with --key/--key-id/--issuer; otherwise the profile stored once with
# `xcrun notarytool store-credentials` is used with --keychain-profile. The key file
# path and identifiers are shown as placeholders in the output.
#
# Usage:
#   scripts/mac-notarize.sh [--arch arm64|x64] [--app <path.app>] [--dmg <path.dmg>]
#                           [--keychain <path> | --login-keychain]
#                           [--notary-profile <name> | --notary-api-key] [--skip-submit] [--dry-run]

set -eo pipefail

# shellcheck source=scripts/mac-signing-lib.sh
. "$(cd "$(dirname "$0")" && pwd)/mac-signing-lib.sh"
MAC_SIGNING_LOG_PREFIX="[mac-notarize]"

ARCH="${ANET_ONE_TARGET_ARCH:-}"
APP_PATH=""
DMG_PATH=""
SKIP_SUBMIT=0
mac_parse_common_args "$@"
set -- ${MAC_REST_ARGS[@]+"${MAC_REST_ARGS[@]}"}
while [ "$#" -gt 0 ]; do
  case "$1" in
    --arch)
      [ "$#" -ge 2 ] || mac_die "--arch needs a value"
      ARCH="$2"
      shift
      ;;
    --app)
      [ "$#" -ge 2 ] || mac_die "--app needs a path"
      APP_PATH="$2"
      shift
      ;;
    --dmg)
      [ "$#" -ge 2 ] || mac_die "--dmg needs a path"
      DMG_PATH="$2"
      shift
      ;;
    --skip-submit) SKIP_SUBMIT=1 ;;
    -h | --help)
      sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) mac_die "unknown argument: $1 (see --help)" ;;
  esac
  shift
done
if [ "$MAC_SIGNING_MODE" = "adhoc" ]; then
  mac_die "ad-hoc signed builds cannot be notarised"
fi
if [ -z "$ARCH" ]; then
  case "$(uname -m)" in
    arm64 | aarch64) ARCH="arm64" ;;
    *) ARCH="x64" ;;
  esac
fi

mac_require_macos
mac_require_xcode_tools
if [ "$MAC_SIGNING_DRY_RUN" != "1" ] && ! xcrun notarytool --version >/dev/null 2>&1; then
  mac_die "xcrun notarytool is not available; install Xcode 13 or later, or current Command Line Tools"
fi

DIST_DIR="$ANET_ONE_DESKTOP_ROOT/${ANET_ONE_DESKTOP_DIST_DIR:-dist}"
if [ -z "$APP_PATH" ]; then
  if [ "$ARCH" = "arm64" ]; then app_dir="$DIST_DIR/mac-arm64"; else app_dir="$DIST_DIR/mac"; fi
  APP_PATH="$(find "$app_dir" -maxdepth 1 -name '*.app' -type d 2>/dev/null | head -n 1 || true)"
  if [ -z "$APP_PATH" ]; then
    [ "$MAC_SIGNING_DRY_RUN" = "1" ] || mac_die "no .app found in $app_dir; pass --app"
    APP_PATH="$app_dir/<Product>.app"
  fi
fi
if [ -z "$DMG_PATH" ]; then
  # shellcheck disable=SC2012 # File names come from electron-builder's artifactName pattern.
  DMG_PATH="$(ls -t "$DIST_DIR"/*-mac-"$ARCH"*.dmg 2>/dev/null | head -n 1 || true)"
  if [ -z "$DMG_PATH" ]; then
    [ "$MAC_SIGNING_DRY_RUN" = "1" ] || mac_die "no .dmg for $ARCH found in $DIST_DIR; pass --dmg"
    DMG_PATH="$DIST_DIR/<artifact>-mac-$ARCH.dmg"
  fi
fi
mac_log "application: $APP_PATH"
mac_log "disk image:  $DMG_PATH"

# 1. The application must already carry a distributable signature.
if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
  mac_run codesign --verify --deep --strict "$APP_PATH"
else
  codesign --verify --deep --strict "$APP_PATH" ||
    mac_die "the application signature does not verify; rebuild with scripts/mac-build.sh"
  details="$(codesign -dvv "$APP_PATH" 2>&1 || true)"
  case "$details" in
    *"Authority=Developer ID Application"*) ;;
    *) mac_die "the application is not signed with a Developer ID Application certificate (ad-hoc or development build)" ;;
  esac
  case "$details" in
    *"(runtime)"*) ;;
    *) mac_die "the application is signed without hardened runtime; notarisation would reject it" ;;
  esac
  case "$details" in
    *"Timestamp="*) ;;
    *) mac_die "the application signature has no secure timestamp; notarisation would reject it" ;;
  esac
fi

mac_prepare_signing
mac_notary_auth_args

# 2. Sign the disk image.
if [ "$MAC_SIGNING_DRY_RUN" != "1" ] && codesign -dv "$DMG_PATH" >/dev/null 2>&1; then
  mac_log "disk image is already signed"
else
  dmg_sign=(codesign --force --sign "$MAC_SIGNING_IDENTITY" --timestamp)
  if [ "$MAC_SIGNING_MODE" = "keychain" ]; then
    dmg_sign+=(--keychain "$ANET_ONE_BUILD_KEYCHAIN")
  fi
  mac_run "${dmg_sign[@]}" "$DMG_PATH"
fi

# 3. Submit and wait.
if [ "$SKIP_SUBMIT" = "1" ]; then
  mac_log "submission skipped (--skip-submit); stapling an earlier accepted submission"
elif [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
  mac_run xcrun notarytool submit "$DMG_PATH" "${MAC_NOTARY_AUTH[@]}" --wait --timeout 2h --output-format json
else
  result_file="$(mktemp "${TMPDIR:-/tmp}/anet-one-notary.XXXXXX")"
  trap 'rm -f "$result_file"' EXIT
  mac_log "> $(mac_format_command xcrun notarytool submit "$DMG_PATH" "${MAC_NOTARY_AUTH[@]}" --wait --timeout 2h --output-format json)"
  mac_log "uploading and waiting for the notary service (usually 5 to 30 minutes)"
  if ! xcrun notarytool submit "$DMG_PATH" "${MAC_NOTARY_AUTH[@]}" --wait --timeout 2h \
    --output-format json >"$result_file"; then
    cat "$result_file" >&2 || true
    mac_die "notarytool submit failed. With notary.env, check the Key ID, Issuer ID and .p8 file; otherwise store the profile with xcrun notarytool store-credentials (see the guide) and, if the keychain is locked, run scripts/mac-signing-keychain.sh unlock"
  fi
  submission_id="$(plutil -extract id raw -o - "$result_file" 2>/dev/null || true)"
  status="$(plutil -extract status raw -o - "$result_file" 2>/dev/null || true)"
  mac_log "submission $submission_id: $status"
  if [ "$status" != "Accepted" ]; then
    if [ -n "$submission_id" ]; then
      xcrun notarytool log "$submission_id" "${MAC_NOTARY_AUTH[@]}" >&2 || true
    fi
    mac_die "notarisation was not accepted (status: ${status:-unknown}); the log above lists the rejected files"
  fi
fi

# 4. Staple the ticket to the disk image and to the application.
mac_run bash "$MAC_SIGNING_LIB_DIR/run-macos-stapler.sh" staple "$DMG_PATH"
mac_run bash "$MAC_SIGNING_LIB_DIR/run-macos-stapler.sh" staple "$APP_PATH"

# 5. Verify.
mac_run bash "$MAC_SIGNING_LIB_DIR/run-macos-stapler.sh" validate "$DMG_PATH"
mac_run bash "$MAC_SIGNING_LIB_DIR/run-macos-stapler.sh" validate "$APP_PATH"
mac_run codesign --verify --deep --strict --verbose=2 "$APP_PATH"
mac_run spctl -a -vvv -t exec "$APP_PATH"
mac_run spctl -a -vvv -t open --context context:primary-signature "$DMG_PATH"

# 6. Signing and stapling changed the disk image; keep the update manifests consistent.
mac_run node "$MAC_SIGNING_LIB_DIR/mac-update-manifest-refresh.mjs" --dist "$DIST_DIR"

mac_log "notarised and stapled: $DMG_PATH"
mac_log "the .zip next to it (update feed) carries the signed application; Gatekeeper checks its ticket online"
