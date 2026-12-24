# Sphinx configuration for the ANet One guide published on GitHub Pages
# (https://anetresearch.github.io/ANet-One/guide/). It builds docs/anet/guide.rst
# alone, in English and, through docs/anet/locale, in Simplified Chinese.
#
#   SPHINX_LANGUAGE=zh_CN python3 -m sphinx -b html -c docs/anet/pages docs/anet <out>
import os

_docs = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
project = "ANet One"
author = "ANet Research"
copyright = "2026, ANet Research"
release = "5.0.0"
language = os.environ.get("SPHINX_LANGUAGE") or "en"
locale_dirs = [os.path.join(_docs, "locale")]
gettext_compact = False
gettext_additional_targets = ["literal-block"]
root_doc = "guide"
include_patterns = ["guide.rst"]
source_suffix = {".rst": "restructuredtext"}
templates_path = [os.path.join(os.path.dirname(__file__), "_templates")]
html_theme = "sphinx_rtd_theme"
html_static_path = [os.path.join(_docs, "_static")]
html_css_files = ["anet.css"]
html_title = "ANet One guide"
html_show_sourcelink = False
html_copy_source = False
html_theme_options = {
    "navigation_depth": 3,
    "collapse_navigation": False,
    "style_external_links": True,
}
