======
Checks
======

.. code-block:: sh

   node scripts/anet-checks.mjs [--root <dir>] [--only <check>[,<check>]] [--summary]
                                [--baseline <file>] [--write-baseline <file>]

Each check has a mechanical criterion and a written list of exceptions. They
read the tracked files (``git ls-files``) and print one finding per line, or a
count per directory with ``--summary``.

Naming checks
=============

.. list-table::
   :header-rows: 1
   :widths: 22 42 36

   * - Check
     - Criterion
     - Exceptions
   * - ``noUpstreamBrand``
     - No path or text contains the upstream product, company or model
       platform names (``zcode``, ``z code``, ``z.ai``, ``zhipu``, ``bigmodel``,
       ``codegeex``, and the company name in Chinese), case-insensitive.
     - Licence texts, ``NOTICE.md`` files, ``THIRD-PARTY-NOTICES.md``,
       ``third-party/``, ``patches/`` (the result of a patch is checked in the
       tree), the tables in the rename and check scripts, the pages of this
       documentation that describe the derivation, and two statements wherever
       they occur: "Modified by ZCode and ANet One" in third-party files, and
       the derivation statement of the README ("a modified distribution of
       ZCode", "based on ZCode 4.2.0", and the same in Chinese).
   * - ``noVendorEndpoints``
     - No source, configuration or documentation file names a vendor host
       (``*.z.ai``, ``zcode.ai``, ``zcode.dev``, ``zcode-ai.com``,
       ``bigmodel.cn``, ``codegeex.cn``, ``zai.site``, ``zai-ai.site``, the
       vendor's Feishu domain), also in regular-expression form.
     - As above, and tests and fixtures, which may name a host to assert the
       behaviour when one appears.
   * - ``noDaemonNameCollision``
     - No ``package.json`` declares a command ``anet``, a package ``anet`` or a
       package in the ``@anet/`` scope. Those names belong to the anet daemon.
     - None.

Copy check
==========

.. list-table::
   :header-rows: 1
   :widths: 22 42 36

   * - Check
     - Criterion
     - Exceptions
   * - ``copy-terms``
     - No English or Simplified Chinese message value uses a word that the
       frozen vocabulary of :doc:`../task-states` never uses. The message files
       of the task modules (task list, task screen, advanced features, native
       surfaces and the ANet page) are held to the whole list, less the words
       whose meaning depends on the sentence; every other message file, the
       two large locale files and the English and Chinese tables of the native
       menu (``packages/shared/src/desktopMenu.ts``) are held to the words that
       the renaming of December 2026 removed: "ANet Inbox", and in Chinese
       您, 本机, 工作区, 会话, 代理 and "Agent". No English value contains "!"
       and no Chinese value contains "！". English words match whole and
       case-insensitively; Chinese words match as substrings.
     - Phrases that name a technical thing or a frozen term (a network proxy
       where the sentence leaves no doubt, such as 系统代理 or 代理服务器,
       "ANet One Agent", "Full conversation", "Remote hosts", a dialog box, a
       Weixin chat), and keys whose value keeps a word on purpose, each with
       its reason, both listed in the script. Words whose meaning depends on
       the sentence are reviewed by hand and are not in the lists.

Without ``--summary`` the check also lists, as *remaining*, the values outside
the task modules that still use a word of the whole list. They are not findings;
they are the copy that later renaming work takes up.

Brand checks
============

The checks on colours, fonts, copy, icons, motion and the default locale, and
the scan of the packaged installers, are added with the brand patches, since
their criteria refer to the token files those patches introduce.

Baseline in CI
==============

On ZCode 4.2.0 after the rename, ``noDaemonNameCollision`` passes;
``noUpstreamBrand`` and ``noVendorEndpoints`` report the vendor services, model
platform integrations and upstream documents that the patch series has yet to
remove. ``scripts/anet-checks-baseline.json`` records the current counts, and
the CI workflow fails when any check reports more findings than recorded. When a
patch lowers a count, record the new count:

.. code-block:: sh

   node scripts/anet-checks.mjs --write-baseline scripts/anet-checks-baseline.json

A check at 0 must stay at 0. The aim of the brand work is a baseline of zeros.

The workflow ``.github/workflows/anet-checks.yml`` runs the checks against the
baseline and builds this documentation with warnings treated as errors.
