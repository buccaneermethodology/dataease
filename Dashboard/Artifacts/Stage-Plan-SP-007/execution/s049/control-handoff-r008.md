# S049生产与测试适配并行控制交接

## 当前先做

DE-QUALITY-001继续active，无预算。原24CR、11QAC、七Sessions固定顺序保持。S047/S048累计10/24、唯一QAC02关闭。当前生产Builder和测试适配Builder均已接收有效卡及准入，继续其已授权工作。生产稳定后先重绑定实际源码和测试，执行同身份GREEN/原回归，再独立Validation和收尾，之后按序S050–S053。

## 已独立通过的前置

validation-source-form-r001/review-r001.md裁决pass_with_findings，原OD2-F01解决，允许准备匹配原S049生产准入。无新架构轮。当前003bba测试归档2545文件、final-artifact-bindings SHA0240f75e逐20项匹配。root重新核2331生产源、28摘要或absent、最终20交接，无漂移。五个adapter版本、method源码、依赖声明和installed lock也全部匹配，记录production-adapter-readback-r001.json。

原完整733继续属于d41e93/run241dfb5b，851.922362秒，733execok，驱动94pass/421fail/218unknown。最终003bba只重新运行DEV5/query8的13唯一ID，原733映射六条新primary+727旧primary，七query补证单列，不能拼新完整733。

## 当前两个任务

生产为/root/s049_builder，唯一prompt为production-builder-package-r001/prompt.md，canonical card c58eb13d76608057ac1ab3566ceeb7d7032a2505ff4adfea32a408c2f66aa1a3。action builder，target repo://dataease/SP-007/S049/production。28生产路径候选上界，tests/Runner/ERBE/旧证据只读，新output为production-output-r001。production-baseline-r001记录写前worktree精确归档成员、Git index/status、mode和absent，当前未执行恢复。其实现顺序为能力/cleanup/notify→owner/saveFacts/token/snapshot→journal/wrapper→各family资源→自验五件。

测试适配为/root/s049_runner_builder，唯一prompt为production-observer-package-r001/prompt.md，canonical card ee71475d8b17b29f08c65810c80faffacf3b5178c35bd91c1523b79f73f96fd4。action builder，target repo://dataease/SP-007/S049/test-production-adapter。14测试路径及production-observer-output-r001可写，生产/ERBE/fixtures/registry/Runner/旧证据只读。已回方案并继续。当前只编写观察器、机械/静态自检，生产未冻结前不跑整包或产品GREEN。三模块production-interface-snapshot-r001是过程接口输入，生产已继续变化，不能冒充最终源码。最终须重新物化精确执行卡及source绑定。

## 已知真实接口与核查点

cleanup的createFilterPasteCleanupScope返回add(id,release({enterVendor}),asyncVendor?)、dispose/report/errors。CleanupReport有liveness/terminal/inProgress/items，item id/attempts number/callEntered/completion/firstErrorCode/errorCode。生产资源职责ID由测试映射原147slot，生产不含测试slot分支。G2 Error[]兼容，真实scope.cleanupReport读取内部report。

owner新增withFilterPasteDocumentEdit(run(token)=>{value,succeeded,restored,documentChanged,currentRoot})，返回value/ownerRestored/saveFactsChanged/ownerChanged。markDocumentEdited(token?)、dvMain同名转发、markQuerySingleSelectDocumentEdited(token?)、snapshot.recordSnapshotCache(type,viewId,token?)。普通两参snapshot可能使owner实际收到[undefined]，测试不能把args.length>0当own token消费，须观察真实token/状态。

coordinator导出PreparedPasteWrite/Step/Package、六阶段PasteAdoptionOutcome及adoptPreparedFilterPaste，实际journal/wrapper图由observer按AST语义接线。不要为旧AST提取布局扭曲生产结构。type旧regex要改按真实判别约束控制，不能用新API缺席或unrelated diagnostics求RED。

root过程核查指出补偿after-effect throw须在finally按真实前后值登记documentChanged，Builder已反馈落实。又指出G-WRITE同键ABA，Builder已增加每键sync watch、一次own许可、externalWrite标记及逐step实际写后校验。root最后追加检查是较早step回调改后续Store/cache键时，前向写入须消费externalWrite保护，当前等待Builder实施/依据，不把过程代码当最终缺陷。

通知快照删除语义已重新核design-r001:108–112及原NOTIFY-SNAPSHOT。设计明确本轮快照包含已移除callback，当前唯一两处生产订阅在useChartFilterCopyMvp.ts:160/163只增加局部changed ref。root无调用方反证，保持冻结选择，不加has、不改expected。后续独立按原case验证并在兼容说明列出内部选择。

源约束deferred_modules_wired保留expected=false、来源、owner和时点，当前pending_independent_source_review，生产实际diff/接线及S053承担，运行0不能关闭。原U02有限预算/终态/待调度、legacy/slider/report/item/recovery/type和S053浏览器/DEV49/保存重开责任保留。

## 当前控制面

Dashboard七面已同步生产入口，DE-EXEC-D017登记匹配生产准入及原范围。execution/README追加分离observer入口。最近有效receipt-r043.json为valid/CONTINUE/final_allowed=false。authority root SHA仍42cd0d50c56bb46e5674f8f7d1e9b2a9da05e767d554790a1527d2477fbdc088。

HEAD b7edf94903f4b26d5124294ee51febb5ca1135a5、分支pr@dev-v3@update_sge_governance_skill。保护其它任务.codex/skills修改，不安装升级、Git写操作、服务或业务库。必要整体Goal隔离验证依现有授权另按实际入口安排。SymbolicMap已有真实Handler+合成H2及历史真实库证据，S053评估具体DB/Provider/权限缺口，S041–S046延期保持。没有Session registry工具。

个人memory只读registry，最终唯一末尾citation为MEMORY.md226–236及rollout/thread01a1b02f-dfe1-7b72-b738-2ca0b44692df。不能在CONTINUE时最终收口，普通失败及Session边界继续。
