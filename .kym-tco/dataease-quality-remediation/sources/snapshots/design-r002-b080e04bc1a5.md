# S048 撤销、配置确认与保存一致性设计 r002

本设计是独立 Design lane `/root/s048_design` 的实现输入，不是 Builder 实现、独立验收或 Goal 完成。接收端已 validate/render `design-card-r002.json`，canonical SHA 为 `00ca26797d62dfc6fa96aad519211a36f75b18a7b0752c06ed8e166164ce11f4`。当前 authority 为执行 Goal 的“请执行这个Goal”；原24项、11QAC、S047→S053顺序与原延期责任保持，S047已独立关闭4/24。本 Session 仅负责 CR01/02/03/04/06/14 及 QAC02/03/06 的对应部分；真实保存重开仍须 S053。

本版针对独立 pre-review-r002 的 P1-01/P1-02 以及 document-activation-supplement-r001 的 ABA 义务作有界修订；r001三个文件及既有五案RED原字节保留，不重跑probe。39个case ID不增不减。P1-01指出本人r001把canvasSave和canvasSaveWithParams的managed返回值混写，事实错误在本版纠正。P1-02由下述明确的双Promise执行handle、单一terminal loading所有者解决；ABA由同步语义tuple观察加显式clear/activation hook解决。当前仍只供独立复审，不自授Builder准入。

## 已消费依据与当前证据

已读 AGENTS、项目 SGE kernel/Design recipe、execution Goal/authority/完整 completion-contract/context-r002、原 Goal/Stage Plan/台账与 instruction-assessment-r002、S048 intake、S047 result/独立review/root基线；原 `QuerySingleSelectDesignCarrierLifecycleDesign-r004.md`、其 Fixtures-r004、LifecycleImplementationCases-r001、PreparationCaptureCases-r001，以及当前 owner/session 测试。来源摘要与准确入口在 source-trace；cases-r002 是本轮冻结 oracle，Builder 不得改预期求绿。

原 r004“完整同步捕获与请求身份”已规定：名称检查期间同文档编辑仍发送捕获版本；首次 create 成功仅向仍同 epoch 的原新建会话绑定 ID，有新编辑仍 dirty、下次走 update。“回包、失败与乱序dirty规则”已规定：先退役自身 token；unknown 保留完整捕获，不能靠后来成功/时间/普通JSON清除；重叠更新不推断服务端顺序；同会话导航重入不得清账，跨进程保护未实现。本设计修复这些原规定的实现偏差，不扩展为服务端 CAS 或自动恢复。

`design-output/design-production-chain-probe-r001.mjs` 实际执行真实 Vue/Pinia、生产 dvMain/snapshot/canvasUtils，另挂载配置 SFC 并调用它的原 confirmClick。依赖的 API、样式常量、环境与子组件是显式 seam；不是完整 DOM/浏览器/后端。当前五组观察均执行成功：

- 实际 recordSnapshot 两次再 undo：open→unmanaged，恢复宽550但 readDesign 拒绝；allows=true 来自 unmanaged 放行，不能当 managed 仍有效。
- 将实际 Pinia snapshot 先 toRaw 以隔离 CR01，再经实际 prepareHistory/commitHistory/snapshotPublish：phase=open，实际 Store 发布/选中同一 raw，但 allows=false/readDesign拒绝，定位 CR02 的另一份根。
- 实际 canvasSaveWithParams 收 scalar `response.data='server-id'`：callback=1、dvInfo.id有值，owner.targetId仍null、unknown=[1]、blocksCreate=true；界面与内部身份不一致。
- 名称检查挂起时再次生产 Store confirmation：检查放行后 requests=0、pending=[1]，未发送也不能退役。
- 实际配置 SFC 上合法多选调用一次原 confirmClick：dialog仍开、当前multiple仍false、messages=[]、owner失活。未把验证函数替换为true，也未把丢接线当修复。

该脚本初次准备曾缺 canvasId/样式常量、模块缓存 realpath、fields fixture 等，均属 harness 配置失败，不计业务 RED。最终基线 JSON 才是 execution-ok 观察。正式冻结测试应更严格地将 API seam 下移至 request 边界，让真实 dataVisualization API 包装执行；当前 probe 的 API mock 不证明 headers/序列化或持久化。

