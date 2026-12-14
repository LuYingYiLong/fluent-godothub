# GodotHub Desktop 设计系统

本文记录当前客户端已经形成的设计语言，并给新页面提供可执行的使用规则。它描述的是项目现状和约定，不代表 GodotHub 官网或 Element Plus 的官方规范。

## 1. 定位与原则

界面以作品内容为主角，桌面应用外壳提供稳定的导航和操作位置。大面积背景保持安静；作品封面、游戏画面和社区地球负责呈现视觉重点。界面同时支持浅色与深色模式，并在不同窗口宽度下保持可用。

设计语言由四层组成：

| 层 | 职责 | 当前来源 |
| --- | --- | --- |
| 语义变量 | 定义浅深色下的颜色与表面含义 | [`base.css`](../src/renderer/src/assets/base.css) |
| 控件适配 | 把语义变量映射到 Element Plus，并设置控件状态 | [`element-theme.css`](../src/renderer/src/assets/element-theme.css) |
| 产品组件 | 组合控件形成作品、设置、播放器等业务模块 | [`components/`](../src/renderer/src/components/) |
| 页面与动效 | 安排信息层级、滚动区域、路由过渡 | [`views/`](../src/renderer/src/views/)、[`page-transition.css`](../src/renderer/src/assets/page-transition.css) |

`main.ts` 当前依次引入 Element Plus 基础样式、暗色变量、控件适配、语义变量和页面过渡。CSS 自定义属性在使用时解析，因此适配层可以引用后续在 `base.css` 定义的 `--ds-*` 变量。修改引入顺序时，应重新检查浅深色模式的实际结果。

## 2. 变量分层与命名

- `--ds-*` 是客户端的语义变量。新页面的产品样式优先使用这一层，不直接写某个主题的颜色值。
- `--el-*` 是 Element Plus 的控件变量。在 `element-theme.css` 中建立全局映射；组件内只覆盖该组件确实需要的控件变量，例如作品卡的 `--el-card-padding: 0`。
- `.组件名__元素`、`.组件名--状态` 是组件样式。页面样式留在页面内；跨页面重复且语义相同的规则再提取。
- `--glass-noise` 是当前磨砂效果的内部实现变量，不作为通用颜色变量使用。
- 颜色变量描述用途，例如“次要文字”或“强调色上的文字”。不要用 `blue-500` 一类外观名称表达产品语义。

下面的颜色表列出当前实现值。八位十六进制颜色的末两位是透明度；表中的“保留”表示当前已定义、尚未被渲染器样式引用。

### 2.1 强调色与文字

| 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- |
| `--ds-accent-fill-color-default` | `#0067c0` | `#4cc2ff` | 主要操作和强调填充 |
| `--ds-accent-fill-color-secondary` | `#1975c5` | `#4cc2ffe6` | 强调色的次级状态 |
| `--ds-accent-text-fill-color-primary` | `#003e92` | `#99ebff` | 浅背景上的强调文字、链接 |
| `--ds-accent-text-fill-color-secondary` | `#001a68` | `#99ebff` | 强调文字的次级状态 |
| `--ds-text-color-primary` | `#000000e4` | `#fff` | 标题、正文、重要数据 |
| `--ds-text-color-secondary` | `#0000009e` | `#ffffffc5` | 说明、辅助数据、占位信息 |
| `--ds-text-color-disabled` | `#0000005c` | `#ffffff5c` | 禁用文字 |
| `--ds-text-on-accent-color-primary` | `#fff` | `#000` | 强调填充上的文字和图标 |
| `--ds-text-on-accent-color-disabled` | `#fff` | `#ffffff87` | 禁用的强调按钮图标 |

选择规则：正文用主文字色；辅助说明用次要文字色；可点击链接用强调文字色；实心强调按钮的前景色用 `text-on-accent`。不要把浅色模式的白字直接固定在深色模式的亮蓝按钮上。

### 2.2 背景、卡片与浮层

