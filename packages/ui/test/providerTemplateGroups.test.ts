import { describe, expect, it } from "vitest";
import { splitRecommendedProviderTemplates } from "@/settings/model-provider-section/providerTemplateGroups.js";

const split = (templateIds: string[]) => {
  const { recommended, rest } = splitRecommendedProviderTemplates(
    templateIds.map((templateId) => ({ templateId })),
  );
  return {
    recommended: recommended.map((template) => template.templateId),
    rest: rest.map((template) => template.templateId),
  };
};

describe("Settings > Model providers > recommended presets", () => {
  it("lists the ANet preset first and gravitex second", () => {
    expect(split(["openai", "gravitex", "anthropic", "anet"])).toEqual({
      recommended: ["anet", "gravitex"],
      rest: ["openai", "anthropic"],
    });
  });

  it("omits the ANet preset when the model service is not configured", () => {
    expect(split(["openai", "gravitex"])).toEqual({
      recommended: ["gravitex"],
      rest: ["openai"],
    });
  });

  it("leaves the catalogue order of the other templates unchanged", () => {
    expect(split(["deepseek", "openai"])).toEqual({
      recommended: [],
      rest: ["deepseek", "openai"],
    });
  });
});
