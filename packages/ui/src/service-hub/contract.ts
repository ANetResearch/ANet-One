import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** 服务目录中的一项。新增服务只需在 useServiceEntries 中登记，侧栏不再加入口。 */
export interface ServiceEntry {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly titleId: string;
  readonly descriptionId: string;
  render(): ReactNode;
}
