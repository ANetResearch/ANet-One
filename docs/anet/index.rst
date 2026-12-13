==========================
ANet One 4.2 documentation
==========================

ANet One is the ANet workbench for the desktop, the browser and the terminal.
It is a modified distribution of an upstream product released under the Apache
License 2.0: the source tree is produced from an unmodified upstream release by
a deterministic rename script and a numbered patch series, so that each new
upstream release can be taken over by running the same steps again.

This documentation covers how the tree is derived and maintained. The product
documentation follows as the patch series adds the ANet features.

Getting help
============

* Report problems at https://github.com/ANetResearch/ANet-One/issues.
* The licence and the derivation statement are in ``LICENSE`` and
  ``NOTICE.md`` at the root of the repository.

The fork
========

.. toctree::
   :caption: The fork
   :hidden:

   fork/overview
   fork/rename
   fork/patches
   fork/checks
   fork/brand
   fork/services
   fork/release
   fork/windows-release
   fork/sync

:doc:`fork/overview`
    The three layers: the ``upstream`` branch, the rename script and the patch
    series.

:doc:`fork/rename`
    The rename rules, the corrections table and the report.

:doc:`fork/patches`
    How patches are written, numbered and kept small.

:doc:`fork/checks`
    The mechanical naming and brand checks, and their baseline in CI.

:doc:`fork/brand`
    How the ANet brand standard applies to the application, and the tools
    that produce the brand assets.

:doc:`fork/services`
    Network use and local data: every request the application makes, the
    service addresses, what is logged locally and what Export logs contains.

:doc:`fork/release`
    Signing, notarising and publishing the macOS build.

:doc:`fork/windows-release`
    Building the unsigned Windows installer on the Linux build host.

:doc:`fork/sync`
    Taking over a new upstream release.

Using ANet One
==============

.. toctree::
   :caption: Using ANet One
   :hidden:

   guide
   control
   developer-mode
   tasks
   computers

:doc:`guide`
    How ANet One works with the ANet family: components, agent connections,
    pairing ANet Hi and ANet Card, tasks and sessions, routing, other
    computers and collaborators.

:doc:`control`
    The protections in Settings > Security and control, the master switch
    Full control, and how the switches reach the agent.

:doc:`developer-mode`
    Developer mode and Settings > Developer > Prompts: the prompt registry,
    prompt overrides, how they take effect and the prompt inventory.

:doc:`tasks`
    ANet One's sessions as tasks of ANet Inbox, the Tasks section and its
    answer forms, the routing policy, Agent connections for Claude Code,
    notifications and the limits of mobile remote control.

:doc:`computers`
    Joining the owner's other computers through ANet Inbox, their tasks and
    requests on the ANet page, collaborator grants for another person's
    computer, and the limits of mobile remote control.

All the rest
============

.. toctree::
   :caption: All the rest
   :hidden:

   news

:doc:`news`
    Release notes.
