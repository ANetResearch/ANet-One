import assert from "node:assert/strict";

export const mixedDevices = [
  { device_sid: "offline", device_mid: "12345678-offline", online: false, created_at: 1, meta: {} },
  {
    device_sid: "second",
    device_mid: "d67e89f0-other",
    online: true,
    created_at: 1,
    meta: { name: "Workstation", platform: "win32", version: "3.15.0" },
  },
  {
    device_sid: "e2e-device",
    device_mid: "e2e-mid",
    online: true,
    created_at: 1,
    meta: { name: "Alice’s MacBook", platform: "darwin", version: "3.15.0" },
  },
];

export async function setup(
  browser,
  {
    width = 390,
    height = 844,
    theme = "anet-light",
    locale = "zh-CN",
    signedIn = false,
    tokenStatus = 200,
    relayError = "AUTH_FAILED",
    // 按 SID 指定 relay 回复（"matched" / "waiting" / 错误码），用于旧 SID 接续；提供时覆盖 relayError。
    relayReplies,
    devices = mixedDevices,
    lastSid,
    expectedDeviceSid = "e2e-device",
    expectedDeviceMid = "e2e-mid",
  } = {},
) {
  const context = await browser.newContext({ viewport: { width, height }, locale });
  const page = await context.newPage();
  const errors = [];
  const traffic = {
    tokens: 0,
    sockets: 0,
    bootstraps: 0,
    lists: 0,
    authSids: [],
  };
  page.on("pageerror", (error) => errors.push(error.message));
  await context.addInitScript(
    ({ theme, signedIn, lastSid }) => {
      if (lastSid) localStorage.setItem("anet-one-web-remote-last-device-sid", lastSid);
      localStorage.setItem("anet-one-theme", theme);
      if (signedIn && !sessionStorage.getItem("e2e-seeded")) {
        sessionStorage.setItem("e2e-seeded", "1");
        localStorage.setItem("anetonejwttoken", "e2e-jwt");
      }
    },
    { theme, signedIn, lastSid },
  );
  // 受控响应挂在 context 上，同一浏览器新开的标签页也能命中；用例在 page 上的路由仍优先。
  await context.route("**/api/v1/remote/device", async (route) => {
    traffic.lists++;
    assert.equal(route.request().method(), "GET");
    assert.equal(route.request().headers().authorization, "Bearer e2e-jwt");
    await route.fulfill({ json: { code: 0, msg: "", data: devices } });
  });
  await context.route("**/api/v1/remote/token", async (route) => {
    traffic.tokens++;
    assert.equal(route.request().headers().authorization, "Bearer e2e-jwt");
    assert.deepEqual(route.request().postDataJSON(), { role: "terminal" });
    await route.fulfill({
      status: tokenStatus,
      json: { code: 0, msg: "", data: { token: "AAAAAAAAAAAAAAAAAAAAAA", expires_in: 60 } },
    });
  });
  await context.routeWebSocket(/\/api\/v1\/remote\/ws2(?:\?|$)/, (socket) => {
    traffic.sockets++;
    let authedSid;
    const url = new URL(socket.url());
    assert.equal(url.searchParams.get("mid"), expectedDeviceMid);
    assert.equal(url.searchParams.get("token"), "AAAAAAAAAAAAAAAAAAAAAA");
    socket.onMessage((raw) => {
      const message = JSON.parse(String(raw));
      if (message.type === "auth_init" && relayReplies) {
        traffic.authSids.push(message.device_sid);
        assert.ok(message.device_sid in relayReplies, `unexpected SID ${message.device_sid}`);
        const reply = relayReplies[message.device_sid];
        socket.send(
          JSON.stringify(
            reply === "matched" || reply === "waiting"
              ? {
                  type: "auth_ack",
                  device_sid: message.device_sid,
                  terminal_sid: "e2e-terminal",
                  pair_status: reply,
                }
              : { type: "error", code: reply },
          ),
        );
        authedSid = message.device_sid;
        return;
      }
      // 按 SID 回复时也回应心跳，避免 15 秒 watchdog 重建连接、重置首次 waiting 计时。
      if (message.type === "pair_status_query" && relayReplies && authedSid) {
        socket.send(
          JSON.stringify({
            type: "pair_status_ack",
            pair_status: relayReplies[authedSid] === "matched" ? "matched" : "waiting",
          }),
        );
        return;
      }
      if (message.type === "auth_init") {
        assert.equal(message.device_sid, expectedDeviceSid);
        assert.equal(message.role, undefined);
        assert.ok(message.client_ts < 253402300800);
        socket.send(
          JSON.stringify(
            relayError
              ? { type: "error", code: relayError }
              : {
                  type: "auth_ack",
                  device_sid: expectedDeviceSid,
                  terminal_sid: "e2e-terminal",
                  pair_status: "matched",
                },
          ),
        );
      }
      if (message.payload?.anet_one_type === "bootstrap-request") traffic.bootstraps++;
    });
  });
  return { page, context, errors, traffic };
}

export async function assertEventually(check, timeoutMs = 15_000) {
  for (let attempt = 0; attempt < timeoutMs / 100; attempt++) {
    if (check()) return;
    await new Promise((done) => setTimeout(done, 100));
  }
  assert.ok(check(), "condition did not become true");
}
