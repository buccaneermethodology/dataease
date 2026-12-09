# S051：诊断计算成本的独立设计 r003

本设计只处理 CR-15 / QAC-07。本r003保留前两轮双FAIL和全部旧证据；第2轮已核B01/B02/B03主路径及N01，当前仅修唯一B04，待第3/3轮集中Delta，总预算3轮不重置。原 24 项发现、11 项 QAC、7 个 Sessions 和进入本轮前的 19/24 保持。设计、最小 RED 和来源追踪供独立预审；生产修复、完整案例执行、独立 Validation 与 Session 收尾尚未进行。

## 事实结论与来源上限

验证人员复制“城市=北京”并粘贴后，即使把诊断详情收起，只要继续停留在编辑页，当前 hook 的 250ms 时钟仍会让 Vue 重新读取完整查询观测并生成诊断字符串。这个 DEV/validation 路径成立；没有证据证明生产卡顿，也不预设优化比例。

接收端固定卡 SHA `77964ecbbc7b3c5a3cb0966d3452cef6b6b1c1bbc06558698c389f2bc7b2786a` 的 validator 与 workflow check 均通过。authority 是用户已启动的 DE-QUALITY-001，而不是 root 的实现猜测。三件交付仅在本卡写域内，现有源码、测试和历史冻结输入没有修改。

| 事实 | 当前证据 | 结论及限制 |
| --- | --- | --- |
| 定时器承担两个职责 | useChartFilterCopyMvp.ts 162–174：clock 更新后 sync() | TTL 刷新和身份同步必须分开；不能直接删除 250ms 回调的全部职责 |
| 身份一致性包括缓存单侧变化 | hook 84–116 的 readIdentity；118–155 的 session observer | Store/route 变化由 watch 同步观察，wsCache 单侧变化靠轮询和 copy/paste/isCurrent 主动同步；缓存不是可假定响应式的 Store |
| 折叠没有阻断求值 | editor/index.vue 3502–3510：details 下 pre 无条件插值 | 原模板编译后的真实 Vue 路径会读取 diagnostic；不是只在测试中循环 getter |
| 诊断重型路径 | hook 311–338；copy 模块 204–211、410–423 | diagnostic 克隆 clipboard、克隆含 responseData 的 observation，再 JSON.stringify；pasteReason 也经 checkTarget 克隆 clipboard |
| 业务观测写入本就需要隔离 | copy 模块 168–191；views/index.vue 732–749 | response 发布的 clone 与诊断重复读取的 clone 分开计量；不能删写入拷贝换取计数降低 |
| TTL 是单调时钟截止 | copy 模块 TTL=1800000、copy(createdAt)、getter 在差值 >= TTL 时拒绝 | read/paste 不延长 createdAt；deadline 通知是让按钮及时重算，最终 guard 仍在动作处用当前时间 |
| 字段树确有重复遍历代码 | copy 模块 checkMvpFilterTree/checkMvpFilterTarget | 本探针没有该热点的测量证据；本轮不顺带预索引，不改变重复 ID/类型匹配及拒绝顺序 |

原发现中的“折叠仍可能计算”现在获得隔离 Vue 执行支持，具体只对本绑定源码和合成平台端口成立。首次探索 probe-r001 出现 compiler with-scope 警告；该结果保留，不作正式 RED。probe-r002 使用 prefixIdentifiers 编译同一原模板，消除该警告后，按已冻结 C01 复跑形成正式 RED。

## 原合同与对象连接

原义务来源：goal.md 的 QAC-07；completion-contract.json `/findings/14` 的 CR-15。四对象及多对多映射存于 cases-r003.json：每个 case 连接原义务、用户情境 SC-S051-Cxx、系统行为 BH-S051-Cxx 和任务 DE-EXEC-S051。CN-S051-Cxx 记录具体连接，不把任务交付升级为用户场景通过。Progress.md 仍是唯一执行进展源，本设计不另建状态台账。

