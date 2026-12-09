# S050 查询重建与异步观察的第二版设计

## 当前交付与授权

本件给出 DE-QUALITY-001 / SP-007 / DE-EXEC-S050 的源码核查、实现输入及冻结候选。原 CR-08、09、10、12、16 和 QAC-05、06 全部保留。当前 Goal 为 active，累计处置仍为14/24，已处置 QAC 为02、04。S050 的实现、独立验收和实际收尾等待后续匹配准入。

唯一委派入口为 design-package-r002/prompt.md，任务卡canonical_json摘要 `fe1fac2a735fab24cbb5ea6f49c0432a55e8c52fc7fec30697f53da35c5570f2` 已通过接收端复验。原始指令、指令事实更正、原 Goal/QAC、执行授权、S048/S049 实际最终状态及当前源摘要构成本件依据。项目内 SGE Design recipe 与用户视角案例方法已按任务应用。

原24项、11项QAC、七Session、DEV49及S041–S046的延期责任继续保留。源/测试前像及新增读集见 source-trace-r002.json 和 design-output-r001/source-before-manifest-r001.json。本件只在r002三设计文件及 design-output-r002 中写入。

## 第一轮预审反馈的逐项修订

本轮沿同一 DE-EXEC-S050 设计身份推进。第一轮独立预审已用1/3，当前修订交付给第2轮Delta审查，最多3轮。F01–F05是该设计包的输入及兼容保护修订，原24 CR、11 QAC、七Session及其处置分母保持。五项反馈的独立复核仍由下一轮Reviewer承担。

### F01 无默认值情境先建立真实运行选值

原轨迹在挂载前关闭默认值并删除defaultValue。Select.init会清空内部及config运行选值，bootstrap[A,B]完成后该值仍缺省。原事件未建立refresh需要捕获的A，本次确认该设计输入问题。

r002保留 `S050-ASYNC-supported-no-default` 身份。在bootstrap后增加真实ElSelectV2 update:modelValue/change的pick A，验证显示值为A且defaultValue自有键仍缺省，然后触发refresh并在其飞行中pick C。模型design投影完整替换为 `{datasetId:'d1'}`，defaultValue继续缺键。模型capture独立按冻结池构造，先核其verificationRequest与独立期望身份相等，再用独立捕获值结算。

真实重放依次断言bootstrap选择缺省、真实pick A、两次初始请求、初次缺C新增唯一核对，以及最终两侧 C/valid/[A,C,X]/loading=false/defaultValuePresent=false。default缺键没有被补成undefined或null。另两个可缺省配置变体分别在挂载前删除optionFilter或displayFormat，均仍由原默认A建立初始运行选择，重放通过。该同类核查覆盖全部三组configuration_overrides。

### F02 过滤变化使用真正的上游节点

仅 `S050-ASYNC-dataset-filter-change-success/failure` 两个身份配置专属parent→q1链。上游为 `ds--parent--f-upstream`，目标仍为 `ds--q1--f-name`。bootstrap及旧核对时，上游值为UP-A。事件修改上游parent.currentSelectValue为UP-B，再调用真实已登记的q1-select回调。

旧核对的完整请求为 queryId=f-name、displayId=f-label、sort=asc、sortId为空、resultMode=0、searchText为空，filter为 `[{fieldId:'f-upstream',operator:'in',value:['UP-A']}]`。新请求只有该filter值变为UP-B。两个完整requestInput均以冻结字面值先验断言，然后验证旧核对成功或失败不会改变新状态、选项、loading、请求数、config、级联值及注入回调。新请求随后用[A,C]结算，保留C、默认A、map=[]，loading=false。两条轨迹均实际通过。

其余58个异步身份继续使用原单节点注入或各自原独立输入。isFromRemote轨迹仍用于远程级联守卫，其新请求filter继续为[]，另有明确oracle。共享fixture没有替换为上游链。

### F03 共同core的全数组阶段与空转换保护

