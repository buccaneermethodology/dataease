# S051 第1轮独立语义预审

## 当前结论与审查边界

**Design Freeze Validity：FAIL（当前设计冻结尚不成立）。Implementation Entry Readiness：FAIL（当前输入不足以直接启动 Builder）。Overall：BLOCKED（由三项具体合同缺口阻断）。** 这是同一 S051 设计身份的第 **1/3** 轮完整基线审查；revision、card 或 rebaseline 不重置预算。

CR-15/QAC-07 的问题成立：在真实生产 hook、原 editor details 模板片段、Vue computed/watch 和真实 Pinia 参与的隔离路径中，折叠面板仍在受控 1000ms 内读取并克隆大 observation 四次、序列化诊断四次。当前结论只支持 DEV/validation 路径的计算成本问题，不证明生产卡顿、真实浏览器体验或优化比例。

本轮没有修复源码、测试或设计，没有签发 execution admission，没有关闭 CR、QAC、Session 或 Goal。原 **24 项发现 / 11 项 QAC / 7 个 Session、累计 19/24** 保持；原 57 维护入口与计划新 58、原 52/53/54、733/290、39/184/九拒绝、23 源绑定/10 重放控制分别保留。DEV 权限桩、S041–S046、S053 的保存重开/DEV49/数据库与权限责任保持。

## 实际复验及证据层

接收端 card `c18d4bf8…5d2e3` validator 与 workflow check 均 pass。独立复算 source-trace 的 **111 个 path/SHA 引用全部匹配**，22 个来源片段按无末尾 LF 的原约定匹配，47 个生产 API 位点逐行匹配；不是只采信作者/root自报。source-recompute.json 保存实际结果。首轮全基线没有遇首个问题提前返回。

原 probe/controls 会按脚本目录写回固定报告。本轮先把原字节复制到授权的同深度 pre-review-output-r001，复核脚本 SHA，再执行副本；未执行会覆写 design-output 的原命令。独立输出如下：

| 检查 | 实际结果 | 能证明与限制 |
| --- | --- | --- |
| 原字节 probe-r002 副本，`--mode=red` | exit=1，execution_ok=true，固定指纹 `FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION` | 4096×8、extra=[0,null,false]、fixture SHA `847bcd795e30dec4785c08b0bfe1e964be1fca7b4c28b7c988d73710b2039685`；1000ms 四任务；clipboard clone=8、observation clone=4、capture=0、serialize=4 |
| 必要 capture 与公开 observation getter 正控 | 接纳 response capture=1；两次 getter=2；嵌套输入/输出修改不污染内部 | 防御副本没有被成本计数掩盖 |
| TTL/cache/unmount 基线子案 | deadline−1 有效、deadline 拒绝；缓存 token 单侧漂移下一250ms清空；卸载 timer Map=0 | 没有把这些子案说成完整 C03/C04/C09 已通过 |
| unknown-import / controlled load / recovery | 两故障按 execution_failure_not_business_red；descriptor恢复；随后正常load与cleanup通过 | 不把装载故障当业务 RED |
| 丢失 instrumentation 锚点控制 | exit=2、execution_ok=false、INSTRUMENT_ANCHOR | 新源码不再包含旧锚点时会明确执行失败 |
| 只断开 serialize 注入控制 | exit=1、execution_ok=true、expected_red=1，但 fingerprint=null | N02：原 probe 尚无 serialize 独立正控与指纹强制核验 |
| partial query 投影异常见证 | logicalGetDataCalls=1、queryPlan=queried、request=null、notifications=0；cleanup无错 | B03：版本推进与可见刷新须同时闭合 |
| 代理字段规范化等价见证 | cache false/null/null→missing，下一250ms clip仍有效且token不变；卸载timer=0 | B02：现有身份等价语义不可被笼统oracle收紧 |
| runner 静态选择重算 | s048=53、s049=54、s050=57，路径/argv/顺序/limits逐项等于冻结基线；未知版本拒绝 | 未运行套件子入口、长733/290或业务环境 |

原 probe-r001 的 with-scope 警告版本保留，只作探索历史；正式 r002 采用 prefixIdentifiers。计数注入只在明确 clone/serialize 调用前增加计数，不改返回值、guard、payload或通知；严格唯一锚点和实际源摘要都有核对。custom renderer 不实现浏览器 DOM 的 details 原生行为，因此完整浏览器 toggle、焦点与布局没有被本轮证明。