| 连接 | 当前能力来源 | 拟改职责 | 验证边界 |
| --- | --- | --- | --- |
| cache / user / dv / route → syncMvpFilterSession | 复用真实 hook 和 Pinia；平台 cache / route seam | 保留资源会话隔离；将身份轮询与 TTL 通知解耦 | C04、C09；旧 token 不能继续采用 |
| clipboard / observation producer → metadata → hook | producer 已存在，轻量 metadata 拟新增 | 标量 revision/deadline/当前 target；不公开内部 payload 引用 | C03、C05、C07；目前新增连接未实施 |
| hook → editor details → diagnostic | 真实 hook 和原 details 模板已接入并重现成本 | toggle/open 状态决定重型生成；缓存只归本 hook 实例 | C01、C02、C06；custom renderer 不是浏览器 |
| hook paste → request → views wrapper → observation | S049 已有真实 wrapper 链路 | 默认不改分派/业务查询/发布/事件；新增 metadata 必须兼容该链 | C11；需要定向 S049 回归，不以本成本探针替代 |
| maintained entry → inventory/runner → replay | S047–S050 已有版本化维护入口 | 独立新增 s051 扩展，旧选择/证据保持 | C12；设计阶段未跑全部 733 |

## 最小实现方案

第一片：copy 模块提供内部前端轻量 metadata 读取方法，例如 `getMvpFilterDiagnosticMeta(now = performance.now())`，只返回标量/小对象：session identityEpoch/editSessionId/revision、clipboard 是否存在/是否有效/createdAt/expiresAt/clipRevision，以及 observationRevision/observationTargetId。字段含义以实现时明确定义的 TypeScript 类型为准；不含 uid/token/time/proxySecret 或 tree/responseData 等引用。模块读取 metadata 不 clone 大对象、不序列化、不通知、不延寿。

clipboard的现有revision仅成功copy增加，保持原语义；TTL/read/paste不改copy revision。observation的内部单调version采用r003明确策略：每次guard通过且update正常返回，作为一次成功接纳的观测修订恰+1，即使同primitive/null/undefined等公开值相同；不在成功路径引入Object.is/深等检测来决定通知。成功始终保持原一次快照通知。异常路径仅已发生可读字段内容/引用部分变化才+1并通知一次，无变化赋值前异常0/0；guard拒绝/settled拒绝/reusePending真复用0/0。query仍先写plan/count，投影后抛错不回滚，保留B03的+1版本/1通知刷新。begin新记录与实际invalidate继续各+1。

版本必须先于通知可见；hook订阅回调同步推进响应式失效ref，已展开computed在受控Vue drain后读新版本。普通标量version本身不是Vue响应性；成功同值通知也必须让hook收到，内部version已按本策略推进。订阅者/reporter异常沿已有逐项隔离，不改变业务或再次推进version。metadata仅观察索引，不新增过滤/授权策略；结构有效但session不可用或clip过期时，仍不得隐藏原public getter可见的当前target观测。正常无记录/目标失配与metadata读取异常/坏形状分别处理，完整政策见下表。

现有 `getMvpFilterClipboard` 和 `getMvpPasteObservation` 保持返回形状和防御副本。公共 getter 继续供业务 paste、wrapper 的 freshness guards 和既有测试使用。metadata 是新增内部前端 API，默认仅 hook 导入；本职责相关的现有外部生产调用方包括 hook、views/index.vue、user.ts 与 cacheUtil.ts（后两者主动 invalidation），详见 source-trace 的全导入/调用清单。清缓存路径会先 invalidate 再删除缓存，不能绕过。不要把 wrapper guard 改成未经独立验证的共享可变引用。

第二片：hook 持有一个 clipboard TTL timeout。成功复制/clipboard 通知或会话变化时读取轻量 metadata，撤销旧 timeout，再按 `expiresAt - performance.now()` 安排。回调重新读取当前 metadata，并确认安排时的 session/clipRevision/deadline 仍匹配；仅刷新轻量有效性 epoch，不反向修改 createdAt，也不把旧 copy 的到期作用到新 copy。精确到点是在事件循环允许执行的下一任务中通知；后台限流不能承诺墙钟绝对准时，动作 guard 始终实时拒绝过期、负差值和非法时间。

