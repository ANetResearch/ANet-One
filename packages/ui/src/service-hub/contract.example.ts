/** service-hub 登记示例：一项服务提供图标、文案 id 与页面。 */
import type { ServiceEntry } from "./contract.js";

export const exampleTitles = (entries: readonly ServiceEntry[]): readonly string[] =>
  entries.map((entry) => entry.titleId);