共同core顺序冻结为完整输入/基础身份、全部字段、全部形态、plan、directory、build。每一阶段先走完整condition数组，再走所有chain/node，保留原阶段内顺序，阶段完成后再前进。较早condition的形态错误不能覆盖较后condition或node的字段或基础输入错误。

新增55个独立兼容身份，每个都有完整input/expected和来源。

- 三模式各14条跨数组或相邻阶段案，共42条。覆盖condition与condition、condition与node、node与condition、node与node的基础输入/字段/形态优先级，以及shape→plan、plan→directory与directory单独失败。
- 三模式各一条整体空source、plan、directory的合法正例，共3条。结果为新的propValue=[]、cascade=[]，两输出数组互相独立且与输入全图无共享。
- 五入口各两条null原型及无循环共享引用输入案，共10条。三个重建器接受null原型condition并输出普通对象，carrier/target维持原INVALID_INPUT及ENVELOPE分层。共享引用输入仍合法，输出与输入及design/runtime互相脱离，default复制的两份值数组也各自独立。

55案实际全部通过。自有内存坏变异将condition字段和形态合并为逐condition执行，6条新案对三个模式分别观察到原UNSUPPORTED_FIELD变为UNSUPPORTED_SHAPE。正式兼容harness要求该变异在目标断言被拒绝。原159案及4集成案本轮也重放，结果仍为143通过/16语义失败及3通过/1语义失败。

### F04 摘要的序列化规则显式化

所有文件ref、source、脚本和整个fixture文件的SHA-256使用 `raw_bytes`，保留实际UTF-8字节、空白及末尾换行。case内fixture对象与lane_task_card工具的expected卡摘要使用 `canonical_json`，按ensure_ascii=false、sort_keys=true、separators=(逗号,冒号)序列化为UTF-8后计算SHA-256。

原159案只增加fixture_digest_serialization元数据，fixture ID、输入、expected和fixture SHA保持原来源。source-trace-r002与delivery明确分列卡的raw_bytes和canonical_json两种摘要，并按消费端核算。r001卡记录及原始字节继续作为历史证据保存。

### F05 十二条超域配置的legacy投影

十二条原身份都保留既有configure事件。r002给出configure后真实控件、运行选择、选项、loading、请求数、map值、默认值自有键、当前公开status投影与合法回调增量，再以完整快照关系判断旧响应的零应用。每条均经过真实SFC setup、watch、Promise回调及生命周期重放。

| configure目标 | 当前事件后的具体投影与合法副作用 |
| --- | --- |
| isConfig=true | 单选C，选项A/B，loading=false，总请求2，无新增注入回调，默认A保持 |
| multiple=true | 原运行态watch在isConfig=false时提前返回，该事件仍显示原局部单选C，选项A/B，总请求2，无新回调 |
| displayFormat=1 | Flat展示activeItems=[C]、选项A/B、multiple=false、loading=false；该分支没有公开single状态key |
| isMobileDataV=true | 单选和VanPopupSelect同时存在，Popup的selectValue=C、multiple=false、选项A/B，总请求2 |
| optionValueSource=2 | 运行态该watch提前返回，当前选项仍为A/B、选择C，总请求2；无手工来源立即重建或新增枚举 |
| isFromRemote=true | 真实q1-select回调新增一个legacy枚举，总请求3、loading=true。旧initial不关闭新loading。新请求filter=[]，用[A,C]结算后C/默认A/map=[]/loading=false |
| disabledFirstItem=true | 由defaultValueFirstItem=true产生实际计算守卫，首项watch主动选择A、map=[A-code]，合法调用isConfirmSearch一次，总请求2 |
| required=true | 守卫关闭观察并退役旧loading，当前选择C、选项A/B、map=[]、总请求2，无新回调 |
| optionFilter=[A] | 此事件本身只关闭观察，原选项A/B和运行选择C保持，总请求2，无新回调 |
| defaultValueFirstItem=true | 首项watch使用已有A/B主动选择A、map=[A-code]，合法调用isConfirmSearch一次，总请求2 |
| fieldId为空 | debounce后setOptions清空options，保留运行C和默认A，总请求2，无新增枚举 |
| waitingForUnmount=true | 待卸载列表加入q1后旧响应失效，当前选择C、选项A/B、loading=false；releaseSelect回调增量0 |

