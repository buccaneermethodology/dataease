# S049 采用恢复与有限清理设计修订

## 本版范围与处置

本版承接 `design-r001.md` 的原始CR/QAC、七library、查询变换、metadata、timeout、DEV权限桩及后续责任，替代其中恢复政策、资源完成判定、重试入口与旧c2回归的设计。当前为同一设计身份第1轮预审后的修订，下一次为第2/3轮Delta Review。对应逐项处置见 `design-repair-output-r001/dispositions-r001.json`。

原义务仍为24 CR、11 QAC、S047–S053七Session。S049负责CR05/07/11/13与QAC04，贡献QAC06/08。原S048有界独立成果、39案例/184轨迹、当前53入口、52前缀、40owner/7shape/9演进与4负控继续作为回归基线。设计产物、方法探针与实际修复各有独立证据层，当前关闭集合保持10/24及QAC02。

| 发现 | r002处置与来源 |
|---|---|
| F01 | U01改为有界恢复oracle，拆正常失败、补偿失败、外部写入、save事实变化。真实owner探针补证save变化可不改editGeneration |
| F02 | U02改为有限adapter策略，绑定已安装版本/源码SHA/依赖声明/本地lock来源，区分first-party释放完成、vendor API返回、partial/unknown |
| F03 | 当前生产dispose成为重试入口，按项最多两轮，实际owner持有到有界终结。旧c2逐50案演进，历史原件原字节保留 |
| F04 | 补label六项、owned resize、legacy三adapter及其内部项、slider、carousel、mapTimer、S2三个结算路径，逐slot来源/owner/fixture/轨迹映射 |
| N01 | 保留必需的窄journal与私有guard，采用预分配缩短发布段。owner新增一个同步事务入口，snapshot复用原action，撤回七个checkpoint/snapshot专用API的必需性 |
| N02 | 89个旧case ID全保留，含U01/U02。每条实际轨迹冻结唯一ID、fixture实例、事件步骤、argv及观察谓词，case/variant/实际执行分别计数 |

## 最小实现选择

先把所有clone、DTO加工、metadata getter、cache新数组及对象字段候选放在准备阶段。原W01–W22仍是固定故障写点。W05/W06对应真实setViewDataDetails的data/calParams，W14写canonical.pageInfo，W18写私有editGeneration/dirty。正常发布采用预分配引用替换，进入发布后不再clone、不emit、不做错误UI。snapshot仍由真实 `recordSnapshotCache`执行，harness在其真实内部三个写点注入。预分配减少可抛点，仍需处理Pinia订阅和同步watcher、真实method-after故障，因此窄journal与owner guard有实际必要。

拟新增一个实例私有同步入口 `withFilterPasteDocumentEdit(run)`，dvMain同名转发，唯一新增消费者为wrapper局部coordinator。入口捕获owner状态，向run传入一次性opaque ownEditToken，接收本次journal的成功/补偿结果并给出owner恢复判定。coordinator显式调用 `recordSnapshotCache(type, viewId, ownEditToken)`，snapshot把第三个可选内部参数传给 `dvMain.markQuerySingleSelectDocumentEdited(ownEditToken)`，再传给owner.markDocumentEdited。其余既有两参数snapshot调用与无参mark兼容。token只存在闭包和这次内部调用参数中，执行结束失效，不进入state/JSON或用户诊断。

coordinator与有限按项cleanup可以放在同一局部模块，按实际依赖决定是否单列cleanup文件。能力纯函数仍只集中重复的library→renderer family规则，组件映射保留在FilterPasteRenderer。UI hook五种具体map type的35s判断保留既有来源，避免增加新helper来合并语义不同的规则。候选路径清单为上界，条件文件只在实际改动需要时使用。

## F01与U01的有界恢复

### 三类guard

**G-OWNER**捕获session对象身份、epoch、phase、revision、commitId、tokenGeneration、saveActive、targetId、scope/scopeGeneration/scopeIdentity及editGeneration/dirty。owner在实例私有WeakMap验证ownEditToken精确身份、session、有效调用和未消费状态，只有携带该token的一次mark登记ownEditDelta并消费许可。同一调用栈内的任何无参mark、错误token或重复token都按外部mark增加externalEditVersion，仍执行原本的editGeneration/dirty逻辑。私有上下文的存在不能让无参mark自动获得own身份。snapshot action的Pinia before/after订阅与同步watcher中调用无参mark都属于外部，必须在真实链分别观测。token不作为对抗同权限恶意脚本的安全凭据。

