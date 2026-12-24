# Sphinx configuration for the ANet One documentation.

project = "ANet One"
copyright = "2026, ANet Research"
author = "ANet Research"
release = "5.0.1"
version = "5.0"

extensions = [
    "sphinx.ext.autosectionlabel",
]
autosectionlabel_prefix_document = True

exclude_patterns = ["_build", "pages", "locale"]

html_theme = "sphinx_rtd_theme"
html_static_path = ["_static"]
html_css_files = ["anet.css"]
html_title = "ANet One 5.0"
html_theme_options = {
    "navigation_depth": 3,
    "collapse_navigation": False,
    "style_external_links": True,
}
