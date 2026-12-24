/**
 * task-screen 模块合同：任务界面——标题栏与任务菜单、对话的折叠句、请求、药丸行、排队行、单一按钮的
 * 输入框，以及「新任务」与「运行位置」。
 *
 * 控件只在它依赖的服务存在时出现，从不以停用状态加一句缺少版本的说明出现。
 */

/** Services that controls of the task screen depend on; a control is absent while its service is. */
export interface TaskScreenCapabilities {
  /** Steering of the running turn: *Stop and send* and "Will be read at the next step.". */
  readonly steering: boolean;
  /** Delegation to another computer (`delegateTask`): *Move to another computer…*. */
  readonly delegation: boolean;
  /** Handover between devices: *Continue on phone*, *Open on {computer}*. */
  readonly handover: boolean;
  /** A second agent's review of a result: *Second opinion*. */
  readonly secondOpinion: boolean;
}
