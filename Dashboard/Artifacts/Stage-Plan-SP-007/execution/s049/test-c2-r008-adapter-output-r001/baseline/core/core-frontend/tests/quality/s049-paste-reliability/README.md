# S049 筛选粘贴可靠性测试入口

## 冻结来源与执行分母

本入口消费 `Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/design-r003.md`、`cases-r005.json` 及其冻结纯物化器。`registry.mjs` 先核对原件摘要，再执行物化器并核对89个case、733条轨迹、51个fixture的身份与摘要。`fixtures-r001.json` 保存可重建的派生输入和逐轨迹绑定。

`cases-r004.json` 保留为演进谱系和对比输入。r005 的真实物化父输入为 `cases-r002.json`，SHA-256 为 `02003e36d1ea7a4dbd7e58d75c3b2b1aea31d79249fb20ef5b3d62e3f4d9924f`。冻结 r005 的 `parent_ref` 声明此摘要，原物化器在读取父输入时严格校验，正式重放包直接包含该父文件。

147个资源slot及50条历史c2案例的演进由资源子域消费。其中c2的32条正常轨迹与18个故障案例的三种场景形成86条当前轨迹。原回归入口及执行顺序由上层quality runner的版本契约管理。

## 运行方式

在 `core/core-frontend` 中执行以下命令。

```sh
node tests/quality/s049-paste-reliability/check.mjs
node tests/quality/s049-paste-reliability/check.mjs --case S049-ADOPT-W18
node tests/quality/s049-paste-reliability/check.mjs --case S049-ADOPT-W18 --trace S049-ADOPT-W18/after-write --output /tmp/s049-one-trace
```

默认入口按冻结顺序汇总733条轨迹。多轨迹执行为每条启动独立Node进程，汇总端核对返回的trace ID、fixture SHA、registry SHA和实际退出码。单条入口执行对应的真实调用链。`--output`目录包含进度和最终结果，未知、重复或缺少参数的选项会使入口失败。

每条结果分别记录合同、执行、行为和错误指纹。每个原谓词独立记录 `pass`、`fail` 或 `not_observed`，实际观察保存在具名字段及其来源指针中。存在真实违例时行为为 `fail`，当前适用义务缺证时为 `not_observed`。单轨迹命令在当前序列适用观察通过时可以返回0，跨场景政策仍在 `overall_verdict` 和 `policy_coverage` 中保留 `not_observed`。完整多轨迹维护入口同时核对政策覆盖，政策缺证时返回非零。退出码1表示真实断言失败、适用观察或政策缺证、阶段类型结构缺口，退出码2表示装载、fixture、子进程、执行或源码摘要核对失败。完整有效RED的认定交由独立核对完成。

扁平expected中的条件政策保留原身份。本条没有制造vendor内部异常时，两个跨场景completion/未知保留政策记为本条未贡献，关联同源U02真实内部异常及生产终结报告。单条timeout只贡献其真实创建timer的边界记录，完整8项政策表由同源22条记录关联。局部通过结果标记 `current_sequence_only`，完整维护入口仍将整体政策缺证列为非通过。实际错误指纹由具名违例集合摘要生成，冻结合同标签单独保留。

## 真实调用与观察

`harness.mjs` 在同一bundle中装载真实Vue、Pinia、dvMain、snapshot、user、clipboard、receiver、保存入口和原wrapper setup。候选通过真实request、receiver及原wrapper进入原FilterPasteRenderer setup，再由原renderer SFC创建和准备资源。旧renderer和候选使用独立SDK/DOM工厂，Store与Vue实例共享。

API响应、SDK、DOM尺寸、外围UI和身份缓存采用具名边界。SDK输入按封闭缺省字段和已绑定的原UiC234来源补齐。冻结fixture显式给出的值始终用于初态核对。完整实际prepare输入、补充键、来源摘要及输入摘要进入结果。缺字段和错误输入负控可以显式关闭补齐。

真实写入表达式前后的注入保留原表达式及返回值，同时记录生产来源SHA和唯一源码锚点。Store、snapshot和owner操作沿原入口执行。观察同时记录值、自有键、对象引用、当前画布、保存事实、编辑代次和实际清理次数。