## 全量发现

### S051-PR1-B01：计数域与缓存清空政策冲突（阻断）

设计第49–53行规定两层每hook缓存、target/session变化必须清空。C02的oracle却写“每个实际payload版本至多一次”，没有上下文域；C06把target A→B与permissions/fields/busy并列，再统一要求“有关轻量变化不得重clone同一大response”。同一hook中A版本v展开→B→A，清空后回A必须再次取得快照，与无上下文的至多一次冲突。大 observation 片段与包含轻量字段的完整JSON也需要分开计数，不能把任意小字段刷新等同重新序列化完整大响应。

作者需在原case身份下明确稳定session/target内复用、target/session切换后允许首次重建的边界，给A→B→A、同目标权限变化和无修订关闭重开三条明确轨迹。修复属于QAC07原规则澄清，不新增性能指标；Builder不得自行改变expected解决冲突。

### S051-PR1-B02：C04把代理字段缺失笼统当成身份变化（阻断）

C04列出所有代理字段的单侧缺失/变化，oracle统一写旧clip/observation/token失效。实际hook以Boolean(proxy)和proxyOid/proxySecret的`?? null`比较；missing与false/null/null可以是同一有效身份。独立真实hook见证已证明该正例。按笼统case实现可能扩大拒绝与失效政策。

作者需区分规范化相等、有效值变化、必需凭据缺失与cache/Store不一致；冻结false↔missing、null↔undefined的允许正控及有效代理值变化的拒绝反控。保留轮询、同步watch和主动sync，无需收紧现有身份策略。uid/oid/token/time仍沿现有truthy必需值与严格一致规则，不从代理等价推导其可缺失。

### S051-PR1-B03：异常部分更新后的版本与可见刷新缺少闭合oracle（阻断）

设计明确要求部分更新后缓存失效，但建议finally推进version，没有明确其与通知的顺序及异常分支规则。实际query投影会先写plan与逻辑计数，再读取request字段；字段getter抛错时，已有计数保留但notify被跳过。现有paste回归明确要求计数1。删去clock诊断依赖后，普通标量version变化本身不能使已展开Vue computed重读metadata。

C05正常链与C08“clone/stringify/metadata读取异常、业务与基线一致”不足以独立判定这个分支：需要冻结成功/旧token拒绝/reusePending/部分写入异常/赋值前clone异常/订阅者异常的最小状态转移，规定版本先于通知可见、已展开能刷新、关闭仅标失效，保持既有部分计数及业务结果。metadata命名、接口名及普通TypeScript写法不是硬阻断；真正缺的是这些状态与异常的行为定义、缓存是否可复用及其oracle。不能以回滚计数或等下一无关通知代替新鲜性。

### S051-PR1-N01：安全复跑说明需要修正（非阻断整理）

文档“正式命令”直接执行冻结目录脚本，会覆写已绑定报告。已有同层原字节副本方法能安全复验；当前证据没有被污染。追加清楚的复制/独立输出说明，或后续维护adapter提供显式output与no-clobber即可。不要为修正文档反向改写冻结原件。

### S051-PR1-N02：serialize计数与指纹控制尚需补齐（非阻断维护项）

只有公开observation getter/capture正控不足以独立验证serialize计数。断开serialize注入后，现探针仍标expected_red且指纹为空。原注入已独立读回、原RED四项计数与固定指纹均成立，故不推翻当前最小RED，也不要求现在先做完整维护测试。后续C10正式入口应对每类计数设正控，计数断接归execution_failure，并精确核固定RED指纹；这已经是C10承诺的控制范围。

五项完整可定位来源、quote、影响、owner与修复要求见pre-review-findings-r001.json。三阻断均为当前输入中可合理发现的问题，不把“还可更严格”当无限阻断。

## 12个case族逐项核定

