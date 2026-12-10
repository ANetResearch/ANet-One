import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { createBuildTimeConfigDefines, resolveBuildTimeConfig } from "../build-time-config.mjs";

const dir = await mkdtemp(join(tmpdir(), "anet-one-build-time-config-"));
after(() => rm(dir, { recursive: true, force: true }));

async function writeDefaults(name, content) {
  const path = join(dir, name);
  await writeFile(path, typeof content === "string" ? content : JSON.stringify(content));
  return path;
}

test("没有私有默认配置也没有环境变量时自动更新关闭，发布源与在线服务地址为空", async () => {
  const config = await resolveBuildTimeConfig({}, { defaultsPath: join(dir, "missing.json") });
  assert.deepEqual(config, { autoUpdateEnabled: false, releaseFeedUrl: "", productServiceEnv: {} });
});

test("私有默认配置启用自动更新", async () => {
  const defaultsPath = await writeDefaults("defaults.json", { ANET_ONE_AUTO_UPDATE: "1" });
  assert.deepEqual(await resolveBuildTimeConfig({}, { defaultsPath }), {
    autoUpdateEnabled: true,
    releaseFeedUrl: "",
    productServiceEnv: {},
  });
});

test("环境变量优先于私有默认配置", async () => {
  const defaultsPath = await writeDefaults("override.json", { ANET_ONE_AUTO_UPDATE: "true" });
  const config = await resolveBuildTimeConfig(
    { ANET_ONE_AUTO_UPDATE: "0", ANET_ONE_RELEASE_FEED_URL: " https://updates.example.com/{channel}/latest.yml " },
    { defaultsPath },
  );
  assert.deepEqual(config, {
    autoUpdateEnabled: false,
    releaseFeedUrl: "https://updates.example.com/{channel}/latest.yml",
    productServiceEnv: {},
  });
});

test("私有默认配置格式错误时直接报错，不静默关闭", async () => {
  const defaultsPath = await writeDefaults("broken.json", "[1]");
  await assert.rejects(resolveBuildTimeConfig({}, { defaultsPath }), /必须是 JSON 对象/);
});

test("在线服务地址只写入非空项，环境变量显式为空时覆盖私有默认配置", async () => {
  const defaultsPath = await writeDefaults("services.json", {
    ANET_ONE_SHARE_SERVICE_ORIGIN: "https://share.example.com",
    ANET_ONE_SHARE_WEB_URL: "https://share.example.com/cn/share",
    ANET_ONE_REMOTE_WEB_URL: "https://remote.example.com/remote",
  });
  const config = await resolveBuildTimeConfig(
    {
      ANET_ONE_SHARE_WEB_URL: "",
      ANET_ONE_REMOTE_RELAY_WS_URL: " wss://relay.example.com/ws ",
      ANET_ONE_UNRELATED_URL: "https://other.example.com",
    },
    { defaultsPath },
  );
  assert.deepEqual(config.productServiceEnv, {
    ANET_ONE_SHARE_SERVICE_ORIGIN: "https://share.example.com",
    ANET_ONE_REMOTE_RELAY_WS_URL: "wss://relay.example.com/ws",
    ANET_ONE_REMOTE_WEB_URL: "https://remote.example.com/remote",
  });
});

test("define 以 JSON 字面量注入", () => {
  assert.deepEqual(
    createBuildTimeConfigDefines({
      autoUpdateEnabled: true,
      releaseFeedUrl: "https://updates.example.com/latest.yml",
      productServiceEnv: { ANET_ONE_SHARE_SERVICE_ORIGIN: "https://share.example.com" },
    }),
    {
      __ANET_ONE_AUTO_UPDATE_ENABLED__: "true",
      __ANET_ONE_RELEASE_FEED_URL__: '"https://updates.example.com/latest.yml"',
      __ANET_ONE_PRODUCT_SERVICE_ENV_JSON__: JSON.stringify(
        '{"ANET_ONE_SHARE_SERVICE_ORIGIN":"https://share.example.com"}',
      ),
    },
  );
});