## 接口、对象所有权与最小改法

CR01：由 dvMain 的 `recordQuerySingleSelectManifest` 与 `prepareQuerySingleSelectHistory` 对对象执行 Vue `toRaw` 后交 owner。登记和读取都统一，snapshot 仍登记实际追加的 newSnapshot，不向 JSON 塞标记，不以序列化值相等认证 Manifest。未实际追加、克隆/反序列化对象、其他 epoch 的记录仍拒绝或走既有明确 unmanaged 全根恢复；保留 calcData/renderChart 和不追加历史/不截 redo 的契约。

CR02：`prepareHistory` 只创建一份 detached restore componentData 根；prepared.value.componentData 与 capsule.designRoot 必须引用同一份根，capsule.rawComponent 从这份根取得。commitHistory 的绑定必须落到实际 publishSnapshot 的该根；dvMain `setComponentData` 只经 Pinia 代理而不另 clone，查询/reader 用 toRaw 校验实际发布组件。Snapshot selection、query gate、readDesign 和后续 redo 都验证这同一 raw；不把 allowsQuery 改成比较 ID 来掩盖引用错误。有效历史仍分配单调 revision/commit，普通历史保持现有身份字段保护。

CR03：配置确认先分流形态，再接管。增加小型显式 `classifyQuerySingleSelectConfirmationShape`，或等价的类型化 discriminated result：`legacy_shape | managed_candidate`。该分类只判断结构能力边界：唯一顶层 VQuery、单条件、普通文本 field.deType=0、displayType='0'、multiple=false、空cascade等现有 carrier 支持前提；不得把 prepareCarrier 的任意失败统称“不适用”。日期、多选、多条件、级联等明确普通形态在第一次确认就走原直接写路径，并显式退出本受管能力，保留普通确认/查询事件；不是先失败一次再靠下次 legacy。

对 managed_candidate：仍执行完整 carrier 校验、epoch/raw/expectedRevision 及发布复验。未知字段、非法值、陈旧组件/版本、prepare/commit失败属于受管失败，不能同次或下次静默 legacy。记录明确失败 latch（仅私有内存），通过已有 ElMessage+i18n 提示当前配置未应用，保持 dialog/当前根，重新打开/合法重新登记才解除；非支持形态与被拒绝候选要不同状态。不能把整个生命周期关闭，也不能撤去 dashboard.beginSession、DeCanvas.registerPending、Component/Select/query gate 接线。补充提交回调的局部类型，移除本改动触及的 committedResult/Component any，不扩大 any。

## 保存状态模型与业务政策

保存请求生命周期与查询编辑 token 分开。查询的 revision/commit/tokenGeneration 仍用于旧查询事件失效；保存 admission/application 不再使用每次确认/undo就变化的 query tokenGeneration。现有 owner 是模块私有单例，本轮不把私有账本放进可序列化 Pinia state。

最少类型：`SaveMethod='saveCanvas'|'updateCanvas'`；`ResourceId=string`（保持 String/Long 字符串，不转 JS number）；`SaveRemoteResult=success(resourceId?) | definitely_not_written | unknown(reason)`；`SaveSettlement` 为已退役/重复或无效 token 的判别联合，并对 success 明确 `application='none'|'identity_only'|'clean'`、dirty、outcome、可选 resourceId。`ok=true`只表示接受结算，不能代指已保存。结果未知与本地异常分开建模，不新造通用状态机 DSL。

保存 token 固定 document epoch、applicationGeneration、identity stamp（UID/OID）、seq、targetId/method/optType、完整 detached payload/intentDigest、editGeneration、sent。document epoch在确认/样式/undo/redo时不变；applicationGeneration是独立单调整数，只在真实文档激活/目标或模式/身份变化/clear/卸载时递增。它不能回退、不能在tuple回到A时复用旧值，不能清unknown账本。owner仍能查找旧token并退役/归档，settlement不以当前generation或usable作为查账前提。

