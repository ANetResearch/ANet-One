import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolveANetOneProductServices } from "../shared/src/anetOneProduct.js";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const REPO_ROOT = resolve(HERE, "../..");
const { version } = JSON.parse(readFileSync(resolve(REPO_ROOT, "package.json"), "utf8"));

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, REPO_ROOT, ""), ...process.env };
  const anetOneEnv =
    env.ANET_ONE_ENV?.trim().toLowerCase() === "production" ? "production" : "test";
  // 分享 API 源来自产品配置 ANET_ONE_SHARE_SERVICE_ORIGIN；为空时页面与分享 API 同源部署。
  const shareServiceOrigin = resolveANetOneProductServices(env).shareServiceOrigin;

  return {
    root: resolve(HERE),
    base: "/cn/share/",
    // Share 复用 Web 的 material-icons 素材，但不复制完整 Web 源码/依赖。
    // 这样 dev:web-share 与 Docker 生产构建都从同一份 public 资源读取图标。
    publicDir: resolve(REPO_ROOT, "packages/web/public"),
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        { find: "@", replacement: resolve(REPO_ROOT, "packages/ui/src") },
        // Docker 只给 web-share 安装依赖，复用的 Web/UI 源文件找不到同级依赖链接。
        // 根入口必须精确匹配，避免把 shared/mcp-apps 等子路径改写成 index.ts/mcp-apps。
        {
          find: /^@anet-one\/shared$/,
          replacement: resolve(REPO_ROOT, "packages/shared/src/index.ts"),
        },
        // Bugfix：message.tsx 的文件链接菜单静态引用 useWorkspaceServices / file-menu，二者值导入
        // @anet-one/rpc，分享只读时间线因此带上 rpc；镜像未安装它，Docker 构建解析失败。rpc 无三方依赖，
        // 分享页没有 services 时也不会走到该分支，所以直接指向源码（Dockerfile 同步复制 rpc/src）。
        {
          find: /^@anet-one\/rpc$/,
          replacement: resolve(REPO_ROOT, "packages/rpc/src/index.ts"),
        },
        // Bugfix：shared/app-control 值导入 session-control 契约；镜像只复制该包源码（唯一三方依赖 zod 已由 shared
        // 安装），未登记别名时 Docker 构建解析失败。
        {
          find: /^@anet-one\/session-control\/contracts$/,
          replacement: resolve(REPO_ROOT, "packages/session-control/src/contract.ts"),
        },
        // Share 镜像不安装 @anet-one/ui（它会带入 services 闭包），子路径导入必须显式指向源码。
        {
          find: "@anet-one/ui/useTheme",
          replacement: resolve(REPO_ROOT, "packages/ui/src/useTheme.ts"),
        },
        // 只读时间线的协议子路径同时是 shareBuildBoundary 守卫的准入声明。
        {
          find: "@anet-one/shared/anet-one-protocol-v4",
          replacement: resolve(REPO_ROOT, "packages/shared/src/anet-one-protocol-v4/index.ts"),
        },
        // Bugfix：test-ids 改为只从子路径导入后，reasoning.tsx、ToolSummaryRow.tsx 等 share 闭包
        // 文件引用了它；镜像没有 packages/ui 的依赖链接，未登记别名时 Docker 构建解析失败。
        {
          find: "@anet-one/shared/test-ids",
          replacement: resolve(REPO_ROOT, "packages/shared/src/test-ids.ts"),
        },
        {
          find: "@anet-one/ui/conversation-share-readonly",
          replacement: resolve(REPO_ROOT, "packages/share-ui/src/index.ts"),
        },
      ],
    },
    define: {
      __ANET_ONE_VERSION__: JSON.stringify(version),
      __ANET_ONE_COMMIT__: JSON.stringify(env.ANET_ONE_COMMIT || "unknown"),
      __ANET_ONE_ENV__: JSON.stringify(anetOneEnv),
      "import.meta.env.VITE_ANET_ONE_SHARE_SERVICE_ORIGIN": JSON.stringify(shareServiceOrigin),
    },
    build: {
      outDir: resolve(REPO_ROOT, "packages/web-share/dist"),
      emptyOutDir: true,
      sourcemap: mode === "production" ? "hidden" : true,
    },
  };
});