其余合法配置事件副作用都冻结为queryDataForId/setCascadeDefault/releaseSelect/messages增量0。旧响应交付前后的请求、状态、级联、默认及回调快照相等。Flat状态采用未暴露的null投影，移动端Popup另有独立props字面oracle。上述投影限定在已冻结的运行中配置变更事件，后续新挂载/init的产品分支继续按各自原合同验证。

### r002的probe边界及更正记录

最终23组运行包括原159函数、4集成、新55兼容，1条健康共享SFC/model、两种单侧坏变异、3条可缺省配置、2条上游变化和12条legacy轨迹。实际共有18条不同SFC轨迹和两种单侧控制。正式60条完整维护入口、7个新共同工具案、全57入口及733长矩阵继续等待后续实施与独立验收。

本轮自有生成器扩展可缺省配置时出现一次Python字符串语法错误，修正为显式多行字符串。随后移动端动态import seam因缺少ES模块互操作标记未能得到可渲染Popup，已在自有mock声明__esModule并保留独立props oracle。生成器现在由wrapper先执行，失败会立即终止。正式23组已全部重新运行，missing-render warning、导入/路径/编译错误列入execution错误分类。所有r001字节保持由末检逐摘要复验。

## 操作者情境与系统保障

| 稳定对象 | 操作者所需结果及观察点 | 系统行为及关联 |
| --- | --- | --- |
| S050-SC-REBUILD | 候选模块调用者把“省份”条件关联到目标图表。无关联的越域输入得到明确错误，合法等值对象换键序仍能重建 | S050-B-REBUILD，CR08/09/12，QAC05/06。观察三个公开导出完整结果、错误顺序及输入/副本独立性 |
| S050-SC-CARRIER | 实际单选配置确认链保留自有组件ID，包括合法字符串 `__proto__` | S050-B-CLONE，CR10，QAC05。观察真实 carrier、prepareConfirmation 及 target 重建调用链，不把纯clone测试独立当作接线证据 |
| S050-SC-ASYNC | 用户先选A，刷新枚举尚未返回时选C。旧结果没有C时只核对一次，保持C并显示有效、失效或尚未核实。切换、取消或离开后旧响应不能覆盖当前选择 | S050-B-ASYNC，CR16，QAC06。观察真实Select SFC的VNode、config、枚举请求与注入回调，并对共享子协议使用独立模型及字面oracle |
| DE-EXEC-S050 | 当前任务提供事实更正、冻结案例、实现切片与后续验收条件 | 对象间连接 S050-C-REBUILD-CORE、S050-C-CARRIER-SESSION、S050-C-SFC-ENUM、S050-C-MODEL-DIFF 分别记录能力来源及接线状态 |

当前贡献是可复验的设计和最小探针。完整场景尚待后续实现、实际运行与独立判定。模型测试、Vue隔离挂载、浏览器交互和服务器持久化各有自己的观察层。

## 五项发现的当前核查

### CR-08 的非空关联合同已有来源

QueryProductAdapterFixtures-r003.json 的 `support_constraints.ids` 明文规定 checkedFields 非空唯一，Map恰对应键。QuerySingleSelectRebuildFixtures-r001.json 的 baseline_contract、support_delta.other 继承 r003。QuerySingleSelectDefaultRebuildFixtures-r003.json 的 explicit_variable_constraints.checkedFields 再次明确非空。三个原 Design 均规定先校验输入、字段及形态，再校验计划和目录。相邻 carrier 的原 fixture 和当前代码同样要求非空。