身份同步单独保留原 250ms 轮询，DEV visible 条件保持，回调只执行 sync，正常不改变任何诊断依赖。Store/资源/路由的同步 watch、copy/paste/isCurrent 的主动 sync 保留。理由是 cache 单侧凭据/代理变更没有现成响应式订阅；不能把 TTL timeout 误当身份 watcher。若后续改为事件订阅，应先证明缓存所有实际写入方覆盖，属于另一次显式设计修订。

第三片：editor 的 details 通过本地 toggle/open 状态接入 hook（名称可为 `diagnosticOpen` 和 `setDiagnosticOpen`）。模板只在 enabled 且 open 时读取重型 diagnostic，用 v-if/等价实际求值条件包住 pre。toggle 应读取 currentTarget.open；卸载不遗留回调。默认关闭，展开显示当前投影，关闭不继续生成重型内容。hook 的 diagnostic computed 保留显式读取时返回新鲜 JSON 的既有契约：paste/check.mjs 1058–1060、guard-witness/check.mjs 211 会直接读取它，不能把这些 expected 改成空串来配合优化；折叠零成本由模板的真实求值条件和 computed 的惰性保障。

缓存所有者是每个hook实例，不是全局跨target Map。计数上下文为`(hook实例, identityEpoch, editSessionId, targetId, cacheEpoch)`。mount、新target/session、metadata不可信后的重建各开新epoch。稳定上下文close→open不终止epoch；切target清hook cache，回A是新epoch，可首次重建同一模块A观测。只清hook cache，不清模块最近观测，仍严格沿getMvpPasteObservation(currentTargetId)匹配，不附加permission/sessionAvailable/outcome过滤。

两层缓存分别是大observation防御快照/JSON片段，和权限/source摘要/理由/busy等小投影。计数分observation_read_clone、diagnostic_serialize（任何实际遍历完整observation/responseData的JSON序列化）、light_projection_serialize及full_output_compose。若全对象JSON.stringify仍遍历大响应，它仍属重型serialize，不能改名规避。小投影不含大payload引用；组合缓存JSON片段不重新遍历大响应。JSON.parse最终结果须等于真实public getter投影按原JSON.stringify/parse的结果；空白排版可由实现选择。response capture和clipboard read clone保持原独立计数。

小状态key至少包括session identityEpoch/editSessionId、clipboard revision/validity、当前target id/tableId/type/render、source深层修订、fieldsReady/目录修订、三权限、busy、copyReason/pasteReason及observationVersion。保留真实深响应性，不能只用view引用/id或全局changed作重型key，也不能序列化整个响应求key。全局receiver通知只促轻量重读，实际key未变不重算。payload前后重读metadata/context确认无同步重入；失配丢候选，最多重采样一次，仍不稳定返回空串/cache空，不循环阻塞业务。

同epoch/v cache hit不读大getter或重新序列化响应。同A permission/fields/busy变动只刷新小投影和字符串组合。closed时修订只失效，不生成重型详情；重开当前epoch/v首次生成。卸载释放本hook cache、timeout、interval及订阅，资源级sessionScope独立保留：临时面板卸载不清有效clipboard，离开编辑会话仍按原合同失效。

第四片：落一个新的 component 维护入口 `tests/quality/s051-diagnostic-cost/check.mjs`（暂定路径，预审若变更要记录新版本）。维护测试真实编译本版本 details 模板或完整 SFC，执行实际 hook 与观测模块，计数 instrumentation 必须精确锚定、失败即 execution_failure。使用现有 Vue/Pinia/loader 与平台 seam，保留 unknown import fail-fast 和 finally 清理。若复用 S049 harness，新增诊断 metadata/API 和 hook 返回字段须在 loader 中从真实源码解析，不能用 mock 替代新增行为。

## r001到r002的集中修订

