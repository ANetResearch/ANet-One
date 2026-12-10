=====
Brand
=====

ANet One follows the ANet brand standard (version 1.1): monochrome on black,
the brand red only for emphasis, one type family, Lucide icons, restrained
motion. This page records how the standard is applied to the desktop
application and which tools produce the brand assets.

Marks
=====

Two masters are added by the patch series to
``packages/ui/src/assets/brand/``:

* ``anet-smiley-dark.svg``: the speech-bubble mark, dark face. It is the
  application icon on every platform and the logo inside the application.
* ``agent-network-logo.svg``: the horizontal Agent Network badge. It is used
  on wide surfaces (the installer window, the About window) at a width of at
  least 160 pixels.

The logo red ``#E93024`` occurs only inside these marks.

In the interface, ``packages/ui/src/components/ui/ANetMark.tsx`` provides the
mark, the badge and a one-colour outline of the mark (used, faded, behind the
greeting of an empty conversation). The startup screen, the title bar, the
About window and the share page show the mark without a plate.

Application icons
=================

``scripts/anet-brand-assets.mjs`` generates every icon and installer image from
the masters:

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Files
     - Content
   * - ``packages/desktop/build/icon.icns``, ``icon.png``,
       ``icon_installer.*``, ``public/icon_512@2x.png``
     - macOS: the mark on a rounded plate (824 pixels on the 1024 grid,
       radius 185) in the canvas colour ``#0A0B0D``; the mark takes two thirds
       of the plate width.
   * - ``icon.ico``, ``icon_windows.png``, ``build/icons/*``,
       ``public/logo/icons/*``, ``packages/web/public/favicon.ico``, browser
       extension icons
     - Windows, Linux, the web favicon and the browser extension: the mark
       alone on a transparent square.
   * - ``dmg_background.png``, ``dmg_background@2x.png``
     - The macOS installer window: light canvas ``#F9FAFB``, the badge, a
       neutral arrow between the application and the Applications folder.
       Finder draws the icon labels in a dark colour, so this window stays
       light.
   * - Android ``drawable/ic_launcher_*.xml``,
       ``mipmap-anydpi-v26/ic_launcher*.xml``, ``mipmap-*/ic_launcher*.webp``
     - The Android launcher icon. Adaptive icon: a background layer in the
       canvas colour, the mark as a vector drawable 48 dp tall in the middle
       of the 108 dp canvas (inside the safe zone that every mask keeps), and
       the outline of the mark as the monochrome layer for themed icons. Older
       launchers get the mark on a rounded plate or a disc.

The script needs Node.js with the ``sharp`` package:

.. code-block:: sh

   NODE_PATH=<directory containing node_modules/sharp> node scripts/anet-brand-assets.mjs
   node scripts/anet-brand-assets.mjs --print-favicon   # also prints the 32 px data URI

ICO files hold PNG images of 16 to 256 pixels; ICNS files hold PNG images of
16 to 1024 pixels. Regenerate the assets when a master changes and record the
result as a new version of the binary patch (:doc:`patches`).

The mark is drawn at its full detail down to 16 pixels. The brand standard sets
24 pixels as its minimum size; a simplified glyph for the 16 pixel slots (tray,
favicon, extension toolbar) is subject to the brand owner's approval and is not
used yet.

Interface tokens
================

``packages/ui/src/anet-brand.css`` sets the brand values on upstream's design
tokens. It does not change upstream's styles: its selectors, which qualify the
theme classes with the element (``html.theme-anet-dark``,
``html.theme-anet-light``, ``html:root``), outrank upstream's unqualified ones,
so the order of import does not matter and an upstream release that adds or
changes tokens rarely conflicts with it.

The two built-in themes have the ids ``anet-light`` and ``anet-dark``, and the
root element carries the class ``theme-`` followed by the id. Releases 4.2.0
and 4.3.0 stored the ids inherited from upstream. ANet One maps them to the
current ids wherever it reads a theme preference (local storage, the broadcast
between windows, the theme of a mobile remote control session) and writes
only the current ids, so a stored preference is rewritten the next time the
theme is changed. The mapping is kept in ``packages/shared/src/theme-ids.ts``
and remains in place for preferences written by earlier releases.

