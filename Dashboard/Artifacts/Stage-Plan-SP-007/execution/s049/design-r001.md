# S049 粘贴采用、失败恢复与资源清理设计

## 交付状态与原始验收

本稿供独立预审和 Builder 使用。原始操作者希望在当前编辑画布把兼容图表的“城市=北京”筛选粘贴到目标，准备失败时继续看到原图，中途发布失败时恢复原配置与画面，已经采用后遇到旧资源释放异常时仍能识别筛选已采用。登出或切换身份时，单个界面订阅者异常不能留下旧剪贴板或中断其余身份清理。

本稿落实 `CR-05/07/11/13`、`QAC-04`，贡献于 `QAC-06/08`。完整分母继续为24 CR与11 QAC。S048结果为10/24已处置、仅QAC02关闭，继承其39案例/184轨迹与最终独立绑定的模块、原SFC片段、API seam证据层。S049的设计和下述隔离基线均不改变关闭集合。当前生产实现仍是基线状态。

原始义务来自 `source-request.md` 的粘贴、资源与测试条款，当前合同来自 `goal.md` 的QAC04/06/08和 `execution/completion-contract.json` 四条CR。执行授权、S041–S046延期、DEV权限桩、未接线模块、真实权限/数据库/服务/Git边界沿用 `execution/authority.md` 与 `design-intake-r001.md`。机器案例为 `cases-r001.json`，逐文件摘要与真实连接为 `source-trace-r001.json`。

## 已核事实和旧审查处置

| 对象 | 当前证据 | 设计处置 |
|---|---|---|
| CR05采用中断 | `views/index.vue` 的 `receiveFilterPaste` 在同步段依次修改canonical、Store、active renderer和snapshot，catch只resolve失败 | 保留。恢复覆盖每个实际写入，含真实Pinia及私有编辑代次 |
| CR05提交后结算 | `requestMvpFilterPaste.finish`有settled保护，observation仅接受pending | 撤回“cleanup必然反转成功”的旧推断。测试恰一次结算，并单独观察清理反馈 |
| CR07 | S2先alive=false后连续调用资源释放；richtext先删Map再forEach | 保留。受控故障已观察后续跳过及无法重试，第三方实际抛错频度未知 |
| CR11 | clipboard的notify及receiverListeners裸forEach；observation已有逐项try | 保留。身份状态本身先失效，后续通知和user.clear仍可能被首项异常中断 |
| CR13 | wrapper混合查询、准备、发布、失效和释放；wrapper两处支持列表相同；renderer有必要分派 | 提取局部协调和共同能力语义。metadata模块承担协议与DTO准备，不认定它是第三份相同数组 |
| 旧资源回归 | `c2-refresh-disposal/check.mjs`冻结重复dispose不再进入destroy、引用先清空、scope重复返回空、部分sentinel错误通道 | 保留旧合同与全部case identity。显式重试入口与首次dispose分开，禁止改旧expected求绿 |

设计隔离探针直接执行未改写的wrapper函数、S2 prepare/dispose、richtext cleanupEditor和两个真实模块。wrapper使用S048现有harness加载真实Pinia/dvMain/snapshot，renderer/API为显式边界。五条探针执行正常，分别得到 `FAILED_RESULT_WITH_PUBLISHED_ROOT_AND_EDIT_GENERATION`、`DEAD_FLAG_SKIPS_RETRY_AND_LATER_RESOURCES`、`FIRST_CLEANUP_SKIPS_REST_AND_DROPS_RETRY_REFERENCE`、`LISTENER_ABORTS_NOTIFICATION_AFTER_IDENTITY_INVALIDATED`、`RECEIVER_REGISTERED_WITHOUT_RETURNED_UNREGISTER`。结果保存在 `design-output/baseline-result-r001.json`。cleanup核实全局描述符恢复、临时目录删除，无清理错误。探针未挂载完整wrapper，未执行真实登出，五条证据各自只支持标明的调用层。