| 首轮发现 | 本轮具体修订 | 保留与后继 |
| --- | --- | --- |
| B01 计数域冲突 | 缓存上下文/epoch及大快照、重型序列化、小投影、组合分别定义；三轨迹闭合 | 原C02/C06输入及oracle另存original_case_fields_before_clarification，不留矛盾给Builder选择 |
| B02 缺失误当身份变化 | 原始proxy输入与Boolean/??null规范化正反控 | 不收紧readIdentity，旧等价见证保留 |
| B03 部分异常不刷新 | 精确version/通知/公开字段及Vue signal；metadata故障政策 | 保留query部分count/plan；后续Builder接通知，不冒称已实现 |
| N01 旧报告被覆盖风险 | 新目录no-clobber安全adapter，原脚本/报告不动 | 已实跑baseline-replay-002；001来源unknown只保全不用作本lane运行证据 |
| N02 计数控制缺口 | C10冻结每类正控、断接为执行失败和RED固定指纹强核 | 未来维护Builder落实；本轮没有声称完整GREEN或控制代码落地 |

C01到C12稳定身份、原AC与对象/连接归属不变。C01整个case对象逐值保持，包括4096×8/1000ms/计数分类/零目标oracle。C02/C04/C05/C06/C08/C10原文保存在r002机器输入的original_case_fields_before_clarification；按root接受的澄清给出当前oracle。新增14身份子例和14状态行不是新义务分母或通过数。

### B01：三个具体缓存轨迹

H-read表示匹配target的公开getter大快照，H-ser表示遍历完整observation/responseData的序列化；不是全进程同payload至多一次。

| 轨迹 | 输入/操作及可见结果 | H-read/H-ser增量 |
| --- | --- | --- |
| C02-T01稳定A | 同hook/session/target=A，A/v首次open；1000ms无修订；close→open还是A/v | 首次1/1；时间/重复无关通知/重开0/0；继续显示A/v |
| C02-T02 A→B→A | A/v已缓存→B：清hook缓存但模块仍A/v，B getter失配为null；回A开启新epoch，getter仍匹配原A/v | 切B无匹配payload0/0；回A首次1/1。不能删模块A或要求全局至多一次 |
| C06-T01同A轻量变动 | 同A/v分别改allow/deny/unknown/allow、fieldsReady/目录、busy并逐步drain | 每步H-read/H-ser均0/0；小投影/组合可增加，当前权限/理由等必须新鲜；实际小key未变则全部命中 |

若B的新观测已经取代A，则回A依原getter得到null，不私存历史A。session真实切换时producer按原合同invalidate；之后身份拒绝产生的新failure观测仍按getter显示。本规则只约束hook缓存，不引入模块观测保留或过滤政策。

### B02：身份原输入和规范化等价

uid/oid/token/time继续truthy必需且cache/Store严格一致；双方time=0仍无效，字符串'1'与数字1仍无效。代理三项分别`Boolean(proxyInfo?.proxy)`、`proxyOid ?? null`、`proxySecret ?? null`。proxy=false时非空Oid/Secret仍参与原比较。

| cache原始proxyInfo | Store原始proxyInfo | 规范化/expected |
| --- | --- | --- |
| `{proxy:false,proxyOid:null,proxySecret:null}` | 整个值missing | 双方`[false,null,null]`；clip/observation/token保留 |
| `{}` | `{proxy:false,proxyOid:undefined,proxySecret:undefined}` | 双方同上；允许且不重建session |
| 整个值missing | `{}` | 双方同上；允许 |
| 双方`{proxy:false,proxyOid:'proxy-org-a',proxySecret:'synthetic-proxy-a'}`，同tuple已建立 | 相同 | 双方`[false,'proxy-org-a','synthetic-proxy-a']`；允许，不忽略inactive字段 |
| cache同上一行 | Store false/null/null | 不等，readIdentity=null，旧clip/observation失效、token变 |
| 双方proxy=true但Oid或Secret有不同有效值 | 不同 | 不等、拒绝旧会话 |
| 双方从旧false/null/null同步换成相同有效新三元组 | 相同新值 | readIdentity有效但sync发现旧tuple改变；先清旧clip/observation/改token，再建立新session |

