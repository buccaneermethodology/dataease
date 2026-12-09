# S048 撤销、配置确认与保存一致性设计 r001

本设计是独立 Design lane `/root/s048_design` 的实现输入，不是 Builder 实现、独立验收或 Goal 完成。接收端已 validate/render `design-card-r001.json`，canonical SHA 为 `bb468019236c74c471e594bee8c8ac0059996229b0c3d73a45c432d41143d506`。当前 authority 为执行 Goal 的“请执行这个Goal”；原24项、11QAC、S047→S053顺序与原延期责任保持，S047已独立关闭4/24。本 Session 仅负责 CR01/02/03/04/06/14 及 QAC02/03/06 的对应部分；真实保存重开仍须 S053。

## 已消费依据与当前证据

已读 AGENTS、项目 SGE kernel/Design recipe、execution Goal/authority/完整 completion-contract/context-r002、原 Goal/Stage Plan/台账与 instruction-assessment-r002、S048 intake、S047 result/独立review/root基线；原 `QuerySingleSelectDesignCarrierLifecycleDesign-r004.md`、其 Fixtures-r004、LifecycleImplementationCases-r001、PreparationCaptureCases-r001，以及当前 owner/session 测试。来源摘要与准确入口在 source-trace；cases-r001 是本轮冻结 oracle，Builder 不得改预期求绿。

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

保存 token 固定 document epoch、identity stamp（user getUid/getOid）、seq、targetId/method/optType、完整 detached payload/intentDigest、editGeneration、sent。document epoch 在确认/样式/undo/redo时不变；仅实际目标/模式切换、用户/组织身份变化、卸载使当前应用资格失效。owner 仍能找到失效前已签发 token 并退役/归档其远端结果；不能先检查 usable/generation 后拒绝 settlement。

发送资格：token真实存在且未结算、同document epoch/identity、相同 target/method/optType；不看编辑 revision/generation。precheck期间同文档确认/undo后，仍发原捕获 payload；旧 payload 不重捕获、不读当前目标重选API。名称重复/检查失败/发送资格失效/markSent失败均在 finally 或明确终态退役未发 token；requests=0、pending为空、dirty保持，不进入unknown。已发后一般拒绝/断网/取消无法证明未写入，一律unknown；只有确知特定请求已终止未写入才 definitely_not_written。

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

具体入口：dashboard onMounted的createInit/beginSession、initLocalCanvasData→initCanvasData→updateCurDvInfo、dataV两index createInit/initCanvasData、panel ViewWrapper与PreviewCanvas、toolbar app保存后的reload；普通 snapshotPublish→updateCurDvInfo 不表示切文档。不得在通用 updateCurDvInfo 或 setComponentData 每次调用时新建epoch。canvasUtils在同步capture时与每个发送/响应应用边界读取当前UID/OID与目标；dashboard现有storage eventCheck仅做嵌入权限检查，不能假设它已经撤销保存token；onUnmounted现有invalidate必须撤销当前应用资格但保留账本。用户clear的其他资源清理异常属于S049，不在这里扩大重构。

## CR14 最小共享保存编排与调用兼容

顺序必须是先让CR04/06正式反例通过，再抽一份局部共同保存执行（canvasUtils内私有函数，或新增utils/canvasSaveFlow.ts）。共享内容限捕获后的 app/name checks → frozen method/payload 的真实API调用 → remote结果分类；managed owner处理和legacy本地状态收尾用小型 typed hooks表达。不要抽巨大依赖注入框架，不把真实调用链换成测试替身。网络 try/catch 只包网络；成功后的Store/snapshot/同步callback异常独立传播/报告，不回头把已知远端成功改成unknown。异步callback rejection同样须可观测且不二次结算；不得二次调用callback。

兼容矩阵：

