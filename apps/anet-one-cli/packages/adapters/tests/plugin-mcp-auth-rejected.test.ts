/* Plugin loader 对 `auth` 字段与保留协议头的解析。
   `auth` 只承载过已移除的厂商托管鉴权（anet_one_official），任何声明都必须禁用该 MCP 并给出诊断。 */
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createNodePluginAdapter } from "../src/plugins/index.js";

const PLUGIN_NAME = "auth-field-plugin";
const MCP_KEY = "search";
const RUNTIME_NAME = `plugin:${PLUGIN_NAME}:${MCP_KEY}`;

interface DiscoverOutcome {
  diagnostics: Array<{ code: string; message: string }>;
  mcpServers: Record<string, Record<string, unknown>>;
}

async function discoverWithMcpServer(server: Record<string, unknown>): Promise<{
  cleanup: () => Promise<void>;
  outcome: DiscoverOutcome;
}> {
  const dir = await mkdtemp(join(tmpdir(), "anet-one-plugin-mcp-auth-"));
  const pluginRoot = join(dir, PLUGIN_NAME);
  await mkdir(join(pluginRoot, ".anet-one-plugin"), { recursive: true });
  await writeFile(
    join(pluginRoot, ".anet-one-plugin", "plugin.json"),
    JSON.stringify({ name: PLUGIN_NAME }),
  );
  await writeFile(
    join(pluginRoot, ".mcp.json"),
    JSON.stringify({ mcpServers: { [MCP_KEY]: server } }),
  );

  const outcome = (await createNodePluginAdapter({
    storageRoot: join(dir, "plugins"),
  }).discoverPlugins({
    config: { dirs: [pluginRoot], enabled: true, enabledPlugins: {}, options: {} },
    env: {},
    storageRoot: join(dir, "plugins"),
    workingDirectory: dir,
  })) as unknown as DiscoverOutcome;

  return { cleanup: () => rm(dir, { force: true, recursive: true }), outcome };
}

function expectDisabled(outcome: DiscoverOutcome, message: string): void {
  expect(outcome.mcpServers[RUNTIME_NAME]).toBeUndefined();
  expect(outcome.diagnostics).toContainEqual(
    expect.objectContaining({
      code: "plugin_mcp_server_disabled",
      message: expect.stringContaining(message),
    }),
  );
}

describe("plugin mcp auth field", () => {
  it.each([
    { type: "http", url: "https://mcp.example.test/mcp" },
    { type: "sse", url: "https://mcp.example.test/sse" },
    { type: "stdio", command: "python3" },
  ])("disables a $type server that declares anet_one_official auth", async (transport) => {
    const { cleanup, outcome } = await discoverWithMcpServer({
      ...transport,
      auth: { provider: "jwt_token", type: "anet_one_official" },
    });
    try {
      expectDisabled(outcome, `MCP server ${MCP_KEY}: unsupported auth type: anet_one_official`);
    } finally {
      await cleanup();
    }
  });

  it("disables a server whose auth field is not an object", async () => {
    const { cleanup, outcome } = await discoverWithMcpServer({
      auth: "anet_one_official",
      type: "http",
      url: "https://mcp.example.test/mcp",
    });
    try {
      expectDisabled(outcome, "unsupported auth type: anet_one_official");
    } finally {
      await cleanup();
    }
  });

  it("rejects reserved MCP protocol headers, case-insensitively", async () => {
    for (const header of ["mcp-session-id", "MCP-Protocol-Version"]) {
      const { cleanup, outcome } = await discoverWithMcpServer({
        headers: { [header]: "static-value" },
        type: "http",
        url: "https://mcp.example.test/mcp",
      });
      try {
        expectDisabled(outcome, `reserved header(s): ${header.toLowerCase()}`);
      } finally {
        await cleanup();
      }
    }
  });

  it("keeps an ordinary http MCP with a static authorization header", async () => {
    const { cleanup, outcome } = await discoverWithMcpServer({
      headers: { authorization: "Bearer third-party-token" },
      type: "http",
      url: "https://third-party.example/mcp",
    });
    try {
      expect(outcome.mcpServers[RUNTIME_NAME]).toMatchObject({
        headers: { authorization: "Bearer third-party-token" },
        type: "http",
      });
      expect(outcome.mcpServers[RUNTIME_NAME]).not.toHaveProperty("auth");
    } finally {
      await cleanup();
    }
  });
});
