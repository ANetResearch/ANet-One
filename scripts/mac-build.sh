#!/usr/bin/env bash
# Builds the ANet One desktop application for macOS.
#
# Signed build (Developer ID, hardened runtime, entitlements):
#   1. prepares runtime assets and builds the desktop bundles,
#   2. pre-signs the runtime executables electron-builder skips (scripts/mac-presign.sh),
#   3. runs electron-builder with ANET_ONE_ENABLE_MAC_SIGN=1, which signs the .app,
#   4. with --notarize, notarises, staples and verifies (scripts/mac-notarize.sh).
#
# ANet components (scripts/components-bundle.mjs): the desktop build stages anet, anet-inbox
# and ANet Local.app from ANET_ONE_COMPONENTS_DIR; step 2 signs them (the application
# inside-out) and records the signed files in their manifest; the copies inside the built
# application are verified against the manifest and with codesign before notarisation.
#
# Ad-hoc build (--ad-hoc): the same steps with an ad-hoc signature. Needs no Apple
# account or certificate; the result runs on the build Mac only and cannot be notarised.
#
# Usage:
#   scripts/mac-build.sh [--arch arm64|x64] [--ad-hoc | --login-keychain | --keychain <path>]
#                        [--identity <name-or-sha1>] [--notarize]
#                        [--notary-profile <name> | --notary-api-key] [--skip-build] [--dry-run]
#
# Environment:
#   APPLE_SIGNING_IDENTITY          Signing identity (name or SHA-1); default: the single
#                                   Developer ID Application identity in the build keychain.
#   ELECTRON_MIRROR                 Electron download mirror (default: npmmirror).
#   ELECTRON_BUILDER_BINARIES_MIRROR  electron-builder tool mirror (default: npmmirror).
#   ANET_ONE_DESKTOP_DIST_DIR       Output directory below packages/desktop (default: dist).
#   ANET_ONE_COMPONENTS_DIR         Local directory with the ANet components to carry
#                                   (docs/anet/fork/release.rst); unset: none are carried.

set -eo pipefail

# shellcheck source=scripts/mac-signing-lib.sh
. "$(cd "$(dirname "$0")" && pwd)/mac-signing-lib.sh"
MAC_SIGNING_LOG_PREFIX="[mac-build]"

ARCH="${ANET_ONE_TARGET_ARCH:-}"
NOTARIZE=0
SKIP_BUILD=0
mac_parse_common_args "$@"
set -- ${MAC_REST_ARGS[@]+"${MAC_REST_ARGS[@]}"}
while [ "$#" -gt 0 ]; do
  case "$1" in
    --arch)
      [ "$#" -ge 2 ] || mac_die "--arch needs a value"
      ARCH="$2"
      shift
      ;;
    --notarize | --notarise) NOTARIZE=1 ;;
    --skip-build) SKIP_BUILD=1 ;;
    -h | --help)
      sed -n '2,30p' "$0" | sed 's/^# \{0,1\}//'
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
case "$ARCH" in
  arm64 | x64) ;;
  *) mac_die "unsupported architecture: $ARCH (expected arm64 or x64)" ;;
esac
if [ "$NOTARIZE" = "1" ] && [ "$MAC_SIGNING_MODE" = "adhoc" ]; then
  mac_die "an ad-hoc build cannot be notarised; drop --notarize or use a Developer ID identity"
fi

mac_require_macos
mac_require_xcode_tools
mac_require_command node "Install Node.js 24 (see packages/desktop/docs/macos-signing.md)."
mac_require_command pnpm "Install pnpm 10: npm install -g pnpm@10 --registry=https://registry.npmmirror.com"
if [ "$MAC_SIGNING_DRY_RUN" != "1" ] && [ ! -f "$ANET_ONE_REPO_ROOT/node_modules/.modules.yaml" ]; then
  mac_die "dependencies are not installed; run: pnpm install --frozen-lockfile"
fi

# Resolve the identity once so that every step uses the same one.
mac_prepare_signing

forward_args=(--arch "$ARCH")
case "$MAC_SIGNING_MODE" in
  adhoc) forward_args+=(--ad-hoc) ;;
  login) forward_args+=(--login-keychain) ;;
  keychain) forward_args+=(--keychain "$ANET_ONE_BUILD_KEYCHAIN") ;;
esac
if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
  forward_args+=(--dry-run)
fi

