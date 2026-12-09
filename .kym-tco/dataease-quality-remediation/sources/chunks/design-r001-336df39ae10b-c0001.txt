# S050 查询重建与异步观察的独立设计

## 当前交付与授权

本件给出 DE-QUALITY-001 / SP-007 / DE-EXEC-S050 的源码核查、实现输入及冻结候选。原 CR-08、09、10、12、16 和 QAC-05、06 全部保留。当前 Goal 为 active，累计处置仍为14/24，已处置 QAC 为02、04。S050 的实现、独立验收和实际收尾等待后续匹配准入。

唯一委派入口为 design-package-r001/prompt.md，任务卡摘要 `1b4bd2f302af558280af71e144d9c3a2cba863c8546d8a5cc1886bc63bd4cba5` 已通过接收端复验。原始指令、指令事实更正、原 Goal/QAC、执行授权、S048/S049 实际最终状态及当前源摘要构成本件依据。项目内 SGE Design recipe 与用户视角案例方法已按任务应用。

原24项、11项QAC、七Session、DEV49及S041–S046的延期责任继续保留。源/测试前像及新增读集见 source-trace-r001.json 和 design-output-r001/source-before-manifest-r001.json。本件只在三设计文件及 design-output-r001 中写入。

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

因此冻结政策为三个重建器在支持域校验阶段把空 checkedFields 返回 `{ok:false,reason:'UNSUPPORTED_SHAPE'}`。保留既有 INVALID_INPUT → UNSUPPORTED_FIELD → UNSUPPORTED_SHAPE → PLAN_MISMATCH → TARGET_UNRESOLVED 的优先级。该政策恢复已明示的候选输入合同，无空关联产品语义新增。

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

原 QuerySingleSelectObservationAsyncPureModelContract-r001 明确限制该模型为离线纯转换，禁止Vue、Pinia、Store、网络等依赖。模型检查documentEpoch、两个raw引用、designRevision、tokenGeneration、requestId，并在核对响应多检查runtimeGeneration和选值。Select实际检查configRaw、conditionId、sourceGeneration、请求输入键、活动请求引用和lifecycle许可，还承担普通首次枚举、配置/移动端/远程级联、焦点和展示分支。纯模型的initial对应“原枚举飞行中选择变化”的子协议，普通无选择变化路径由legacy逻辑承担。

本轮保留两个职责实现，把模型作为独立oracle，新增同事件轨迹的真实SFC差异验证。共享域的选择、有效性、普通选项、loading、design默认及响应阶段副作用须同时满足冻结字面oracle和两侧差异。组件特有身份/请求适配按原合同独立断言，模型特有身份轴逐一单独验证。模型输入与captured完全由独立fixture和事件表构造，禁止读取组件captured key或组件处理后的状态回填模型。

最小实际probe已编译原Select.vue并经Vue createRenderer真实setup/watch/生命周期执行，通过SDK与Element Plus边界seam送入Promise。相同A→C→初次缺C→核对包含C轨迹两侧均得到C、valid、[A,C,X]、loading=false、default=A。模型单侧反转validity及SFC单侧反转validity分别被MODEL_LITERAL_ORACLE、SFC_LITERAL_ORACLE拒绝，均为执行正常的语义失败。它支持独立对照方案可行，正式60条轨迹尚待后续实现测试。

关闭事件按真实入口解释。owner关闭通过query-lifecycle-allowed=false屏障，卸载执行真实onBeforeUnmount；下拉失焦经componentClick只关闭展示，合法核对继续。该区分来自当前Select和生命周期契约。取消选择经真实change(undefined)，重复刷新经checkedFieldsMap watch，配置替换、请求参数、级联、移动/配置等守卫按cases中的独立事件解析规则执行。

## 调用方与兼容边界

源码域搜索结果及每个调用位置见source-trace的caller_matrix。ordinary、single、default及pure-model在当前生产src没有导入者，各自测试直接导入，仍须修复模块自身质量。target由query-product-paste-preparation、query-single-select-query-payload调用，后者进入候选end-to-end；这些链在当前src没有产品入口消费者。created-lifecycle模型调用carrier。carrier还由session.prepareConfirmation调用，session由dvMain实例owner消费，QueryConditionConfiguration的确认按钮是实际受管链。

Select自身为现有实际渲染组件，组件产品导入者和注入合同另列。SDK enumValueObj请求字段及Promise形态、后端API、持久化结构、组件props/emit/inject名称均保持原契约。DEV受管创建范围与普通配置一次确认继续复用S048身份/保存证明，粘贴/清理/能力声明继续复用S049，受影响调用由新增入口重跑。候选重建模块保持当前位置和接线状态。

## 冻结包、观察层与运行方案

`cases-r001.json` 冻结159个公开函数案、4个真实调用链集成案、60个异步轨迹、7个共同工具案及5种控制。159案含96个空关联组合、9个结构比较案、9个三重建器特殊源ID案、18个JSON边界案、9个拒绝顺序案、9个carrier/target特殊键案、8个carrier非空组合及1个数组保持案。完整输入/expected放design-output-r001/fixtures-r001.json，每案绑定规范化SHA，原fixture整体SHA及新派生文件SHA可追溯。60轨迹分为9条共享子协议、37条组件适配和14条模型身份边界。representation构造仅用于JSON不能表达的getter、symbol、稀疏数组、undefined、循环和null原型，未知构造即执行错误。

