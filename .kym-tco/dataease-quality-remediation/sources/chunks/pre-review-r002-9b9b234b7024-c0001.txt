# S048 实现前设计与语义独立审查 r002

审查者：独立 lane `/root/s048_pre_review`。受审快照：`SP007-S048-DESIGN-FINAL-r001`。本报告只裁决当前设计冻结边界与 Builder 入口，不是实现验收、Session 关闭、Goal 完成或准入凭据。

## 双裁决与当前下一步

| 裁决 | 结果 | 中文解释 |
|---|---|---|
| Design Freeze Validity | **PASS WITH FINDINGS** | 原意、状态轴、unknown 与证据上限保持；但兼容矩阵存在一项可定位的当前事实错误，需要新版本修订，不能将当前冻结包直接当最终实施合同。 |
| Implementation Entry Readiness | **FAIL** | 当前保存返回值 oracle 未区分两个公开入口；legacy 早返回条件下的 toolbar 终态通知也尚未给出可执行接线。不能让 Builder 自行改变兼容合同或边写边决定。 |
| Overall Verdict | **BLOCKED** | 只阻断用当前 r001 设计/cases 直接取得生产 Builder 准入。root 应继续既有授权内的 Designer 有界修订与对应复审，不是暂停完整 Goal，也不需要新增用户批准。 |

两个必须修订点为下文 P1-01、P1-02。原 24 项、11 QAC、S047→S053 顺序不变；S047 当前有界关闭 4/24，S048 六项未关闭。没有发现需要修改 API、后端、XPack、数据库或扩大真实权限范围的理由。

## 接收、时点与输入绑定

1. 已读根 AGENTS、项目 SGE kernel、semantic-review recipe、Frame-First/Protocol v2 与写前保全约束。已消费原 Goal/Stage Plan、当前 execution Goal/authority/completion-contract/context-r002、事实更正、原 lifecycle r004、当前设计/39 cases/trace、S047 result 及相关真实调用链。
2. 最初卡 `pre-review-card-r001.json` 在接收时 validate/render 通过，canonical SHA 为 `24246db7b9cf9686cf8b2e069d032f0fe1fdfcbc0c433522a9a2309b3e1e328c`。随后 Designer 在 source-trace-r001 追加五案 assert witness，产生 source drift；本 lane 没有将旧卡的时点通过冒充当前通过，也没有签发 r001 报告。
3. root 告知 r002 卡因 full_baseline 的 parent 字段被拒；本 lane 没有消费其失败卡启动写入。最终接收端对 `pre-review-card-r003.json` 再次 validate/render 通过，canonical SHA 为 `353e27d227917bdd4f57ac9203f1f087f023962e90b4ec8b8393d817bf5222fa`。它授权本报告与 `pre-review-output/`，保持设计和生产/测试字节只读。
4. 本报告绑定 design-r001 SHA `1fe96345278155fa09051b3e6aac9d015089d00922a26c946424649630da57ac`、cases-r001 SHA `8998900bee48c8519594909b87faeba4fc219556a9469ef51b242949a5356c21`、Designer 最终 trace SHA `6e5317c3d8edc211680da08e79ed4cb8ced4fca8e2a54153ad39309ede43d9e8`。最终 trace 55 个引用的实际 SHA 全部匹配；这是内容绑定检查，不是宣称 55 个文件都完成逐行审查。

绑定与重放记录在 `pre-review-output/input-binding-and-replay-preflight-r001.json`。未修改冻结设计、cases、trace、原 probe、原观察 JSON、src、tests、Dashboard 状态或 Git index。

## 必须修订的兼容问题

### P1-01：两个保存入口的返回值被错误合并

触发条件：Builder 按 design-r001 第66行及 `S048-SAVE-COMPATIBILITY` 的“managed await response”实施两个公开入口。

当前代码证据：`core/core-frontend/src/utils/canvasUtils.ts:840` 的 `canvasSave(callBack)` 仅执行 `await canvasSaveWithParams(null, callBack)`，**没有 return**；其 Promise 因此始终 resolve `undefined`。只有 `canvasSaveWithParams` 的 managed 成功分支在第929行 `return response`。legacy 分支在检查结束后挂起网络 `.then`，函数先 resolve `undefined`。当前调用方均以 callback 驱动后续动作，未观察到 await 返回值的现有使用；这仍不授权顺手改变公共返回契约。

