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

Language
========

The interface defaults to English (``DEFAULT_LOCALE``); Chinese and the other
languages that upstream provides remain selectable. With the preference
"follow system", the language of the operating system is used.