因此冻结政策为三个重建器在支持域校验阶段把空 checkedFields 返回 `{ok:false,reason:'UNSUPPORTED_SHAPE'}`。保留既有 INVALID_INPUT → UNSUPPORTED_FIELD → UNSUPPORTED_SHAPE → PLAN_MISMATCH → TARGET_UNRESOLVED 的优先级。 共同core逐阶段遍历完整condition数组和全部chain/node数组，随后再进入下一阶段。source.propValue/cascade、plan.conditions/chains和directory整体均为空时保留合法空转换，每个输出数组新建。逐condition非空约束只作用于实际存在的condition。该政策恢复已明示的候选输入合同，无空关联产品语义新增。

对每个重建器穷举 checkedFields空/有、checkedFieldsMap空/有、targetRefs空/有、字段支持/越域、计划身份匹配/错配，形成32条，三个入口共96条。字段及map不满足原非空/对应关系时先拒绝形态，字段支持且源引用完整但计划缺引用时拒绝计划，完整正例沿原expected。未知字段与越域形态的双故障另有冻结案。

实际最小probe出现三条空关联 TypeError，分别对应 `F0M0R0S1P1`。另有九条空源引用返回 PLAN_MISMATCH，而原合同阶段顺序要求 UNSUPPORTED_SHAPE。九条均由“非空源关联属于形态”和三个原 Design 的固定优先级共同支持，逐案输入/expected已冻结。函数抛错由可信调用器捕获并记行为失败，fixture或导入失败另归执行错误。

### CR-09 对象键序影响当前拒绝

三个 sameJson 以 JSON.stringify 判相等，timeRange校验只约束完整键和值，因此同值对象换插入顺序会失败。三个真实入口各一条最小反例均得到 UNSUPPORTED_SHAPE。新的结构比较逐对象键集合与递归值比较，数组逐索引比较，保留数组长度、顺序和重复。该工具只消费调用侧已经验证的JSON数据。JSON/descriptor/原型/循环拒绝规则留在原职责位置。

冻结案分别覆盖对象仅换键序、真实值变化、额外键，以及默认复制合法数组的顺序与重复。共同数据工具还冻结数组换序、数组重复数不同、标量类型不同和数组/对象不同等7案中的比较部分。完整timeRange必须继续原样深拷贝，输出的对象键插入顺序本身没有新增要求。

### CR-10 当前公开缺陷在 carrier 输出

三个旧重建器的clone已使用 Object.fromEntries。carrier和target内部clone仍向 `{}` 逐键赋值。carrier接受 checkedFields包含 `__proto__` 且checkedFieldsMap有同名自有键的合法JSON输入，随后clone丢失该键。当前完整公开导出probe已复现，返回ok但design/runtime缺键。另用冻结的4条集成案实际调用session.prepareConfirmation及query-payload/target组合，3条通过，session特殊键输入经真实carrier后仍缺键，作为实际确认准备函数链的补充反例。确认按钮和Pinia层仍待后续运行。

target 的 source特殊键、destination特殊键公开路径当前都通过。本轮读取到它在克隆后按计划重新生成checkedFieldsMap，掩盖了该内部clone在受支持输入中的键丢失。因此只记录该clone原语需随共同工具收敛，不把target写成已复现公开输出失败。未观察到本组反例改变Object.prototype，也无安全漏洞结论。

采用普通对象深拷贝语义。Object.fromEntries或显式data property均可保合法自有特殊键，输出普通对象原型，数组保Array.prototype。三个重建器当前接受null原型JSON记录并输出普通对象，carrier/target当前拒绝null原型记录。这两种输入验证域保留。支持的共享引用输入保持可接收，输出与输入以及design/runtime各自完全独立。

### CR-12 共同流程具有具体维护收益

ordinary、single和default共享输入结构、固定字段大部、JSON边界、条件/节点遍历、计划身份核对、目标目录核对和重绑流程。本轮CR08与CR09各需修改三份同一规则，且错误阶段已实际分化。采用一个固定三模式重建流程及一个JSON数据小工具，保留三个公开入口和类型名称。