**G-SAVE**增加实例私有单调saveFactsVersion。只有真实改变保存事实的入口才增加，具体为成功captureSaveIntent在修改scope/target/seq/pending之前、成功markSaveSent在修改sent之前、settleSave在删除pending/写unknown/ACK/归档ACK/overlap或改变dirty之前。beginSession、invalidate、confirmation/history commit及能力退出由G-OWNER的session/phase/token/edit身份覆盖。stamp从内部入口处维护，不能仅比较公开getState，因为getState未暴露sent、saveSeq和完整scope/overlap。私有stamp只作变化guard，不恢复、不序列化。已有save pending/unknown对象、saveSequence、saveSeq、ACK、sent、scope与overlap均不进入journal写域。

**G-WRITE**每个journal项绑定target对象、键、自有键存在性、写前引用/值、预分配写后引用/值、operation代次。写前登记，写完再确认，after-write故障可识别已经生效。补偿只在该项仍等于本次写后值、原target仍属当前owner且没有该项外部写入记录时进行。被外部改写的同键保留外部值，未被外部碰过的其他项继续恢复。缺键与own undefined分别保存，复合对象恢复旧引用。

### 同步watcher与真实所有权

撤回整operation期间无条件豁免两个wrapper watcher的方案。每个实际写入建立仅一次消费的write permit，包含已准备的目标view/element/context下一投影。两个sync watcher只在本轮观察严格匹配该permit对应投影时确认own transition。其他同步通知、嵌套通知或投影偏离增加externalGeneration并标记abortRequested。permit退出当前setter即撤销，不跨await。外部通知只标失效，采用调用栈统一补偿后再退役候选，避免watcher在写一半时销毁正在采用的资源。

UI hook的targetGeneration继续记录其实际观察，入采用前最后一次消费request.isCurrent。采用段内用coordinator的per-write guard和wrapper两个watcher判定当前资格，避免把本次canonical写入引起的UI generation变化误当外部编辑。最终结果沿现有request一次结算。正式轨迹同时运行外部watcher先注册/后注册两种次序，且检查context watcher、targetGeneration和失效后迟到回调。可观察上完全相同且无状态变化的写入无新增业务影响，发生实际投影偏离时不得凭publishingOperationId吞掉变化。

### 四种恢复结果

| 条件与注入点 | 本次画布/缓存补偿 | 私有owner与保存事实 | 必须观察的终态 |
|---|---|---|---|
| 单次前向故障，外部guard不变 | W01–W22已写项逆序各一次恢复，旧active继续有效，候选失活后退役 | 精确撤销ownEditDelta并还原原dirty；pending/unknown/seq/ACK从未写入 | restored=true，全部本次值/引用等于before，失败恰一次，busy=false |
| 任一补偿项自身一次或持续抛错 | 每项补偿最多一次，其他项继续，主错误和补偿错误分别保留 | 没有外部owner变化且所有文档/缓存项恢复时才精确撤销ownEditDelta。残余文档仍变化时保留现有generation/dirty，未发生mark时通过现有mark记录这次残余编辑 | restored=false，报告残余slot和错误code，既有paste_failed结果，候选不再发布 |
| W06后外部style编辑或W16后外部同键customFilter编辑 | 自己仍拥有的其他项恢复，被外部写过的字段和其新值保留 | externalEditVersion变动时保留当前owner状态，恢复不能清掉外部editGeneration/dirty | compensation=partial_external_preserved，restored=false，外部style/tree与generation保持 |
| W18后capture/sent/settle/unknown/ACK或scope/身份变化 | 每项仍按G-WRITE恢复，目标owner已替换时只补偿仍归属旧target的私有候选项，当前新画布不写 | G-SAVE/G-OWNER有变化则不回写旧owner editGeneration/dirty，保留该事件结束时当前owner的实际dirty，可true也可false；保存事实全部保留 | compensation=bounded_owner_changed，restored=false，当前dirty等于事件真实结果，pending/unknown/sent/ACK可独立推进 |

正常恢复后的旧保存仍按真实token继续结算，保存成功清dirty的条件沿S048。外部保存读取过本次临时文档时，stamp防止事后回退它依赖的代次。未知结果在其原scope保持unknown。不存在通过恢复伪造已保存成功或清除旧unknown的路径。

`S049-U01`现为上述有界工程策略，expected/fingerprint已填。主错误、compensation错误、外部保护状态分别记录，报告本身逐项隔离。补偿持续失败可以保留残余并如实报告，重载按钮、人工恢复流程和无限恢复保证均不进入本版依赖。新增owner探针正常执行4轨迹，确认capture、sent、unknown和ACK都能在editGeneration不变时改变保存事实。候选guard与恢复实现尚待正式harness验证。