## 状态与所有权

系统行为 `S049-B-PREPARE` 负责完整候选准备，`S049-B-ADOPT` 负责同步采用及恢复，`S049-B-RETIRE` 负责失活与按项释放，`S049-B-NOTIFY` 负责订阅容错，`S049-B-CAPABILITY` 负责能力来源连接。用户情境 `S049-SC-PASTE` 依赖前三项和能力连接，`S049-SC-IDENTITY` 依赖通知与失活。任务 `DE-EXEC-S049` 交付这些行为的有界修复和独立验证输入。

需要保留相互独立的状态轴。

- 准备轴含 pending、ready、failed、abandoned。它控制候选是否具备采用资格。
- 采用轴含 unadopted、adopting、adopted、restored、restore_failed。真正同步提交点完成后才进入adopted。
- 活性轴含 live、invalidated。invalidated之后迟到ready、timer与编辑器回调不能发布，即使清理失败仍保持失活。
- 清理轴按资源项保存 pending、running、released、failed。failed保留资源与回调身份，以显式重试进入running。
- 结算轴含 pending、settled_success、settled_failure。请求只结算一次，已经采用后的cleanup不能写settled_failure。
- 保存保护轴沿用S048私有session/epoch/editGeneration/pending/unknown，不合并到可序列化画布状态。

`PreparedPastePackage`保存已克隆tree、request chartExtRequest、response/data/calParams、metadata各分支、snapshot缓存候选及renderer/handle身份。准备阶段完成所有可预先完成的clone、字段计算、metadata getter与验证。发布段不跨await/timer，不调用消息UI或全局事件。`PasteAdoptionOutcome`以discriminated union区分 `{phase:'prepared'}`、`{phase:'adopted',cleanupErrors}`、`{phase:'failed',failureStage,restored:true}`、`{phase:'restore_failed',errors}`。外层仍向现有request返回 `{ok:true}` 或现有失败reason，扩展诊断走独立结果对象。

新增能力来源为“局部协调模块和私有checkpoint”。已有能力复用为真实查询、各renderer.prepareFilterPaste、原DTO语义、S048保存保护、已有ready bridge。连接 `S049-C-UI-RECEIVER`、`S049-C-WRAPPER-PREPARE`、`S049-C-PACKAGE-STORE`、`S049-C-SNAPSHOT-OWNER`、`S049-C-RETIRE-RESOURCE`、`S049-C-IDENTITY-NOTIFY` 当前为静态已接入、修复连接待验证。JSON中分别记录来源与后续观察点。

## 采用与恢复协议

### 准备与入口

保留当前拒绝顺序、busy/stale、DEV注册、插件排除、query结果身份校验和metadata校验。`isCurrent`继续校验请求、session、clipboard revision、canonical对象身份、选择组件、generation、context generation与深值快照。准备错误不得修改canonical/Store/snapshot/active key，候选资源仍由本operation退役。最外层try需覆盖当前try之前的clone/filter/session读取，避免Promise被 `void receiveFilterPaste`丢弃而无人结算。

逐项准备先完成，随后建立一次同步采用journal。journal记录原有属性是否存在、原值和原引用，保证缺键与own undefined不同。旧data/calParams对象和旧renderer属于原状态，其值与根引用均须恢复。response候选不得共享可变引用。恢复只针对本目标、本operation、本次已登记写入，禁止重置整个Store或覆盖其他图表。

### 完整写入清单