cases.identity_contract明确14子输入，包括四个必需值逐项缺失和time零/类型不等；missing/own-undefined/null编码明确。cache单侧变化<=250ms轮询；Store/route/resource/editMode同步watch与copy/paste/isCurrent主动sync不删。规范化相等即使触发Store watch也不得仅因原始对象形状变化重建session。

### B03：最小转移、通知和可见结果

version是内部诊断修订，不改operationId、query计数、clip revision、createdAt。下表每行隔离执行；同步重入时listener可见该版本或更新版本，cache再采样避免旧候选覆盖最新状态。

| 子案 | 公开字段 | version增量/通知轮次 | 展开与关闭oracle |
| --- | --- | --- | --- |
| begin(A,1)新记录 | count0/plan not-dispatched/request=response=null/outcome pending/reason null | +1/1，新token | drain后当前pending |
| reusePending同target/op且pending | 全字段/token不变 | 0/0 | 同cache命中 |
| 同ID非reuse或已settled后begin | 重置新pending及新token | +1/1 | 显示新实例，不按operationId命中旧值 |
| 有效query queried成功 | count+1/plan queried/request为选定字段clone | +1/1 | open drain后当前字段；closed只失效 |
| request.id getter在plan/count已写后抛错 | 保留count=1/plan queried/request原null/response null/outcome pending/reason null | **+1/1，先版本后通知**；当前源码见证原是0通知 | open同次Vue drain后看到部分计数；closed只失效、重开显示部分状态；不回滚，不改变业务结果 |
| response clone在赋值前抛错，原response=A | response仍A，其余全不变 | **0/0** | 合法A/v cache可复用；不制造失败响应或业务失败 |
| 同op的response B赋值成功 | 保持原clone赋值语义，其余不变 | +1/1，包括成功同值 | B可见；closed失效，重开一次生成 |
| 有效写入时首listener或reporter抛错 | 该mutation已写字段保留 | +1/1；健康hook仍收到通知并可见新版本 | drain后新鲜；不能等下一个250ms |
| 旧/null token更新；或settled后迟到更新 | 全不变 | 0/0 | 原cache可复用 |
| settle success/failure/cancelled | success/null、failure/原reason或cancelled/paste_cancelled；其余字段保留 | +1/1 | 当前outcome/reason可见 |
| 实际invalidate | observation/clip/token/identity/resource清空；epoch/session按原各+1 | +1/1，原clipboard通道 | 当前getter为null、cache清空 |
| 已全失效的sync再次无效且没调用invalidate | 全不变 | 0/0 | 无额外重建 |

r003把成功接纳、字段变化、内部version、通知四者分开：update正常返回一律+1版本/原通知1，即使公开值相同；不deepEqual大response。只有异常分支才按是否已发生实际部分变化判定+1/1或0/0。queried计数先增所以投影失败仍+1/1；static-picture投影失败仅plan实际变更才+1/1，原plan相同且无其它变化则0/0。通知轮次不直接作为cache key，成功同值新version与无关通知的计数区别见B04表。

必须闭合`写字段→提交version→一次subscriber快照通知→hook同步ref失效→Vue drain后读取`。callback抛错不能跳过其它listener；有重入时缓存key比较当前最新版本。query部分异常从原0通知到新1诊断失效通知只为原新鲜性；不改变query逻辑次数、发布/拒绝业务，也不回滚部分计数。原14行及新增U15-U17的精确输入/字段/version/通知在cases内，不以笼统基线一致替代。

### metadata空、业务不可用和读取异常