可能后果：若统一成两入口 managed 均返回 response，破坏本 Goal 默认兼容边界；若保留生产旧行为而按冻结文字写 oracle，会逼迫 Builder 修改 case 求绿或重新解释冻结预期。该问题属于 S4 语义歧义 / L4 协作、L5 验证面，修复应落在新版本设计和案例，不能留给测试实现临时裁定。

精确最小修订：将兼容矩阵按入口×managed/legacy写明，保持同一 `S048-SAVE-COMPATIBILITY` identity，并给出子场景。

| 入口 | managed 成功时 | legacy 时 | callback |
|---|---|---|---|
| canvasSave | 等待 managed 保存分支结束；公开返回值 `undefined` | 等待原 precheck，然后早返回 `undefined` | 仅 clean 成功后收到原 response |
| canvasSaveWithParams | 等待 managed 保存；clean 成功返回原 response；unknown/阻断返回 `undefined` | 等待原 precheck，然后早返回 `undefined` | 仅 clean 成功后收到原 response |

还须明确 identity_only/none 等“没有成功 callback”的 managed 返回政策；当前设计只有其业务动作政策，不应由 Builder 从 `ok=true`自行推导 response/成功。可以保留现有公开返回行为，但必须与 success callback、已保存状态分开断言。不得因此把 identity_only 改成 clean。

### P1-02：legacy 早返回时，toolbar 需要独立于公开 Promise 的真实终态通知

触发条件：DbToolbar/DvToolbar 的 `withPublish` 先增加额外 loading 引用，随后调用保存；发生 legacy 网络失败、managed unknown/identity_only/none、precheck 拒绝或成功 callback 抛错。

当前证据：DbToolbar 第271–327行的同步 try/catch 未等待异步保存；DvToolbar 第193–236行在 nextTick 中调用保存。额外引用主要由成功 callback 内 publish.finally 释放。设计第69行已正确要求补 catch/finally，但若简单把公开调用改为 `await canvasSaveWithParams(...).finally(release)`，legacy 在网络未完成时即 resolve，会提前释放跨保存→发布应持有的引用；只在成功 callback 中释放又覆盖不了 callback 被抑制和网络 reject。

精确最小修订：在设计里明确一个局部、类型化、每请求恰好一次的 terminal/completion 通道；公开两入口原参数、返回时序与原 callback 语义保持。可使用供两个 toolbar 调用的局部协调函数，或等价的内部终态 hook；它应暴露真实远端/本地收尾完成的结果，而不是把 legacy 公开早返回 Promise 当终态。选择具体方案后列出最小新增/修改路径，避免引入通用框架或新公共组件事件。

loading 所有权须写清：clean+withPublish 将引用交给发布完成路径；其余终态在失败/无 callback 路径释放；callback、发布或本地应用抛错也释放；不能双重释放。对 legacy clean，必须在实际保存结束到发布开始之间保持引用，不得因公开 Promise 提前 resolve 短暂归零。对 async callback rejection，错误有明确可观察通道，且不反转已知远端 success，不二次 settle。设计第66行“网络错误传播”应明确 managed 拒绝公开 Promise、legacy 已早返回后的错误通过所选内部终态通道报告，不能承诺已 resolve 的 Promise 日后再 reject。

对应现有 `S048-TOOLBAR-CALLER-EFFECTS`、`S048-LOCAL-THROW`、`S048-SAVE-COMPATIBILITY` 三案增加明确子场景/时钟点即可，无须新增第40案：记录公开 Promise settle 时刻、HTTP settle、callback 开始/结束、发布开始/结束与 loading 引用计数，覆盖 managed/legacy×clean/no-callback/reject；定向负控使“legacy早finally释放”必失败。

## 已确认成立的设计边界