| 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- |
| `--ds-solid-bg-color-base` | `#f0f0f0` | `#202020` | 页面基础背景，映射到 `--el-bg-color-page` |
| `--ds-layer-bg-color-default` | `#ffffff` | `#3a3a3a4d` | 浮层背景，映射到 `--el-bg-color-overlay` |
| `--ds-layer-bg-color-alt` | `#ffffff` | `#ffffff0d` | 浮层的备选底色 |
| `--ds-card-bg-color-default` | `#ffffffb3` | `#ffffff0d` | 默认卡片的基础色 |
| `--ds-card-bg-color-secondary` | `#f6f6f680` | `#ffffff08` | 次级卡片或内容区域 |
| `--ds-card-bg-mix` | `80%` | `20%` | 全局 `.el-card` 背景混合比例 |
| `--ds-card-border-color-default` | `#0000000f` | `#00000019` | 默认卡片边界 |
| `--ds-card-border-color-default-solid` | `#ebebeb` | `#1c1c1c` | 卡片标题分隔线 |
| `--ds-surface-border-color-default` | `#75757566` | `#75757566` | 预留的普通表面边界，当前未引用 |
| `--ds-surface-border-color-flyout` | `#0000000f` | `#0003` | 弹出表面的边界 |
| `--ds-control-on-image-fill-color-default` | `#1c1c1cb3` | `#ffffffc9` | 图片上操作按钮的底色 |
| `--ds-control-on-image-fill-color-secondary` | `#1c1c1ccb` | `#ffffffcd` | 图片上操作按钮的次级底色 |

当前 `.el-card` 全局使用半透明背景、16px 模糊和可选噪声。请把它视作**当前默认实现**，不要据此给所有内容叠加噪声。作品封面旁的密集文字、表单和表格需要先确认可读性，再决定背景是否透出。图片上的操作使用现有 `.button--on-image` 模式，其尺寸为 32 × 32px。

### 2.3 控件与交互状态

| 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- |
| `--ds-control-fill-default-color` | `#ffffffb3` | `#ffffff0f` | 默认控件填充 |
| `--ds-control-fill-secondary-color` | `#f9f9f980` | `#ffffff15` | 次级控件填充 |
| `--ds-control-fill-tertiary-color` | `#f9f9f94d` | `#ffffff08` | 更轻的控件填充 |
| `--ds-control-border-color-default` | `#0000000f` | `#ffffff12` | 默认控件边界 |
| `--ds-control-border-color-secondary` | `#00000029` | `#ffffff18` | 较明显的控件边界 |
| `--ds-control-edge-highlight` | `transparent` | `#ffffff12` | 实心按钮顶部的轻微高光 |
| `--ds-control-shadow` | `0 0 0 #00000014` | `0 1px 2px #00000059` | 实心按钮的外投影 |
| `--ds-text-control-elevation-border-color` | 渐变 | 渐变 | 预留的控件立体边界：从次级边界色过渡到默认边界色，当前未引用 |
| `--ds-subtle-fill-transparent` | `transparent` | `transparent` | 预留的静止态填充，当前未引用 |
| `--ds-subtle-fill-secondary` | `#0000000a` | `#ffffff0f` | 悬浮态填充 |
| `--ds-subtle-fill-tertiary` | `#00000006` | `#ffffff0a` | 按下态填充 |
| `--ds-subtle-fill-disabled` | `#fff0` | `#fff0` | 预留的禁用态填充，当前未引用 |

交互顺序为静止、悬浮、按下、禁用；焦点状态单独处理。焦点必须有可见轮廓，不应只通过悬浮色判断键盘位置。`WorkCard` 的焦点轮廓使用强调填充色。图标通常继承控件前景色；只有实心强调按钮需要显式使用 `text-on-accent`。

### 2.4 状态色

| 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- |
| `--ds-system-success-color` | `#0f7b0f` | `#6ccb5f` | 成功文字和图标 |
| `--ds-system-success-bg-color` | `#dff6dd` | `#393d1b` | 成功提示背景 |
| `--ds-system-warning-color` | `#9d5d00` | `#fce100` | 警告文字和图标 |
| `--ds-system-warning-bg-color` | `#fff4ce` | `#433519` | 警告提示背景 |
| `--ds-system-error-color` | `#c42b1c` | `#ff99a4` | 错误文字和图标 |
| `--ds-system-error-bg-color` | `#fde7e9` | `#442726` | 错误提示背景 |
| `--ds-system-solid-neutral-color` | `#8a8a8a` | `#9d9d9d` | 中性状态、时间线节点 |