| 情况 | 缓存、可见结果与恢复政策 |
| --- | --- |
| 结构有效且确知无记录或target失配 | 当前投影null，可缓存；不删模块记录 |
| 结构有效但clip过期或sessionAvailable=false | 只影响原clipboard/理由；getter匹配当前target的记录仍显示，可包括身份拒绝failure |
| null/undefined、坏形状、非法version或抛错 | 丢旧heavy/light cache；本次不可缓存。open或显式诊断计算用现有安全public getters无缓存重建；getter返回null如实null；再次构建/序列化失败返回空串，不能复用旧JSON，不冒泡改变业务 |
| payload前后meta/context不等 | 丢旧候选，最多重采样一次；仍不稳空串/cache空，不循环 |
| 下一真实notify/view/fields/permission/toggle或显式retry动作后恢复 | retry必须推进响应式signal，重复读已缓存computed不算retry；新epoch首次重建后再正常复用 |

closed时故障只清cache/记失效，不做重型读取/序列化。不要在computed内部自增signal无限重试，不新增后端/持久化/公共事件。形状和API命名可由Builder选择，本表行为oracle不可留给Builder再定。

## r003唯一Delta：B04成功同值的通知兼容

第2轮独立真实模块见证确认：guard通过、update正常返回后始终通知一次，即使responseData公开值前后相同。r002以“是否有字段变化”同时控制版本和通知，错误合并了成功同值、拒绝和赋值前异常。r003仅纠正这一点；B01/B02/B03主路径、metadata六类政策、身份轮询、安全adapter及N02维护义务不改。

最终版本选择只有一种：**成功正常返回统一version+1、notify1**；失败/拒绝沿下面的独立规则。这个version是新诊断缓存内部细节，不改变已有operationId、clip revision/createdAt或业务字段。不要求Builder在0或+1两种策略之间再裁定，也不凭值比较吞掉成功通知。

| 类别 | 公开状态 | version / 通知 | cache和可见结果 |
| --- | --- | --- | --- |
| pending的null→null，成功update正常返回 | 逐值不变 | +1 / 1 | 稳定上下文已缓存旧version；open为新version首次read/serialize各1，closed仅失效 |
| 12类成功同值family | 沿原clone/public getter的前后深值一致；不据深等推断内部引用相同 | 每次+1 / 1 | 正常JSON域按新version一次生成；未知/不可序列化输入不扩大产品展示支持 |
| 旧/null/settled token拒绝 | 全不变、未执行update | 0 / 0 | 同key复用 |
| response clone在赋值前抛错且无变化 | 全不变 | 0 / 0 | 原合法cache可复用 |
| query已写count/plan后投影异常 | 原部分count/plan保留 | +1 / 1 | B03刷新闭环保持，不能回滚或等无关通知 |
| 成功同值时首listener/reporter抛错 | 原成功状态保留 | +1 / 1 | 健康hook/listener仍收到通知和新version，不改变业务结果 |

具体family全部保留独立见证的输入：null、undefined、false、true、0、-0、NaN、空字符串、相同字符串、BigInt、symbol、function。cases的U15逐类给原始JS输入、重复调用设置、公开状态、capture计数和通知oracle。它们验证现有unknown参数API的兼容行为，不承诺均可作为产品诊断JSON显示。可序列化值保持原JSON语义（例如undefined键省略、NaN为null、-0为0）；BigInt等若实际序列化失败，沿r002既有空串/无缓存政策，不新增转换或支持域。

U17冻结计数窗口：同JSON值成功接纳的producer capture clone=1；open时新version的诊断getter clone/重型serialize各1；closed时二者0，重开新version首次各1。计数窗口不包含fixture和断言getter读取。随后无关receiver通知不改observationVersion，若实际小key也未变则重型和小投影均0。每epoch/version至多一次的B01规则不变；成功接纳推进version是显式修订策略，通知总计数仍不是重型key。C01整对象及其4096×8/1000ms/零oracle原封保持。

本轮只读复核真实update→notify源码和独立compatibility完整family，不重跑无差异RED、安全adapter或733/290/57。前两轮独立失败及本次作者修订与后继第3轮裁决分别保存；本段不是实现或预审通过声明。

## 验收、反例及可信 RED

