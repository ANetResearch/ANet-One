#!/usr/bin/env bash
# Signs and notarises the ANet One CLI single executable for macOS.
#
# apps/anet-one-cli/packages/cli/scripts/build-sea.mjs injects the application into a
# Node.js binary and applies an ad-hoc signature. This script replaces it with the
# Developer ID signature (hardened runtime, entitlements for the V8 JIT and for native
# add-ons extracted at run time), submits a zip of the executable to the notary service
# and checks the result. A bare executable cannot carry a stapled ticket; Gatekeeper
# looks the ticket up online on first launch.
#
# Run the SEA build on the Mac first, so that the embedded ripgrep, bfs and ugrep are the
# copies pre-signed by scripts/mac-presign.sh:
#   pnpm build:sea:prepare && pnpm --filter @anet-one/cli exec node scripts/build-sea.mjs --target darwin-arm64
#
# Usage:
#   scripts/mac-sign-cli.sh [--binary <path>] [--arch arm64|x64] [--notarize]
#                           [--keychain <path> | --login-keychain | --ad-hoc]
#                           [--identity <name-or-sha1>] [--notary-profile <name> | --notary-api-key]
#                           [--dry-run]

set -eo pipefail

# shellcheck source=scripts/mac-signing-lib.sh
. "$(cd "$(dirname "$0")" && pwd)/mac-signing-lib.sh"
MAC_SIGNING_LOG_PREFIX="[mac-sign-cli]"

ARCH=""
BINARY=""
NOTARIZE=0
mac_parse_common_args "$@"
set -- ${MAC_REST_ARGS[@]+"${MAC_REST_ARGS[@]}"}
while [ "$#" -gt 0 ]; do
  case "$1" in
    --arch)
      [ "$#" -ge 2 ] || mac_die "--arch needs a value"
      ARCH="$2"
      shift
      ;;
    --binary)
      [ "$#" -ge 2 ] || mac_die "--binary needs a path"
      BINARY="$2"
      shift
      ;;
    --notarize | --notarise) NOTARIZE=1 ;;
    -h | --help)
      sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) mac_die "unknown argument: $1 (see --help)" ;;
  esac
  shift
done
if [ -z "$ARCH" ]; then
  case "$(uname -m)" in
    arm64 | aarch64) ARCH="arm64" ;;
    *) ARCH="x64" ;;
  esac
fi
if [ -z "$BINARY" ]; then
  BINARY="$ANET_ONE_REPO_ROOT/apps/anet-one-cli/packages/cli/dist/anet-one-darwin-$ARCH"
fi
if [ "$NOTARIZE" = "1" ] && [ "$MAC_SIGNING_MODE" = "adhoc" ]; then
  mac_die "an ad-hoc signature cannot be notarised"
fi

mac_require_macos
mac_require_xcode_tools
if [ "$MAC_SIGNING_DRY_RUN" != "1" ] && [ ! -f "$BINARY" ]; then
  mac_die "CLI executable not found: $BINARY (build it with build-sea.mjs, see --help)"
fi

mac_prepare_signing
mac_codesign_base_args
mac_run "${MAC_CODESIGN_BASE[@]}" --entitlements "$ANET_ONE_CLI_ENTITLEMENTS" "$BINARY"
mac_run codesign --verify --strict --verbose=2 "$BINARY"
smoke_dir="$(mktemp -d "${TMPDIR:-/tmp}/anet-one-cli-smoke.XXXXXX")"
# The smoke run uses a throw-away storage directory, as build-sea.mjs does.
ANET_ONE_STORAGE_DIR="$smoke_dir" mac_run "$BINARY" --version
rm -rf "$smoke_dir"

if [ "$NOTARIZE" != "1" ]; then
  mac_log "signed: $BINARY"
  exit 0
fi

mac_notary_auth_args
work_dir="$(mktemp -d "${TMPDIR:-/tmp}/anet-one-cli-notary.XXXXXX")"
trap 'rm -rf "$work_dir"' EXIT
zip_path="$work_dir/$(basename "$BINARY").zip"
mac_run ditto -c -k --keepParent "$BINARY" "$zip_path"

if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
  mac_run xcrun notarytool submit "$zip_path" "${MAC_NOTARY_AUTH[@]}" --wait --timeout 1h --output-format json
else
  result_file="$work_dir/result.json"
  mac_log "> $(mac_format_command xcrun notarytool submit "$zip_path" "${MAC_NOTARY_AUTH[@]}" --wait --timeout 1h --output-format json)"
  if ! xcrun notarytool submit "$zip_path" "${MAC_NOTARY_AUTH[@]}" --wait --timeout 1h \
    --output-format json >"$result_file"; then
    cat "$result_file" >&2 || true
    mac_die "notarytool submit failed (see packages/desktop/docs/macos-signing.md)"
  fi
  submission_id="$(plutil -extract id raw -o - "$result_file" 2>/dev/null || true)"
  status="$(plutil -extract status raw -o - "$result_file" 2>/dev/null || true)"
  mac_log "submission $submission_id: $status"
  if [ "$status" != "Accepted" ]; then
    if [ -n "$submission_id" ]; then
      xcrun notarytool log "$submission_id" "${MAC_NOTARY_AUTH[@]}" >&2 || true
    fi
    mac_die "notarisation was not accepted (status: ${status:-unknown})"
  fi
fi

# Confirms that the ticket for this exact code is known to Apple (online check).
if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
  mac_run codesign --verify --strict --verbose=2 -R=notarized --check-notarization "$BINARY"
elif ! codesign --verify --strict --verbose=2 -R=notarized --check-notarization "$BINARY"; then
  mac_warn "the online notarisation check did not confirm the ticket yet; retry in a few minutes"
fi
mac_log "signed and notarised: $BINARY (distribute it as is or in a zip; no staple is possible for a bare executable)"
