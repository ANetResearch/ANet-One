import { describe, expect, it } from "vitest";
import { z } from "zod";
import { providerProvisioningEnvelopeSchema } from "../src/provider-provisioning";
import { appSettingsSchema } from "../src/validationAppSettings";

/* 账号 Provider 下线后，旧版本写入的设置字段与 Provisioning 信封仍需按兼容规则读取。 */

const legacyTeamSelection = {
  kind: "team-coding-plan",
  productId: "product-1",
  organizationId: "org-1",
  projectId: "project-1",
} as const;

// 旧版本 Target 对 accountSettings 的严格校验形状，用来确认新 Source 发出的信封仍可被它解析。
const legacyConnectionSelectionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("start-plan") }).strict(),
  z.object({ kind: z.literal("individual-coding-plan") }).strict(),
  z
    .object({
      kind: z.literal("team-coding-plan"),
      productId: z.string().min(1),
      organizationId: z.string().min(1),
      projectId: z.string().min(1),
    })
    .strict(),
]);
const legacyAccountSettingsSchema = z
  .object({
    providerFamilyDomain: z.enum(["zai", "bigmodel"]).nullable(),
    providerFamilyConnectionSelections: z
      .object({
        zai: legacyConnectionSelectionSchema.optional(),
        bigmodel: legacyConnectionSelectionSchema.optional(),
      })
      .partial(),
  })
  .strict();

function envelope(accountSettings: unknown) {
  return {
    schemaVersion: 3,
    syncId: "sync-1",
    personalConfig: {
      providerConfigRules: { providerRules: [] },
      modelConfigRules: { providerModelRules: [], manualProviderModelRules: [] },
    },
    accountSettings,
    credentials: [],
  };
}

describe("账号 Provider 下线后的设置兼容", () => {
  it("读取旧设置文件时丢弃已下线的账号字段，其余设置保留", () => {
    const settings = appSettingsSchema.parse({
      recentProjects: ["/workspace/a"],
      providerFamilyDomain: "bigmodel",
      providerFamilyDomainUpdatedAt: 1,
      providerFamilyDomainMigrated: true,
      providerFamilyConnectionSelections: { bigmodel: legacyTeamSelection },
      startPlanRecommendationDismissed: true,
    });
    expect(settings.recentProjects).toEqual(["/workspace/a"]);
    for (const key of [
      "providerFamilyDomain",
      "providerFamilyDomainUpdatedAt",
      "providerFamilyDomainMigrated",
      "providerFamilyConnectionSelections",
      "startPlanRecommendationDismissed",
    ]) {
      expect(settings).not.toHaveProperty(key);
    }
  });

  it("新版本接受旧 Source 携带账号设置的 Provisioning 信封", () => {
    const parsed = providerProvisioningEnvelopeSchema.parse(
      envelope({
        providerFamilyDomain: "zai",
        providerFamilyConnectionSelections: { bigmodel: legacyTeamSelection },
      }),
    );
    expect(parsed.accountSettings.providerFamilyDomain).toBe("zai");
  });

  it("新 Source 发送的空账号设置仍能通过旧版本 Target 的严格校验", () => {
    const accountSettings = { providerFamilyDomain: null, providerFamilyConnectionSelections: {} };
    expect(
      providerProvisioningEnvelopeSchema.parse(envelope(accountSettings)).accountSettings,
    ).toEqual(accountSettings);
    expect(legacyAccountSettingsSchema.parse(accountSettings)).toEqual(accountSettings);
  });
});