## F02与U02的有限adapter完成策略

机器表 `adapter_evidence`绑定当前安装版本、package.json声明及本地 `.package-lock.json` 相关resolved/integrity、源码SHA。S2为2.7.2、TinyMCE为6.8.6、G2为5.4.8、L7/L7-core/L7-scene为2.23.1、L7Plot为0.5.11。主package当前仅声明部分顶层范围，未跟踪根lock文件，后续重放必须校验这些已安装包的实际版本和源码摘要。版本或摘要不同先更新有限adapter证据及相关case适用性，历史方法探针结论保留原版本。无需下载或安装。

每个slot记录 `liveness`、`attempts`、`callEntered`、`completion`、首错和本轮错。completion分为released、api_returned、retryable_failed、partial_unknown、unconfirmed_async。first-party独立原语通过实际完成谓词才是released。vendor顶层正常返回记录api_returned，可证明该次公开API正常完成，内部资源完整释放/GPU完成仍需相应证据。一次内部异常之后再次正常返回、destroyed或removed单字段均不能把partial_unknown改成released。

| adapter | 当前源码事实 | 可重试与完成观察 | 异常/未知处置 |
|---|---|---|---|
| first-party timer/off/disconnect/remove与本地ref清理 | 调用点与回调引用由本代owner持有 | 每项独立，成功后记录完成并不再调用。已知before-effect故障可在下一轮重试。事件解绑观察同一target/event/callback/capture，timer观察同一ID，DOM观察原节点脱离，ref观察compare-and-clear | 本项失败保留到第二轮，其余项继续，持续失败终结为retryable_failed/exhausted并报告。复合callback内部调用vendor前由本地item设置callEntered，只有尚未进入vendor的失败可按before-effect重试 |
| S2 SpreadSheet.destroy | 先destroyed=true，后overscroll、event、controller/facet/hdAdapter/interaction/store/tooltip/canvas/container等 | 方法进入前的明确before-effect阻断可重试；完整首次返回只记api_returned，harness另观察fixture内所有后续独立seam计数。component自有timer、observer、layout-off、settlement全部独立释放 | 方法内部抛错为partial_unknown，保留原对象和首错到本轮终结，不再调用已destroyed顶层假装修复，不访问vendor私有内部对象强制销毁 |
| TinyMCE remove/destroy | remove先removed=true后unbind、manager remove、DOM、plugin与destroy；destroy有单独destroyed门 | before-effect阻断可重试，完整首次返回只记api_returned。component自有document/field/content监听、timer先独立释放。harness核remove尾部destroy及DOM seam，可观察已部分完成 | removed=true且destroyed=false的内部异常保持partial_unknown，第二次remove正常返回不消除它，不以强行destroy补齐未知remove步骤 |
| G2 SDK destroy | BEFORE_DESTROY、unbindAutoFit、reset、runtime.destroy、container移除、AFTER_DESTROY | first-partyscope/adapter清理先拆开，外层明确before-delegate seam故障可重试。SDK完整返回为api_returned，AFTER_DESTROY与canvas节点观测是有界补证 | SDK已进入后抛错保持partial_unknown，scope里的其他项照常完成；不重放潜在已生效SDK内部步骤 |
| L7Plot view/dotLayer destroy | off、多个control remove、tooltip、scene.destroy连续执行 | wrapper/bridge与label等first-party先独立释放，入口前阻断可重试，正常返回为api_returned | 内部异常partial_unknown，各scene/view/dotLayer按真实身份独立保留结果，不用一个成功包装器覆盖子项失败 |
| L7 Scene/L7Wrapper | SceneService destroy含连续服务与延迟renderer销毁，wrapper委托ready.dispose | ready桥/label逐项可确认。scene返回为api_returned，声明有延迟部分时附unconfirmed_async。销毁事件/DOM脱离只证明该观察层 | 无GPU完成声明。内部/延迟失败记录partial_unknown或unconfirmed_async，不能仅等待一微任务就标全释放 |

`S049-U02`现冻结为这一状态与重试策略，相关SDK内部受控探针预期为partial_unknown保留、后续本地资源继续、顶层no-op不改判。原AC要求有界安全重试和可靠反馈，API内部任意故障的最终修复未被加入验收。错误报告只含operation、slot、阶段与错误code，私有harness可以核原Error identity，用户日志不输出tree、response、身份tuple或异常原文。

## F03的可达生产生命周期