选定新增局部模块 `src/utils/canvasSaveActivation.ts`，不导入Store、不依赖UI。它持有当前单例应用资格的generation、当前语义tuple及狭窄create-adoption票据，提供 `ensureCanvasSaveActivation(dvStore,userStore)`（幂等安装同步观察）、`readCanvasSaveActivation()`（只读快照）、`invalidateCanvasSaveActivation(reason)`（同步递增）、`adoptCreatedResourceIdentity(token,id,writeIdentity)`（狭窄已核采纳）。具体TS内部类型允许等价命名，但行为和入口固定。无新计时器、无全局事件总线；watch安装一次、与既有singleton Store同寿命，不随请求反复安装。

`ensureCanvasSaveActivation`在canvasUtils每次捕获前调用（实际Store实例作为参数，无模块级循环导入）；watch读取 `[dvInfo.id??null,dvInfo.type??null,dvInfo.optType??null,user.uid??null,user.oid??null]`，`flush:'sync'`，对各语义字段的每次真实变化递增generation。默认批处理watch不合格；同tick A→B→A必须至少两次递增，UID/OID在setUser直接赋值以及setUid/setOid都被覆盖。整体dvInfo替换但tuple相同（普通snapshotPublish）不递增；确认/editGeneration改变也不递增。

精确的显式hook：dvMain.createInit首个状态变更前 invalidate('create_init')；canvasUtils.initCanvasData在非onlyPreview实际加载启动、异步取数前 invalidate('load_activation')，onlyPreview不触碰编辑保存资格；dvMain.invalidateQuerySingleSelectSession首行 invalidate('unmount_or_explicit_invalidation')后仍调用owner.invalidate；user.clear首行 invalidate('user_clear')，放在现有invalidateMvpFilterSession/clearBindings/clearResourceImages之前，不能被后续清理抛错跳过。当前clear未把内存uid/oid置空，故只读UID/OID无法表示登出；不在本轮顺带改其状态清空或资源容错（S049责任保持）。user只导入该无Store依赖局部模块，不从user导入dvMain或canvasUtils，不形成循环。setUser/setUid/setOid由sync watcher覆盖，不再逐setter重复加hook。

已核create ID采纳是唯一狭窄例外：owner确认同document/generation/identity、原create目标未绑定、ACK非空scalar ID后，dvMain.bindCreatedResourceIdentity通过adoptCreatedResourceIdentity执行且只写 `dvInfo.id=id; dvInfo.optType=null; dvInfo.dataState='ready'`。票据只允许这些预定身份过渡，并验证结束tuple；不得全局暂停watch、不得用通用suppress标志吞掉回调中的其他目标/身份变化。预期null→返回ID及copy→null采纳不递增该token的applicationGeneration，后续保存target/dvInfo一致并走update；发生意外tuple变化则立即递增，不能继续clean应用。identity_only不写status/contentId/root/name/style，不运行旧成功callback。此例外和普通snapshot相同tuple都要有保护性正例，防止观察器修复反而把合法create/history失活。

发送资格：token真实存在且未结算、同document epoch/applicationGeneration/identity、相同 target/method/optType；不看查询编辑 revision/tokenGeneration。precheck期间同文档确认/undo后，仍发原捕获 payload；旧 payload 不重捕获、不读当前目标重选API。名称重复/检查失败/发送资格失效/markSent失败均在 finally 或明确终态退役未发 token；requests=0、pending为空、dirty保持，不进入unknown。已发后一般拒绝/断网/取消无法证明未写入，一律unknown；只有确知特定请求已终止未写入才 definitely_not_written。

结算与应用矩阵（cases逐项固定）：