| 族 | 本轮合同/来源检查 | 当前判定与后续执行界线 |
| --- | --- | --- |
| C01 折叠 | 真实hook/原details/固定fixture/受控1000ms/明确零计数oracle | 有效最小RED；不是所有case通过 |
| C02 展开与重开 | 默认关闭、currentTarget.open、显式diagnostic getter保持、版本复用 | B01要求限定计数域；完整toggle轨迹由后续实现与独立Validation运行 |
| C03 TTL | createdAt1000、deadline1801000、前/点/后、非法now、B替换A、动作实时guard | 截止与迟到callback原则明确；Builder用受控timer落实A旧callback不会作用B及按钮刷新；无需当前先有修复后GREEN |
| C04 身份 | cache/Store单侧、资源/route/editMode、poll/watch/主动sync | B02修正规范化相等正例；实际token漂移子案已有独立基线支持 |
| C05 观测 | 同op query/response A/B/settle、旧token、settled拒绝、reusePending | B03补异常部分更新及通知/版本可见顺序；正常链本身有可实现基础 |
| C06 上下文 | target/tableId/type/render、source深变、fields版本、三权限、receiver与busy | B01区分target清空与轻量投影；不允许只用view引用或全局changed当重缓存键 |
| C07 防御副本 | capture、公开observation getter、clip递归freeze、metadata不含payload | 设计约束明确；独立response/observation正控通过，clip完整既有回归留后续定向执行 |
| C08 DEV与异常 | DEV×严格字符串flag、boolean true不启用、production不采集新诊断 | 启用边界明确；异常部分状态由B03补齐，不虚构生产权限或新业务错误语义 |
| C09 生命周期 | hook和资源sessionScope分离，timer/subscription/cache清理，同资源重挂 | 原规则可实施；本轮仅timer卸载子案实际跑，重挂/route矩阵由后续维护测试 |
| C10 测试可信度 | 真实source/loader、unknown-import/load、锚点丢失、cleanup恢复 | 基线执行成立；N02控制在正式维护入口补齐 |
| C11 业务兼容 | 真实hook→request→wrapper→query/response/settle与S049通知链 | 既有字段、token/createdAt/revision、query计数、发布与拒绝语义可复用；不把本轮计数probe替代S049回归 |
| C12 runner/replay | 旧57选择/顺序/argv/limits复算，新增extensions_r004/s051-v1/一component入口；src/tests与显式Dashboard输入闭包 | 追加架构与实际schema相容；实现后跑维护自检/新58选择/干净重放及缺依赖子失败，不要求现在执行未实现入口 |

案例原AC→SC-S051-Cxx→BH-S051-Cxx→DE-EXEC-S051与CN连接ID可追溯，未将任务成果提升为用户场景通过。当前12行是case族，不能用字符串矩阵的存在宣称所有子输入执行或全覆盖。除上述具体oracle缺口外，合法B复制时刻、测试节点命名、metadata接口名及具体类型排版等可由Builder作常规实现选择，无需额外授权。

## 来源、兼容与同类残余

22条来源断言逐项核过：ST01–05身份/定时/字段/guard/diagnostic；ST06–07 editor接线和details；ST08–11模块所有权、DEV、token、capture/getter、invalidate、TTL；ST12真实wrapper；ST13–14user.clear/cacheUtil；ST15–16直接diagnostic读取与隔离测试；ST17–19 S049 loader/清理/真实hook与wrapper；ST20–22 runner/重放。source-recompute保留全部对应摘要与47调用位点。

10份受影响测试已按实际关系检查，涵盖guard-witness check/check-r002、paste/check、filter-copy-mvp check/README、S048 check/harness、S049 harness/notification-traces/wrapper-traces。除设计列出的paste/guard timer seam，filter-copy-mvp/check.mjs也只有interval/clearInterval；后续补window timeout平台时应把这三个实际hook入口一起核对。这是已知适配类残余，不要求改业务expected。现有直接读取diagnostic.value的断言必须保留新鲜JSON，不能为了懒加载改为空字符串。

S049 harness通过实际S048 mock表、harness-scope、registry及Vue/Pinia等载入；copy模块未被mock，chart manager注册、route/cache/query等是声明的平台端口。旧public getter仍用于hook、wrapper freshness guard以及测试；user.clear/cacheUtil仍在删缓存前invalidate。新轻量metadata只应由hook消费，不携带uid/token/time/proxySecret或tree/responseData引用。

