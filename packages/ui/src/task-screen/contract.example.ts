/**
 * task-screen 标准用法：控件只在服务存在时出现。没有转向（steering）服务时，输入框的按钮菜单
 * 不含 Stop and send。
 */
import type { TaskScreenCapabilities } from "@/task-screen/index.js";

export function exampleComposerMenuItems(capabilities: TaskScreenCapabilities): readonly string[] {
  return capabilities.steering ? ["send", "stop-and-send"] : ["send"];
}
