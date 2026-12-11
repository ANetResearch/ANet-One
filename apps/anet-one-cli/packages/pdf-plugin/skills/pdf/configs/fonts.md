# Font System

## Font Stacks (by pipeline)

### Creative Pipeline (Playwright / HTML)

Rendering is offline: the renderers load only local files, so fonts come from the fonts installed on the machine (system CJK fonts, or fonts the environment setup installed from a configured `ANET_ONE_FONT_BASE_URL`). Do not add `<link>` or `@import` to a web font service; it is blocked and the stack falls through to the next installed family. To use a face that is not installed, embed it as a `data:` `@font-face` under a license that permits it.

#### Variable Font (for Tension Typesetting)

When `tension_score` is used on `Glass_Canvas`, the engine uses `font-variation-settings: 'wght' <value>` for smooth, non-discrete weight transitions. This needs a variable font in the stack (for example an installed **Inter Variable**); with a static font the weight snaps to the nearest installed weight.

| Variable | Stack | Usage |
|----------|-------|-------|
| `--font-sans` | Inter, Noto Sans SC, Noto Sans CJK SC, Source Han Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Helvetica Neue, Arial, Apple Color Emoji, Segoe UI Emoji, sans-serif | Body text, UI elements, stats |
| `--font-serif` | Playfair Display, Noto Serif SC, Noto Serif CJK SC, Source Han Serif SC, Songti SC, SimSun, Cormorant Garamond, Georgia, Apple Color Emoji, serif | Hero text, editorial headlines |
| `--font-mono` | SF Mono, Consolas, Apple Color Emoji, monospace | Floating meta, timestamps, codes |

### Report Pipeline (ReportLab)

ReportLab requires registered fonts. CJK support via `UniSong` / `UniHei` (built into reportlab.lib.fonts):

```python
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
pdfmetrics.registerFont(UnicodeCIDFont('STSong-Light'))  # Song-ti (serif-like)
# Use 'STSong-Light' for body, headings
```

> **⚠️ ReportLab CANNOT render emoji.** If content has emoji, route to Creative pipeline.

### Academic Pipeline (Tectonic / LaTeX)

CJK support via `ctex` package:
```latex
\usepackage{ctex}  % Auto-selects appropriate CJK fonts
```

For manual font selection:
```latex
\setCJKmainfont{Noto Serif CJK SC}
\setCJKsansfont{Noto Sans CJK SC}
```

> **⚠️ LaTeX silently drops emoji characters.** If content has emoji, route to Creative pipeline.

## Emoji Font Fallback

All Creative pipeline font stacks include emoji fallback:
- **macOS**: `Apple Color Emoji` (system default, full color emoji)
- **Windows**: `Segoe UI Emoji`
- **Linux**: `Noto Color Emoji` (install: `apt install fonts-noto-color-emoji`)

Chromium (used by Playwright) on macOS renders emoji natively — no extra configuration needed.

## CJK Font Weight Guide

| Weight Value | Inter Equivalent | Noto Sans SC Name | Usage |
|-------------|------------------|-------------------|-------|
| 300 | Light | Light | Subtitles, captions, meta text |
| 400 | Regular | Regular | Body text |
| 500 | Medium | Medium | Semi-emphasis |
| 700 | Bold | Bold | Headlines, emphasis |
| 900 | Black | Black | Hero text, stat numbers |

> **Tip**: Noto Sans SC weights 300–900 cover most use cases. Check that at least 400 and 700 are installed (`fc-list :lang=zh`); otherwise the browser synthesizes bold.

## Font Size Scale

Recommended type scale (base: 16px body):

| Role | Size | Weight | Line-Height |
|------|------|--------|-------------|
| Page Ghost Number | 240px | 900 | 1.0 |
| Hero (large) | clamp(48px, 10vw, 110px) | 900 | 0.88 |
| Hero (serif thin) | clamp(48px, 10vw, 110px) | 100 | 0.88 |
| Stat Number | clamp(32px, 5vw, 56px) | 900 | 0.9 |
| Section Title | 24px | 800 | 1.2 |
| Subsection | 20px | 700 | 1.3 |
| Body | 16px | 400 | 1.6–1.7 |
| Caption | 14px | 400 | 1.5 |
| Floating Meta | 10px | 400 (mono) | 1.4 |
| Stat Label | 11px | 400 | 1.2 |