| 序号 | 生产写入 | 原状态必须捕获 |
|---|---|---|
| W01 | canonicalView.customFilter | 自有键存在性、原tree引用及值 |
| W02 | node.binding.current | candidate binding原对象，active binding和canonical身份 |
| W03 | chartExtRequest.value | 旧ref值/请求过滤上下文 |
| W04 | lastViewRequestInfo[id] | key存在性、旧request引用 |
| W05–06 | setViewDataDetails内的canvasViewDataInfo[id]、canonical.calParams | 实际两个写点各自前后注入，calParams的truthy保留规则不变 |
| W07 | state.drillFilters | 原数组引用和值 |
| W08–10 | richtext curFields、element.propValue.innerType/render | 各键存在性及旧值，element及propValue根身份保持 |
| W11 | queried picture curFields | 原fields存在性、引用 |
| W12 | canvasViewOriginDataInfo[id] | 原origin key/引用 |
| W13 | pureCanvasViewDataInfo[id] | 原pure key/引用 |
| W14 | setViewPageInfo写入canonical.pageInfo | 使用真实实现位置，不能误认viewPageInfo旁路 |
| W15 | canvasViewInstanceInfo[id] | 旧实例引用，恢复期间旧实例保持有效 |
| W16–17 | pasteActiveKey、chartComponent | 原active node/legacy component身份 |
| W18–20 | markDocumentEdited的私有editGeneration/dirty、snapshot calc队列、snapshotCacheTimes | 同一私有checkpoint与原cache引用/值；dataPrepareState=false分支也覆盖 |
| W21–22 | operation退役、pasteNodes替换 | 原operation、原nodes和候选成员身份 |

同步采用完成W22且所有写入均已确认后，先记录adopted再结算成功，然后逐项退役旧nodes、发送chart-data-change/initCurFields事件。事件和错误报告均逐项隔离。若W01–W22任一步失败，关闭候选发布资格，逆序恢复全部已写项，恢复时不再次经过可能失败的前向业务setter。journal写前登记，受控“写入完成再抛错”也能定位已写项。恢复结束才清理候选，保留旧active renderer。恢复过程中watcher豁免仍限本operation的同步写入，外部context变化不能被吞掉。

正常恢复oracle要求canonical值和引用、Store各map key存在性、request、metadata、renderer、nodes、snapshot缓存与editGeneration/dirty等于失败前，pending/unknown/saveSeq/lastAck等从未被恢复写入。恢复成功向request结算一次现有失败reason，busy最终退役。

### 私有编辑代次

`snapshot.recordSnapshotCache`先调用 `dvMain.markQuerySingleSelectDocumentEdited`。该action转发owner.markDocumentEdited，在saveActive时增加editGeneration并置dirty。S048 settleSave用保存token的editGeneration与当前值判断能否清dirty，因此只恢复snapshot数组/次数仍会污染保存结果。

选用窄的实例私有opaque checkpoint，由 `createQuerySingleSelectLifecycleOwner`保存，Pinia只转发方法，不把checkpoint写进state/JSON。建议内部API为 `captureDocumentEditCheckpoint()`、`markDocumentEdited(checkpoint?)`、`restoreDocumentEditCheckpoint(checkpoint)`、`releaseDocumentEditCheckpoint(checkpoint)`。checkpoint绑定owner、session identity、epoch、phase、初始generation/dirty与本次受控增量，用WeakMap或实例闭包验证单次使用。现有无参mark调用的行为保持。当前唯一新增消费者为S049局部协调经snapshot新窄action调用，现有Query确认、所有recordSnapshotCache调用方继续用原入口。

snapshot新增 `prepareFilterPasteSnapshotCache(viewId)` 生成预分配cache，并在采用journal中使用 `commitFilterPasteSnapshotCache(prepared)` / `restoreFilterPasteSnapshotCache(token)`，用真实owner checkpoint覆盖W18。普通recordSnapshotCache、undo/redo、移动端与其他style通知不改语义。snapshot缓存原数组引用可通过预分配新数组避免原数组push后难还原。