.. list-table::
   :header-rows: 1
   :widths: 25 35 40

   * - Token group
     - Dark (default)
     - Light
   * - Canvas, surface
     - ``#0A0B0D``, ``#111316``
     - ``#FFFFFF``, ``#F9FAFB``
   * - Text, secondary text, disabled
     - ``#F9FAFB``, ``#A1A5AA``, ``#6F747A``
     - ``#111316``, ``#52565C``, ``#A1A5AA``
   * - Border, border on hover
     - ``#292C30``, ``#3D4146``
     - ``#E4E6E9``, ``#D1D4D7``
   * - Primary action
     - ``#F9FAFB`` on ``#0A0B0D``
     - ``#111316`` on ``#FFFFFF``
   * - Status (success, warning, error, progress)
     - neutral greys; the icon and the text carry the meaning
     - neutral greys
   * - Git status, remote types, mention chips, charts
     - grey scale
     - grey scale

Outside the tokens, components follow the same rule: a state is told apart by
shape, icon and text, not by colour (a solid dot for a normal or unread state,
a secondary colour for pending or warning, a hollow ring for an error); links
are underlined in the text colour.

The brand red ``#E60000`` is reserved for emphasis and is not a status colour.
Colours chosen by the user, such as the colour of a subagent or of a task
group, are kept. Content keeps its own colours: the terminal's ANSI palette, the added and
removed lines of a diff, syntax highlighting, charts and pages produced by the
user or a model, third-party service logos.

Type: Inter is the only Latin family (variable font, latin and latin-ext
ranges, bundled in ``packages/ui/src/assets/fonts/`` under the SIL Open Font
License 1.1); body text is set in Medium, headings in SemiBold. Chinese text
uses Noto Sans CJK SC when it is installed, otherwise the system font
(PingFang SC, Microsoft YaHei). Bundling Noto Sans SC (about 18 MB) is left
for a later release.

Shapes and motion: cards have a 10 pixel radius; transitions take 150 or 250
milliseconds with the curve ``cubic-bezier(0.22, 1, 0.36, 1)``; Lucide icons
are drawn with a 1.75 stroke.

Showcase surfaces (onboarding, sign-in, the header of a plugin's detail page)
use the brand's dot grid: a 24 pixel grid of 1.5 pixel dots in 8 % of the text
colour on the canvas colour (class ``anet-dot-grid``). Nothing in them
animates; upstream's animated mesh and border sweep are removed.

Identifiers
===========

ANet One must be installable next to the upstream product, and nothing that
identifies upstream may identify ANet One.

* Application id ``chat.anet.one`` (macOS bundle id, Windows AppUserModelID),
  set by the rename (:doc:`rename`); the Android shell is
  ``chat.anet.one.mobile``; release files are named
  ``ANet-One-<version>-<platform>-<arch>``. Development builds use
  ``chat.anet.one.development`` on macOS and Windows.
* Package metadata (homepage, author, Linux package maintainer) and the
  copyright line come from ``config/product.json``: ANet One, maintained by
  Agent Network (``dev@anet.chat``), homepage
  ``https://github.com/ANetResearch/ANet-One``. The About window states
  "Copyright (c) <year> Agent Network"; the upstream licence and notices stay
  in ``LICENSE`` and ``NOTICE.md``.
* Built-in plugins (``apps/anet-one-cli/packages/*-plugin``) name Agent Network,
  with the repository address, as author; ``NOTICE.md`` records that they
  derive from the upstream product. Third-party plugins keep their authors.
* Browser extension (ANet One Browser Bridge): the ``key`` in
  ``packages/desktop/resources/chrome-extension/manifest.json`` is the public
  key of an ANet One key pair, which gives the extension the id
  ``ifdgbndpogjnhlgnafldnikblijjccfj``; the desktop application accepts connections only
  from that id. The private key is not in the repository; it is kept by the
  maintainers and is needed only to sign a packaged extension. The bridge
  listens on ports 47851 to 47854, a range upstream does not use, so both
  products can run at the same time.

Language
========

The interface defaults to English (``DEFAULT_LOCALE``); Chinese and the other
languages that upstream provides remain selectable. With the preference
"follow system", the language of the operating system is used.

Bot replies (Feishu and other channels) state status in words, without emoji;
added and removed line counts keep their ``+`` and ``-`` signs.

Copy is formal and restrained in every language: no exclamation marks, no
emoji, no colloquial particles. The start page greets by time of day only
("Good morning", "下午好"), and Chinese strings address the user as 您. The
macOS permission prompts state what the application uses and when.

Files that the built-in skills create for the user (PDF, Word, Excel and
presentation files, comments and tracked changes) name "ANet One" as creator
and, when no owner is known, as author; the vendor name is not written into
them. The PDF tool ``meta.brand`` accepts ``--author``.
