#!/usr/bin/env bash
# Pre-signs the runtime executables and libraries that electron-builder does not sign.
#
# packages/desktop/electron-builder.config.js excludes Contents/Resources/{anet-one-agent,
# tools,cua-helper} from electron-builder's signing pass (mac.signIgnore). Their sources
# (packages/desktop/bundled-agents/darwin-<arch>/anet-one-agent and bundled-tools/darwin-<arch>/*)
# are signed here, after `prepare:runtime-assets` and before electron-builder copies
# them into the application bundle. The list is derived from the configuration by
# scripts/mac-signing-plan.mjs.
#
#   Libraries (.node, .dylib, Mach-O bundles): hardened runtime, no entitlements.
#   Executables (ripgrep, bfs, ugrep, helpers):  hardened runtime and
#     packages/desktop/build/entitlements.helper.plist (JIT, unsigned executable memory).
#   Nested .app bundles (Computer Use Helper):   verified only; they are signed and
#     stapled separately and re-signing would invalidate the stapled ticket.
#   ANet components (Contents/Resources/anet-components, scripts/components-bundle.mjs):
#     the anet and anet-inbox binaries with hardened runtime and their own identifier;
#     ANet Local.app inside-out (nested code first, then the bundle) with hardened runtime,
#     keeping the application's own entitlements; then the manifest is refreshed so that
#     it records the signed files.
#
# Usage:
#   scripts/mac-presign.sh [--arch arm64|x64] [--ad-hoc | --login-keychain | --keychain <path>]
#                          [--identity <name-or-sha1>] [--dry-run]

set -eo pipefail

# shellcheck source=scripts/mac-signing-lib.sh
. "$(cd "$(dirname "$0")" && pwd)/mac-signing-lib.sh"
MAC_SIGNING_LOG_PREFIX="[mac-presign]"

ARCH="${ANET_ONE_TARGET_ARCH:-}"
mac_parse_common_args "$@"
set -- ${MAC_REST_ARGS[@]+"${MAC_REST_ARGS[@]}"}
while [ "$#" -gt 0 ]; do
  case "$1" in
    --arch)
      [ "$#" -ge 2 ] || mac_die "--arch needs a value"
      ARCH="$2"
      shift
      ;;
    -h | --help)
      sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'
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

mac_require_macos
mac_require_xcode_tools
mac_require_command node "Install Node.js 24 (see packages/desktop/docs/macos-signing.md)."
mac_prepare_signing
mac_codesign_base_args

PLAN_FILE="$(mktemp "${TMPDIR:-/tmp}/anet-one-presign-plan.XXXXXX")"
trap 'rm -f "$PLAN_FILE"' EXIT

mac_log "collecting the pre-sign plan for darwin-$ARCH"
if ! node "$MAC_SIGNING_LIB_DIR/mac-signing-plan.mjs" --arch "$ARCH" >"$PLAN_FILE"; then
  mac_die "could not derive the pre-sign plan from electron-builder.config.js (run pnpm install first)"
fi

missing=0
signed_libraries=0
signed_executables=0
signed_components=0
TAB="$(printf '\t')"
while IFS="$TAB" read -r kind path; do
  [ -n "$kind" ] || continue
  case "$kind" in
    missing-root)
      missing=1
      mac_warn "pre-sign source not found: $path"
      ;;
    library | other)
      mac_run "${MAC_CODESIGN_BASE[@]}" "$path"
      signed_libraries=$((signed_libraries + 1))
      ;;
    executable)
      mac_run "${MAC_CODESIGN_BASE[@]}" --entitlements "$ANET_ONE_RUNTIME_ENTITLEMENTS" "$path"
      signed_executables=$((signed_executables + 1))
      ;;
    object)
      mac_log "skipping Mach-O object file (not loadable code): $path"
      ;;
    bundle-verify)
      mac_run codesign --verify --deep --strict "$path"
      ;;
    component-binary)
      mac_run "${MAC_CODESIGN_BASE[@]}" --identifier "cn.org.agentnetwork.$(basename "$path")" "$path"
      signed_components=$((signed_components + 1))
      ;;
    component-app-code)
      mac_run "${MAC_CODESIGN_BASE[@]}" --preserve-metadata=entitlements "$path"
      ;;
    component-app)
      mac_run "${MAC_CODESIGN_BASE[@]}" --preserve-metadata=entitlements "$path"
      signed_components=$((signed_components + 1))
      ;;
    components-manifest)
      mac_run node "$MAC_SIGNING_LIB_DIR/components-bundle.mjs" refresh --dir "$path"
      ;;
    *) mac_die "unexpected plan entry: $kind" ;;
  esac
done <"$PLAN_FILE"

if [ "$missing" = "1" ] && [ "$MAC_SIGNING_DRY_RUN" != "1" ]; then
  mac_die "runtime assets are missing; run: ANET_ONE_TARGET_OS=mac ANET_ONE_TARGET_ARCH=$ARCH pnpm --filter @anet-one/desktop run build"
fi

if [ "$MAC_SIGNING_DRY_RUN" != "1" ]; then
  # Fail early, before the long electron-builder run, if any signature does not verify.
  while IFS="$TAB" read -r kind path; do
    case "$kind" in
      library | other | executable)
        codesign --verify --strict "$path" || mac_die "signature does not verify: $path"
        ;;
      component-binary)
        codesign --verify --strict "$path" || mac_die "signature does not verify: $path"
        ;;
      component-app)
        codesign --verify --deep --strict "$path" || mac_die "signature does not verify: $path"
        ;;
    esac
  done <"$PLAN_FILE"
fi
mac_log "pre-signed $signed_libraries libraries and $signed_executables executables for darwin-$ARCH"
if [ "$signed_components" -gt 0 ]; then
  mac_log "signed $signed_components ANet component(s) for darwin-$ARCH"
fi