恢复只在session身份和预期代次相同且没有外部编辑/失效时获准恢复自己的增量。外部编辑、身份ABA、保存sent/settle、scope改变等不可通过checkpoint倒回。saveSeq/pending/unknown/lastAck不在checkpoint写域。正式harness必须覆盖清dirty起点、已有dirty起点、create/update保存pending、已有unknown、同步外部编辑，证明旧有效保存仍可clean，新编辑仍dirty。不得仅assert一个额外helper返回true。

### 恢复失败待决

QAC04已经规定正常提交中断恢复原状态。若恢复本身被代理setter、同步外部观察者或已变化owner再次阻断，当前authority没有定义向用户展示何种持久错误、是否提供重载/重试动作。`S049-U01`将其登记为待决，owner为root/独立预审，expected与fingerprint保持null。候选机制为保留恢复journal、继续尝试其他项、保持dirty/失活、记录可定位的restore_failed并禁止宣称restored；恢复动作入口和用户文案需先冻结。该边界不能被写成统一拒绝oracle，也不能从支持集合删除。可独立实现的正常恢复继续设计，Builder在该案例政策冻结前不得声称QAC04整项通过。

## 资源family与显式重试

资源只按本次创建代次与对象身份归属。先失活后释放。每个release先标running以防重入，成功标released并释放引用，异常标failed并保留引用与错误。每次dispose最多尝试每个登记项一次，后续项继续，汇总报告自身异常也被捕获。重复dispose保持既有无重复副作用行为。显式 `retryFailedCleanup()` / 可选 `PreparedFilterPaste.retryDispose()`只重试failed项，每轮最多一次，返回released/failed项计数与脱敏错误。

这个显式入口与现有 `dispose():void`、G2 `dispose():Error[]`兼容。保留既有首次错误原identity与错误数组/已有sentinel通道，协调器负责捕获它们并继续其他nodes，不强制改变所有调用方异常合同。普通重复dispose仍返回既有空/无结果。旧引用先清空的安全性保留，失败引用进入私有failed列表，不重新成为active。重试失败列表用独立资源项ID，不能被相同key的新资源覆盖。

局部coordinator保留待退役handle列表。采用后、取消、目标切换、超时、卸载各有独立清理轮，先对全部项首次释放，再对已失败项执行一次明确重试轮并汇总。迟到ready也退役到同一owner。仍失败的项保留在owner/handle的failed列表，报告中显示未完成。不会通过自动无限timer掩盖失败。卸载后的失败项引用可由已有持有者继续显式重试，其长时保留与人工恢复政策属于U01/U02待决，不能宣称任意第三方失败都最终释放成功。

| 声明family全集 | 已有保护 | 残余与写域 |
|---|---|---|
| wrapper/FilterPasteRenderer | request与observation一次结算；失败race后迟到handle释放；组件alive/error门 | oldNodes/候选/invalidate/换类型/unmount裸调用会跳后项；迟到handle dispose抛错可形成未消费拒绝。按node隔离，保留失败handle、捕获报告 |
| G2 owned scope | createG2RenderAttempt按项捕获、通知自身异常被汇总、dispose闭合与重入保护 | dispose/remove/replace清引用后失败无法重试。添加私有failed项与显式retry，保持closed与旧scope重复空结果 |
| G2 legacy与wrapper | unmount大部分步骤逐项cleanup且finally断开两个observer，活动引用先null | handle.dispose为连续调用，活性关闭后失败跳后项；clear adapter/release chart丢引用。将timer、schedule、slider、legend、carousel、chart、observers各登记本代项 |
| map ready桥与L7/L7plot | release逐项try、晚到cleanup立即尝试、ready拒绝已有消费、strict bridge owns scene/layer | splice后失败丢引用，晚到cleanup失败被吞。failed项保留并显式重试。map/bubble-map/flow-map/heat-map/symbolic-map，含point-fallback的view/dotLayer与label监听列为连接穷举 |
| S2 | current/alive/unmounted门、timeout finally清理 | cancelS2Wait、strictReject、debounce.cancel、render timer、scroll timer、mouseMove、facet timer.stop/cancelScrollFrame、chart.destroy、resizeObserver与layout listener按项处理；unmount一个try需拆开 |
| indicator | dispose只置alive=false，unmount置indicatorUnmounted，无本prepare创建的外部destroy资源 | 保持已有行为，以迟到render和DOM ready为边界，不能虚构destroy修复量 |
| picture-group | candidate隔离、image wait、dispose幂等门 | cancelImageWait先于两个interval，异常可跳后项；image load/error监听、wait timer及卸载同一family，成功项不重复解绑。finish先settled=true再解绑，解绑异常可能跳过resolve，需保证结果结算与清理分轴，decode晚到仍只结算一次 |
| richtext | richAlive门、content校验、timer finally、交互安装异常已有反馈，setEdit/editCursor延迟回调已有editorInteractive门 | document/editor cleanups先删后forEach、fieldChannel.off、pendingPreparationFailure、waiter reject、stopContent、paragraph/content timer、editor.remove、卸载清理需逐项隔离与失败引用保留。setEdit/editCursor两个零延迟timer也纳入本代归属，保留既有editorInteractive检查 |