状态色必须伴随文字说明或图标，避免只靠颜色传递“成功”“警告”“失败”。系统状态优先使用 Element Plus 的 `ElAlert`、`ElMessage` 等控件；全局映射在 `element-theme.css` 中维护。

## 3. 字体、图标与信息层级

- 正文使用 `Montserrat` 优先的字体栈，随后回退到系统字体和中文字体。Montserrat 主要影响西文；中文的实际形态由后续字体决定。不要用西文字体的视觉重量推断中文的显示效果。
- 当前基础字号为 14px；辅助字号为 12px。全局 `h1`、`h2`、`h3` 分别是 28、20、18px。`--el-font-size-large` 当前为 24px，不等同于 `h1`；新增页面应按信息角色选择字号，不直接按组件默认大小猜测。
- 标题、正文、说明和表格数据应保持清晰层级；作品标题和价格等关键信息可以突出，元数据用次要文字色。
- 通用图标以 Lucide 为准，默认 `stroke-width: 1.5`；按钮图标当前为 18px、线宽 1.6。少量旧字体图标入口仍存在于 `SettingsCard`，新增跨平台界面优先传入 Lucide 组件。
- 用户提供的标题、说明与 Markdown 内容需要允许阅读和复制。`body` 默认禁止选中文本，涉及正文的组件应自行恢复文字选择。

## 4. 间距、圆角与布局

目前可从组件中观察到 **4、8、12、16、24px** 的常用间距，以及 **4px 控件圆角、8px 卡片圆角**。这些值尚未集中声明为 `--ds-*` 数值变量，因此是设计约定，不应在文档中当作已实现的 token。

| 场景 | 建议起点 | 现有例子 |
| --- | --- | --- |
| 紧密排列的图标或标签 | 4px | 作品卡状态与操作 |
| 同一控件组内部 | 8px | 按钮图文、分隔线 |
| 卡片之间或局部信息组 | 12–16px | 首页作品网格、详情信息组 |
| 页面边缘或大分组 | 24px | 首页与个人主页内边距 |
| 控件 / 卡片圆角 | 4px / 8px | Element Plus 主题映射 |

页面布局遵循以下规则：

1. `App.vue` 管理桌面外壳、标题栏和可折叠侧栏。页面内容不要重新实现一套主导航。
2. 普通页面在主内容区域内组织信息。作品详情使用 Element Plus 24 列网格，在 `sm` 及以上为左 16、右 8；个人主页使用左 8、右 16。小屏时两栏各占 24 列。
3. 组件内部随自身宽度变化时优先使用容器查询。`SettingsCard` 使用 560px 查询，`EngineDownloads` 使用 700px、400px 查询；页面级布局再使用视口断点。`767px` 和社区地图的 `1199px` 是当前页面断点，尚未统一为全局断点表。
4. 每个页面应明确一个主滚动容器。`RoutePage` 已具备滚动能力，部分页面还使用 `ElScrollbar`；新增嵌套滚动前先检查是否会产生双滚动条。卡片阴影所需的留白应放在滚动内容内，而不是让阴影被裁剪。
5. Flex 和 Grid 子元素在可能收缩的方向上设置 `min-width: 0` 或 `min-height: 0`。长标题、路径和文件名要有明确的换行、截断或内部滚动策略。

## 5. 组件角色与使用规则

