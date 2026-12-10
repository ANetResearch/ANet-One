============
Rename rules
============

.. code-block:: sh

   node scripts/anet-rebrand.mjs --from <upstream checkout> --to <new directory> [--report <file.json>]

The script reads the tracked files of the upstream checkout (``git ls-files``),
renames each path, rewrites the text of each file and writes the result to an
empty directory. It needs the ``typescript`` package, which it loads from the
upstream checkout, the current directory or its own location, in that order.

Replacements
============

Every occurrence of the upstream name is replaced according to its spelling and
its context. The context is decided by syntax in JavaScript and TypeScript (the
TypeScript parser marks identifiers and string literals) and by the
neighbouring characters elsewhere. In the examples below, ``<Name>`` stands for
the upstream name spelt with two initial capitals and ``<name>`` for its
lower-case spelling.

.. list-table::
   :header-rows: 1
   :widths: 18 30 52

   * - Upstream spelling
     - ANet One
     - Where
   * - All capitals
     - ``ANET_ONE``
     - Environment variables, constants, placeholders; ``ANET-ONE`` where a
       hyphen joins it to another word.
   * - Initial capital only
     - ``AnetOne``
     - Everywhere; ``Anet-One`` where a hyphen joins it to another word.
   * - Two initial capitals
     - ``ANetOne``
     - Joined to a word (``use<Name>Config``), in identifiers, in paths, in
       qualified names (``Standard.<Name>``, ``<Name>.xba``), as a product
       token (``<Name>/1.2``) and in files where it can only be a symbol (Basic
       modules, Kotlin, Swift, C++).
   * - Two initial capitals
     - ``ANet-One``
     - Where a hyphen joins it to another word (``X-<Name>-Version``).
   * - Two initial capitals
     - ANet One
     - Standing alone in prose, comments and user-facing strings, after a path
       separator and before the extensions of product files (``<Name>.app``).
   * - All lower case
     - ``anet-one``
     - Package scope (``@anet-one/``), kebab-case names, paths, data
       directories (``.anet-one``), commands, URL schemes and other text.
   * - All lower case
     - ``anet_one``
     - snake_case names (``<name>_mobile``).
   * - All lower case
     - ``anetOne`` / ``anetone``
     - Joined to a following word: ``<name>JwtToken`` becomes
       ``anetOneJwtToken``, ``<name>jwttoken`` becomes ``anetonejwttoken``.
   * - All lower case
     - ``anetone``
     - A bare identifier or property name (``window.<name>``,
       ``engines.<name>``), a string whose whole value is the name, and a JSON
       key of that name.

The last rule keeps keys and identifiers in agreement: code that writes the
name as an object key and code that reads ``value["<name>"]`` or compares a
source with ``"<name>"`` must end up with the same name, and that name must also
be valid where the same string serves as a URL scheme, a Linux package name or
a Chrome native messaging host name. Lower-case ``anetone`` is valid in all of
those places; ``anet-one`` is not an identifier and ``anetOne`` is not a valid
package or host name.

Corrections
===========

Where a bare string names something that other text spells ``anet-one``, a
fixed table in the script corrects it after the rules. Each entry must match
exactly once; when an upstream change moves the text, the script stops rather
than produce a silently different tree.

.. list-table::
   :header-rows: 1
   :widths: 55 45

   * - File
     - Value
   * - ``apps/anet-one-cli/packages/cli/src/process-name.ts``
     - The command name.
   * - ``.../plugin-creator/scripts/validate-plugin.mjs``
     - The command a plugin is validated with.
   * - ``packages/desktop/electron-builder.config.js``
     - The registered URL scheme.
   * - ``packages/desktop/scripts/devElectronAppBundle.mjs``
     - The URL scheme of development builds.
   * - ``packages/desktop/src/main/desktopDeepLinkUrl.ts``
     - The deep-link scheme.
   * - ``packages/desktop/src/main/desktopOAuthDeepLink.ts``
     - The sign-in callback scheme.
   * - ``packages/desktop/scripts/desktop-product-identity.mjs``
     - The Linux executable and package names.
   * - ``packages/desktop/src/main/desktopLinuxAppImageIcon.ts``
     - The Linux icon name.
   * - ``packages/desktop/src/main/desktopLinuxDeepLinkRegistration.ts``
     - The default icon name of the desktop entry.
   * - ``packages/shared/src/process-names.ts``
     - The prefix of process names.
   * - ``scripts/build-anet-one.mjs``
     - The directory and archive name of the command-line package.