export ANET_ONE_TARGET_OS=mac
export ANET_ONE_TARGET_ARCH="$ARCH"
export ELECTRON_MIRROR="${ELECTRON_MIRROR:-https://npmmirror.com/mirrors/electron/}"
export ELECTRON_BUILDER_BINARIES_MIRROR="${ELECTRON_BUILDER_BINARIES_MIRROR:-https://registry.npmmirror.com/-/binary/electron-builder-binaries/}"

cd "$ANET_ONE_REPO_ROOT"

if [ "$SKIP_BUILD" = "1" ]; then
  mac_log "reusing the existing desktop build and runtime assets"
else
  # `build` runs prepare:runtime-assets (agent bundle, native search tools, window-bounds
  # helper) and then the production bundles.
  mac_run pnpm --filter @anet-one/desktop run build
fi

# Sub-scripts run in dry-run mode too, so that the complete command list is printed.
mac_log "pre-signing runtime executables (scripts/mac-presign.sh)"
APPLE_SIGNING_IDENTITY="$MAC_SIGNING_IDENTITY" bash "$MAC_SIGNING_LIB_DIR/mac-presign.sh" "${forward_args[@]}"

# electron-builder signs the .app (main executable with entitlements.mac.plist, nested
# code with entitlements.mac.inherit.plist) and leaves notarisation to mac-notarize.sh.
builder_env=(
  ANET_ONE_ENABLE_MAC_SIGN=1
  "APPLE_SIGNING_IDENTITY=$MAC_SIGNING_IDENTITY"
  CSC_IDENTITY_AUTO_DISCOVERY=false
)
if [ "$MAC_SIGNING_MODE" = "keychain" ]; then
  builder_env+=("CSC_KEYCHAIN=$ANET_ONE_BUILD_KEYCHAIN")
fi
mac_run env "${builder_env[@]}" pnpm bundle:desktop --os mac --arch "$ARCH" --skip-prepare --skip-build

dist_dir="$ANET_ONE_DESKTOP_ROOT/${ANET_ONE_DESKTOP_DIST_DIR:-dist}"
if [ "$MAC_SIGNING_DRY_RUN" != "1" ]; then
  if [ "$ARCH" = "arm64" ]; then app_dir="$dist_dir/mac-arm64"; else app_dir="$dist_dir/mac"; fi
  app_path="$(find "$app_dir" -maxdepth 1 -name '*.app' -type d 2>/dev/null | head -n 1 || true)"
  [ -n "$app_path" ] || mac_die "no .app found in $app_dir"
  mac_run codesign --verify --deep --strict --verbose=2 "$app_path"
  # The ANet components carried by the application must match their manifest and carry a
  # valid signature: the Host installs exactly these files (specs/anet-components.md).
  components_dir="$app_path/Contents/Resources/anet-components"
  if [ -f "$components_dir/manifest.json" ]; then
    mac_run node "$MAC_SIGNING_LIB_DIR/components-bundle.mjs" verify --dir "$components_dir" \
      --os darwin --arch "$ARCH" --codesign
  fi
  mac_log "application: $app_path"
fi

if [ "$NOTARIZE" = "1" ]; then
  notarize_args=(--arch "$ARCH")
  case "$ANET_ONE_NOTARY_AUTH" in
    profile) notarize_args+=(--notary-profile "$ANET_ONE_NOTARY_PROFILE") ;;
    api-key) notarize_args+=(--notary-api-key) ;;
  esac
  case "$MAC_SIGNING_MODE" in
    login) notarize_args+=(--login-keychain) ;;
    keychain) notarize_args+=(--keychain "$ANET_ONE_BUILD_KEYCHAIN") ;;
  esac
  if [ "$MAC_SIGNING_DRY_RUN" = "1" ]; then
    notarize_args+=(--dry-run)
  fi
  mac_log "notarising (scripts/mac-notarize.sh)"
  APPLE_SIGNING_IDENTITY="$MAC_SIGNING_IDENTITY" bash "$MAC_SIGNING_LIB_DIR/mac-notarize.sh" "${notarize_args[@]}"
elif [ "$MAC_SIGNING_MODE" = "adhoc" ]; then
  mac_log "ad-hoc build finished; open the .app from $dist_dir on this Mac (not distributable)"
else
  mac_log "signed build finished; notarise with: scripts/mac-notarize.sh --arch $ARCH"
fi