初态的 `saveActive` 对应公开状态的 `saveAuthenticated`，`pending_count`、`unknown_count`分别对应pending与outcomeUnknown数量。无owner时的原始公开状态另行保存，规范化的false值用于冻结UNMANAGED行为条件。phase直接核对真实公开phase。错误初态进入fixture_state_gap。

## 定时、清理与故障控制

超时轨迹保存生产入口实际登记的毫秒数、层级和触发/取消状态。可控时钟只推进原10000、12000、15000、30000、31000、32000、35000毫秒的安全deadline，分别观察deadline前1毫秒未结算、deadline结算和晚到无发布。SDK异步和S2原lodash 500毫秒debounce仍走真实调度。map component hold在真实bridge ready后、原renderPreparedMap返回前生效。该执行环境证明逻辑边界，实际墙钟耗时单独记录。

资源ledger按登记身份记录实际释放尝试，空集合不会用于证明完整清理。后继代观察按family记录真实组件活性、editor/SDK/DOM身份、已登记资源和发布副作用，正常序列与真实销毁、替换负控共用正式dispatch。wrapper故障记录真实retirement round、invoke、handle entry和原dispose body边界。无生产CleanupReport/item结构归为 `production_structure_absent`，vendor或私有引用图不可见归为 `observation_boundary`。TYPE-SWITCH完整legacy模板的后继renderer尚未真实挂载，保留 `test_observer_missing`，后续由真实模板挂载入口完成观察。

后继代timer同时保存真实handle身份和捕获时的running/destroyed原始值，比较使用保存的标量。实际清除同一timer身份也会触发违例。wrapper按真实handle身份关联生产WeakMap中的retirement record，读取原report、attempts、handleEntries、terminal、childReport和原invoke的留存状态。受控before-effect故障位于原runFilterPasteRetirement持有的invoke中、原retireFilterPasteHandle调用之前，实际handle.dispose进入独立记录。Thin late-ready沿同一入口观察，race timer和render-error reject继续使用各自原表达式，缺少对应生产职责报告时保留具体未知。

查询适配、DEV权限、negative-controls和历史回归共享表按同run/source关联各variant的具名check。原expected描述、实际值、check比较oracle及来源指针分列。DEV分支保留实际模块、分派、权限请求和当前来源版本事实。deferred_modules_wired保留原expected=false及case身份，单列source_constraint，状态为pending_independent_source_review。其负责方、原Goal来源及S049生产准入/最终source-diff接线审查、生产改动后重绑定和S053完整包对账时点均随报告记录。来源摘要承担版本绑定，源约束由对应实际diff和接线独立结论检验。原40owner、7shape和9项依赖演进负控分别关联当前child报告，39 case/184轨迹总分母独立保留。

infinite_recovery_promised保留原有限政策，并接受实际有界恢复check见证。收集器的合成控制覆盖有界终态、超预算、无界调度和缺证，仅证明测试接线可达性。当前生产若缺同资源有限预算、终态与待调度量的联合事实，继续记录not_observed及具体后续入口。

每次运行持有独立临时目录。finally负责卸载已登记组件、清理本次timer、恢复全局描述符、移除本次bundle的CommonJS父引用和缓存，并移除该Vue副本登记的全局setter。Pinia实例身份及清理后的Store集合进入清理报告。

`check-harness.mjs` 的受控子进程覆盖并发、未知import、装载、挂载、断言、清理、报告写入失败、指定退出码、缺fixture和轨迹遗漏、重复、未知。原始错误与清理错误分别保存。请求、Store及snapshot污染负控调用实际观察入口，并要求错误断言在子进程中产生非零退出码。

## 运行门与源约束

behavior_verdict、overall_verdict及退出码限定Node适用运行行为和运行政策，报告的evidence_scope显式声明该范围。源约束在source_constraints中保留独立状态，原expected和后续负责方继续存在。DEV运行行为及运行矩阵全部满足时可以pass/exit0，同时源约束仍待独立source/diff/接线审查。运行0不关闭源约束、CR/QAC或Goal。