- `canvasSave(callBack)` 与 `canvasSaveWithParams(params,callBack)` 名称/参数保留。当前 managed Promise 等待保存并返回response，legacy Promise 在完成precheck并挂起保存后就resolve undefined；调用方无await这些返回值，仍须保留这个时序差异，不能抽取时意外统一。callback收到原response，仍作为成功后的动作入口；只有当前版本真实clean保存才调用。managed未知/阻断返回undefined；网络错误传播不伪报成功。
- 保留 params.status 现有真值优先语义，不顺带修 status=0判断。legacy DTO构造/名称规范化/GroupArea与linkageFilters清理顺序、API路径/loading、app检查参数保持；managed仍仅清理捕获副本、使用design overlay。普通JSON/模板/已保存打开不认证新managed来源。
- API `saveCanvas/updateCanvas`、Axios认证/HMAC/语言/组织/嵌入头以及updateCanvas的originName转换保持，使用真实API函数；测试在最外层request边界控制响应，不另造Axios。
- `DbToolbar/DvToolbar.saveResource` callback会无条件resetStyleChangeTimes、导航、重载app、发布或显示成功，故identity_only/none/unknown不能调用。两toolbar异步catch/finally与loading引用需在本次影响范围内针对“未调用callback”及reject补齐，防止withPublish占用loading永不释放；不能靠运行旧callback释放。不要提前reset dirty。
- MobileConfigPanel当前调用保存前resetStyleChangeTimes，须移到确认clean成功之后；canvasSave本身负责正确清理，不可留下失败被UI判clean。
- 其他canvasSave调用方：DbToolbar previewOuter/openOuterParamsSet、DvToolbar openOuterParamsSet；CanvasCore linkJumpSetOpen/linkageSetOpen；Senior linkJumpSetOpen/linkageSetOpen；chart editor onDatasetEdit。它们只在clean成功后执行原callback，不改参数/事件。全调用方定位列于trace；不引入新公共事件。

## 写范围、实施顺序和验证交接

Builder生产允许范围：query-single-select-session.ts（含形态分类或相邻小模块）、dvMain.ts、snapshot.ts、QueryConditionConfiguration.vue、canvasUtils.ts、必要的局部canvasSaveFlow.ts、DbToolbar.vue、DvToolbar.vue、MobileConfigPanel.vue、为document激活/失效确需的dashboard/index.vue及canvas初始化入口；如需修改 dataV 两index/panel/preview仅限同一激活边界。新增i18n键须补现有受支持语言文件。禁止API/后端/SDK/XPack/数据库/schema、安装/Git写、冻结历史/旧失败报告、测试oracle写入。

Builder测试允许新增 `tests/quality/s048-lifecycle-save/{check.mjs,fixtures...}`；可最小修改quality的inventory-r001.json/run.mjs/check-runner.mjs/README.md/replay-inputs-r001.json及必要create-replay.py（保持旧原56源码和当前52入口原顺序/分母，再追加有版本的S048扩展入口与负控，不能重写旧冻结fingerprint）。原session.test.ts中旧 invalidate后INVALID_TOKEN是旧可执行见证：保留原文件历史可追溯记录，以新维护用例明确替代该语义，若需当前入口调整应只针对同条有冲突断言并记录旧新映射，不删unknown/BUSY_CREATE/重复请求/乱序断言。生产关键行为不得只测helper。

实施顺序：冻结本设计/cases及probe摘要→独立预审→匹配准入→Builder先落正式真实链测试并记录RED（缺依赖/loader失败不算RED）→CR01/02同根→CR03分流和反馈→CR04/06身份/结算→CR14小共享→同case GREEN与保全检查→独立Validator/Closure。测试基础设施可由Builder在准入后首步完成，不能Builder改冻结case判定。

正式harness复用已有 Vue compiler/renderer、真实Pinia与production store/snapshot/controller/canvasUtils/API。允许UI外壳/环境/HTTP request严格seam；不得mock dvMain/snapshot、复制owner/confirm/save控制流或用纯helper代替整链。setupState调用原confirmClick是有界组件测试，至少一条应通过真实render的确认button处理器（可显式UI shell）验证接线。用于挂载的fields/condition等必须有效，不能把validate短路当管理分流通过。每个反例输出contract_valid/execution_ok/expected_fingerprint与实际观察；负控需要定向破坏identity/unknown/callback守卫并使同一用例失败。

cases文件给定每案初态/事件/oracle/期望fingerprint及当前证据层。五个现有probe覆盖核心业务偏差，其他边界在Builder首步补执行见证；不能因它们当前未执行而假填RED。最小检查是新增真实链入口、相关session/carrier测试、定向ESLint/类型入口；再跑当前可信quality默认完整分母（原52+新增）、types/runner/harness。依赖已安装Node24/TS4.9.5，不安装/不启动服务。S053才执行授权环境中的真实浏览器保存重开、原DEV49逐项对账与最终集成；API seam成功不证明持久化重开，真实权限仍属原延期边界。

本设计无Scope Delta；其可声明上限为“可独立预审的设计、冻结案例和有界基线证据”。未知/未运行保持显式，不能关闭任何S048发现。
