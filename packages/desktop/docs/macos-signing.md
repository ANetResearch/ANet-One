# macOS Signing and Notarisation

This guide describes how ANet One for macOS is signed with a Developer ID certificate,
notarised by Apple and stapled, and how to produce an ad-hoc signed build for local
testing without any Apple credentials. All steps run on a Mac. The scripts are designed
to work over ssh, where the login keychain is locked.

## Overview

| Component                                                                                                                      | Signed by                                                                                       | Entitlements                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `ANet One.app` main executable                                                                                                 | electron-builder (`ANET_ONE_ENABLE_MAC_SIGN=1`)                                                 | `packages/desktop/build/entitlements.mac.plist`                                  |
| Electron helpers, frameworks, `app.asar.unpacked` native modules (keyring, node-pty), `macos-window-bounds`                    | electron-builder                                                                                | `packages/desktop/build/entitlements.mac.inherit.plist`                          |
| `Contents/Resources/anet-one-agent` (agent bundle, staged native add-ons) and `Contents/Resources/tools` (ripgrep, bfs, ugrep) | `scripts/mac-presign.sh`, before electron-builder runs                                          | executables: `packages/desktop/build/entitlements.helper.plist`; libraries: none |
| `Contents/Resources/cua-helper` (Computer Use Helper)                                                                          | not packaged in this build; when present it must arrive signed and stapled and is only verified | its own                                                                          |
| `.dmg`                                                                                                                         | `scripts/mac-notarize.sh`                                                                       | none                                                                             |
| CLI single executable `anet-one-darwin-<arch>`                                                                                 | `scripts/mac-sign-cli.sh`                                                                       | `apps/anet-one-cli/packages/cli/entitlements.mac.plist`                          |

All code is signed with hardened runtime and a secure timestamp. electron-builder's own
notarisation is disabled; notarisation is a separate step.

The list of files to pre-sign is not maintained by hand. `scripts/mac-signing-plan.mjs`
reads `mac.signIgnore` and `extraResources` from `packages/desktop/electron-builder.config.js`,
selects the resources electron-builder will not sign, and lists every Mach-O executable,
dynamic library and loadable bundle below them.

## Requirements

1. **Apple Developer Program membership** for the publishing organisation, and its
   **Team ID** (Apple Developer account, Membership details).
2. **Developer ID Application certificate.** Only the Account Holder can create it.
   1. In Keychain Access choose Certificate Assistant, Request a Certificate From a
      Certificate Authority. Enter the e-mail address and a common name, select
      "Saved to disk", and save the `.certSigningRequest` file.
   2. At developer.apple.com, Certificates, Identifiers and Profiles, add a certificate
      of type **Developer ID Application** (G2 Sub-CA) and upload the request.
   3. Download the `.cer` file and open it; Keychain Access adds it to the login
      keychain next to the private key created in step 1.
   4. In Keychain Access, My Certificates, select "Developer ID Application: ...",
      choose Export, format Personal Information Exchange (`.p12`), and set an export
      password. Keep a backup of the `.p12` outside the build Mac.
3. **Developer ID intermediate certificate** "Developer ID - G2"
   (`DeveloperIDG2CA.cer`) from the Apple PKI page (www.apple.com/certificateauthority).
4. **App Store Connect API key** for notarisation (preferred over an Apple ID with an
   app-specific password: it is not tied to a person, needs no two-factor prompt and can
   be revoked on its own). In App Store Connect, Users and Access, Integrations,
   App Store Connect API, Team Keys, generate a key with the role **Developer**. Download
   `AuthKey_<KEY_ID>.p8` (it can be downloaded only once) and note the **Key ID** and the
   **Issuer ID** shown above the key list.
5. **Xcode or the Xcode Command Line Tools** (`xcode-select --install`); `notarytool`
   requires Xcode 13 or later.
6. **Node.js 24 and pnpm 10** for the build itself.

## Files on the build Mac

All signing material lives in `~/.config/anet-one/signing/`, which only the build user can
read. None of it belongs in the repository.

