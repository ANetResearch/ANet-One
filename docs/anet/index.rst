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
   tasks
   task-states
   computers
   control
   developer-mode

:doc:`guide`
    How ANet One works with the ANet family: the three places Tasks, Needs
    you and ANet, New task and Run on, the four states, components, agent
    connections, pairing ANet Hi and ANet Card, delivery, other computers and
    collaborators.

:doc:`tasks`
    The one task list, Needs you and its count, the anatomy of the task
    screen, ANet One's tasks in ANet Inbox, answer forms, the delivery policy,
    Agent connections for Claude Code, notifications and the limits of mobile
    remote control.

:doc:`task-states`
    The task vocabulary and the words never used, the four states and their
    rules, the unread rules, the Needs you count and the fixture shared with
    ANet Hi.

:doc:`computers`
    The sections of the ANet page, Pair a device, the detail panel, joining
    the owner's other computers through ANet Inbox, collaborator grants for
    another person's computer, and the limits of mobile remote control.

:doc:`control`
    Requests, approvals and the high-risk hold; the protections in Settings >
    Security and control, the master switch Full control, and how the
    switches reach the agent.

:doc:`developer-mode`
    Settings > Advanced features and its four switches; Developer tools,
    developer mode and Settings > Developer > Prompts: the prompt registry,
    prompt overrides, how they take effect and the prompt inventory.

All the rest
============

.. toctree::
   :caption: All the rest
   :hidden:

   news

:doc:`news`
    Release notes.
