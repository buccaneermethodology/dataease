# R2 最小恢复 Design 的独立预审

## 两项独立裁定

**Design Freeze Validity：BLOCKED_CURRENT_DESIGN_ACTIVE_PATH_FAMILY。** 当前候选有5个应迁移的活动字段仍指旧R1，其中隐藏缓存路径会被真实loader消费。必须在新resolved revision修正后，才可冻结完整R2 Design。

**Implementation Entry Readiness：NOT_READY_PENDING_RESOLVED_PATHS_AND_EXACT_SOURCE_ONLY_ADMISSION。** 当前不能进入source-only Builder；修复并经短Delta确认后，root仍须另发精确四源卡/admission。预审不预签尚未产生的源码、准备、collector或真实运行。

本轮1项阻断、0项非阻断、无待答问题。已审完全部预声明维度，没有在首个问题后提前终止。成熟Vite方向、139项来源及原FI语义边界未发现其它阻断。新实际失败/策略触发恢复全基线，保留原设计和R1实际partial lineage，不改写旧审查轮次或失败。

## B01：五个活动路径未完整迁移

| 工件与JSON Pointer | 当前错误目标 | 应有目标 |
| --- | --- | --- |
| contract `/dependency_reuse/node_modules_link/private_real_node_modules`，64行 | R1/frontend/node_modules | R2/frontend/node_modules |
| contract `/dependency_reuse/node_modules_link/private_real_hidden_cache_dirs/0`，73行 | R1/frontend/node_modules/.vite-temp | R2/frontend/node_modules/.vite-temp |
| contract `/dependency_reuse/node_modules_link/private_real_hidden_cache_dirs/1`，74行 | R1/frontend/node_modules/.cache | R2/frontend/node_modules/.cache |
| manifest `/private_frontend_root`，46行 | R1/frontend | R2/frontend |
| manifest `/public_environment/envDir`，16964行 | R1/env-empty | R2/env-empty |

实际 `prepare-owned-frontend.mjs:224` 的verifyPrepared将合同hidden_cache_dirs展开并调用directory；prepare创建的则是join(F,node_modules/.vite-temp/.cache)，F来自新R2 paths。若只照计划切design/manifest固定指针，R2准备仍验证现有R1隐藏目录；旧目录可让错误prepared guard通过。这是当前Design的真实reader兼容性与新根隔离缺口。没有实际prepare，不声称已经写坏R1；其它3个字段的合同一致性缺口也不虚构成现loader必然用它们写R1。

最小修复：在新revision统一迁移这5个活动字段，更新manifest/contract/design-manifest及卡的传播摘要，保持旧输入冻结。修后短Delta核5项、reader及同family即可，不要求新平台、新hardening或新增产品CR。

完整遍历合同和manifest字符串叶子后，另3个同R1根引用应保留：contract `/recovery_policy/immutable_R1`，manifest `/semantic_source_refs/34/path` 和 `/optimizer_recovery/metadata_ref/path`；后两项均指失败R1的公开_metadata.json。旧实际partial、旧合同、Jar/source-file快照及历史非秘密证据也保持身份。不能对JSON或路径做盲目全局替换。

其它活动根已核为R2：paths全套、frontend wrapper/root/cache/envDir/fs.allow/cwd、backend root/controls/startup、webServer cwd/command、CLI HOME/TMPDIR/binding、worker cwd。当前新run-r002和builder-output-r002尚不存在，只是本轮stat事实；不预签未来根不存在或端口空闲。

## 成熟能力和实际client消费路径

完整读取五件及design-manifest；大型manifest以完整JSON解析和未变数组逐值继承检查覆盖，新增optimizer数据及实际loader源码全读。卡canonical SHA `0ba725c0fdf6f5b219b794a625c0df82b488f880d090142d5ea46ca489436a61` 的validate/render/context通过；16个卡来源引用、design-manifest五件摘要和另76个去重成熟/语义/控制引用精确通过。没有安装或运行依赖。

已装Vite6.4.3，index.d.ts 931–937明确：noDiscovery=true只优化include，冷启动不跑scanner；CJS-only依赖必须列include，且能力标记experimental。不是普遍稳定保证，也不是只适用于SSR。

实际chunk `dep-Dm0c1Wj2.js:48044` 在DevEnvironment依noDiscovery选择createExplicitDepsOptimizer；listen等待其init。47501–47527的显式optimizer调用optimizeExplicitEnvironmentDeps；14755–14769只加载cache或收集手工include后runOptimizeDeps，不经过discoverProjectDependencies。47513附近的“dev SSR”注释不能覆盖实际client分支。新冷R2不能借旧R1编译cache完成准备。

15151起的addManuallyIncludedOptimizeDeps使用Vite自己的glob扩展、resolve和isOptimizable。7249–7293的mergeConfig对数组追加。common.ts 91–109原G2 esbuild插件及8项include继续保留；CSS glob由Vite原生展开，不写自建算法。