| File                           | Purpose                                                                                                  | Mode |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- | ---- |
| `keychain-password`            | password of the dedicated build keychain (first line)                                                    | 600  |
| `developer-id-application.p12` | exported Developer ID Application identity (`developer-id.p12` is accepted as well)                      | 600  |
| `p12-password`                 | export password of the `.p12` (first line); optional when it equals the keychain password                | 600  |
| `DeveloperIDG2CA.cer`          | intermediate certificate, imported into the build keychain                                               | 644  |
| `AuthKey_<KEY_ID>.p8`          | App Store Connect API key (option A: read at every submission; option B: only while storing the profile) | 600  |
| `notary.env`                   | option A only: `NOTARY_KEY_ID`, `NOTARY_ISSUER_ID`, optional `NOTARY_KEY_FILE` and `APPLE_TEAM_ID`       | 600  |

```sh
mkdir -p -m 700 ~/.config/anet-one/signing
cd ~/.config/anet-one/signing
( umask 077; openssl rand -base64 32 > keychain-password )
# Copy the exported .p12 here and record its export password without echoing it:
mv ~/Downloads/Certificates.p12 developer-id-application.p12 && chmod 600 developer-id-application.p12
( umask 077; printf 'p12 password: '; stty -echo; IFS= read -r P; stty echo; echo
  printf '%s\n' "$P" > p12-password )
```

The build keychain is `~/Library/Keychains/anet-one-build.keychain-db`. The scripts accept
other locations through the environment variables listed at the end of this guide.

## One-time setup

```sh
scripts/mac-signing-keychain.sh setup     # create, unlock, import, partition list, search list
scripts/mac-signing-keychain.sh status    # counts only; never prints names or hashes
```

`setup` creates the keychain with the password from `keychain-password`, imports the
`.p12` and any `*.cer` in the signing directory, sets the key partition list so that
`codesign` can use the key without a dialog, and adds the keychain to the user search
list (needed to build the certificate chain).

The notarisation credentials take one of two forms. The scripts select option A when
`notary.env` exists and option B otherwise; `--notary-api-key` and `--notary-profile <name>`
(or `ANET_ONE_NOTARY_AUTH=api-key|profile`) force a choice.

**Option A: API key file.** The scripts pass the key to `notarytool` with
`--key <file> --key-id <KEY_ID> --issuer <ISSUER_ID>`. No keychain entry is involved, which
makes this form the simplest one over ssh. `notary.env` holds identifiers only; it is read
line by line and never executed:

```sh
cd ~/.config/anet-one/signing
mv ~/Downloads/AuthKey_<KEY_ID>.p8 . && chmod 600 AuthKey_<KEY_ID>.p8
printf 'NOTARY_KEY_ID=%s\nNOTARY_ISSUER_ID=%s\nAPPLE_TEAM_ID=%s\n' '<KEY_ID>' '<ISSUER_ID>' '<TEAM_ID>' > notary.env
chmod 600 notary.env
scripts/mac-signing-keychain.sh status --check-notary
```

`NOTARY_KEY_FILE` names a key file other than `AuthKey_<KEY_ID>.p8` (absolute, `~/`, or
relative to the signing directory). The `.p8` stays on the build Mac for as long as builds
are notarised there.

**Option B: keychain profile.** Store the credentials once, in a Terminal window on the
Mac, in the build keychain so that they can be used over ssh, and do not create
`notary.env`:

```sh
scripts/mac-signing-keychain.sh unlock
xcrun notarytool store-credentials anet-one-notary \
  --key ~/.config/anet-one/signing/AuthKey_<KEY_ID>.p8 \
  --key-id <KEY_ID> \
  --issuer <ISSUER_ID> \
  --keychain ~/Library/Keychains/anet-one-build.keychain-db
scripts/mac-signing-keychain.sh status --check-notary
```

`notarytool` validates the key and copies it into the keychain; afterwards the `.p8` file
can be moved to offline storage. With option B the scripts call `notarytool` with
`--keychain-profile anet-one-notary --keychain <build keychain>`. An Apple ID can be used instead
(`--apple-id <address> --team-id <TEAM_ID>`, with an app-specific password entered at the
prompt), but the API key is preferred.

## Building

