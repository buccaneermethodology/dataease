# 只复用现有 Vite 的恢复选型

本轮只读评估。现有 Vite 为 6.4.3；没有安装、升级、启动或改写旧 R1。首次真实运行已独立确认为 partial：后端与 Vite 公开生命周期前置成立，FI01 在 real_module_login 失败，FI02 未运行。stderr 的缺 extensions 动态 glob 扫描错误和 stdout 的四条 reload 是事实；它们是否就是原 page.evaluate 异常的直接原因仍是推断。

| 选项 | 已核成熟能力与边界 | 本轮选择 |
| --- | --- | --- |
| 原默认自动扫描 | 当前 scanner 会爬 HTML/源码；esbuild 在未存在的可选 extensions glob 上实际报错 | 保留为旧失败，不重复同配置 |
| `optimizeDeps.noDiscovery: true` 加显式 `include` | index.d.ts:931–937 明确不跑冷启动 scanner，CJS 必须列 include；client 初始化在 chunk:48044 选择 createExplicitDepsOptimizer，47501–47527 使用既有优化器，14755–14769 执行显式依赖优化 | 选用，只给私有 FI profile；保留原 plugins/公共配置，增加 R1 metadata 中 139 个已观察 ID |
| 只设 entries 或只等页面空闲 | entries 改扫描入口不直接解决该入口依赖内的 glob；waitForRequestsIdle 只等静态图，不能修复扫描错误或保证后续懒加载闭包 | 不单独作为恢复办法，不加 sleep/retry |
| esbuild external 或自制解析器 | Vite 公开类型明确从 esbuildOptions 排除 external，plugins 本可扩展但会增加自有解析职责 | 不用被排除的选项，不新建 resolver/loader |
| 建空 extensions 目录、复制扩展或改 PluginComponent | 会改变工作区结构/可选插件加载含义；本轮只需社区身份路径，未证明插件兼容 | 不采用，不复制 XPack 或制造占位模块 |

139 个 ID 来自已冻结失败 R1 的公开 optimizer metadata，只作候选 include，不是“已找到所有依赖”的证据。保留 common 的 8 个 include 条目，经标准 mergeConfig 追加 139 条；原数组合并得到 147 条、去重 140 个字面项（其中有原 CSS glob），由 Vite 自己扩展和去重，不写自有算法。新的冷 R2 必须实际证明模块、登录 POST、错误口令和保存状态读取均成立。

剩余风险：该公开选项在当前类型中标为 experimental，只绑定当前已装 6.4.3；139 ID 只观察到本次 bootstrap，未证明其它路由或新的 CJS 都已覆盖。缺模块、请求失败或页面异常继续 not_ready；不放宽网络计数，不改业务预期，不把登录改成 Node 请求或假 token。原浏览器异常已丢失，只在未来加有限固定异常类别，不能补写 R1 原因。