`S049-U02`记录第三方“副作用已生效再throw”的幂等能力未知。故障测试会区分before-effect失败和after-effect失败。后者先观察引用和后续执行，是否重试同一第三方destroy必须基于实际adapter幂等证据冻结，不能凭一次throw判定未释放，也不能仅凭返回异常宣称需要第二次SDK副作用。可在adapter增加完成探测时先评估真实库支持，禁止新造拒绝政策。

## 订阅与身份family

全集为clipboard业务notify、clipboard observation通知、receiver注册通知、receiver注销通知。采用本次通知开始时的订阅快照逐项执行，首/中/末回调失败均继续其他项，并收集脱敏channel+订阅序号+错误类别。快照的新增订阅下一次收到，移除订阅按此次已取快照处理，避免Set迭代中的新增无界循环。此规则为局部通知内部机制，预审冻结后由cases约束。

clipboard先清clip/observation/identity/resource、增加epoch/session再通知，保持原先失效顺序。syncMvpFilterSession在失效通知异常后仍能建立新身份。receiver先on注册再发容错通知，可靠返回unregister。unregister先off再发通知并支持重复调用，其他receiver不受影响。observer错误报告捕获自身异常，诊断不得包含tree、token、identity tuple或response。已有observation隔离复用同一局部通知函数，保留业务不被诊断异常中断的语义。

真实 `user.clear`现调用 invalidateCanvasSaveActivation、invalidateMvpFilterSession，再clearBindings、clearResourceImages与删除缓存key。正式harness用真实user.clear及已知cache/binding/image边界观察全部调用，不能仅执行invalidate。用户/组织/token/time/proxy、route/edit mode/resource改变继续走现有hook，权限unknown/deny继续现有拒绝，不接入真实权限服务。

## 能力来源与局部协调提取

建议 `filter-copy/mvp-filter-paste-capability.ts`暴露小型纯函数 `filterPasteRendererFamily(library)`，返回现有五renderer family或null，`supportsMvpFilterPaste`从其结果派生。wrapper注册/请求校验和FilterPasteRenderer分派共同消费。组件导入/映射留在FilterPasteRenderer中，helper只表达相同能力规则，不新增第三份数组。metadata受判别联合约束，按五family核验，保留queried/static-picture细分。UI hook的35s地图超时判断仍来源于五种具体map type语义，若提取 `isMvpPasteMapType`必须覆盖原五项并保持未知type行为，不能把library支持判断替换该特殊语义。