| Purpose                                               | Command                              |
| ----------------------------------------------------- | ------------------------------------ |
| Ad-hoc build for local testing (no Apple credentials) | `scripts/mac-build.sh --ad-hoc`      |
| Signed build                                          | `scripts/mac-build.sh`               |
| Signed, notarised and stapled build                   | `scripts/mac-build.sh --notarize`    |
| Notarise an existing signed build                     | `scripts/mac-notarize.sh`            |
| Pre-sign only                                         | `scripts/mac-presign.sh`             |
| Sign and notarise the CLI executable                  | `scripts/mac-sign-cli.sh --notarize` |

Every script accepts `--dry-run`, which prints the commands without running them and
without reading any password file, `--arch arm64|x64` (default: the architecture of the
Mac), and `--help`. Passwords never appear in the output; the signing identity, the API
key file and its Key ID and Issuer ID are shown as placeholders.

`mac-build.sh` runs `pnpm --filter @anet-one/desktop run build` (runtime assets and
production bundles), `mac-presign.sh`, and
`pnpm bundle:desktop --os mac --arch <arch> --skip-prepare --skip-build` with
`ANET_ONE_ENABLE_MAC_SIGN=1`, `APPLE_SIGNING_IDENTITY` and `CSC_KEYCHAIN`. With
`--skip-build` it reuses an earlier build. Output is written to `packages/desktop/dist`.

`mac-notarize.sh` checks that the application carries a Developer ID signature with
hardened runtime and a timestamp, signs the `.dmg`, submits it with
`xcrun notarytool submit --wait` and the credentials of option A or B, staples the ticket to
the `.dmg` and the `.app`, verifies both with `stapler validate`, `spctl -a -vvv` and
`codesign --verify --deep --strict`, and refreshes the `.dmg` size and sha512 in
`latest-mac.yml`. When Apple rejects a submission, the script prints the notary log, which
names each rejected file. The `.zip` used by the in-app updater carries the signed
application without a stapled ticket; Gatekeeper checks the ticket online.

The ad-hoc build uses the same pipeline with the identity `-`. The result opens on the
Mac that built it; it cannot be notarised or distributed. For an unsigned build without
any signing step, run `pnpm bundle:desktop --os mac` directly.

### CLI executable

Build the single executable on the Mac after `mac-presign.sh`, so that the embedded
ripgrep, bfs and ugrep are the signed copies:

```sh
pnpm build:sea:prepare
pnpm --filter @anet-one/cli exec node scripts/build-sea.mjs --target darwin-arm64
scripts/mac-sign-cli.sh --notarize
```

`build-sea.mjs` downloads the Node.js runtime from nodejs.org; where that is slow, pass a
local copy with `--node-binary darwin-arm64=/path/to/node` (the same Node.js version as
the one running the build). The executable is submitted as a zip. A bare executable cannot carry a stapled ticket;
the script confirms the notarisation online with
`codesign --verify -R=notarized --check-notarization`.

## Entitlements

| Entitlement                           | Main app | Inherited (helpers) | Reason                                                                             |
| ------------------------------------- | -------- | ------------------- | ---------------------------------------------------------------------------------- |
| `cs.allow-jit`                        | yes      | yes                 | V8 JIT                                                                             |
| `cs.allow-unsigned-executable-memory` | yes      | yes                 | V8 and native add-ons                                                              |
| `cs.disable-library-validation`       | yes      | yes                 | native add-ons and ad-hoc builds                                                   |
| `cs.allow-dyld-environment-variables` | yes      | no                  | inherited from the upstream configuration                                          |
| `device.audio-input`                  | yes      | yes                 | voice input, microphone requests (`NSMicrophoneUsageDescription`)                  |
| `device.camera`                       | yes      | yes                 | camera requests from plugins and the embedded browser (`NSCameraUsageDescription`) |
| `automation.apple-events`             | yes      | yes                 | Apple Events to applications the user approves (`NSAppleEventsUsageDescription`)   |

Bluetooth has no hardened-runtime entitlement; `NSBluetoothAlwaysUsageDescription` in
`Info.plist` is sufficient.

## Messages and remedies