真实探针索引为design-output-r001/probe-index-r001.json。函数159案143通过、16失败，集成4案3通过、1失败，两入口运行退出1符合当前RED，健康组件probe退出0，两种单侧坏变异各退出1。函数每案深冻输入，完整正常JSON前后逐字对比，输出图引用/原型检查。组件finally真实卸载、取消计时器、恢复global descriptor并删除专属临时目录，三次正式挂载报告均已核对。首次探索中生成器把mock内Vue导入变成绝对路径，严格resolver拒绝，已归执行错误并修正自有生成器的精确external规则，正式三轮均重跑。随后改为直接加载冻结独立身份fixture时，自有生成器发生一次ENOENT路径错误，已改为import.meta.url相对定位，并加强wrapper对执行错误和目标断言fingerprint的区分。两次探索错误均保留在索引更正记录，最终五组全部重跑。

建议后续新增三个版本化维护入口，原有测试文件和原fixture只读。

- `tests/quality/s050-query-rebuild/check.mjs` 运行159个函数案、7工具案及4个carrier真实session/target调用链集成案。新共同helper经真实模块导入。至少检查prepareConfirmation的designRoot/runtimeRoot和target、query-payload实际wrapper的成功与错误透传。旧五组fixture全部原入口重跑。
- `tests/quality/s050-query-observation/check.mjs` 编译完整原SFC、执行60条冻结轨迹和5种控制。复用harness-scope，严格声明SDK/UI边界mock。纯模型经真实模块构建，所有新内部helper按真实文件解析，未知import立即失败。AST编译的SFC执行是真实组件隔离层，SDK Promise与展示控件是明确seam。DOM视觉、真实网络及浏览器效果保留后续层。
- `tests/quality/s050-query-types/check.mjs` 用现有TypeScript compiler API验证公开wrapper类型、失败原因union与narrowing，并编译新helper及共同重建模块。另设独立tsconfig/类型witness，合法正例和仅目标契约非法的反例分别受控。完整Vue全项目类型基线问题独立记录。

inventory-r001只追加`extensions_r003`，runner新增`s050-v1`并将默认选至该版。旧s048-v1、s049-v1的返回集合、原56源条目、旧52/53/54入口顺序和fingerprint、S049限额及failure传播保持可回放。新增三个入口后默认57项，新增types入口只在新版本参与。维护runner测试追加新版本遗漏/换序/篡改/子失败控制，不重写旧registry身份。create-replay与replay-inputs追加独立S050输入组，复制新冻结包实际字节，并在空重放树复核摘要与fixture身份。

准入后的固定运行argv建议在frontend目录执行 `node tests/quality/s050-query-rebuild/check.mjs`、`node tests/quality/s050-query-observation/check.mjs`、`node tests/quality/s050-query-types/check.mjs`，再以`node tests/quality/run.mjs --output <独立输出目录>`运行新默认集合。各入口输出逐case的contract/execution/behavior判定及源码/fixture摘要，失败可靠非零。原S04989/733/147/51保留，完整长回归由root在适当阶段统一执行，本Design只运行上述小型probe。

## 实现切片、写域建议与独立验收

1. 先落共同数据工具并用7案验证。原validator保留。carrier与target真实导入新clone，修复carrier特殊键输出，重跑carrier、target及session调用链。
2. 把三重建器共同校验/计划/目录/重建移动到固定三模式模块。原wrapper和类型名保持，以159案同身份GREEN及全部原三入口证明值、缺键、数组、失败码和拒绝顺序。
3. 落真实SFC/独立模型60轨迹与控制，不修改纯模型或Select来制造差异通过。若正式轨迹发现实际违约，记录具体RED及原合同，按原域最小修复并重跑，必要时由root更新匹配准入和source版本。
4. 追加维护registry/types/replay/BDD阅读卡，再由独立Validation从冻结原意、cases、全diff、真实调用方及新旧运行重算。root承担状态/台账与最终绑定。

生产建议写域仅三wrapper、carrier、target、新query-json-data.ts、新query-select-rebuild.ts。测试建议写域仅三个新S050入口目录、quality/inventory-r001.json、run.mjs、check-runner.mjs、create-replay.py、replay-inputs-r001.json及README所需增量，BDD由另行匹配角色更新。Select/pure-model默认只读，正式RED需要的局部修复由root明确绑定扩充。session/dvMain/QueryConditionConfiguration、S049生产/测试及旧oracle均为保护域。

Builder写域排除本design/cases/source-trace、fixtures、probe/index及全部原历史fixture/RED/输出和其它任务Skill差异。旧tests作为回归见证保留身份，不改expected求GREEN。Git提交/推送、安装依赖、启动服务、业务库和真实权限沿当前授权边界。

独立验收须分别判CR08的96组合、CR09等值键序及数组语义、CR10 carrier真实合法特殊键与target组合对照、CR12实际导入共同实现和原合同差异、CR16固定独立身份/事件的两侧字面oracle及单侧坏变异拒绝。检查所有原fixture入口、types、registry版本及replay failure传播，复核当前实际字节与全diff。只有这些证据和实际状态绑定完成后，root才可更新对应处置。

## 当前完成条件与剩余产品层

本Design交付条件为三件可读、fixture可解析且摘要唯一、源码/原合同/调用方可追溯、最小probe退出与语义明确、独立预审可接收。三件及probe索引交齐后本lane停写等待独立预审。当前Builder尚未准入。

后续S050完成条件仍包含其五CR及QAC05/06贡献的独立有界验收，Scope Delta须由root对原意核定。完整Goal的真实浏览器、保存重开/服务器持久化、SDK资源内部释放、真实权限、数据库/Provider、DEV49及S053全包最终审阅继续由原责任承担。当前没有发现需要新增产品语义的人类authority缺口。
