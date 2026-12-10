=================================
Taking over an upstream release
=================================

1. Add the release to the ``upstream`` branch, unchanged:

   .. code-block:: sh

      git worktree add ../anet-one-upstream upstream
      # replace the worktree contents with the new release
      git -C ../anet-one-upstream add -A
      git -C ../anet-one-upstream commit -m "Upstream vX.Y.Z (upstream commit <id>, Apache-2.0)"
      git -C ../anet-one-upstream tag upstream/vX.Y.Z

   Read the upstream difference on this branch (``git diff upstream/v<old>
   upstream/vX.Y.Z``) before going on.

2. Fold the commits on ``main`` that change upstream files into the patch
   series (:doc:`patches`).

3. Build the new tree from ``main``:

   .. code-block:: sh

      (cd ../anet-one-upstream && pnpm install --frozen-lockfile)   # provides typescript
      node scripts/anet-sync.mjs --upstream ../anet-one-upstream --to ../anet-one-next

   The script renames, removes the upstream files listed in
   ``patches/anet/remove.txt``, copies the fork's own files, applies the
   patches in order and runs the checks against the baseline. It stops at the
   first patch that does not apply; rewrite that patch against the renamed tree
   and run it again. It also stops when a line of ``remove.txt`` or a
   correction in the rename script no longer matches anything; adjust that
   entry (:doc:`patches`, :doc:`rename`).

4. Look at the rename report for occurrences that no rule covered, and at the
   checks for new findings: an upstream release may bring a new vendor address
   or a new spelling of the name.

5. Verify the tree as described in :doc:`overview` (install, typecheck, tests
   against the same results on the upstream tree).

   Regenerate the third-party inventory and notices on macOS
   (``node scripts/licenses.mjs notices``): ``third-party/inventory.json``
   records hashes of third-party files that the rename and the patches change,
   and the fork adds its own fonts and icons. Builds do not check the
   inventory, so a stale one does not stop them, but ``licenses.mjs check``
   reports it.

6. Replace the contents of ``main`` with the new tree in one commit:

   .. code-block:: sh

      git rm -r -q .
      cp -a ../anet-one-next/. .
      git add -A
      git commit -m "Take over upstream vX.Y.Z"