不再要求“初次失败后所有后续dispose均不能重试”。同一个本地cleanup scope由prepare闭包建立，handle.dispose和child onBeforeUnmount调用同一scope。每个scope先同步失活，活动myChart/activeG2Scope等compare-and-clear后将捕获资源放入该scope。已released不再尝试。retryable_failed允许下一次真实dispose进入第二轮。running时重入只返回in_progress，不递归。

wrapper中的 `retireNode(node, reason)`在准备失败/取消/超时/目标与类型切换/采用后旧nodes/父unmount实际调用handle.dispose，并读取CleanupReport。同步遍历先尝试所有node，收集失败scope，排入一次queueMicrotask最终轮。闭包直接持有待清理scope，不依赖已移除的VNode或组件refs。child先卸载与父先卸载最终共享同一attempt计数。late-ready的Promise handler捕获本operation的retire函数，失活后返回handle仍立即走同一两轮策略，拒绝/错误有catch消费者。

每个资源最多两次允许的实际释放尝试，预算不随dispose次数、scope替换或新节点重置。未知内部完成项最多进入vendor一次，其后只做只读观察与报告。第一轮微任务前如果child卸载已经完成第二轮，微任务只读终态。最终轮后产生脱敏终结报告，released、api_returned、exhausted、partial_unknown、unconfirmed_async分别统计。原错误与仍未完成的slot保留在报告，owner在完成终结回调后释放资源强引用及队列闭包，避免永久registry。持续失败被如实报告为清理未完成，终结不升级为资源全部释放。

G2 scope remove/replace同样绑定旧资源项ID。失败旧项存入该scope的退役槽，新的相同key资源独立登记，最终轮只重试旧项。准备失败时scope从未返回handle，也由组件同一局部scope捕获并终结。prepare尚未返回而child卸载时，onBeforeUnmount使用已经创建的scope失活，不必等handle。indicator只有失活门，重复dispose无需虚构SDK资源。

PreparedFilterPaste.dispose可返回 `CleanupReport`，现有忽略返回值的调用方兼容。五renderer、FilterPasteRenderer、wrapper、map ready都在候选调用方内。G2 scope原Error[]调用方仍可读原错误数组，通过同scope的内部report取得完成状态。无需另加仅测试可达的retryDispose接口。公共request `{ok,reason}`、组件事件和后端契约保持。

## F04逐slot清单与现行c2

`cases-r002.json`的 `resource_slots`是本版资源清单。每项包含真实path/function与行锚、创建owner、退役owner、fixture、fault位置、case/trace ID和完成观察。复合first-party cleanup拆到独立操作，至少包含下列增补。

- label cleanup独立scene.destroy off、RAF cancel、ResizeObserver.disconnect、map.move off、map.resize off、svg.remove，destroyed只负责失活。由map/bubble-map/point-fallback的真实attachMapLabels连接创建和bridge捕获，字体ready及RAF晚到不再调度。
- owned resize包含clearTimeout(g2ResizeTimer)及dequeueResize(containerId)。legacy assist、tiled、pagination分别展开3个legend off、afterrender/off/observer/style恢复、5个chart off与每navigator goTo恢复/状态删除。新代navigator被改写时compare-and-restore不能覆盖它。
- slider展开document pointermove/up/cancel、canvas pointerleave、capt获slider.onDragEnd、chart AFTER_RENDER off，pointerdown handler按实际可持有引用登记并从同代target移除，必要窄改位于common_antv.installG2SliderAdapter。
- carousel只处理本family已由scope/legacy持有的清理路径。stop内timer/scroll取消、4项事件解绑、observer、start/resize队列和仅最后实例退出的page scroll/timer拆开，旧实例不能清掉同container新实例缓存。
- mapTimer的500ms调度与bridge 30000ms超时分开登记，取消时尚未创建ready桥也能结算原renderPreparedMap。
- S2分别记录cancelS2Wait的layout Promise reject、strictS2Render.reject和resolveRenderChart的resolvers drain，三个不同等待链均恰一次结算；layout finally off异常不跳过其他项。

新增源码候选仅限这些实际cleanup函数。root已保全label到baseline-addendum-r001，另五文件到baseline-addendum-r002。其他map绘制业务、布局算法、图表计算及通用架构无新增修改要求。