| 审查面 | 独立判断与实现约束 |
|---|---|
| truth carrier / authority | lifecycle 私有账本、Capsule/Manifest 是内存能力；Dashboard 是执行记录；普通 JSON、fixture、设计、RED 和 schema 均不产生来源认证、持久化成功或产品完成。当前设计保持该边界。 |
| CR01/02 同一 raw 根 | dvMain record/prepare 未统一 toRaw，以及 prepareHistory 对发布根和 capsule 根分别 clone，均有源码和独立重放支持。登记/查找 toRaw、prepared.value.componentData 与 capsule.designRoot 共根是最小修复；不能改成按 ID/JSON 相等放行。 |
| CR03 分流与 latch | 先判已知普通形态，再执行 managed 完整校验；日期/多选/多条件第一次确认走普通路径，未知字段/非法值/陈旧组件不得混入“不支持所以legacy”。失败 latch 私有并提供 ElMessage+i18n，重复确认不得静默绕过。重新打开配置只解除配置失败态，不得洗掉保存 unknown。 |
| document 与编辑代次 | 原 r004 已规定 precheck 期间同文档编辑仍发送捕获版本、create ACK 可只采纳 ID；当前 tokenGeneration 同时挡发送/settle 正是缺陷。document epoch/identity 与 editGeneration/intentDigest 分开是正确方向。普通 snapshotPublish/updateCurDvInfo 不能被当新文档激活。 |
| settlement 与应用 | token 必须先可定位退役/归档，再按当前 document/identity 判断 application；跨目标/组织/卸载只记旧资源事实。identity_only只写已核 scalar ID及必要create身份字段，不回写旧内容、contentId/status，不运行会导航/重载/发布的旧成功 callback。 |
| String ID | SDK DataVisualizationApi:63 和 server:288 明确 String 返回；前端真实 saveCanvas 包装经 request.post，updateDvInfoCall直接写 newId。非空 string 是有源 oracle，`{id}` 不应被无依据兼容。不能把 Number(ID) 引入链路。 |
| unknown / overlap | 原 r004 明确 unknown 保留完整捕获，后来成功、时间、普通JSON和同scope重入均不能清除；不能从 ACK 顺序推断服务端顺序。设计保守保留同URL未保存来源 unknown，另明确资源/type/identity不继承旧busy，并披露无跨进程恢复，未缩小原保护。 |
| CR14 共享边界 | 先修 CR04/06，再抽 app/name checks 与真实 API/远端分类的小共同流程；本地 Store/snapshot/callback 错误不能反向改成远端unknown。不得复制保存控制流到测试、替换真实API包装，或堆一个大控制器/半schema DSL。 |

## 39案与可信 RED 的实际证据

39 个 case ID 唯一，六个 CR 均有映射。各组在当前原意下可实现，但保存兼容组须按上述两个 P1 修订后才能冻结为生产实施 oracle。

| 分组 | 案数 | 目前证据 / 下一步 |
|---|---:|---|
| manifest、真实Pinia undo/redo、发布同根 | 3 | 两条关键偏差已独立重放；完整 redo/边界/伪造Manifest仍由正式harness断言。 |
| 普通确认、managed成功/拒绝 | 5 | 合法多选的原 confirmClick 偏差已重放；真实render确认按钮、日期/多条件、重复失败latch仍须正式观察。 |
| precheck编辑与create ACK应用 | 7 | precheck-confirm与scalar ACK偏差已重放；完整payload、next update、style/undo/redo及不触发callback须补。 |
| 未发、unknown、确知未写入、缺ID | 7 | 已有 owner 合同与源码支持；不得把一般HTTP拒绝标 definitely_not_written。create unknown 不能为了模拟“后来update”猜造ID；后续update不清unknown应在合法可识别资源轨迹中验证。 |
| target/optType/identity/unmount×precheck/inflight | 8 | 需从真实入口改变身份/文档，不只直接改helper字段。旧ACK归档与当前画布不变分开观察。 |
| overlap、迟到ACK、重放、scope | 4 | 保护性用例允许基线已绿；不得为取得“39 RED”故意破坏它们。 |
| 本地异常、兼容、toolbar、共享、quality纳入 | 5 | 两个 P1 涉及此组；保留原52入口/顺序及有版本扩展，不能重写旧fingerprint。 |

本 lane 将 probe 原字节另存，再仅修改副本的报告输出路径；diff 保存在 `pre-review-output/replay-output-path-only.diff`。执行 `node .../pre-review-output/replay-production-chain-probe-r001.mjs` 退出0，五条观察与冻结 baseline 深相等。随后独立 assert 退出1，精确出现5个业务断言失败，见 `pre-review-output/independent-five-case-assert-result-r001.json`。没有 loader/依赖/编译失败冒充 RED。

五条观察为：Pinia undo导致phase变unmanaged；历史发布的actual raw不被reader接纳；多选一次确认对话框仍开且未采用；precheck确认后requests=0而pending=[1]；scalar create之后dvInfo.id已有值而owner.targetId=null、unknown=[1]且callback=1。三个不同 raw/dirty/请求维度均有实际执行值，不依赖fixture.expected自断言。