Further corrections apply to every file in which their text occurs:

* ``"/(?:^|\/)anet-one e2e"`` becomes ``anet one e2e``: the end-to-end process
  cleanup lowercases the product name "ANet One E2E" before matching.
* A Windows path fixture that the code compares without regard to case
  (``C:\ANet One\Node`` and ``c:/anet one/node``).
* In NSIS scripts, ``File /oname=ANet One.exe`` is quoted as
  ``File "/oname=ANet One.exe"``: the executable name now contains a space.
* "Modified by ANet One" is corrected to name the upstream product before ANet
  One: third-party files that upstream modified keep that statement, and the
  rename is a further modification.

Reverse-DNS identifiers move to the namespace ``chat.anet.one``:

.. list-table::
   :header-rows: 1
   :widths: 45 55

   * - After the rules
     - Corrected
   * - ``dev.anetone.app``, ``dev.anetone.app.preview``,
       ``dev.anetone.app.development``
     - ``chat.anet.one``, ``chat.anet.one.preview``,
       ``chat.anet.one.development``: the application id (macOS bundle id,
       Windows AppUserModelID).
   * - ``dev.anetone.*``
     - ``chat.anet.one.*``: the computer-use helper and other bundle ids.
   * - ``com.<vendor>.anetone.server``
     - ``chat.anet.one.server``: the service units of the remote server.
   * - ``com.anetone/``
     - ``chat.anet.one/``: the namespace of MCP ``_meta`` keys.

Tests that pin a renamed value
==============================

Some tests pin a value that the rename changes for a reason the rules cannot
see: the Windows data directory ``ANet One`` contains a space and is quoted
in shell commands, ``anet-one-`` sorts differently from ``<name>-``, and the
checksum of a database migration follows its SQL. The behaviour under test is
unchanged; patch ``0012-rename-test-expectations.patch`` gives these tests
ANet One's values. The checksum change is safe because ANet One keeps its
databases in its own data directory and never opens an upstream database.

Case and hyphens
================

Upstream code often compares names without regard to case (HTTP headers,
Windows paths). The rules keep the lower-case form of each replacement equal
to the replacement of the lower-case form: ``X-<Name>-Version`` becomes
``X-ANet-One-Version``, which lowercases to ``x-anet-one-version``, the
replacement of ``x-<name>-version``. A hyphen counts only when it joins two
words; in ``${NAME:-<Name> Helper}`` it is shell syntax. After a path separator
(``/Applications/<Name> Helper``, ``AppData\Local\<Name>``) and before the
extensions ``.app``, ``.exe``, ``.zip``, ``.dmg`` and ``.workflow`` the name is
the product name, ANet One. Versioned file names take the hyphenated form
(``<Name>-1.3.0-mac-arm64.dmg`` becomes ``ANet-One-1.3.0-mac-arm64.dmg``):
the release scripts split their arguments on spaces. Before other extensions
or members (``<Name>.xba``, ``<Name>.OpenIn<Name>``) and as a product token
(``User-Agent: <Name>/1.2``) it is ``ANetOne``.

Unchanged files and text
========================

* Licence texts (``LICENSE`` in any directory), ``NOTICE.md`` files,
  ``THIRD-PARTY-NOTICES.md``, ``third-party/`` and ``patches/`` (patches of
  dependencies) are copied byte for byte. The derivation statement in
  ``NOTICE.md`` is added by the first patch.
* The vendor's host names, also in regular-expression form, are left as they
  are, so that the endpoint check reports them; the patch series removes them.
* In lockfiles, lines that carry hashes or download addresses are left as they
  are; the other lines follow the rules, so the renamed lockfile installs
  without resolving any dependency again.
* Binary files (not valid UTF-8, or containing NUL bytes outside source text)
  are copied unchanged; only their paths are renamed.

The report
==========

With ``--report``, the script writes a JSON file with the number of
replacements per rule, every string that the bare-string rule changed (file and
line), every occurrence that no rule covered and the corrections applied. The
run on upstream release 4.2.0 leaves no occurrence uncovered.