| 角色 | 当前组件或控件 | 使用规则 |
| --- | --- | --- |
| 作品入口 | [`WorkCard.vue`](../src/renderer/src/components/WorkCard.vue) | 封面优先 16:9；文字区保持标题、摘要、作者与版本层级；封面操作同时支持悬浮和键盘焦点 |
| 设置项 | [`SettingsCard.vue`](../src/renderer/src/components/SettingsCard.vue)、[`SettingsGroup.vue`](../src/renderer/src/components/SettingsGroup.vue) | 左侧图标和文案、右侧值或导航动作；使用容器查询处理窄卡片 |
| 播放体验 | [`WorkPlayer.vue`](../src/renderer/src/components/WorkPlayer.vue) | 加载、错误、重连和全屏操作属于播放器自身；全屏工具栏按播放器交互处理 |
| 内容正文 | [`MarkdownContent.vue`](../src/renderer/src/components/MarkdownContent.vue) | 保持正文可读、可选中；代码块和链接使用语义色 |
| 表格数据 | `ElTable` 与页面级数据面板 | 标题、数据和空态分明；窄屏优先在表格内部滚动，避免撑宽整个应用 |
| 确认与表单 | `ElDialog`、`ElForm`、`ElAlert` | 创建、撤销、购买等操作用明确标题和按钮；加载、失败、重试、完成都有可见状态 |

可复用组件应表达稳定的产品含义，例如“作品卡”或“设置项”。仅在某个页面出现一次的布局留在页面内。不要把带业务请求的整页组件当成基础控件提取。

## 6. 动效与反馈

- 页面前进与返回使用水平位移 32px 加透明度变化；进入为 220ms，离开为 150ms。方向与历史导航一致，定义见 `page-transition.css`。
- 侧栏宽度过渡当前为 200ms；按钮和作品卡封面操作多使用 250ms。新增微交互应优先沿用这些时长，避免同一屏幕出现不协调的速度。
- `prefers-reduced-motion: reduce` 时，路由过渡关闭；侧栏、播放器和互动背景也各自处理了减少动效。新增动画必须提供对应处理。
- 异步页面按“加载中 → 内容 / 空态 / 错误 → 重试”的顺序设计。骨架屏用于预期内容区域，错误信息放在操作附近；删除和付费操作需要明确确认。
- 作品封面上的操作不能只靠 `:hover` 出现。`WorkCard` 已通过 `:focus-within` 和 `:focus-visible` 支持键盘访问，可作为同类交互的参考。

## 7. 新页面实践

1. 先决定页面的信息层级和主滚动容器，再选 `ElRow`、`ElCol`、Grid 或 Flex。
2. 文字、背景、边界、状态先查本文件的语义变量；Element Plus 的全局外观改在 `element-theme.css`，局部差异留在组件作用域内。
3. 组件样式使用 BEM 名称，避免给全局 `.el-*` 选择器增加只服务某个页面的规则。
4. 同时检查浅色、深色、窄窗口、键盘焦点、长文本和空数据。透明卡片尤其要检查背后有图片或地球画面时的对比度。
5. 文案走 i18n；日期、数字和货币按当前应用语言格式化。图标按钮提供可理解的名称。

示例：

```css
.feature-panel {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--ds-card-border-color-default);
  border-radius: 8px;
  background: var(--ds-card-bg-color-default);
  color: var(--ds-text-color-primary);
}

.feature-panel__description {
  color: var(--ds-text-color-secondary);
}
```

此示例是普通面板的起点；是否使用模糊、噪声或半透明混合，应由实际背景和内容密度决定。

## 8. 当前边界与后续整理

本次已修正三个变量引用：未定义的 `--ds-control-fill-color-secondary`、拼写错误的 `--ds-soild-bg-color-base`，以及作品卡焦点态缺少 `ds-` 前缀的强调色引用。其余页面样式和组件结构保持原状。

后续如要继续收敛，可按以下顺序推进：

1. 给卡片明确“普通内容、浮层、图片上操作”三个表面角色，并逐页核对当前全局磨砂与噪声的适用范围。
2. 将已反复出现的间距、圆角和动效时长提升为统一数值变量，再逐步替换页面常量。
3. 清理当前未引用的预留颜色变量，或为其找到实际用途；不要仅因未引用就假定它们可以直接删除。
4. 为组件建立浅色、深色、窄屏、长文本和键盘状态的示例页，使改动可以目视回归。

本文件是使用规则。颜色的实际值以 `base.css` 为准，Element Plus 映射以 `element-theme.css` 为准；两者变化时应同步更新本文。