cases-r003.json 冻结 12 个 case 族。C01/02 成本和展开生命周期，C03 TTL，C04 身份，C05 观测修订，C06 上下文，C07 隔离，C08 DEV/故障，C09 卸载，C10 测试控制，C11 业务兼容，C12 入口/重放。它们是完整设计覆盖，不是 12 个已执行用例。每案保留原 AC、具体输入、oracle、关键反例、观察层和非承诺。

冻结合成大响应为 4096 行 × 8 列，值为 `s051-${row}-${column}`，另有 `[0,null,false]`。其 SHA、模板片段 SHA、Node 版本和所有实际 source refs 在 probe-result-r002-red.json。窗口仅 fake monotonic timer，使用真实 Vue computed/watch、真实生产 hook/copy 模块、S049 的真实 Pinia Store；DOM 使用 custom renderer，cache/route/query 仍是已声明平台端口。没有启动服务、浏览器或数据库。

原首次命令仅为历史记录，禁止原地复跑固定输出脚本。r002阶段已核安全复跑方式（本r003仅复用已核证据，不执行或写旧output目录）：`python3 Dashboard/Artifacts/Stage-Plan-SP-007/execution/s051/design-output-r002/safe-replay-r002.py --output <新的子目录名>`。adapter只在design-output-r002创建尚不存在目录，旧目录fail closed；读取固定SHA原脚本，副本仅替换root定位一行适配深度，报告全写新目录。r002阶段已实跑baseline-replay-002，adapter exit=0，其probe子进程exit=1 是目标合同反例，不是执行失败：execution_ok=true，固定指纹 `FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION`。在折叠且无修订的 1000ms，observation_read_clone=4，diagnostic_serialize=4，clipboard_read_clone=8，response_capture_clone=0。目标 C01 oracle 是前两项均为 0；clipboard 的 8 次另揭示 pasteReason/checkTarget 与 diagnostic 两路读取，不把它算成 response 写入成本。

正控：接纳一次 response 的必要 capture clone=1；两次公开 observation getter 对应两次计数，且输入/输出嵌套修改不污染内部状态。边界子情境：getter TTL deadline−1 有效、deadline 拒绝；cache token 单侧漂移后下一 250ms 任务清空 clipboard；hook 卸载后 timer Map 为空。C03 这里只直接跳 monotonic now 验 getter，**没有**证明 deadline 通知或按钮刷新。

新安全副本`controls-r001.mjs` exit=0：未知 import 被 `UNKNOWN_IMPORT:test:s051_unknown` 拒绝，受控载入失败为 `CONTROLLED_LOAD_FAILURE`；二者均归 execution_failure_not_business_red，受控全局 descriptor 恢复，随后正常 load/cleanup 恢复通过。完整清理证据在对应报告；不拿 loader 故障冒充 CR-15 RED。

后续 same-identity GREEN 必须继续沿 C01 的真实模板/hook观察，保持相同 fixture、时间窗口与计数分类；实现改变计数注入位置时可新增 instrumentation adapter，但必须证明仅观测且重新绑定 actual source，不能改 C01 预期、减小 fixture 或绕过模板。原 probe-r002 是基线最小反例，不声称已具备所有 C02–C12 自动化，也不能在新源码锚点消失时假装 GREEN。

## 维护回归与依赖保全

当前 `s050-v1` 选择 57 个入口。source-trace 的 runner_baseline 冻结其路径、argv、顺序、limits 和摘要；原 733/290、S048 的 39/184/九拒绝、S049 的 23 源绑定/10 重放控制分别保持。不存在“12个设计case代替原57/733”的分母替换。

新维护入口设计为追加 `extensions_r004`，新增 runner version `s051-v1`，在旧 57 后追加一个 component 入口，当前新版本共 58。`s048-v1/s049-v1/s050-v1` 的选择及已有 fingerprint 保持；不重写旧数、旧expected或旧报告。新增 fingerprint 只能绑定新扩展，禁止更新旧 fingerprint 掩盖漂移。每个子入口非零继续向上传播，未知版本拒绝。