建议新增 `query-select-rebuild.ts`，仅接受固定 `ordinary | single | default` 判别，集中共同阶段和引用重建。公开wrapper只选择固定模式并保持原返回类型名称。模式差异直接在清晰的具名分支中实现。共享数据工具建议为 `query-json-data.ts`，导出cloneJson与sameJson，仅供这五个真实入口消费。它不承担JSON输入认证。

| 行为 | ordinary | single | default |
| --- | --- | --- | --- |
| multiple/default开关 | true/false | false/false | false/true |
| 条件键 | 原完整精确键 | defaultValue必须缺省，selectValue可缺省或字符串 | defaultValue必要字符串含空串，selectValue可缺省或字符串 |
| select/map输出 | selectValue/mapValue/defaultValue/defaultMapValue清空数组 | 删除selectValue/defaultValue，mapValue=[] | 保持全部值和缺键状态 |
| 节点值 | select/current重生[] | select/current重生[] | 原样深拷贝，保顺序与重复 |
| 共同约束 | 原条件字段、嵌套键、计划/目录身份、错误顺序、深拷贝及失败无partial输出 | 同左，依原单选差异 | 同左，依原默认复制差异 |

carrier/target的严格descriptor原型检查、root/condition错误细分、QVALUE分流和stage输出继续由各自入口承担。query-product-paste-preparation、session、created-lifecycle已有安全clone，此轮保留其实现并通过调用链验证兼容。历史相似度只作背景，维护收益由实际规则收敛和回归结果判定。

### CR-16 采用独立模型与真实组件差异测试

原 QuerySingleSelectObservationAsyncPureModelContract-r001 的纯函数API禁止Vue、Pinia、Store、网络等依赖。其authority_boundary记录历史准入阶段。当前选择独立oracle的依据为真实身份和职责差异，以及同事件轨迹与单侧坏变异控制的可复验性。模型检查documentEpoch、两个raw引用、designRevision、tokenGeneration、requestId，并在核对响应多检查runtimeGeneration和选值。Select实际检查configRaw、conditionId、sourceGeneration、请求输入键、活动请求引用和lifecycle许可，还承担普通首次枚举、配置/移动端/远程级联、焦点和展示分支。纯模型的initial对应“原枚举飞行中选择变化”的子协议，普通无选择变化路径由legacy逻辑承担。

本轮保留两个职责实现，把模型作为独立oracle，新增同事件轨迹的真实SFC差异验证。共享域的选择、有效性、普通选项、loading、design默认及响应阶段副作用须同时满足冻结字面oracle和两侧差异。组件特有身份/请求适配按原合同独立断言，模型特有身份轴逐一单独验证。模型输入与captured完全由独立fixture和事件表构造，禁止读取组件captured key或组件处理后的状态回填模型。

最小实际probe已编译原Select.vue并经Vue createRenderer真实setup/watch/生命周期执行，通过SDK与Element Plus边界seam送入Promise。相同A→C→初次缺C→核对包含C轨迹两侧均得到C、valid、[A,C,X]、loading=false、default=A。模型单侧反转validity及SFC单侧反转validity分别被MODEL_LITERAL_ORACLE、SFC_LITERAL_ORACLE拒绝，均为执行正常的语义失败。它支持独立对照方案可行，本轮修订影响中的18条真实SFC轨迹及两种单侧控制已重放，正式60条完整入口继续等待后续实施。

关闭事件按真实入口解释。owner关闭通过query-lifecycle-allowed=false屏障，卸载执行真实onBeforeUnmount；下拉失焦经componentClick只关闭展示，合法核对继续。该区分来自当前Select和生命周期契约。取消选择经真实change(undefined)，重复刷新经checkedFieldsMap watch，配置替换、请求参数、级联、移动/配置等守卫按cases中的独立事件解析规则执行。

## 调用方与兼容边界

