# S049 粘贴发布与资源清理可靠性设计输入

## 原意、前置与本轮范围

用户授权执行DE-QUALITY-001，并要求先核实原指令/旧审查是否有误再行动。S048已经独立行为复验、实际最终状态窄核及root真实摘要绑定，见[最终结果](../s048/result-r003.json)、[独立状态报告](../s048/validation/reconciliation-r001.md)与[继续回执r011](../receipt-r011.json)。当前恰10/24处置，QAC02关闭；完整24CR/11QAC与S047至S053顺序不减。本轮进入S049设计，尚无Builder准入，不因设计执行生产修改。

本Session负责CR05/07/11/13、QAC04及QAC06/08相关贡献。原[Goal](../goal-r001.md)、[完整合同](../completion-contract.json)、[AC原定义](../../goal.md)、[台账](../../findings-ledger.json)与[指令更正](../../instruction-assessment-r002.md)决定范围；旧行号不是最新事实，先读真实调用链和现有测试。误报/已有保护/不适用须具体反证与独立支持，不为满足旧措辞制造新功能。原DEV权限桩MVP、S041–S046延期、未接线模块不因此接线、真实权限/数据库/服务/Git边界不变。

## 四项原发现及已核事实

1. CR05：wrapper的receiveFilterPaste准备候选，依次发布canonical customFilter、binding、last request/data/details、metadata、renderer、snapshot缓存。提交中途异常目前没有完整恢复；但request finish与observation已一次性结算，不能再声称提交后cleanup必然反转成功。设计须明确准备失败、提交中断、已采用后的清理三种边界，保持成功结果不被清理异常冒充未采用。
2. CR07：S2 dispose先alive=false再逐项释放、unmount一个try可能跳后续；富文本cleanup先删Map再forEach，首项异常会跳后续且丢重试引用。扩查本Goal的G2/map、S2、indicator、picture、richtext准备/失活/卸载同一资源family，区分已有隔离保护和真实残余。按项销毁、解绑、定时器/observer/editor处理应继续、重复调用安全、失败可重试；不把所有第三方销毁都假定为已实测会抛。
3. CR11：clipboard notify裸forEach会经invalidateMvpFilterSession中断user.clear后续binding/resource/cache清理；notifyObservation已有隔离。receiver注册/注销的receiverListeners同样裸forEach，是同类调用点，需核是否会留下已注册但未返回解绑句柄等状态。仅改一个notify字面量不等于完成同根因检查；不扩大为改写全局事件总线。明确错误反馈但不暴露凭据/剪贴板内容。
4. CR13：wrapper协调职责集中，能力判断散落于wrapper、FilterPasteRenderer、UI hook等；mvp-chart-filter-paste主要为准备metadata/接收协议，不是第三份相同数组。集中确实相同的规则、提取局部协调职责，保留renderer分派/metadata类型的合理职责与支持差异；不强制大注册表、DSL或通用框架。类型应区分准备、采用、失败、采用后清理。

## 必须沿真实调用链冻结的行为

- 失败前后核对canonical view/element及其引用、calParams、Store lastRequest/data/origin/pure/page/instance、active renderer/binding/nodes、快照缓存与编辑dirty/保存代次。准备/克隆/DTO尽量先完成，再进入同步采用；不能只恢复customFilter或只测helper。逐步骤故障需说明before/after-write注入与恢复成功/恢复失败政策，不以模拟函数提前throw掩盖已写入残余。
- snapshot.recordSnapshotCache先调用dvMain.markQuerySingleSelectDocumentEdited，再推cache并增times；S048保存依赖这一私有编辑代次。设计必须评估失败恢复是否遗漏该影响，或误清新的编辑/在途保存保护；不要未经证明承诺任意异常下全事务，也不以直接重置全Store覆盖别人的状态。新增内部契约时列真实调用方和兼容策略，再预审。
- 真正同步提交点之后，旧资源清理/事件反馈异常独立记录；每项仍尝试，request恰一次结算，busy/candidate最终可退役，旧active不被错销毁，成功采用不被回滚成未采用。失败候选/超时/取消/目标切换/卸载/迟到ready同样可靠收尾。
- 已支持family为g2/s2/indicator/l7/l7plot/rich-text/picture-group；静态picture无查询、阈值picture查询变换、richtext结果约束、map infrastructure、timeout、metadata拒绝顺序及DEV启用边界保持。能力声明到实际renderer/prepare方法的连接必须验证，不只比较两个数组。
- 资源释放按实际归属/创建代次处理。一个destroy/remove/disconnect/off/cleanup抛错不跳过其余；重复调用不重复已成功的第三方副作用，失败资源保留可重试。活性失效与清理完成是不同轴，不能为重试又允许迟到回调发布。错误报告本身不应抛出未处理拒绝或中断身份清理。
- 用户/组织/权限未知或拒绝、clipboard失效、连续粘贴、目标/context切换、乱序和取消等维持原边界；不重开真实权限、跨context完整协议、复杂过滤或通用资源治理延期。

## 设计与证据交付

Design只写本目录design-r001.md、cases-r001.json、source-trace-r001.json及design-output隔离探针；不改生产/现有测试/原冻结输入，不安装/启动服务/连接业务库或Git发布。探针只能调用实际生产代码或原SFC逻辑，严格已知mock与finally清理；环境/loader/缺函数属于运行或结构证据，不能伪装业务RED。

设计产物必须给模块/内部API/状态所有权、精确写域候选、最小切片、行为保持与行为修复区别、所有受影响调用方、风险与兼容、正例/最小反例/同类family全集、冻结oracle及可信RED计划、真实Pinia/组件与资源观察方案。案例按原CR/QAC映射，不用原65+56总文件数替代本Session验收。说明哪些可在设计期可信复现，哪些需准入后由Builder落正式harness再RED，不能让Builder改oracle求绿。

保留S04839案例/184轨迹、当前53入口及52前缀、原40owner/7shape/9演进和4负控的回归保护；若当前runner的S048扩展哈希需要增加S049入口，设计明确版本演进与完整旧前缀保留，不直接换锁求绿。新harness同等审查，必须观测真实副作用、隔离临时目录、恢复global/卸载并传播失败。S053负责实际浏览器和DEV49，不以AST或受控资源seam冒称真实库渲染/保存重开。

原完整Vue检查三个TS6504、allowJs OOM和外域carrier诊断为已有证据限制，当前设计不为此重跑OOM或改全局配置。类型/lint按最终实际写域选择。完成设计后需独立预审与匹配执行准入，再进入Builder；设计/自检不关闭四CR、QAC04、QAC06或完整Goal。
