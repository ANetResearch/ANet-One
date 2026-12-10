/**
 * 构建期开关：为真时安装包使用 Preview 身份，而后端环境仍由 `ANET_ONE_ENV` 单独决定。
 * 典型用法是 `ANET_ONE_ENV=production ANET_ONE_PREVIEW_IDENTITY=1`，得到一个连接生产后端、
 * 可与正式版并排安装的 `ANet One Preview`。
 */
export const ANET_ONE_PREVIEW_IDENTITY_ENV = "ANET_ONE_PREVIEW_IDENTITY";

const PRODUCTION_IDENTITY = Object.freeze({
  flavor: "production",
  appId: "chat.anet.one",
  productName: "ANet One",
  // 安装包文件名的前缀。productName 含空格，文件名不用它（ANet-One-<version>-...）。
  artifactBaseName: "ANet-One",
  linuxExecutableName: "anet-one",
  linuxPackageName: "anet-one",
  cuaHelperInstallVariant: null,
});

const PREVIEW_IDENTITY = Object.freeze({
  flavor: "preview",
  appId: "chat.anet.one.preview",
  productName: "ANet One Preview",
  artifactBaseName: "ANet-One-Preview",
  linuxExecutableName: "anet-one-preview",
  linuxPackageName: "anet-one-preview",
  cuaHelperInstallVariant: "preview",
});

export const desktopProductIdentities = Object.freeze({
  production: PRODUCTION_IDENTITY,
  preview: PREVIEW_IDENTITY,
});

function normalizeDesktopANetOneEnv(env) {
  return env.ANET_ONE_ENV?.trim().toLowerCase() === "production" ? "production" : "test";
}

/**
 * 开关只有一种开启拼写 `1`（`0` / 空 = 关闭），与 CI workflow 规则和 release 门的
 * `$ANET_ONE_PREVIEW_IDENTITY == "1"` 精确比较保持同一套语义。其它拼写在构建期直接失败，
 * 避免 `true` 之类在 YAML 路由层漏匹配、却在脚本层被当成开启，把 Preview 包打进生产验收目录。
 */
export function isPreviewIdentityRequested(env = process.env) {
  const value = env[ANET_ONE_PREVIEW_IDENTITY_ENV]?.trim() ?? "";
  if (value === "1") {
    return true;
  }
  if (value === "" || value === "0") {
    return false;
  }
  throw new Error(
    `invalid ${ANET_ONE_PREVIEW_IDENTITY_ENV}=${env[ANET_ONE_PREVIEW_IDENTITY_ENV]}; expected 1 or 0`,
  );
}

/**
 * 产品身份（flavor）与后端环境（`ANET_ONE_ENV`）是两个轴：
 * - `ANET_ONE_ENV=test` 一律是 Preview，测试后端不能顶着正式 `ANet One` 身份覆盖用户的正式安装；
 * - `ANET_ONE_ENV=production` 默认是正式身份，显式 `ANET_ONE_PREVIEW_IDENTITY=1` 时改用 Preview 身份。
 * 未知 `ANET_ONE_ENV` 继续按 test 处理，和共享层 normalizeANetOneEnv 的 fail-safe 默认值一致。
 */
export function resolveDesktopProductFlavor(env = process.env) {
  if (isPreviewIdentityRequested(env)) {
    return "preview";
  }
  return normalizeDesktopANetOneEnv(env) === "production" ? "production" : "preview";
}

export function resolveDesktopProductIdentity(env = process.env) {
  return desktopProductIdentities[resolveDesktopProductFlavor(env)];
}

/**
 * 产物文件名后缀标记的是后端环境而不是身份：`_TEST` 只出现在测试后端的安装包上。
 * 生产后端的 Preview 包靠 artifactBaseName（`ANet-One-Preview-<version>-...`）与正式包区分。
 */
export function resolveDesktopArtifactSuffix(env = process.env) {
  return normalizeDesktopANetOneEnv(env) === "test" ? "_TEST" : "";
}

/**
 * 返回 Windows Shell 使用的 AppUserModelId。
 *
 * 打包态必须复用 electron-builder 的 appId，否则快捷方式里的 AUMID、开始菜单索引
 * 和运行中的 Electron 进程会被 Windows 视为三个不同的应用。开发态使用独立身份（与 macOS
 * 开发包的 bundle id 相同），避免本地调试快捷方式和正式/Preview 安装包互相污染。
 */
export function resolveWindowsAppUserModelIdForFlavor(flavor, runtime = { isPackaged: true }) {
  if (runtime.isPackaged === false) {
    return "chat.anet.one.development";
  }
  return desktopProductIdentities[flavor === "preview" ? "preview" : "production"].appId;
}

export function resolveWindowsAppUserModelId(env = process.env, runtime = { isPackaged: true }) {
  return resolveWindowsAppUserModelIdForFlavor(resolveDesktopProductFlavor(env), runtime);
}