源码域搜索结果及每个调用位置见source-trace-r002的caller_matrix。ordinary、single、default及pure-model在当前生产src没有导入者，各自测试直接导入，仍须修复模块自身质量。target由query-product-paste-preparation、query-single-select-query-payload调用，后者进入候选end-to-end；这些链在当前src没有产品入口消费者。created-lifecycle模型调用carrier。carrier还由session.prepareConfirmation调用，session由dvMain实例owner消费，QueryConditionConfiguration的确认按钮是实际受管链。

Select自身为现有实际渲染组件，组件产品导入者和注入合同另列。SDK enumValueObj请求字段及Promise形态、后端API、持久化结构、组件props/emit/inject名称均保持原契约。DEV受管创建范围与普通配置一次确认继续复用S048身份/保存证明，粘贴/清理/能力声明继续复用S049，受影响调用由新增入口重跑。候选重建模块保持当前位置和接线状态。

## 冻结包、观察层与运行方案

`cases-r002.json` 保留原159个公开函数案、4个真实调用链集成案、60个异步轨迹、7个共同工具案和5种控制的235个身份，并新增55个兼容案，合计290个稳定身份。159案含96个空关联组合、9个结构比较案、9个三重建器特殊源ID案、18个JSON边界案、9个拒绝顺序案、9个carrier/target特殊键案、8个carrier非空组合及1个数组保持案。原159案完整input/expected继续引用design-output-r001/fixtures-r001.json，新55案完整input/expected位于design-output-r002/fixtures-compatibility-r002.json。每案fixture对象按canonical_json绑定SHA，fixture文件整体按raw_bytes绑定SHA。60轨迹分为9条共享子协议、37条组件适配和14条模型身份边界。representation构造仅用于JSON不能表达的getter、symbol、稀疏数组、undefined、循环和null原型，未知构造即执行错误。新兼容fixture的alias按明确from/to路径复用同一数组引用，null-prototype按明确condition路径构造；该解析规则另列于compatibility_representation_resolution。

本轮真实探针索引为design-output-r002/probe-index-r002.json，r001探针及失败原字节继续保全。函数159案143通过、16失败，集成4案3通过、1失败，两入口运行退出1符合当前RED，健康组件probe退出0，两种单侧坏变异各退出1。函数每案深冻输入，完整正常JSON前后逐字对比，输出图引用/原型检查。组件finally真实卸载、取消计时器、恢复global descriptor并删除专属临时目录，本轮20次正式SFC挂载报告均已核对。r001探索错误及其更正继续见原索引。本轮最终23组运行重新绑定r002案例、当前源与probe脚本摘要，18条真实SFC轨迹及两种单侧控制的卸载、global descriptor恢复和临时目录删除均通过。r002探索中的生成器语法错误及移动端异步mock互操作问题另见前述修订记录。

建议后续新增三个版本化维护入口，原有测试文件和原fixture只读。

- `tests/quality/s050-query-rebuild/check.mjs` 运行原159个函数案、新55个兼容案、7工具案及4个carrier真实session/target调用链集成案。新共同helper经真实模块导入。至少检查prepareConfirmation的designRoot/runtimeRoot和target、query-payload实际wrapper的成功与错误透传。旧五组fixture全部原入口重跑。
- `tests/quality/s050-query-observation/check.mjs` 编译完整原SFC、执行60条冻结轨迹和5种控制。复用harness-scope，严格声明SDK/UI边界mock。纯模型经真实模块构建，所有新内部helper按真实文件解析，未知import立即失败。AST编译的SFC执行是真实组件隔离层，SDK Promise与展示控件是明确seam。DOM视觉、真实网络及浏览器效果保留后续层。
- `tests/quality/s050-query-types/check.mjs` 用现有TypeScript compiler API验证公开wrapper类型、失败原因union与narrowing，并编译新helper及共同重建模块。另设独立tsconfig/类型witness，合法正例和仅目标契约非法的反例分别受控。完整Vue全项目类型基线问题独立记录。