| Message                                                                     | Remedy                                                                                                                                                                                  |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Keychain password file not found`                                          | Create `~/.config/anet-one/signing/keychain-password` (see Files on the build Mac).                                                                                                     |
| `... must have mode 600`                                                    | `chmod 600 <file>`                                                                                                                                                                      |
| `build keychain not found`                                                  | `scripts/mac-signing-keychain.sh setup`                                                                                                                                                 |
| `Developer ID Application certificate not found`                            | Export the identity as `.p12` to `developer-id-application.p12` (or `developer-id.p12`).                                                                                                |
| `the .p12 password does not match`                                          | Write the export password to `p12-password`.                                                                                                                                            |
| `no valid "Developer ID Application" identity found`                        | Run `setup`; check that the `.p12` contains the private key and that `DeveloperIDG2CA.cer` is installed.                                                                                |
| `missing command: xcrun` / `no developer directory is selected`             | `xcode-select --install`                                                                                                                                                                |
| `runtime assets are missing`                                                | Run the build without `--skip-build`.                                                                                                                                                   |
| `the application is not signed with a Developer ID Application certificate` | Rebuild without `--ad-hoc`.                                                                                                                                                             |
| `NOTARY_KEY_ID is missing` / `NOTARY_ISSUER_ID is missing`                  | Complete `notary.env` (option A).                                                                                                                                                       |
| `App Store Connect API key (.p8) not found`                                 | Place `AuthKey_<KEY_ID>.p8` in the signing directory, or set `NOTARY_KEY_FILE` in `notary.env`.                                                                                         |
| `notarytool submit failed`                                                  | Option A: check the Key ID, Issuer ID, `.p8` file and key role. Option B: store the profile (`notarytool store-credentials`) or unlock the keychain (`mac-signing-keychain.sh unlock`). |
| `notarisation was not accepted`                                             | Read the printed notary log; sign the listed files and rebuild.                                                                                                                         |
| `errSecInternalComponent` from `codesign`                                   | The identity is in the locked login keychain; use the build keychain.                                                                                                                   |

## Network mirrors

`mac-build.sh` uses `https://npmmirror.com/mirrors/electron/` for Electron and
`https://registry.npmmirror.com/-/binary/electron-builder-binaries/` for the
electron-builder tools unless `ELECTRON_MIRROR` or `ELECTRON_BUILDER_BINARIES_MIRROR` is
set. Install dependencies with `pnpm install --frozen-lockfile` and, where the public
registry is slow, `--registry=https://registry.npmmirror.com`.

## Security notes

- The keychain password is passed to `security` as an argument, so it is visible to
  processes of the same user for the duration of that call. Use a dedicated build user
  where this matters.
- The build keychain locks after two hours of inactivity and on sleep.
- Revoke the API key in App Store Connect and the certificate in the Apple Developer
  account if the build Mac is lost.

## Environment variables

| Variable                              | Default                                                                       |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| `ANET_ONE_SIGNING_DIR`                | `~/.config/anet-one/signing`                                                  |
| `ANET_ONE_BUILD_KEYCHAIN`             | `~/Library/Keychains/anet-one-build.keychain-db`                              |
| `ANET_ONE_KEYCHAIN_PASSWORD_FILE`     | `$ANET_ONE_SIGNING_DIR/keychain-password`                                     |
| `ANET_ONE_P12_FILE`                   | `$ANET_ONE_SIGNING_DIR/developer-id-application.p12`, else `developer-id.p12` |
| `ANET_ONE_P12_PASSWORD_FILE`          | `$ANET_ONE_SIGNING_DIR/p12-password`                                          |
| `ANET_ONE_NOTARY_AUTH`                | `auto` (`api-key` when `notary.env` exists, else `profile`)                   |
| `ANET_ONE_NOTARY_ENV_FILE`            | `$ANET_ONE_SIGNING_DIR/notary.env`                                            |
| `ANET_ONE_NOTARY_PROFILE`             | `anet-one-notary`                                                             |
| `APPLE_SIGNING_IDENTITY`              | the single Developer ID Application identity in the build keychain            |
| `ANET_ONE_MACOS_STAPLER_DISABLE_QUIC` | unset; `1` forces TCP for `stapler`                                           |
