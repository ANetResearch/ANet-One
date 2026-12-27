# service-hub

主导航「专业服务」：一个入口承载全部专业服务，新增服务不增加侧栏条目。

- `useServiceEntries()`：这台电脑上可用的服务；为空时侧栏不显示入口。
- `ServiceHubPage`：目录与所选服务的页面。

新增服务：写成独立模块，导出登记项与页面，在 `app/useServiceEntries.tsx` 中按可用性加入。
