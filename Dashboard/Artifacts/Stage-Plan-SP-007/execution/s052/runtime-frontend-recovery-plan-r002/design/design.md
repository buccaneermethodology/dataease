# 首次真实 FI 失败后的最小恢复设计

Topic：让私有前端稳定加载真实登录模块。Scope：沿原 FI01/FI02、同一 Jar/依赖/源码白名单/网络和秘密边界，新建 run-r002；只调整私有 Vite 依赖优化配置，补固定异常类别。Purpose：真实执行正常登录、保存 storageState 后新 context 消费，以及错误口令拒绝，避免只凭服务端接口可达就说身份成立。

R1 事实见独立实际 partial 报告：后端三项 readiness 与 Vite 创建/listen/close 的公开检查成立；FI01 在 real_module_login 失败，0 登录 POST、1 dekey GET但0个200响应、73个非去重请求失败，FI02 skipped。esbuild 的 optional extensions glob 错误和四次 reload 可观察；丢失的 page.evaluate 原始异常不可恢复，HMR 因果仍是推断。R1 的源码快照、raw、已迁移数据库与 cache 全保留，不重启或改写。

恢复复用当前 Vite6.4.3 的 `optimizeDeps.noDiscovery=true` 和显式 include。139个条目从失败 R1 metadata 冻结读取，只作为候选输入；保留 common 的原8条与全部插件、私有 bundle.mts/1127逐包链接/46真scope/cwd/fs/cache/精确 dev target 政策。标准 mergeConfig 追加列表，Vite 原生显式优化器在 client 初始化时处理依赖，不启动冷 scanner，不新建 resolver、等待框架或伪扩展。具体选型、源码依据与剩余风险见 reuse-selection.md。

代码仍限原四个 frontend-identity 源。Builder 先保留当前完整字节，再更新 helper 的设计/manifest固定指针；wrapper由合同数据自然生成，产品 common/dev/PluginComponent不改。spec 增加实际 resolved optimizer 检查及有限 `primaryFailureKind`，只输出固定枚举；原登录/加密/cache/正常Store、HTTP与零失败判据均保持，不因 reoptimization 调低请求失败计数、不加 retry。config 能保持就保持，README指向当前 R2并保留R1追溯。

按“本设计独立预审→source-only Builder→独立源码核→一次新前端准备→精确新backend准备→实际source/binding/request/collector双摘要准入→一次真实FI01/FI02→独立实际核”推进。当前仅设计，源码、准备、服务和真实验证都未启动。新的运行采集操作复用已审0d669 helper逻辑，变化只在R2固定常量/请求；request不自指collector，root外部运行合同绑定两个最终摘要，避免复用R1旧描述覆盖链。

**待真实确认：139个候选 ID 是否覆盖两条身份路径的全部所需 CJS/懒加载依赖？** 不足时仍not_ready，保留失败；不先说“已解决登录”。Vite选项为当前版本的实验性公开能力，版本变化须重新核；其它路由、可选插件、真实权限与完整OS/资源边界保留原Unknown。Java standalone四轨迹不等于本FI caller已接线，本轮不扩大该接口。

原24 CR/11 QAC/7 Sessions与20/24状态保持；无新产品CR25、无Git发布、无原延期功能或验收重开。
