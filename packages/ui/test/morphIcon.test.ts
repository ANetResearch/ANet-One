import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LucideProvider } from "lucide-react";
import { describe, expect, it } from "vitest";
import { MorphIcon } from "@/components/ui/morph-icon.js";

/* 状态图标（components/ui/morph-icon.tsx）：类名、线宽与无障碍属性与 lucide-react 图标一致。 */

function render(element: Parameters<typeof renderToStaticMarkup>[0]): string {
  return renderToStaticMarkup(element);
}

describe("MorphIcon", () => {
  it("renders the icon with the lucide-react class names and stroke", () => {
    const html = render(createElement(MorphIcon, { icon: "check", className: "size-4" }));
    expect(html).toContain('class="lucide lucide-check size-4"');
    expect(html).toContain('stroke-width="2"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-morph-icon="check"');
    expect(html).toMatch(/<path d="M[^"]+"/);
  });

  it("derives both lucide-react class names for numbered and custom icons", () => {
    expect(render(createElement(MorphIcon, { icon: "maximize" }))).toContain(
      'class="lucide lucide-maximize2 lucide-maximize-2"',
    );
    expect(render(createElement(MorphIcon, { icon: "panelRightExpanded" }))).toContain(
      'class="lucide lucide-panel-right-expanded lucide-PanelRightExpanded"',
    );
  });

  it("takes the default stroke width from LucideProvider", () => {
    const html = render(
      createElement(LucideProvider, {
        strokeWidth: 1.5,
        children: createElement(MorphIcon, { icon: "copy" }),
      }),
    );
    expect(html).toContain('stroke-width="1.5"');
  });

  it("exposes an accessible name only when a label is given", () => {
    const html = render(createElement(MorphIcon, { icon: "eye", label: "Show value" }));
    expect(html).toContain('role="img"');
    expect(html).toContain("<title>Show value</title>");
    expect(html).not.toContain("aria-hidden");
  });
});
