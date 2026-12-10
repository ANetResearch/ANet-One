import { createServer } from "node:http";
import { once } from "node:events";

/** 本机 /api/v1/client/configs 替身：按 data.configs.<key> 返回公共客户端配置。 */
export async function startHelpConfigFixture(initialConfigs: Record<string, unknown> = {}) {
  let payload: unknown = { code: 0, data: { configs: initialConfigs } };
  let responseGate: ReturnType<typeof Promise.withResolvers<void>> | undefined;
  const requests: Array<{ url: string; headers: Record<string, string | string[] | undefined> }> =
    [];
  const server = createServer((req, res) => {
    if (!req.url?.startsWith("/api/v1/client/configs?")) {
      res.writeHead(404);
      res.end();
      return;
    }
    requests.push({ url: req.url, headers: req.headers });
    // 服务端刻意允许缓存；客户端 no-store 应保证新页面仍拿到新响应。
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
    });
    const body = JSON.stringify(payload);
    if (responseGate) void responseGate.promise.then(() => res.end(body));
    else res.end(body);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No fixture listener");
  return {
    origin: `http://127.0.0.1:${address.port}`,
    requests,
    holdResponses() {
      if (responseGate) throw new Error("Client config responses are already held");
      const gate = Promise.withResolvers<void>();
      responseGate = gate;
      return () => {
        responseGate = undefined;
        gate.resolve();
      };
    },
    setClientConfigs(configs: Record<string, unknown>) {
      payload = { code: 0, data: { configs } };
    },
    async close() {
      responseGate?.resolve();
      server.closeAllConnections();
      await new Promise<void>((resolveClose, reject) =>
        server.close((error) => (error ? reject(error) : resolveClose())),
      );
    },
  };
}
