# lieflat

ANet One 的图表与数据表一律按 lieflat-charts（https://github.com/larashero3-dotcom/lieflat-charts）的视觉语法绘制。
lieflat-charts 以模板与令牌分发（`mono-tokens.js`、`templates/*-gallery.html`），不是 npm 包；本模块把其中用到的
模板按 React + SVG 重写，令牌映射到 ANet One 的主题变量，不引入任何图表运行时依赖。

| 组件 | lieflat 模板 | 用途 |
|---|---|---|
| `HairlineChart` | F2 Hairline Line、F1 Rung Bars（极窄时为 L3 发丝棒）、F8 Plumb Scatter | 折线、柱、散点；分类轴或数值轴；线性或对数 |
| `TickDonut` | F4 Tick Donut | 100% 构成（一刻 = 1%） |
| `TickBar` | F5 Tick Rows / F11 Tick Gauge 的横向形态 | 读数条与构成条 |
| `HeatDot` | L17 Calendar Heat / F10 Dot Heat | 日历热力的单元 |
| `LedgerTable` 等 | 报告模板的 `table.log` | 数据表的规则与排版 |
| `SeriesSwatch` | 图例色标 | 与图中画法一致的线型、点形或刻度 |

令牌（`domain/tokens.ts`）：墨 `--color-foreground`、次级 `--color-foreground-subtle`、辅助 `--color-foreground-subtlest`、
网格 `--color-border`、6 级灰阶 `--color-usage-chart-1..6`、强调色 `--anet-emphasis`（缺省 `#E60000`）。

不变量：

- 颜色只取主题变量；序列按灰阶区分，并同时带线型与点形（或刻度），身份从不只靠颜色。
- 品牌红每张图至多一个主角（峰值、领先项），且旁边有文字说明它是什么；从不表示状态。
- 数值与视觉成正比：柱从 0（对数轴从下限）起画、不断轴；点面积按平方根换算；份额按最大余数法分成整数刻。
- 抖动只用确定性的 `lieflatJitter`，同一份数据每次渲染完全相同（实时追加时不闪）。
- 动效：新出现的单位淡入 250 毫秒、悬停过渡 150 毫秒，曲线 `cubic-bezier(0.22, 1, 0.36, 1)`，减少动态效果时关闭。
- 组件不读 i18n、不格式化日期：文字、数值格式与无障碍名称都由调用方传入。
- 非迷你形态的图可聚焦：左右键逐点（环为逐段）读数，Home / End 到两端，Esc 收起；读数进入礼貌播报区。
- 账本表只加规则与排版（表头实线、行间点线、数字右对齐），不改各表的行高、滚动与交互。
