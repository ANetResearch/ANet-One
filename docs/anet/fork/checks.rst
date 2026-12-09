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
       platform names (``zcode``, ``z.ai``, ``zhipu``, ``bigmodel``,
       ``codegeex``, and the company name in Chinese), case-insensitive.
     - Licence texts, ``NOTICE.md`` files, ``THIRD-PARTY-NOTICES.md``,
       ``third-party/``, ``patches/`` (the result of a patch is checked in the
       tree), the tables in the rename and check scripts, and the pages of this
       documentation that describe the derivation.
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

The workflow is kept in ``scripts/anet-ci/anet-checks.yml``. To run it on
GitHub, copy it to ``.github/workflows/``; pushing a workflow file needs a
token with the ``workflow`` scope, or the file can be added in the GitHub web
interface. It runs the checks against the baseline and builds this
documentation with warnings treated as errors.