| 情形 | 原账本处理 | 当前画布应用 |
|---|---|---|
| 同document create成功、无编辑、唯一独立保存、返回合法ID | pending删除、ack推进、target绑定 | owner.targetId与dvInfo.id同一个scalar；仅这次可清dirty/contentId/保存状态并执行成功callback |
| 同document create成功，但期间确认/undo/样式编辑 | pending删除、ack推进、绑定返回ID | identity_only：只绑定scalar ID及解除create模式必要身份字段；当前root/selection/name/style/contentId不覆盖、dirty保持；不执行旧成功callback（其会reset/导航/发布）；下一次真实保存必须update |
| 同document update成功但新编辑/重叠 | pending删除、ack推进；重叠组保留顺序不确定 | 不清dirty/contentId，不执行旧成功callback；不声称当前新版本已保存 |
| 目标/模式/身份/卸载已变，迟到成功 | 退役原token，记原资源ACK；不得写当前session ack/target | application=none；当前root/dvInfo/dirty/contentId/callback不变，不抹旧资源存在事实 |
| 缺ID或畸形create ACK | pending→unknown，保留完整捕获和原因 | 不能 updateDvInfoCall、不能成功callback/reset；dirty=true，仍阻止该来源再次create |
| 已发后结果未知 | pending→unknown | 不报成功、不自动重发、不推断ID；后来update成功不清unknown |
| 未发/确定未写入 | pending删除 | 不变，允许后续正常用户重试 |
| 重复/伪造/已处理token | 无重复结算或业务写 | 不重复callback/ack/绑定 |

create响应合同有明确证据：SDK `DataVisualizationApi.saveCanvas` 与 server 返回 String；当前 `updateDvInfoCall` 的 newId 直接写 dvInfo.id。故正式成功 fixture 必须用 `response.data='id'`，解析只接受非空string；无来源证据的 `{id}` 不作为兼容扩展，归unknown。update返回按现有status处理，绝不把整个对象写入id。identity_only不得复用会更新状态/contentId的updateDvInfoCall；应增加狭窄 Store action（如 bindCreatedResourceIdentity）只写 id 和 create→edit 必要字段，保留当前其他字段。full clean路径才调用正常状态更新与snapshot reset。create清dirty比较使用捕获的新建身份正规化，不以服务端新ID变化误判用户编辑。

unknown与跨文档边界：原合同要求同一编辑会话重入不能清unknown；现有新建路由只有 opt=create/pid/createType，没有draft nonce，单凭 createInit 不能证明独立新草稿。本设计**不采纳每次createInit自动新key**。应用资格用当前文档激活的内存epoch隔离；未确定账本保留已核身份+资源/新建来源scope，getState.blocksCreate只反映当前可识别scope，另一明确资源/type/identity不继承旧busy。未保存相同来源重入无法区分，则保守保留unknown阻断并显示可解释失败，不能猜新文档清账。跨进程保护、同URL明确新草稿nonce/新恢复UI不在本轮，不声称已解决；这不是删duplicate-create保护。document epoch只用于防旧回包污染，不能用新epoch洗掉同scope unknown。

实际入口链为dashboard onMounted→createInit/beginSession，已有加载→initLocalCanvasData→initCanvasData，dataV两index/panel/preview及toolbar app重载也进入同一个initCanvasData。所选hook在共同createInit/initCanvasData及既有dashboard unmount调用的dvMain invalidate中完成，不需要改dataV两index/panel/preview页面。普通snapshotPublish仍走updateCurDvInfo，tuple相同不推进generation。dashboard storage eventCheck只核嵌入权限，不充当身份失效证明。真正卸载与user.clear同步hook均保留旧token/unknown账本。

## CR14 最小共享保存编排、兼容矩阵与terminal所有权

先使CR04/06反例通过，再在canvasUtils内提取小共同流程：app/name checks→冻结method/payload的真实API→remote结算→本地应用/成功callback；不增加第二份保存控制流，不建立通用依赖注入框架。选定不新增canvasSaveFlow文件，共同实现留在已有canvasUtils；仅新增上述无Store依赖的canvasSaveActivation模块。

明确导出供两个toolbar使用的新局部执行入口 `canvasSaveWithCompletion(params,callBack): CanvasSaveExecution`；旧两个公开函数的名字、参数列表与返回时序保持。`CanvasSaveExecution`的两个Promise职责固定：

