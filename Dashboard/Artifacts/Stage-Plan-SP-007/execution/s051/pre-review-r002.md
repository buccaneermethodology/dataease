# S051 第2轮集中差异独立语义预审

## 双结论与范围

**Design Freeze Validity：FAIL（当前r002冻结尚不能关闭）；Implementation Entry Readiness：FAIL（当前不能据r002直接启动Builder）；Overall：BLOCKED。** 本轮唯一实质阻断是 **S051-PR2-B04：修订中的no-write规则改变既有成功同值response通知语义**。首轮B01、B02及B03的原缺口已获得具体修正；N01安全复跑问题已解决，N02已成为明确后续维护义务。不能把前述局部关闭压成整设计通过。

本次为同一身份第 **2/3** 轮集中Delta，未重置预算。原CR15/QAC07、24项发现/11 QAC/7 Session、累计19/24及DEV桩/延期/后继责任保持。没有修改生产源码、测试、Design/cases/source-trace或旧证据，没有签发准入或更新Session/Goal状态。

## 实际复验、复用与独立执行

新card SHA `9ec5a80a5ab7ddf5e820ca465126a8237140d6a08f597e9c9b1ea52f3ba2bfe6` validate=pass；workflow check=pass。独立复算最新trace **190个path/SHA全部匹配**，全部normative clarification JSON pointer可定位。C01完整case对象与r001逐值相等。14身份行、14观测转移行和6类metadata政策逐项读取，r001→r002 Design与cases差异及原文归档都已核对。

首轮生产hook、copy模块、editor模板、wrapper、user/cache invalidation、10份受影响测试、runner/replay依赖关系按不变摘要复用。第一轮绑定的findings-ledger/Progress/Sessions已有新的执行阶段投影，明确不复用其旧“当前状态”；本轮按新card和trace的active_projection_note解释，不把这些状态追加当源码漂移。runner-readback各版本选择与首轮冻结基线对应，生产修复和新58入口尚未落地。原意authority、claim ceiling及S053/延期责任未变。

独立执行结果：

| 检查 | 实际结果与观察层 |
| --- | --- |
| 原字节safe-replay-r002.py副本 | 在本lane授权output下新建independent-replay-001；adapter exit0，原probe exit1/execution_ok=true，固定指纹与4 observation clone/4 serialize/8 clipboard clone/0 capture一致；controls exit0 |
| adapter最小差异 | 两个JS副本各仅把root定位替为当前repo绝对路径；其他字节与原脚本一致。adapter副本与已绑定原件原字节一致 |
| 安全故障控制 | 已有目录FileExistsError；`../`输出拒绝；自有副本错误pinned SHA时非零且child runs=0；已有独立报告逐文件摘要不变 |
| 14身份子输入 | 从真实hook提取唯一readIdentity闭包，以显式cache/user原始输入执行，再调用真实sync/copy/observation；14行均与冻结expected一致。它不冒充完整hook生命周期/250ms矩阵重复执行 |
| 成功同值response family | null、undefined、false、true、0、-0、NaN、空字符串、相同字符串、BigInt、symbol、function重复成功接纳：公开值前后相同，通知均恰1。使用真实生产模块和真实Vue/Pinia harness，无源码改写 |
| 拒绝/异常对照 | null/旧token、settled token：通知0；response clone赋值前getter异常：公开字段不变、通知0；所有cleanup无错 |

新独立计数和通知证据在本laneoutput中，既有root同值null见证只作线索。baseline-replay-002的绑定、argv、返回码、固定fixture/template、源refs与清理已读回；001与adapter的as-found来源继续unknown，六文件当前摘要匹配不证明生产者或曾由该lane执行，**未把001当正式运行证据**。本轮自己的新执行不依赖mtime推断。

观察层仍是生产hook/模块、真实Vue/Pinia与原details模板片段，custom renderer和平台seam；没有真实浏览器、完整editor DOM、后端/业务库或性能benchmark结论。未运行无差异长733/290/默认57，未要求尚未实现的C02–C12 GREEN成为Builder前置。

## 首轮五项处置

**B01在设计层解决。** cache epoch明确定义到hook/session/target，A→B→A回A允许新epoch首次各+1；稳定A关闭重开0/0。同A权限、字段、busy只刷新小投影与组合。重型serialize按实际是否遍历完整observation定义，不能改名隐藏成本；JSON.parse结果仍等于真实public getter投影的JSON语义。只清hook缓存、不清模块最近观测，不因权限或sessionAvailable额外过滤，符合旧getter目标匹配规则。具体缓存实现和GREEN留后续。