证据上限：API函数、UI shell、样式与环境端口仍为显式seam；配置SFC调用原setupState.confirmClick而非完整render点击。该重放支持五条有界业务偏差，不证明全部39案、真实API headers、浏览器画面、后端持久化、保存重开或修复通过。正式测试必须把API seam下移到request，至少一条通过真实render确认button处理器，并在生产修改前取得所需同case RED。已经通过的保护项记录 GREEN preservation，不填假RED。

## 最小实施梯级、写域与后续地图

| 当前缺口 | 下一执行入口 | 最小闭环与验收 | 不得声明 |
|---|---|---|---|
| 兼容矩阵和终态通道未冻结 | S048 Designer 新版本；只修 P1-01/02及受影响trace/case字段 | 保持39 case identity，明确入口返回矩阵、terminal/loading所有权和具体文件；delta语义复审后新admission | 当前设计已可直接生产准入 |
| 正式真实链witness | S048 Builder获匹配准入后的第一步 | 新维护harness，执行production store/snapshot/SFC/canvasUtils/API，输出有效RED/保护性GREEN | 缺依赖失败是RED、五案等于39案 |
| CR01/02与CR03 | 同一S048 Builder | 同raw恢复→一次普通确认/managed拒绝反馈，保留原事件/快照语义 | 关整个lifecycle或删接线是修复 |
| CR04/06 | 同一S048 Builder | document/编辑分轴、请求退役、String ID、identity_only、unknown/overlap；同case GREEN | pending为空等于服务器成功、old ACK等于当前已保存 |
| CR14及调用方 | 同一S048 Builder | 行为先绿后小共享，terminal/loading和两入口兼容子矩阵、独立Validation | 私有helper通过等于生产共享已使用 |
| 完整Goal产品层 | 原S049→S050→S051→S052→S053 | 各自范围及S053真实浏览器保存离开重开/DEV49/最终diff独立review/Stop Gate | 本预审或S048局部链通过等于Goal完成 |

生产最小核心是现有 session.ts、dvMain.ts、snapshot.ts、QueryConditionConfiguration.vue、canvasUtils.ts；toolbar/mobile是已证实的调用方影响域；document激活如需触及dashboard/dataV/panel/preview，仅处理激活/失效边界。API/后端/SDK/XPack保持只读。设计第75行的“canvas初始化入口”和“受支持语言文件”是条件域，不是精确写路径；正式Builder卡/admission必须列实际选定路径并补写前字节，不能使用 `src/**`作为授权兜底。新增canvasSaveFlow等局部模块按实际方案选择，不要求为架构完整性新造文件。tests只落新维护入口及最小quality接线；原冻结历史/RED/报告不可覆盖。

本轮不需要为当前修复追加CAS、跨进程恢复、draft nonce产品UI或通用保存框架。这些是原设计公开保留的未来限制，不能用“还能更严格”无限阻断。当前阻断的解除条件仅为两个P1的有界设计/案例修订及相应复审，非全量审查重启。

## 压缩误读与后续Agent防误用

| 容易发生的单行误读 | 必须保留的表达 / 防护 |
|---|---|
| “S048 ready / design done”被当成实现完成 | 当前应写“S048设计预审发现2项保存兼容入口修订，尚未生产准入”；双裁决与受审版本并列。 |
| “5 RED”被当成39案已执行或修复验收 | 始终写“五案真实模块偏差；39案正式witness未齐；无浏览器/后端”。 |
| “成功结算/ACK”被当成已保存当前版本 | 先列remote outcome，再列application与dirty；identity_only/none不运行旧成功callback。 |
| “新epoch”被当成可以清unknown的新文档 | epoch防旧回包污染；unknown按可识别来源scope保留，不能借createInit洗账。 |
| “legacy”被当成managed失败可随时逃生 | 只对已知普通形态分流；受管失败保持latch/反馈，不能第二次确认自动绕过。 |

KB review：本报告是候选设计/执行审查事实，不产生稳定产品法则或canonical KB更新。Dashboard review：只交付本报告；root负责将两个P1、未准入状态和继续Designer的next写入执行面，原Goal分母、S053浏览器义务与原延期责任保留。当前没有Session registry工具，未声称通过程序化注册表校验。

本 lane 的任务到此为有界审查交接。root下一动作是有界修订并继续Loop；本报告不签发Stop Gate、不预判最终Goal回执，也不关闭任一S048发现。