- `publicCompletion: Promise<CanvasSaveResponse | undefined>`：仅表达canvasSaveWithParams旧公开时序；managed等检查/请求/同步本地收尾和callback调用启动，legacy只等原precheck，保存网络已挂起即resolve undefined。不会等待async callback完成。
- `terminal: Promise<CanvasSaveTerminal>`：每执行恰好resolve一次，覆盖未发终结、真实HTTP终结及本地同步/异步callback完成。始终resolve类型化结果，不作为第二条未处理reject来源。字段至少有remote (`success/not_written/unknown/not_sent`)、application (`clean/identity_only/none`)、local (`ok/error`)、callbackStarted、可选脱敏error；unknown由完整账本另存。terminal不调用成功callback，不产生第二次settle。

两者来自同一内部执行实例，不能各启动一次网络。`canvasSaveWithParams(params,callback)`只返回该实例的publicCompletion；`canvasSave(callback)`仍 `await canvasSaveWithParams(null,callback)` 且不return。因此canvasSave不论managed/legacy都resolve undefined。两个toolbar改用canvasSaveWithCompletion同一执行实例，并同时消费publicCompletion错误与terminal。

精确返回矩阵：

| 入口/路径 | resolve值与时刻 | callback与terminal |
|---|---|---|
| canvasSave，managed clean/identity_only/none | 等managed分支处理结束，始终undefined | 只有clean启动callback；terminal另等其async完成 |
| canvasSaveWithParams，managed clean | 返回原response；在同步callback调用后，不等待其async Promise | terminal在async callback完成后resolve |
| canvasSaveWithParams，managed已知远端success且identity_only/none | 为保持旧managed成功返回时序，返回原response；不代表当前已保存 | callback=0；terminal写明application及dirty，禁止调用方以response存在宣称当前clean |
| 两旧入口，managed unknown/阻断/未发终结 | undefined；managed网络或同步本地异常可reject | unknown不callback/reset；terminal仍resolve结果 |
| 两旧入口，legacy | 完成原precheck并挂起HTTP后，早resolve undefined | HTTP真正结束后才应用/回调；terminal不能提前 |

错误边界：网络try/catch只包真实检查/HTTP；本地Store/snapshot/同步callback错误在remote已定后独立记录。同步本地throw在managed publicCompletion reject、terminal.local=error；async callback rejection在publicCompletion可能已resolve，不能声称其日后reject，必须由terminal.local=error并经下面可观测通道报告。legacy挂起网络之后的reject同样不能反转已resolve的公开Promise。

选定可观测错误通道为内部 `reportCanvasSaveTerminalFailure`：对terminal的network unknown/local error调用已有 `ElMessage.error(t('commons.save_failed'))`并 `console.error` 输出脱敏的固定阶段/错误类别（不输出payload/token/连接信息），每执行一次；预检名称重复/非法名等已显示专门提示的结果标 `reported=true`，不再双报。两个旧wrapper即使不消费handle，也保证这个通道执行；toolbar只做releaseOnce与必要固定阶段日志，不另重复弹错误。所有旧callback返回的Promise由执行实例显式接住，绝不能成为unhandled rejection。terminal报告失败不二次settle，也不把已知success改写为unknown。

loading选定单一所有者方案：toolbar在现有tryShowLoading后创建 `releaseOnce`闭包；从保存开始到最终发布结束，额外loading引用始终归该闭包所有。toolbar clean callback保留业务顺序，withPublish分支必须 `await publishStatusChange(status)`，使callback Promise覆盖整个发布过程；移除callback内部原tryHideLoading `.finally`，只在 `execution.terminal.then(releaseOnce)`统一释放。没有callback的identity_only/none/unknown/预检拒绝/失败同样在真实terminal释放；同步启动异常用catch调用同一个releaseOnce。不能用publicCompletion.finally释放（legacy会过早），也不能callback和terminal双重释放。DvToolbar在nextTick前取得lease，其nextTick启动异常/组件在启动前卸载也执行releaseOnce；启动之后卸载只撤销应用资格，lease等待该请求terminal，不能靠卸载伪造远端终止。

clean callback中的router.replace按原catch规则处理；app initCanvasData原回调流程维持，不要求为新产品架构重构。只有发布阶段必须返回/await真实publish Promise，以覆盖本次loading所有权。async callback后续错误由terminal可观测记录。对late/identity_only不执行旧callback，不通过它导航、发布或清dirty。MobileConfigPanel把保存前reset移到clean成功后；失败保持dirty。

