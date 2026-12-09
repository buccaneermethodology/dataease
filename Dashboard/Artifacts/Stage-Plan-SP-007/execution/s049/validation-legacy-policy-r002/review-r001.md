# S049 八条 legacy-policy oracle 第 2 轮短 Delta

Design Freeze Validity 为 `PASS_WITH_MINOR_FIX`，即八条 oracle 的首轮集中问题已解决，component18 计数元数据需做确定性事实更正。Implementation Entry Readiness 为 `READY_AFTER_METADATA_CORRECTION`，即 root 保全原件、补齐该更正与摘要读回后，可以进入原两个 runner 的有界适配。

本轮仍是同一八条候选的第 2／3 轮。原架构／预审预算保持，当前不签正式测试已实施、全部回归通过或 S049 验收。23 helper、10 reentrant 与全部原具名 component／supplement／子情境义务保持，component18 的无依据计数在本轮明确纠正。

## 身份与检查范围

Lane Card 为 `SP007-S049-LEGACY-POLICY-PRE-REVIEW-r002`，canonical SHA-256 为 `28ed9ac1ad91f5370e1147b82217a9e04f2f73d441a48086cd7235c56acdd232`，复验通过。

本轮固定候选 r002，SHA-256 为 `5efbc6c32fb9c0d668e330307fe3e9b9045eafa762c96ac2d1200302310a1fdb`。比较基线为首轮事先冻结的 fixture／F03 独立推导 `09a70ab2c9debe8aeeb505d47e252cf139a73321784b9f00f74bb714d7d94cbc`。

本轮执行 315 项确定性数据比较，覆盖全部八条的 outcome、返回通道、raw batches、registration 集合、父 attempt、逐 attempt sentinel、次数、正常资源、SDK、终态、首轮 lineage 投影及固定 callback 串。全部匹配。另按原同步步骤独立核对 HV003 的 16 项 phase ledger 与通知 phase。

复用首轮 8 个实际控制和 63 个 transcript 变异，其摘要均与首轮 read-manifest 绑定一致。原 fixture、F03 与目标 helper 政策没有变化，r002 修改的是预期的精确表达与 observer 接线规则。本轮没有新增 runtime 运行，也未重跑长 733。

## 首轮发现的集中处置

| 首轮项 | r002 核查结果 |
| --- | --- |
| S049-LP-F01，HV003 closed／late 未明确 | 已变为 7 项 nested 返回、5 批 raw 通知、8 registration 与逐 attempt 数据，全部匹配独立推导 |
| S049-LP-F02，身份／phase／终态边界未封闭 | 实际 scope/item/callback 引用、outer closed 与内部 scope closed 分列，原同步 dispose 边界及 drain／terminal 条件明确 |
| S049-LP-F03，其余分支与原通道 | 无 closed／late 分支明确为空，HV010 setup 返回、022 new 一次和 reporter 附加返回全部保持 |
| S049-LP-N01，Scope Delta 文字边界 | scope_delta=null，policy_evolution_source 绑定已批准 F03，未新增审批前置或删减原 case |

## 八条结论

| 原 case | oracle 语义判断 | 关键保持项 |
| --- | --- | --- |
| G2OWN-020 | pass | stale、setup 两次 exhausted、结果 [Esetup]、raw 一批 [Esetup] |
| G2OWN-021 | pass | failure code、原 primary／cause、结果 [Esetup]、SDK 一次 |
| G2OWN-022 | pass | ready 结果 []、replace [Ebad]、bad 两次、new 一次 released |
| G2OWN-023 | pass | 结果 [Esetup, Enotify]，raw 仅 [Esetup] |
| HV001-002 | pass | old1／inner2／outer1／destroy1，closed 新增与 late 通知均空 |
| HV001-003 | pass | old2／inner4／deep8／outer1／destroy1，closed 返回与 5 batches 精确 |
| HV001-008 | pass | replace [Einner, Enotify]、ready 结果 []、raw 一批 [Einner] |
| HV001-010 | pass | setup 中 replace [Einner]、ready 结果 [Einner]、重试发生于原 await 阶段 |

各条均保留原实例 identity、同 scope 跨阶段、closed／isCurrent、Error[] 引用与顺序、failure code、主 Error／cause、reporter Error 与 SDK 进入一次的断言。每次 callback 实际抛错都须等于原 fixture sentinel，不能只凭 firstError 通过。

## HV003 与首轮投影

r002 的 nested 完成顺序为 `[]、[]、[]、[Edeep]、[Einner]、[Edeep]、[Edeep]`。对应 old-1、inner-1、deep-1 的 open 登记，以及 deep-2、inner-2、deep-3、deep-4 的 closed 登记。父 registration／父 attempt 与首轮推导完全一致。