实际影响链必须定向复验：现有 paste/check.mjs 的 getter 隔离、observation token/reuse/disabled/throwing subscriber；guard-witness 的 clipboard 防御/无关字段；S049 notification-traces 的重入和 listener 错误；wrapper-traces 的 receiveFilterPasteAttempt/query/settle。S049 harness 自身实际导入 S048 harness 的 mock 表、harness-scope、registry，不能只复制 s049/harness.mjs。真实回归与 replay 继续区分原历史包。

新增 timeout 的测试平台兼容：当前 paste/check.mjs、filter-copy-mvp/check.mjs 的 window 只提供 setInterval/clearInterval，guard-witness 的 fake timer 也只实现 interval；若 hook 使用 window.setTimeout/clearTimeout，需要在这三处当前维护测试的隔离平台中补齐 timeout 调度和 finally 清理，而非修改业务 expected。旧冻结版本保持原字节，当前测试的演进差异、实际源绑定及 replay 依赖单独记录。S049 harness 当前 window 已有四项 timer API，可复用；不声称所有旧测试无需适配即可直接通过。

复制/重放须追加新案例、设计、source-trace、维护 fixture/registry、模板源、hook和copy模块，及其真实静态依赖闭包；若复用 S049，连同 S048 表、options、utils、Pinia/store/snapshot、wrapper/children 编译边界、harness-scope等实际 loader inputs 全部绑定。create-replay.py 现已复制 frontend src/tests，仍须检查 Dashboard-bound输入的新条目与摘要，运行干净副本缺依赖/故障控制，不能把本地可见当成已交付。

设计阶段不运行无差异长 733。实现后先定向 C01–C12 和受影响 S049 行为，通过后按独立预审确定必要 runner/干净重放覆盖；S053 的完整包、DEV49、保存重开、具体数据库/Provider/真实权限责任不在本设计中提前完成或删除。

## 风险、Scope Delta 与交接

主要回归风险是：删掉身份同步；用 operationId 缓存造成响应/结算过时；全局缓存泄露旧目标；缓存只看浅引用漏 source 深变；到期旧回调误伤新复制；折叠只是视觉隐藏；元数据返回内部响应可变引用；loader mock 新能力使测试自证。对应反例均已进入案例。

字段预索引是 SD-S051-01 候选：代码有遍历，但当前无热点实测，推荐先不实施；若后续确有热点，root 与独立预审明确冻结重复字段/顺序/目录变化语义后再准入，不从原 CR-15 删除该评估义务。没有新增生产性能指标、浏览器兼容承诺或真实权限范围。

能力来源与连接分别报告：现有 hook/模块/Vue/Pinia 是复用，metadata/version/cache/deadline/toggle 是待实现，最小 RED 是已观测连接证据；它们不代表修复已落地。下一步由独立预审核对本三件、RED 指纹和原意，再形成匹配 Builder admission；Builder 不得改这组冻结设计/cases/source-trace。设计预审总预算最多 3 轮，保留原失败，不换名重置。三件交齐后 Design 停写，等待 root 派发。


## C10维护控制落实与本轮声明

后续正式维护入口分别对observation_read_clone、response_capture_clone、diagnostic_serialize设独立已知调用正控，再逐类仅断开一项注入，要求对应正控失败并归execution_ok=false/execution_failure，禁止算business RED。目标RED须execution_ok=true、C01输入未变且固定指纹逐字匹配；exit1或expected_red_count=1不能替代。same-identity GREEN正常执行且零oracle成立时，不要求RED指纹出现。

本轮safe adapter只核固定原源码基线4/4/8/0 sanity和完整指纹，不是未来GREEN runner，也不声称各类独立正控/断接控制已实现。首轮counter-disconnect空指纹的失败保留；N02作为C10维护交付由Builder/Validation落实，不是当前Design预审循环前置。adapter实际SHA、单行root差异、argv/分类、真实源refs和清理绑定到新source-trace。001 as-found清单与实际可见命令输出另存，来源unknown，不据mtime推断、不用既有pass冒充本lane执行。
