import { describe, expect, it } from "vitest";
import { resourcePath } from "./routes.ts";

const SITE = "1978123456789012480";
const DEP = "1978123456789012481";

describe("resourcePath", () => {
  it.each([
    ["anet-one-site://usage", "/api/v1/sites/usage"],
    ["anet-one-site://plans", "/api/v1/sites/plans"],
    ["anet-one-site://sites", "/api/v1/sites"],
    ["anet-one-site://sites?cursor=", "/api/v1/sites"],
    [
      "anet-one-site://sites?cursor=a%2Fb&limit=20",
      "/api/v1/sites?cursor=a%2Fb&limit=20",
    ],
    [`anet-one-site://sites/${SITE}`, `/api/v1/sites/${SITE}`],
    [
      `anet-one-site://sites/${SITE}/deployments?cursor=x`,
      `/api/v1/sites/${SITE}/deployments?cursor=x`,
    ],
    [
      `anet-one-site://sites/${SITE}/deployments/${DEP}`,
      `/api/v1/sites/${SITE}/deployments/${DEP}`,
    ],
    [`anet-one-site://sites/${SITE}/cover`, `/api/v1/sites/${SITE}/cover`],
    [`anet-one-site://sites/${SITE}/analytics`, `/api/v1/sites/${SITE}/analytics`],
    [
      `anet-one-site://sites/${SITE}/analytics?range=30d`,
      `/api/v1/sites/${SITE}/analytics?range=30d`,
    ],
    [
      `anet-one-site://sites/analytics/pv24h?siteIds=${SITE},${DEP}`,
      `/api/v1/sites/analytics/pv24h?siteIds=${SITE}%2C${DEP}`,
    ],
    [
      `anet-one-site://sites/${SITE}/deployments/${DEP}/logs?offset=12`,
      `/api/v1/sites/${SITE}/deployments/${DEP}/logs?offset=12`,
    ],
  ])("maps %s", (uri, path) => {
    expect(resourcePath(uri)).toBe(path);
  });

  it.each([
    "anet-one-site://other",
    "https://sites/1",
    "anet-one-site://usage?cursor=1",
    "anet-one-site://plans?limit=1",
    "anet-one-site://plans/free",
    "anet-one-site://sites/abc",
    "anet-one-site://sites/0123",
    "anet-one-site://sites/1/deployments/2/logs/extra",
    "anet-one-site://sites/1/cover/2",
    "anet-one-site://sites/1/cover?offset=1",
    "anet-one-site://sites/1/settings",
    "anet-one-site://sites/1/deployments/2/logs?offset=-1",
    "anet-one-site://sites?limit=1e3",
    "anet-one-site://sites?cursor=a&cursor=b",
    "anet-one-site://sites/1/deployments/2?offset=1",
    "anet-one-site://user@sites",
    "anet-one-site://sites/..%2Fusage",
    "anet-one-site://sites/1/analytics?range=1y",
    "anet-one-site://sites/1/analytics?offset=1",
    "anet-one-site://sites/1/analytics/pages",
    "anet-one-site://sites/analytics",
    "anet-one-site://sites/analytics/pv24h?siteIds=1,abc",
    `anet-one-site://sites/analytics/pv24h?siteIds=${Array(21).fill("1").join(",")}`,
    "anet-one-site://sites/analytics/pv24h?range=24h",
    "not a uri",
  ])("rejects %s", (uri) => {
    expect(resourcePath(uri)).toBeUndefined();
  });
});