五批 raw 通知为 `[Eold,Einner,Edeep]`、`[Edeep]`、`[Einner]`、`[Edeep]`、`[Edeep]`。B0 在 initial_open，B1–B3 在 final_dispose_closed，B4 在 repeat_dispose_closed。原 final／repeat／post-terminal dispose 返回均为 []。

旧首轮投影只选 old-1、inner-1、deep-1、outer-1 的 attempt1 和 SDK，不把 closed 后新增 registration 的 attempt1 混入原历史首轮。新增 inner-2、deep-2／3／4 继续在精确 graph、完整 callback 串、逐 attempt、返回与通知 ledger 中全量比较，没有从总义务中消失。

当前固定同步步骤及 FIFO microtask 下，完整 callback 串和 phase ledger 一致，没有需要额外接纳的等价交错。r002 将 equivalent_interleavings 明确为空，可以按该既定 fixture 边界执行。

## 16-turn drain 的适用性与观察接线

原 initial 返回／通知断言之后，final dispose 和 repeat dispose 连续同步执行，中间没有新增 await。HV010 保留 setup 内原 await 边界，inner attempt2 可以在 ready 返回前执行。

该固定图最多 8 个 first-party registration，其中 7 个持续失败项各有唯一 queued final job。callback 均为原同步有限动作，16 个 microtask turns 是该图的保守上界。它不是任意重入图或异步 SDK 的普遍预算。

drain 后仍须实际检测所有已登记 item terminal、queued release=0、retained callback=0。仅执行 16 次 await 或从 expected 填零不能构成终态证据。SDK 正常只记 api_returned，原 SDK unknown 政策继续保持。

r002 明确禁止给同函数每代替换 wrapper，要求保留实际 callback 引用、this、参数与返回／异常。首轮参考控制曾用观察包装追踪 callback，其图／通道／时序结果在本轮复用，不能充当未来 adapter 的原 callback 引用保真运行证明。正式适配必须按当前 observer_contract 实际核该条件，并保持原同函数新登记回归。

原 63 个受控变异覆盖的语义值未变，复用其拒绝结果有依据。r002 还明确要求错误父 attempt、漏 deep、终态仍 queued／retained 等反例。后续 adapter 的这些接线与反例执行仍需要实际交付。

## component18 元数据事实更正

按 root 在本轮追加的计数来源疑点，独立核到以下事实。

| 来源 | 具名结构 |
| --- | --- |
| 旧 G2StageLifecycleOwnershipCases-r002.json | C01–C04，4 个 component 主 case |
| 当前 component-check.mjs 实际读取的 r003 contract | C01–C06，6 个 component 主 case |
| 当前 supplementalR013 | 8 个具名 supplement，单独统计与判定 |
| 嵌套 subcases | r003 的 C03 有 2、C04 有 2、C06 有 5，保留各自情境，不能机械加为主 case 数 |

当前 component runner SHA-256 为 `02192b7de40ce073e71a09a8038afeedb5ab937bdf67668c7fe1654c06ae5f39`，明确强校验六个主 ID，green rule 另要求八个 R013 supplement 通过。r003 contract SHA-256 为 `b8844f51bed1f0574215210003ad1d59831c75635f9b0b6ed091baf3b78bbfe7`。

`legacy-regression-output-r001/build-policy-proposal-r001.py` 第 20 行直接硬编码 component=18，没有从 runner 或 contract 计算。r001／r002 候选沿用该值。首轮本独立 lane 也沿用 18 而未核来源，属于首轮遗漏，本轮明确纠正，不以该计数证明验证过 18 个 component。

这是一项事实元数据更正，不改变八条 oracle，也不删除任何 component case、supplement 或子情境。旧原件保持，新候选或独立更正 receipt 应记录“18 无依据并撤回该计数主张”，再建立版本化 component inventory。六主、八 supplement、嵌套情境分别报告，全部原 ID 和义务保留。

本轮没有重跑 component 入口，只核了计数来源。不能把结构读取写成 6／8 实际运行通过。

## 准入与交接

root 完成上述确定性元数据更正并读回摘要后，可给原 check.mjs 与 reentrant-replace-check.mjs 的有界 oracle 适配写域。该更正不改变 oracle／状态码／拒绝优先级，完成定向数据检查即可，无需以此重启全量预审或原架构审查。

正式 adapter 的原 callback 引用保真、实际 scope／item／phase 联结、终态字段与反例运行继续由实施和独立验证承担。当前仍未修改原两个 runner、生产、候选或状态，完整 S049 验收保持后续。

全部输入摘要、315 项比较、首轮证据复用和新增 component 来源核查见本目录 JSON。原 24CR、11QAC、七 Session、10/24 和 QAC-02 关闭集合保持。