**B02在设计层解决。** false/missing、null/undefined、整对象缺失等价；inactive proxy非空Oid/Secret仍参与比较；cache/Store同步变成有效新tuple会建立新会话但清旧clip；uid/oid/token/time仍truthy必需且严格一致。14行已实际执行其原始输入与真实session路径，未引入更严格身份政策。

**B03原缺口在设计层解决，但修订引入B04。** query投影部分异常保留count/plan，version先于通知、hook同步推进响应式signal、open drain后新鲜与closed只失效；clone赋值前失败保留原缓存；监听/reporter异常隔离。metadata的无记录/目标失配、业务session不可用、坏形状/抛错、重入失配和恢复六类均给出丢缓存/无缓存回退/空串/有限重试政策，不把内部字段命名当新增硬条件。原部分更新刷新问题有可实现闭环，但该闭环不能用删除其它成功通知来实现。

**N01已独立解决。** 新目录no-clobber及pinned原件、单行root适配可安全复跑；旧目录、越界和摘要错误确实非零，不再需要直接执行会覆写冻结报告的旧命令。

**N02当前设计义务已明确，维护实现待后续。** observation/capture/serialize独立正控、逐类断接execution_failure、RED指定指纹强核、GREEN同C01零oracle均已写清。当前adapter只是固定基线sanity，不冒称未来GREEN runner；不因维护代码尚未实现而阻断Design入口。

## 唯一新阻断：S051-PR2-B04

r002把“每次产生可读字段内容/对象引用变更恰+1内部version”“有变化才通知”和“拒绝/no-write无通知”放进同一总规则。14行U07只列独立B引用，没有成功接纳相同primitive值的行。当前生产`updatePasteObservation`在guard通过且update正常返回后执行一次notify，即使`responseData`从null赋回null也一样。

独立观察已确认这不是null单点：多类primitive以及cloneDeep保留同引用的function都具有“成功接纳、公开值相同、仍通知一次”的行为。这里的family用于核API已有unknown参数行为，不新增这些值均可显示JSON的产品承诺。成功同值与拒绝/赋值前异常必须分开：后两类当前确实通知0，不能用一个no-write术语覆盖三者。

删除成功通知会改变订阅者可观察轮次，也会影响依赖真实notify作为恢复/retry信号的本轮metadata政策。这不是单纯变量名或排版整理，不能用PASS_WITH_MINOR_FIX后留给Builder裁定。

**最小修正**是把接纳结果、字段变化、内部version和通知四件事分开：成功update正常返回保持一次既有subscriber快照通知；旧/null/settled token与赋值前异常保持0；query部分写异常维持本次新增的新鲜性通知。内部version是新增诊断缓存细节，作者可以选择相同primitive时0或+1，明确相应计数oracle即可；不要求一个不存在的旧version取值。若选择0，hook可收到通知推进轻量signal，但实际同key仍命中重缓存，clone/serialize不增加。请至少补null→null与代表primitive子案，保持业务结果、启用边界和错误隔离不变，同步修正Design与机器cases/trace。

这是第2轮合理新增finding：r001没有“按实际字段变化决定通知/no-write无通知”的总规则；问题由B03的r002集中修订引入。首轮原公开getter/capture/身份/模板结论无需重开，不能把本次发现用换名方式回填成首轮已关闭或重置轮次。

## 已核Delta全集、残余与下一步

本轮已穷尽约定Delta：B01缓存epoch及clone/serialize分类、B02全部14身份输入、B03全部14状态行与6类metadata政策、N01安全复跑/来源、N02未来维护控制，另独立核成功同值/拒绝/异常通知family。未在首个B04后提前返回。没有新增非阻断发现；原N02维护义务、三处timer seam适配、完整C02–C12实施与独立GREEN仍是后续交付，不伪装成已运行通过。

最小安全后继是原Design仅修B04及直接关联的转移/通知/计数文本；下一轮为原身份第 **3/3** 轮，只核该修复或明确必要的rebaseline，不重启全基线。只要保留成功通知、分开内部version政策，并使新增行与现有U01–U14、metadata retry和cache key一致，预期可形成有界通过；不需要新增功能、收紧身份或扩大权限授权。

预审通过之后仍由root取得匹配execution admission，Builder按轻量metadata/version→hook两层cache/TTL/身份轮询→真实模板toggle与C01闭环→维护/兼容/重放阶梯实施，独立Validation核实际结果，root负责状态收尾；S052/S053继续承担原工具与最终产品义务。本轮三件交齐后停写，不替作者修复，不更新台账或Progress。
