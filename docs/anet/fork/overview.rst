========
Overview
========

The ANet One tree is not a branch of the upstream history. It is computed from
an upstream release in three layers, each of which can be read and reviewed on
its own.

The ``upstream`` branch
=======================

The ``upstream`` branch holds the upstream source exactly as released, one
commit and one tag per release (``upstream/v4.2.0``). Nothing on this branch is
ever edited. The difference between two upstream releases is therefore an
ordinary ``git diff`` between two tags of this branch.

The rename script
=================

``scripts/anet-rebrand.mjs`` turns an upstream checkout into a tree where the
product, package scope, commands, data directories, environment variables and
identifiers carry the ANet One names. The script is deterministic: the same
input always gives the same output. On upstream release 4.2.0 it makes about
87 000 replacements in paths and text, rewrites 8 358 of the 19 604 files and
renames 6 735 paths. See :doc:`rename`.

The patch series
================

``patches/anet/`` holds numbered patches against the renamed tree: the
derivation notice, the brand (logo, colours, typography, copy), the removal of
vendor services, and the ANet features. Each patch has one topic and lists the
files it changes. See :doc:`patches`.

The ``main`` branch
===================

``main`` is the rename of the current upstream release with the patch series
applied, plus the fork's own files (the scripts, the patches, this
documentation and the CI workflow). Day-to-day work happens on ``main`` in
ordinary commits; commits that change upstream files are folded back into the
patch series before the next upstream release is taken over (:doc:`sync`).

The previous ANet One snapshot, derived by hand from upstream release 3.18.0,
is kept as the tag ``legacy/3.18.0``.

Verification of a derived tree
==============================

A derived tree is accepted when:

* ``pnpm install --frozen-lockfile`` succeeds with the renamed lockfile, which
  shows that the workspace names, paths and lockfile entries agree;
* ``pnpm typecheck`` gives the same result as on the upstream tree;
* the engineering tests and the command-line package tests give the same
  results as on the upstream tree;
* the checks in :doc:`checks` report no more findings than the recorded
  baseline.
