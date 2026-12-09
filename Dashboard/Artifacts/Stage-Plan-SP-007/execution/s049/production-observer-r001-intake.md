# S049生产接口的分离测试适配

## 目标和范围

原S049生产修复已由匹配Builder执行。测试Builder仅适配现有观测器到实际新模块/API与资源owner，保留原89case、733trace、147slot、51fixture、ID/expected/argv和全部历史证据。此任务属于S049内部测试lane，后续S050仍未启动。原24/11/七Session及10/24/QAC02关闭集合保持。

生产尚在实现，当前接口快照只用于适配输入，不证明生产完成或行为通过。源事实来自当前cleanup/capability/coordinator模块及production Builder已报告的owner/dvMain/snapshot接口。实际新shape由真实源码读取，发生漂移先核对并刷新，不虚构接口、不迁就旧AST形式而要求生产回退。测试与生产写域分离。当前生产继续变更时只准备适配并运行测试静态/机械自检；集成测试须等待root明确生产冻结版本并以新任务包重绑定，不能把运行半写代码当GREEN。

## 适配义务

1. harness实际加载新增模块和真实调用图，未知import继续fail-fast。wrapper新协调器及逐写setter/回滚路径按AST语义定位，注入仍保留原表达式、参数、返回、try边界，不实现替代回滚，不写生产源码。W01–W22实际写点、before/after故障与真实Store/action/owner调用仍逐项观察。snapshot W19若采用数组替换，按实际语义映射相同原写入义务。
2. owner.withFilterPasteDocumentEdit、可选own token及snapshot第三参按真实链观察。本次own增量、外部无参mark和真实save事实分列，恢复主错/补偿错、实际持久文档变化、当前root、compensationEdit和ACK先后均由实际运行记录。
3. cleanup scope当前dispose返回CleanupReport，items按真实生产职责ID映射原147 slot，不能要求生产实现包含测试slot名称。实际资源ledger、生产item及API入口/body副作用分列。同资源最多两轮、before-effect重试、vendor进入后partial_unknown、终态pending调度/引用释放由真实入口与运行证据联合观察。G2保留Error[]，内部真实scope.cleanupReport()承接report读取。U02当前硬编码unavailable需在真实结构出现后接实际收集，未观察继续unknown。
4. legacy/template/slider和timer待接入口按原slot/owner/身份观察，保留当前success item与条件vendor未知策略的分层。报告字段为items/attempts number/callEntered/completion/terminal等时按实际shape投影，不能据字符串/固定值求绿，不把API正常返回或一微任务当vendor内部释放证明。
5. 六阶段type保留合法正例与唯一目标错误反例。生产类型可通过导入图引入Vue/全局类型，类型入口需隔离 unrelated diagnostics，不能扩大any/忽略错误；破坏应使用AST识别判别字段，避免代码排版代理。当前四阶段regex只属旧过程形式，不强制生产按其布局编写。
6. 源约束deferred_modules_wired继续独立pending，运行0不上升为源约束或Goal完成。通知采用design-r001已冻结快照语义，当前实际两处订阅仅增加局部ref，按原NOTIFY-SNAPSHOT核对，不修改expected。
7. 原控制、自污染、finally、误差传播和非零退出保持。新适配报告准确列改变的observer、原/新来源与未验缺口。不得复制其他scenario actual或使用expected自断言。

## 当前接口与交付边界

cleanup当前createFilterPasteCleanupScope返回add(id,release({enterVendor}),asyncVendor?)、dispose/report/errors。report为liveness、terminal、inProgress和items，item有id/attempts/callEntered/completion/firstErrorCode/errorCode。owner.withFilterPasteDocumentEdit(run(token)=>{value,succeeded,restored,documentChanged,currentRoot})返回value/ownerRestored/saveFactsChanged/ownerChanged，markDocumentEdited(token?)，dvMain同名转发及markQuerySingleSelectDocumentEdited(token?)，snapshot.recordSnapshotCache(type,viewId,token?)。coordinator导出PreparedPasteWrite/Step/Package、六阶段PasteAdoptionOutcome和adoptPreparedFilterPaste。接口仍以最终实际源码为准。

先核当前适配影响并向root给出方案，继续编写测试观察代码。生产接口最终冻结前不执行整包或产品GREEN。交五件及observer差异、实际接口映射和需要重绑定的生产路径，阶段结论只为适配候选。root随后消费稳定生产候选并创建精确执行包，运行同身份GREEN与原回归，独立Validator按实际diff审查。

所有生产、ERBE、fixture、registry、原证据、Runner八路径和其他任务Skill只读。不安装升级、不启服务、不连业务库、不执行Git写动作、不关闭任何状态。