inventory-r001只追加`extensions_r003`，runner新增`s050-v1`并将默认选至该版。旧s048-v1、s049-v1的返回集合、原56源条目、旧52/53/54入口顺序和fingerprint、S049限额及failure传播保持可回放。新增三个入口后默认57项，新增types入口只在新版本参与。维护runner测试追加新版本遗漏/换序/篡改/子失败控制，不重写旧registry身份。create-replay与replay-inputs追加独立S050输入组，复制新冻结包实际字节，并在空重放树复核摘要与fixture身份。

准入后的固定运行argv建议在frontend目录执行 `node tests/quality/s050-query-rebuild/check.mjs`、`node tests/quality/s050-query-observation/check.mjs`、`node tests/quality/s050-query-types/check.mjs`，再以`node tests/quality/run.mjs --output <独立输出目录>`运行新默认集合。各入口输出逐case的contract/execution/behavior判定及源码/fixture摘要，失败可靠非零。原S04989/733/147/51保留，完整长回归由root在适当阶段统一执行，本Design只运行上述小型probe。

## 实现切片、写域建议与独立验收

1. 先落共同数据工具并用7案验证。原validator保留。carrier与target真实导入新clone，修复carrier特殊键输出，重跑carrier、target及session调用链。
2. 把三重建器共同校验/计划/目录/重建移动到固定三模式模块。原wrapper和类型名保持，以原159案及新55兼容案同身份GREEN及全部原三入口证明值、缺键、数组、失败码和拒绝顺序。
3. 落真实SFC/独立模型60轨迹与控制，不修改纯模型或Select来制造差异通过。若正式轨迹发现实际违约，记录具体RED及原合同，按原域最小修复并重跑，必要时由root更新匹配准入和source版本。
4. 追加维护registry/types/replay/BDD阅读卡，再由独立Validation从冻结原意、cases、全diff、真实调用方及新旧运行重算。root承担状态/台账与最终绑定。

生产建议写域仅三wrapper、carrier、target、新query-json-data.ts、新query-select-rebuild.ts。测试建议写域仅三个新S050入口目录、quality/inventory-r001.json、run.mjs、check-runner.mjs、create-replay.py、replay-inputs-r001.json及README所需增量，BDD由另行匹配角色更新。Select/pure-model默认只读，正式RED需要的局部修复由root明确绑定扩充。session/dvMain/QueryConditionConfiguration、S049生产/测试及旧oracle均为保护域。

Builder写域排除r001/r002两版design/cases/source-trace、fixtures、probe/index及全部原历史fixture/RED/输出和其它任务Skill差异。旧tests作为回归见证保留身份，不改expected求GREEN。Git提交/推送、安装依赖、启动服务、业务库和真实权限沿当前授权边界。

独立验收须分别判CR08的96组合、CR09等值键序及数组语义、CR10 carrier真实合法特殊键与target组合对照、CR12实际导入共同实现和原合同差异、CR16固定独立身份/事件的两侧字面oracle及单侧坏变异拒绝。检查所有原fixture入口、types、registry版本及replay failure传播，复核当前实际字节与全diff。只有这些证据和实际状态绑定完成后，root才可更新对应处置。

## 当前完成条件与剩余产品层

本Design交付条件为三件可读、fixture可解析且摘要唯一、源码/原合同/调用方可追溯、最小probe退出与语义明确、独立预审可接收。三件及probe索引交齐后本lane停写等待独立预审。当前进入同身份第2轮Delta独立预审准备，Builder准入等待root后续匹配。

后续S050完成条件仍包含其五CR及QAC05/06贡献的独立有界验收，Scope Delta须由root对原意核定。完整Goal的真实浏览器、保存重开/服务器持久化、SDK资源内部释放、真实权限、数据库/Provider、DEV49及S053全包最终审阅继续由原责任承担。当前没有发现需要新增产品语义的人类authority缺口。
