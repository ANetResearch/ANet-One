import { describe, expect, it } from "vitest";
import { DEFAULT_LISTEN_HOST, isLoopbackHost, resolveListenHost } from "../src/listenHost.js";

describe("resolveListenHost", () => {
  it("listens on the loopback address when no host is given", () => {
    expect(resolveListenHost(undefined, undefined)).toEqual({ host: DEFAULT_LISTEN_HOST });
    expect(resolveListenHost("  ", undefined)).toEqual({ host: "127.0.0.1" });
  });

  it("keeps an explicit loopback host without a warning", () => {
    for (const host of ["127.0.0.1", "localhost", "::1", "127.0.0.2"]) {
      expect(resolveListenHost(host, undefined)).toEqual({ host });
    }
  });

  it("warns when an explicit non-loopback host has no access token", () => {
    const resolution = resolveListenHost("0.0.0.0", undefined);
    expect(resolution.host).toBe("0.0.0.0");
    expect(resolution.warning).toContain("without an access token");
  });

  it("does not warn when an access token protects a non-loopback host", () => {
    expect(resolveListenHost("0.0.0.0", "token")).toEqual({ host: "0.0.0.0" });
  });

  it("recognises loopback addresses", () => {
    expect(isLoopbackHost("LOCALHOST")).toBe(true);
    expect(isLoopbackHost("[::1]")).toBe(true);
    expect(isLoopbackHost("192.168.1.2")).toBe(false);
    expect(isLoopbackHost("::")).toBe(false);
  });
});