兼容保全：params.status原真值优先不顺带更改；legacy DTO构造/名称规范化/GroupArea和linkageFilters清理及顺序、managed detached design overlay、API路径/loading与app检查参数保持。使用真实saveCanvas/updateCanvas及其Axios认证/HMAC/语言/组织/嵌入头和originName转换，不另造Axios、不改API源码。其他callback调用方（DbToolbar preview/外参，DvToolbar外参，CanvasCore/Senior跳转联动，chart editor数据集编辑）保持原入口/参数，仅clean才执行，不要求触及其文件。

## 写范围、实施顺序和验证交接

Builder仅允许下列精确machine write_scope，JSON文件cases-r002/source-trace-r002同时给出同序列表；没有通配、必要路径兜底。新文件明确列名，不要求为了用满写域而改动；API/SDK/后端/XPack仍只读。

生产修改：query-single-select-session.ts、dvMain.ts、snapshot.ts、QueryConditionConfiguration.vue、canvasUtils.ts、DbToolbar.vue、DvToolbar.vue、MobileConfigPanel.vue、user.ts；生产新增仅utils/canvasSaveActivation.ts；语言仅zh-CN.ts/en.ts/tw.ts。页面激活已由共同入口hook覆盖，不选dashboard/index.vue、dataV两个index、panel/preview或其他保存callback调用方为本版写域。

测试新增仅tests/quality/s048-lifecycle-save/check.mjs、harness.mjs、fixtures-r001.json。维护接线仅quality/inventory-r001.json、run.mjs、check-runner.mjs、README.md、replay-inputs-r001.json、create-replay.py；原query-single-select-session.test.ts只允许针对invalidate后INVALID_TOKEN冲突断言作旧新语义映射，保留其他unknown/BUSY_CREATE/乱序等断言及历史副本。S047原56源码与52默认入口原有有序fingerprint保留，通过新的版本化extension字段纳入S048，不重写原锁。

当前root两baseline manifest已保全其中其他现有路径；新增user.ts不在这20份baseline内，root须在准入前追加其原字节与摘要（不能改旧manifest）；新增activation模块与三个新测试文件应在准入前确认原本不存在。若Builder发现确须其他路径，先回报具体差异并经delta准入，不能利用本设计概述扩大写域。

实施顺序：冻结本设计/cases及probe摘要→独立预审→匹配准入→Builder先落正式真实链测试并记录RED（缺依赖/loader失败不算RED）→CR01/02同根→CR03分流和反馈→CR04/06身份/结算→CR14小共享→同case GREEN与保全检查→独立Validator/Closure。测试基础设施可由Builder在准入后首步完成，不能Builder改冻结case判定。

正式harness复用已有 Vue compiler/renderer、真实Pinia与production store/snapshot/controller/canvasUtils/API。允许UI外壳/环境/HTTP request严格seam；不得mock dvMain/snapshot、复制owner/confirm/save控制流或用纯helper代替整链。setupState调用原confirmClick是有界组件测试，至少一条应通过真实render的确认button处理器（可显式UI shell）验证接线。用于挂载的fields/condition等必须有效，不能把validate短路当管理分流通过。每个反例输出contract_valid/execution_ok/expected_fingerprint与实际观察；负控需要定向破坏identity/unknown/callback守卫并使同一用例失败。

cases-r002文件给定每案初态/事件/oracle/期望fingerprint及当前证据层。五个现有probe覆盖核心业务偏差，其他边界在Builder首步补执行见证；不能因它们当前未执行而假填RED。最小检查是新增真实链入口、相关session/carrier测试、定向ESLint/类型入口；再跑当前可信quality默认完整分母（原52+新增）、types/runner/harness。依赖已安装Node24/TS4.9.5，不安装/不启动服务。S053才执行授权环境中的真实浏览器保存重开、原DEV49逐项对账与最终集成；API seam成功不证明持久化重开，真实权限仍属原延期边界。

本版在原39案内增加明确子轨迹，不追加第40案；无Scope Delta；其可声明上限为“可独立预审的设计、冻结案例和有界基线证据”。未知/未运行保持显式，不能关闭任何S048发现。