metadata顺序通过真实query返回、实际prepare/ready和metadata getter观察。合法响应身份必须真实到达getter并保留wrong-kind拒绝，无效响应身份必须在ready/getter前拒绝。事件仅在实际run窗口记录，结束后冻结，再做诊断/JSON读取。query字段匹配只记录响应事实，先拒绝性由实际未到达对照证明。隔离副本的guard省略负控必须触发实际提前getter读取并被运行谓词拒绝。注释或等价空格变化只产生来源版本差异。

## 阶段类型与证据边界

`types-check.mjs` 从真实生产声明及其type-only导入建立内存类型程序，六个合法阶段分别编译。负例将合法的`failed`阶段和`restore_failed`的`restored:false`字段值混用，要求唯一目标诊断。AST内存控制将六个phase字面量约束放宽为string后，同一负例应失去该诊断。运行函数体不进入类型投影，全部投影诊断进入报告。此机械检查的范围是阶段类型约束。

恢复自身异常轨迹先完成本分支前向写入，再注入主错误。当前生产恢复路径的可达性与二次补偿故障命中分别记录。二次故障尚未到达时，结果显式说明可观察到的恢复缺口及尚待执行的恢复行为。

本目录交付测试候选、未修生产基线观察及重放输入。生产准入、CR/QAC/Session状态和Goal结论由后续独立流程依据实际证据处理。

## 新生产接口的测试适配候选

当前适配读取真实cleanup、capability和coordinator模块。W01至W22沿实际journal职责、Reflect写入和补偿入口观察。前向故障与补偿故障使用分离窗口。owner的opaque token、单次消费、外部无参mark、保存事实及真实coordinator返回分别记录。外部owner或根替换后，当前文档与wrapper私有渲染指针各有观察，activeKey悬空和指向已退役候选会产生独立违例。

资源报告读取真实`CleanupReport.items`、数字`attempts`、`callEntered`、`completion`与终态。G2公开`dispose()`继续保留实际Error数组，通过真实`cleanupReport()`补充结构报告。观察代理保留回调的this、参数、返回值、异常对象和报告方法。生产职责到冻结slot的对应关系在测试侧维护。多项尚未唯一对应时保留具体未知原因。

局部before-effect故障发生在实际cleanup回调执行原`enterVendor()`之前，原SDK调用及参数保留。首次未进入vendor与成功重试后进入vendor分别记录，终态曾进入vendor且保留首错不能单独证明vendor内部失败。真实微任务scheduled、executed和pending与各项尝试预算共同承担有界观察。只读私有scope seam记录callback实际留存，vendor内部引用图继续保留观察边界。

G2TooltipCarousel沿实际模块加载，关闭轮播的场景同样消费真实`cleanupForChart`、实例owner比较和resize取消闭包。G2重入观察区分初次重入、旧scope最终微任务与普通owner dispose。map晚到第一方回调使用真实CleanupCallback和子scope，首次失败后的留存与最终轮后的释放分别记录。TinyMCE真实API入口另列owner phase与调用深度，框架生命周期入口和第一方scope重试均保留实际计数。

U01双错误分离仅由同次真实主错和补偿错贡献。没有补偿后ACK步骤的序列保留该条件谓词的未触发状态，已有ACK、pending或unknown的保留事实另列。补偿后创建ACK的文档应用轴按照`ack-document-application-clarification-r001.md`显式解释，原expected、实际API application、create/update来源、ID绑定、dirty和当前文档前后见证完整保留，解释交由独立Validation复核。

`production-observer-output-r001`保存适配前14文件原件、逐文件前后摘要、不可变过程快照、147slot机械映射、类型/解析/lint自检及发现处置。机械映射覆盖只表示能定位相应源码入口。正式运行由主任务将完整冻结生产源码与精确测试快照组合到隔离树后重新绑定，实际结果引用各自的执行目录。


## observer-repair-r001 增量观察

本轮只编辑五个获准测试文件。原r008十四文件、九个只读测试、冻结输入和旧输出保护摘要保存在`observer-repair-output-r001/baseline-bindings.json`。过程快照与每次隔离执行逐版本保留，完整733轨迹和独立验收由主任务继续。147个slot的源码定位、实际故障命中、有限重试、终态和后继保护分别列入观察索引。