| library | renderer | 查询/metadata | 现有timeout |
|---|---|---|---|
| g2 | ChartComponentG2Plot | queried / g2 | component10s，renderer12s，request15s |
| l7、l7plot | ChartComponentG2Plot | queried / g2，预热基础设施门 | bridge30s，component31s，renderer32s，UI request35s |
| s2 | ChartComponentS2 | queried / s2，general分页默认20 | component10s，renderer12s，request15s |
| indicator | DeIndicator | queried / indicator | renderer12s，request15s |
| rich-text | DeRichTextView | queried / rich-text，非compare结果1/custom及内容约束 | 组件原content/editor等待保留，renderer12s，request15s |
| picture-group | Component | threshold查询改table-info/antv/count1再还原；静态零查询 / picture-group.queried一致 | 原image等待保留，renderer12s，request15s |

提取 `filter-copy/mvp-filter-paste-coordinator.ts`承担operation/liveness、PreparedPastePackage、采用journal、结算和退役列表。wrapper继续拥有Vue refs、watchers与真实Store适配，保留isCurrent校验来源。提取后通过原wrapper真实入口执行，不允许只测新helper。module不导入组件、全局Store或第三方库，不形成通用调度器。可再用局部 `mvp-filter-paste-cleanup.ts`承载有限按项释放状态，使用者仅为本Session声明的renderer/ready/scope family。

## 正式harness与可信RED顺序

设计期五条红行为是基线观察。正式机器cases当前均 `not_run`，不能拿设计probe数量替代其覆盖。Builder先落正式测试harness、接通固定case ID与fixture来源，再在未修生产基线上运行RED。冻结cases按原字节校验，registry漏项/重复/顺序漂移直接失败。环境、import、缺函数、未知mock、fixture缺失统一为execution_error，与contract有效、execution正常的业务fingerprint分开。

正式入口候选为 `node tests/quality/s049-paste-reliability/check.mjs`，由固定case registry分派到真实Pinia+原wrapper mount/函数、原SFC renderer、真实map ready/G2 scope、真实clipboard/receiver/user.clear。原wrapper可先使用现有SFC编译harness，再将store边界接入S048真实Pinia loader。所有新导入必须显式允许，未知路径fail-fast。候选seam只能替代API、SDK、DOM尺寸与editor，生产控制流、Store方法和snapshot/owner不能模拟。

W01–W22分别对before-write/after-write注入，W05/W06与W18/W19/W20需进入真实方法内部写点。可在harness内用一次性Proxy/descriptor或AST插桩，不修改源文件；记录插桩位置、实际写计数与原源码hash，先做无故障同路径对照和注入命中断言。原对象引用、缺键、own undefined、其他图表sentinel、dirty和pending token均参与观察。准备成功后的adopt需覆盖每个metadata分支，资源测试对每个登记slot注入一次before-effect失败、恢复后显式retry及两种卸载顺序。

失败测试还要证明误植production写入时observer会失败、丢掉第二订阅者时失败、吞掉child非零时失败。harness每run独立tmpdir，finally恢复所有globals/descriptor、unmount、timer、listener、module cache与资源，主异常保留且清理异常可见。并发双run、准备加载抛错、断言抛错、清理报告抛错各有执行可靠性案例。探针的registered=0表明该隔离层未mount完整组件，正式挂载测试要实际记录unmount计数。

类型检查按最终写域定向lint和独立tsconfig执行。需合法prepared/adopted/failed/restore_failed正例，以及只因阶段混用失败的最小类型反例，移除判别约束后负例失效必须被测试捕获。现有全Vue三个TS6504、allowJs OOM与外域carrier诊断保留，不通过改全局配置掩盖。

## 回归与runner版本策略

现有53当前入口由原50、2维护与S048扩展1组成，原52前缀逐项路径/argv/顺序与已有hash冻结，S048扩展字节和 `extensions_r001` hash保持。新增独立 `extensions_r002`，明确schema与S049一条新入口的path/group/argv/source cases SHA，不把S049塞进旧extensions_r001。run.mjs同时验证原56来源、maintenance、S048扩展原hash及新扩展新hash，按原53顺序后追加S049。报告各版本计数，不能继续硬编码extension_source_count=1掩盖实际扩展。

