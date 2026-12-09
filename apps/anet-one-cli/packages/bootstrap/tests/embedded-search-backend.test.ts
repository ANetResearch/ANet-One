import { describe, expect, it } from "vitest";
import { resolveDefaultEmbeddedSearchBackend } from "../src/app/embedded-search-backend.js";

describe("resolveDefaultEmbeddedSearchBackend", () => {
  it("uses bundled bfs, ugrep, and ripgrep paths by default", () => {
    expect(
      resolveDefaultEmbeddedSearchBackend({
        env: {
          ANET_ONE_BFS_BINARY: "/opt/anet-one/tools/bfs/bfs",
          ANET_ONE_RG_BINARY: "/opt/anet-one/tools/ripgrep/rg",
          ANET_ONE_UGREP_BINARY: "/opt/anet-one/tools/ugrep/ugrep",
        },
      }),
    ).toEqual({
      kind: "native-binaries",
      findCommand: "/opt/anet-one/tools/bfs/bfs",
      grepCommand: "/opt/anet-one/tools/ugrep/ugrep",
      rgCommand: "/opt/anet-one/tools/ripgrep/rg",
    });
  });

  it("falls back to bfs, ugrep, and rg command names when bundled paths are unavailable", () => {
    expect(resolveDefaultEmbeddedSearchBackend({ env: {} })).toEqual({
      kind: "native-binaries",
      findCommand: "bfs",
      grepCommand: "ugrep",
      rgCommand: "rg",
    });
  });

  it("preserves the explicit internal CLI compatibility override", () => {
    expect(
      resolveDefaultEmbeddedSearchBackend({
        env: { ANET_ONE_EMBEDDED_SEARCH_COMMAND: "/tmp/anet-one-test" },
      }),
    ).toEqual({
      kind: "internal-cli",
      command: "/tmp/anet-one-test",
      args: ["__internal-search"],
    });
  });
});