receiver通知是全局轻量触发，不等于大payload版本；source深层与fields变更必须留真实响应性。资源sessionScope不能因属性面板卸载而停止；同理不得让hook缓存跨目标/身份长期保留。N01/N02同类扫描覆盖原r001/r002及controls，未发现当前原件已被本lane覆盖或当前loader吞未知import。

runner重算保持53/54/57和旧摘要。当前runSuite显式选择s050-v1，validateInventory历史默认仍s048-v1；新版本须显式进入默认运行与版本验证，不可只把文件塞进inventory。新entry沿实际entry_command/group/execution_limits schema追加，旧hash不更新以掩盖漂移。create-replay实际复制frontend src/tests/package/tsconfig，并逐项复制显式冻结Dashboard输入；新增S051冻结输入须另加组并做源/副本校验，不能靠原工作区隐式路径。其既有依赖版本、后端jar/classes不随源码包自带的前提应继续披露。本轮没有创建整包、调用后端或运行长733。

## 语义结构与原范围核查

原意authority是已启动的DE-QUALITY-001用户指令，历史“暂不启动”已由execution授权解释。Design/cases是实现输入，RED是见证，source-trace是来源索引，Progress是执行记忆；它们没有被提升为canonical产品规则、独立Validation或执行批准。metadata只承担轻量观察，不应演化成带授权/执行决策的God Object；目前没有新增半schema运行时DSL或全局Map框架，扩展方向保持局部hook职责即可。

“完整设计覆盖”应改读为12族已列，不能压缩成“12案通过/已支持”；“当前57”是当前版本入口清单，不是产品验收；“metadata/version/cache待实现”不能压成landed/ready；“S050最终完成”只解释前置释放，不传递为S051已完成。当前标题/状态总的无越权升级，但B01–B03使冻结不能关闭。

至少三种未来误用及防护：①删250ms时钟时顺带删缓存身份同步——保留独立sync轮询和C04；②按同op缓存响应——独立观测version和C05；③用完整JSON.stringify当cache key或每次小变化重串大响应——两层计数及B01；④直接共享公共getter内部对象来降成本——C07；⑤把预审通过当实际admission/独立验收——分离双verdict、准入和后续Validation。

字段预索引SD-S051-01：实际fields.filter遍历存在，但未有热点实测，维持候选/本轮不实施合理；不删除原评估义务，后续若有实际热点再冻结重复字段与拒绝顺序。原24项没有替换、延期、改名、换authority或缩分母，本lane没有批准新增Scope Delta。

## 最小安全阶梯与下一责任

当前最小动作是Design按B01–B03补丁澄清，不是启动生产修复。保持本轮身份与原失败，在新revision建立旧新映射，由第2轮集中Delta Review检查三项修复与受影响cases/source-trace；N01/N02可用确定性复验或短差异证明，不重开完整首轮。

作者修正通过并由root取得匹配admission后，Builder的最小可执行切片是：先在copy模块新增无payload轻量metadata/观测version及异常分支可见性，保持公开getter与业务字段；再接hook两层实例缓存/独立身份轮询/单deadline及editor toggle求值条件，形成真实hook+原模板C01闭环。随后补C02–C10、三处旧timer seam、C11定向业务回归和C12维护/重放。不能先删clone或把getter改引用来制造GREEN。

完整交付的可执行验证入口应为新 `node tests/quality/s051-diagnostic-cost/check.mjs`、旧受影响paste/guard/filter-copy-mvp入口、S049定向notification/wrapper轨迹、`node tests/quality/check-runner.mjs`、新版本runner选择与新entry非零控制；新增输入加入create-replay后，在全新候选树用相同argv执行新入口和缺依赖/恢复控制。具体落地argv与版本记录由Builder交接绑定，当前不假称未存在入口可执行。独立Validation负责same-identity C01 GREEN、冻结案例实际结果与完整候选/原意核对；root负责状态/收尾；S052/S053按原顺序承接工具/最终产品与整包责任。

修后准入预测：B01–B03若以具体轨迹/等价类/异常状态oracle闭合，且本次已核边界不漂移，预计不需重新设计或新增授权即可给出有界通过。**不以C02–C12未来维护代码或修复后GREEN作为当前Design通过的循环前置。** 当前不能声明S051完成，未实施、后续独立验收、浏览器/后端与原最终责任仍在；本lane交齐三件后停写，不替作者修复。