G2 slider函数提取保留其真实cleanup import，严格装载器继续拒绝未知导入。Tiny Manager复用已安装TinyMCE的真实get/add/remove及removeEditorFromList方法体。registry、按id查登记、按对象移除、RemoveEditor事件顺序与递归门控按原方法执行，DOM、window和global-event采用具名seam。Editor API总进入、调用深度、owner/framework phase、removed guard与真正body进入分别记录。r002与r003生产对照、六组补充方法控制及实际失败原件均保留。完整Tiny Vue和浏览器生命周期仍需对应环境验证。

私有scope观察在真实item完成转换后记录首错、留存callback、queued和running。公开报告重复列出同一item时，仅在真实scope身份能够唯一对应时选择该scope。map listener使用实际callback身份，map SDK before-effect发生在原enterVendor之前。匿名Rich timer沿原setEdit/editCursor及scheduleRichTimer实际创建，故障绑定准确timer句柄。G2、S2、Rich和Carousel同时观察真实词法字段、Node Timeout状态或具名observer seam。

map500ms轨迹仅执行首次prepare，在真实500ms timer登记后、回调尚未运行的窗口退役。该窗口尚无公开ready handle，测试从生产已登记的preparedComponentCleanup中只读取得原dispose闭包，执行真实卸载并等待原prepare拒绝。此入口的transport限制随结果保留。真实词法字段保留一个已清理Node Timeout的事实、浏览器number handle与vendor内部引用图分别记录。

FOREIGN的候选指针判断只比较已捕获的非空真实renderer身份。activeKey悬空和同owner的原W17引用断言独立执行。Thin后继实例的binding与suffix直接来自实际挂载props。

Thin native故障按首次真实timer或reject函数身份固定target。后继timer和已清空rejectRender的optional no-op单列，只有同target原表达式的实际进入计入其尝试和成功。receiver同样绑定原unregister闭包，分别读取生产字段、emitter登记与其它真实handle进入。原retirement、原生表达式与底层child报告各保留实际来源。


## 生命周期与当前 C2 的增量观察

`lifecycle-observer-output-r001`承接冻结observer r009。活动package-r002把必要写域扩为六测试文件，新增`c2-current.mjs`，其它八测试继续保护。原89／733／147／51及原C2的50案例、86演进轨迹、expected、ID和argv保持。

receiver使用已安装mitt的真实on/off/emit及真实注册注销closure，scope按`wrapper:receiver`映射。原注销函数、listener、生产活动字段、scope首错留存、终态callback及后继登记分别观察。六组补充控制覆盖off前一次与持续失败、off已生效后抛错、重入、旧callback和同ID后继，单列为控制证据。

Thin按原`renderPreparations.add(cleanup)`对象登记绑定本次prepare，实际settlement与timer两个scope属于同一准备对象。`renderer:render-error-reject`与`renderer:race-timer`分别观察原target身份、首错transition、同prepare其它职责、live集合、终态引用和后继保护。child handle retirement继续贡献自己的报告。map500ms同时保存首次dispose返回快照与同原scope的当前只读report，带scope identity与时点，终态选择需要唯一实际scope见证。

C2按实际current与currentPrimary分别观察wrapper和SDK入口。测试侧只读dispatch钩子保留原item.release调用、this、参数、返回和异常，并绑定真实scope/item到SDK调用栈。G2复合报告的父子关系来自实际G2 scope持有的子CleanupScope对象。首Error通过实际scope.errors()读取，旧dispose Error[]另列。`exhausted_before_effect`历史词汇仅在raw exhausted、callEntered=false、attempt2及同item两次明确调用前故障同时成立时投影，原raw enum与错误身份保持。

LIFECYCLE受控首错绑定已有`s2:debounce`第一方cancel入口，其后实际登记资源必须形成非空见证。原SDK故障窗口的执行原件保留。TYPE-SWITCH从原wrapper AST提取完整图库renderer区域，保留outer条件、legacy分支及候选v-for，使用同Vue、原props toRefs和原setup状态编译挂载实际S2组件，沿原setLegacyChartComponent ref观察旧清理后的实例与代次隔离。继承harness中的空ChartLibraryType边界对象以实际源码枚举声明补齐，完整来源与声明摘要分列。该验证范围是源template区域和真实SFC在Node renderer中的挂载。