旧c2的50条冻结case全部逐ID保存在 `c2_case_evolution`。28条正常map与4条正常G2保持正常计数、引用先清空、同代SDK体恰一次、无查询/Store发布。14条map throw及4条G2 throw保留旧seam、身份、fixture、顺序和原报告。原seam在destroy方法入口抛错，对生产owner已是callEntered=true，因此现行轨迹记录一次进入、SDK body为0、partial_unknown，随后dispose不得用SDK正常返回消除该未知。另各有本地item尚未invoke vendor的持续/一次before-call故障轨迹，前者两轮失败并终结exhausted，后者第二轮delegate实际SDK body一次。这三条轨迹的故障位置明确不同。旧绝不重试/固定warning次数/handle抛出通道按CR07/CR05演进为有限可重试项计数、完整报告及不打断其他资源，首sentinel identity仍可追溯。

新现行c2维护入口为 `tests/quality/s049-paste-reliability/c2-current.mjs`，复用原fixture和真实SFC入口，历史check.mjs原字节保留为历史回放。默认runner原52前缀与S048第53项的path/argv/顺序不动，原c2路径以显式版本选择转入现行维护入口，历史模式校验旧冻结case SHA并在原归档源码上运行。因当前生产不再满足历史no-retry数值，不能要求同一历史源码合同在新生产上同时通过。新增路由必须在受影响c2入口中仅增加显式版本调度，原witness正文完整保留，source trace列候选与映射。当前通用入口参数为 `--contract-version s049-v1` 或默认现行，历史参数 `--contract-version historical-r003`，未知版本非零。

原53入口顺序保持只表示入口身份。现行版本变化另有version manifest并绑定旧/新合同SHA和逐case演进依据，原4负控、40owner/7shape/9演进保持有效。独立审查需核对该版本路由及完整diff，不能仅更新hash。若采用独立新runner配显式runner版本manifest，同样必须保留原53旧入口来源与逐项有效/历史映射，不能静默删除旧c2分母。

runner扩展仍用独立extensions_r002，旧extensions_r001原字节与hash保留。真实S048-QUALITY-EXTENSION会调用无参版本的validateInventory并断言原56来源加S048扩展共57个source entry、最后一项为S048。因此保留 `validateInventory(inventory)` 原返回值/顺序，新增显式 `{version:'s049-v1'}`选项返回完整新扩展，runSuite当前版本显式选择它。原maintenance2入口与sources计数分别报告。新版本调用必须验证extensions_r002缺失、schema、重复path与摘要，旧调用继续验证旧原分母并核验存在的新扩展，不返回追加项。新自测证明S048旧调用契约与新runner实际执行追加项同时成立，避免直接修改S048测试断言。

## 正式轨迹、RED与分阶段准入

`cases-r002.json`全保留89个case ID，补偿故障、save事实、adapter未知、遗漏slot和旧c2演进均为明确轨迹。每个trace有唯一ID、已冻结fixture定义及hash、无歧义事件步骤、argv、注入点、观察时刻和expected。一个trace是一段确定事件序列，共享的setup/重复cleanup属于该序列的步骤。response id/type/render、clean/dirty×create/update、四种reporter入口、通知首项抛/不抛分别展开。组合测试只统计其声明序列，不把一步内部计数扩成额外已运行case。

正式harness测试阶段先冻结cases、fixture manifest、argv、runner源码与未修生产基线摘要，Builder只获测试写域。harness实现后先做自污染负控/清理可靠性，再运行未修基线RED。RED必须contract valid、execution ok、业务fingerprint匹配，module缺失/函数缺失/loader失败是execution_error。涉及新内部API的轨迹先由旧真实行为入口观察缺陷，API未实现不能当RED。独立核对RED身份和无生产漂移后，才能签发生产修复准入。

harness需执行真实Pinia/dvMain/snapshot/owner、原wrapper setup和实际renderer prepare/dispose。SDK方法探针只补已绑定版本控制流，正式资源观察分别覆盖API入口、API体与独立本地副作用。挂载前登记app，finally恢复descriptor、timer、listener、module cache与独立tmpdir，主错误和cleanup错误分别传播。真实浏览器/DEV49/保存重开/真实权限/数据库沿S053及原延期责任。

## 交接顺序

先审F01四类oracle和F02有限adapter状态，再核F03真实生产两轮生命周期、旧c2逐ID演进与F04完整slot。第2轮Delta Review只扩读这些变化及影响链，同一工件剩余两轮预算延续。随后按测试准入→未修源码正式RED→独立RED核对→生产准入→最小修复→同身份GREEN与原回归→独立Validation推进。

本版未新设用户审批前置。U01/U02作为原授权内内部选择已填写可执行预期。所有正式轨迹仍为not_run，独立预审、正式RED、生产实现与验收仍待各自证据。当前设计只交付上述有界实现输入。
