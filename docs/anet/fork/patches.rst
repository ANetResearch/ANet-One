================
The patch series
================

``patches/anet/`` holds the changes that the rename cannot express. The
patches apply in the order of their numbers to the renamed tree, after the
fork's own files have been added.

Rules
=====

* One topic per patch: the derivation notice, one brand item, the removal of
  one vendor service, one feature. A reviewer can read a patch without the
  others.
* The file name is ``NNNN-topic.patch``; numbers are not reused.
* The header has a subject line, a short explanation and a ``Files:`` line that
  lists every file the patch changes. Apache License 2.0 section 4 (b) asks
  that modified files carry a notice of the change; the ``Files:`` lines and the
  derivation statement in ``NOTICE.md`` serve that purpose.
* A patch is written against the renamed tree, never against upstream, so it
  uses the ANet One names.
* New files that exist only in ANet One are added by patches as well, unless
  they belong to the fork's tooling (the scripts, this documentation, the CI
  workflow), which is copied in as a whole.

Writing a patch
===============

Work on ``main`` in ordinary commits. Before the next upstream release is taken
over, turn the commits that touch upstream files into patches:

.. code-block:: sh

   git diff <last sync commit> -- <files of one topic> > patches/anet/NNNN-topic.patch

and add the header. ``scripts/anet-sync.mjs`` stops at the first patch that no
longer applies and names it.

Current patches
===============

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Patch
     - Topic
   * - ``0001-notice-derivation.patch``
     - The derivation statement at the top of ``NOTICE.md``: ANet One is a
       modified distribution of ZCode 4.2.0; how the files were changed; where
       the unmodified source is kept.
   * - ``0002-rename-consequences.patch``
     - Changes that follow from the rename and that no rule can make: a test
       that lists sorted plugin names (``anet-one-guide`` now sorts second), and
       the pinned SHA-256 values of two files whose text names the product.
