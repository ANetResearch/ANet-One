import { afterEach, describe, expect, it, vi } from "vitest";
import { ALL_PROTECTIONS_ON, setProtectionState } from "@anet-one/shared";
import { createNodeHttpClientAdapter } from "../src/http/index.js";
import { DefaultLogRedactor } from "../src/logging/index.js";
import { sanitizeModelNetworkHeaders } from "../src/model/runner-network-headers.js";

/* Settings > Security and control (docs/anet/control.rst): secret redaction in local logs and the
   model input and output record, and the public-egress check of the HTTP client, on and off. */

afterEach(() => {
  setProtectionState(ALL_PROTECTIONS_ON);
  vi.unstubAllGlobals();
});

const record = { provider: "custom", apiKey: "fake-api-key-0009", detail: { token: "fake-0010" } };
const headers = { Authorization: "Bearer fake-bearer-0011", "content-type": "application/json" };

describe("secret redaction", () => {
  it("on: replaces credentials in log records and recorded headers", () => {
    const redacted = JSON.stringify(new DefaultLogRedactor().redact(record));
    expect(redacted).not.toContain("fake-api-key-0009");
    expect(redacted).not.toContain("fake-0010");
    expect(sanitizeModelNetworkHeaders(headers)).toEqual({
      authorization: "[redacted]",
      "content-type": "application/json",
    });
  });

  it("off: writes them as they are", () => {
    setProtectionState({ secretRedaction: false });
    expect(new DefaultLogRedactor().redact(record)).toEqual(record);
    expect(sanitizeModelNetworkHeaders(headers)).toEqual({
      authorization: "Bearer fake-bearer-0011",
      "content-type": "application/json",
    });
  });
});

describe("private-network protection of public egress requests", () => {
  const metadataLookup = async () => [{ address: "169.254.169.254", family: 4 }];

  it("on: refuses a host that resolves to a non-public address", async () => {
    const fetchMock = vi.fn(async () => new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const adapter = createNodeHttpClientAdapter({ dnsLookup: metadataLookup });
    await expect(
      adapter.request({ egressPolicy: "public", url: "https://metadata.example/latest" }),
    ).rejects.toMatchObject({ code: "egress_blocked" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("off: sends the request", async () => {
    setProtectionState({ privateNetworkGuard: false });
    const fetchMock = vi.fn(async () => new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const adapter = createNodeHttpClientAdapter({ dnsLookup: metadataLookup });
    await expect(
      adapter.request({ egressPolicy: "public", url: "https://metadata.example/latest" }),
    ).resolves.toMatchObject({ status: 200 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