R1 metadata SHA `ee5e0aaef3903d8c7dcaf55e6b11519d789362305a2ac5f60fee1ab985739f1d`，47613 bytes；其sorted optimized keys与contract include和manifest observed_ids完全相等，为139个唯一ID。common8加139是147数组项、140唯一字面项；140不是最终实际优化模块数，因为CSS glob仍会展开。139、137直接依赖metadata、1127包入口是不同分母。

139项只是失败R1已观察路径形成的候选。是否覆盖两条FI懒加载/CJS闭包，必须新冷R2实际证明。noDiscovery避开project冷scanner不保证其它路由、生产动态扩展、全部CJS或登录成功。缺模块、HTTP/transport、网络或页面错误继续not_ready，不降低失败计数、不加retry。原PluginComponent/可选扩展保持，不建空extensions、不搬XPack、不改产品component、不新建resolver/等待平台。

## 原语义、loader兼容和有限诊断

对旧83bdb合同作R1/R2路径规范化后，preserved、implementation_files、dependency_reuse、private_dev_delta、backend_preparation、standard_runner、normal_identity_setup、network_and_secret_evidence、frozen_cases共9域一致。dependency_reuse相等同时暴露活动路径未迁移；不能用规范化或相等检查掩盖B01。

2411源码白名单/源计数、137直接依赖metadata及缺项、1127包入口/46scope/拓扑摘要、24项成熟引用与继承manifest逐值一致；原34项semantic refs保留，追加第35项公开R1 metadata。没有再次全扫6000实际文件，也不把作者旧数组一致提升成当前全依赖字节复验。当前四维护源SHA与卡/旧基线相符，未修改。

当前loadDesign实际消费固定designPath/designSha/manifestSha。wrapperSource从合同typed cfg生成overlay，经mergeConfig(common,mergeConfig(dev,pages))后再合并cfg，因此新optimizer数据有现有消费通路，无需新loader。Builder仍需实际切指针/摘要、保留修前字节，并在spec核resolved optimizer的标准合并结果147项/顺序/内容，不能错误断言只有139。当前尚未实施这些变更，不能以设计字段存在代替源码验证。

原插件、G2 optimizer、私有`.mts` bundle/dev/cwd/cache/fs及默认deny、worker生命周期/错误传播都保持既有政策。FI01真实ensureDekey/rsaEncryp/loginApi、实际cache写入/Store读取、0600 state和新context消费保持；FI02独立新context、真实应用拒绝/无token/无cache保持。HTTP或transport失败不能升级应用拒绝；禁止Node替代登录/假token/改Store或路由。新backend仍保持28策略键、fresh随机凭据、初始化门槛和原秘密边界。

新增primaryFailureKind只输出execution_context_replaced、page_or_context_closed、playwright_timeout、unclassified或null；依据有限公开prefix或确切TimeoutError在内存分类，不能输出原异常name/text/body/header/query/secret。qualification不变。它只改善未来有限诊断，不能补写R1原因。具体prefix实现及反例由source-only交付和独立源码核确认，本轮不预签。

## Authority、保全与分阶段入口

R1三API/Vite前置、dekey GET1但2000、73非去重失败、FI02 skipped、4条reload与scan错误和原partial一致；HMR/realm因果仍推断。R1源码快照/raw/已迁移DB/cache保持，不在旧R1重跑或丢弃失败。

未来request绑定CLI/env/source/tools/control/新根，省略collector自指；新固定collector绑定最终request SHA；root外部runtime contract再同时绑定两份最终摘要。该关系无自摘要循环，不再复用R1旧collector描述覆盖链。0d669 helper逻辑复用只是计划，新script实际字节、常量/request及caller仍须核定绑定。

顺序保持：修Design短Delta→精确source-only四源卡/admission→实际源码冻结和独立核→新前端准备→新backend准备→request/collector实际双hash准入→一次真实FI01/FI02→独立实际核。每层状态分列，设计、源码、准备的通过都不替代真实FI。

当前未产生或未检查的是新源码、派生wrapper/binding、新backend状态与真实FI证据；它们属于后续阶段，不是额外Design缺陷。139闭包足够性、experimental兼容、Java raw/OS owner/完整资源保持Unknown。本FI caller不借standalone Java3+1预签接线；原退出义务由父lane后续覆盖，不因本恢复选择新增原must-have。

## 修后预测与状态

全部当前合同面只有B01待修。如仅5活动字段与摘要传播变化，可复用其余基线做短Delta；通过后预测可冻结设计并另发source-only卡/admission，仍不自动准备或运行。若oracle、authority、源码范围或其它政策变化，显式扩读或rebaseline。

原24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo、S041/S046 deferred保持；无新CR25、不关闭Session/Goal、不发布。Reviewer只写本三件，没有修改Design/source/R1，父lane继续修订与原Goal。