check-runner保留遗漏、重排、child非零、缺依赖/fixture负控及现有S048扩展遗漏负控，再新增S049遗漏/未知schema/重复path负控。53→54仅为此单入口候选，正式入口个数变化需按实际包重新冻结，原52前缀及原53完整顺序不得变化。replay-inputs/create-replay以增量版本补S049新helper/cases/harness并保留原输入；不能覆盖历史RED runner。新增文件ignored可得性和干净重放按S047协议核实。

必须复跑S04839案例/184轨迹，原40owner/7shape/9演进，现有c2-refresh-disposal50案例含其旧负控，原当前全入口及4负控。恢复API新增处会影响保存代次，不能以源码未改为由复用S048未跑证据。旧c2重复dispose无重试与新显式重试分别验证，旧scope_repeat_empty与sentinel通道保留。DEV49、实际浏览器尺寸/保存重开和完整集成仍由S053承担，本Session的seam成功不升级这些层。

## 候选写域、所有调用方与兼容

精确文件清单在source-trace的 `builder_candidate_write_scope`。生产候选包含wrapper、两个现有copy/paste协议模块、五renderer+FilterPasteRenderer、G2 scope/map ready、dvMain/snapshot/生命周期owner，以及三个局部新模块。UI hook仅在同规则timeout提取或已采用清理状态展示确有需要时改动，国际化三语言只补明确反馈文案。user.ts只在真实clear证明仍有本根因残余时补局部防护，不能重写整套登出。

关键调用方已从src穷举。receiver注册唯一在wrapper，request及receiver/clipboard subscribe唯一在useChartFilterCopyMvp，clipboard invalidate另被user.clear调用；wrapper通过FilterPasteRenderer调用五renderer.prepare；G2 scope生产创建唯一在ChartComponentG2Plot；FilterPasteMapReady在该组件创建，传入L7Wrapper及map/bubble/flow/heat/symbolic/point-fallback的有限cleanup连接；dvMain owner新转发唯一新增调用来自snapshot专用action；原无参mark由QueryConditionConfiguration与全部snapshot缓存调用使用，必须兼容。

不新增后端API、持久结构或组件公共事件。request公开ok/reason及timeout保留，新增cleanup诊断结果只在内部。handle新增可选retry方法保留旧消费者，scope新增显式方法保留原dispose返回值。错误报告不暴露剪贴板内容或身份凭据。不得修改S048冻结成果、既有CR/QAC合同与历史fixture。任何发现旧测试与新authority冲突必须登记映射并独立裁决，不直接改hash或expectation。

## 实施切片与交接

1. 完成U01/U02的政策澄清与独立预审，冻结cases和可信RED入口。未决oracle保持null，原分母保留。
2. 先落测试harness和runner增量扩展，未修源码执行正式RED，保留五条设计基线和所有有效失败。独立确认执行正常与fingerprint。
3. 实现私有checkpoint、snapshot专用准备/提交/恢复和局部adoption journal，逐W故障复验。先证明失败恢复与S048保存代次兼容，再移动wrapper协调代码。
4. 实现按项资源释放和显式重试，连接所有声明family、late-ready与生命周期出口，保留旧释放合同。
5. 完成clipboard/receiver容错、真实user.clear联动和能力规则收敛。逐输入/metadata/timeout保持验证。
6. 同identity GREEN、focused/type/lint、原53入口回归与runner负控、S048184轨迹及资源旧合同回归后，交独立Validation。root负责状态/BDD与最终Gate，Design不签发Builder准入或验收。

本次贡献为冻结原AC映射、状态轴、W01–W22和资源/通知family、5条可信受控基线与候选写域。尚缺正式harness全量RED、独立预审、U01/U02决策、Builder及独立Validation。Scope Delta当前无已批准变更，待决项保留原义务和后续owner。
