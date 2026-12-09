# S049 八条 legacy-policy oracle 候选独立预审 r001

Design Freeze Validity 为 `NEEDS_REVISION`，即原目标与 F03 边界有效，当前候选尚有未封闭的返回／通知通道和 phase 映射。Implementation Entry Readiness 为 `NOT_READY_FOR_FORMAL_ORACLE_ADAPTER`，即当前适合一轮集中修订候选，精确 oracle 固定后再授权正式测试适配。

本轮完整核查 G2OWN-020–023 与 HV001-002／003／008／010 八条。HV003 的 old2／inner4／deep8 推导成立，closed nested Error[] 与 late 通知的描述性字符串仍不足以成为无歧义正式 oracle。其余条目的支持条件与需修订处见下表及 case-decisions。

原 23 helper、10 reentrant、18 component、24CR、11QAC、七 Session、10/24 与 QAC-02 关闭集合保持。当前是该八条新 oracle 候选的首轮独立语义核查，原架构／预审历史预算继续。

## 身份与推导来源

Lane Card 为 `SP007-S049-LEGACY-POLICY-PRE-REVIEW-r001`，canonical SHA-256 为 `6b27d8b341f11b6ee4843c10ea908d2675b885b67f6bc232d8d64f3dd2362f6c`，接收端复验通过。

候选为 `legacy-policy-candidate-r001.json`，SHA-256 为 `31b7d8eed3a3e58f30d3296ab36546643f0f0f8d6d59de8e67fb4b608cc0dc12`。原 case JSON 和两个 runner 按卡片摘要核对，只读保持。

独立推导先取原 arrange、原 callback 语法图、原 Error 对象通道与已批准 F03。每个真实 registration 最多两轮，成功资源一次，重入生成的新 registration 单独持有预算，SDK 已进入后的未知结果保留。原 Error[] 调用方兼容及 closed 新登记的立即退役分支继续有效。

本轮在执行参考控制之前，将独立预期冻结为 `independent-derivation-r001.json`，SHA-256 为 `09a70ab2c9debe8aeeb505d47e252cf139a73321784b9f00f74bb714d7d94cbc`。当前 actual 只用于比较和反证，未作为 expected 的生成来源。

随后使用完整固定生产 r006，归档 SHA-256 为 `c72edd3fbb614fe6c823ac86731b6a07013f74ce3504b4e535d2124ea9e5d566`，2334 个源码逐一匹配 manifest。四个 helper 与四个 HV 最小实际控制全部匹配该事先冻结的推导。

## 八条集中结论

| 原 case | 独立当前预期 | 预审判断 |
| --- | --- | --- |
| G2OWN-020 | stale，setup-1 两次失败后 exhausted，destroy 一次，结果 cleanupErrors=[Esetup]，raw notify 一批 [Esetup] | 支持，正式适配前补共享 identity／phase／终态判据 |
| G2OWN-021 | failure，setup-1 两次失败后 exhausted，原 primary／cause 保持，failure.cleanupErrors=[Esetup]，raw notify 一批 [Esetup] | 支持，原 failure code 与 Error 身份断言全部保留 |
| G2OWN-022 | ready 结果 cleanupErrors=[]，add 返回 []，replace 返回 [Ebad]，dispose 返回 []，bad-1 两次失败，new-1 成功一次，raw notify 一批 [Ebad] | 支持，明确 result 与 operation 返回通道，不能把 bad 并入 earlier ready 结果 |
| G2OWN-023 | stale，setup-1 两次失败，结果 cleanupErrors=[Esetup, Enotify]，raw notify 仅一批 [Esetup] | 支持，reporter Error 仅作为返回附加项，不能混入原 raw batch |
| HV001-002 | old1／inner2／outer1／destroy1，初始 replace 返回 [Einner]，ready 结果 []，raw notify 一批 [Einner] | 需明确 closed 新增分支为空，late notify=[] |
| HV001-003 | old2／inner4／deep8／outer1／destroy1，8 个实际 registration，精确 closed 返回和 5 批通知见下文 | 需要修订，描述性字符串不能正式冻结 |
| HV001-008 | old1／inner2／outer1／destroy1，replace 返回 [Einner, Enotify]，ready 结果 []，raw notify 一批 [Einner] | 需明确 closed 新增分支为空，late notify=[]，reporter identity 保持 |
| HV001-010 | 同 002 的资源图，替换发生于 setup，replace 返回 [Einner]，ready 结果 cleanupErrors=[Einner] | 需明确 setup 返回快照与无 late 分支，不能改成结果 [] |

Eold、Einner、Edeep、Enotify 等符号都指原 fixture 中创建的同一 Error 对象。不同 registration 可以重复使用同一个 Edeep，该重复身份不允许吞掉独立通知或返回记录。

## HV003 的独立 registration 图

原 old callback 每次先登记 inner，之后抛 Eold。原 inner callback 每次先登记一个新的 deep callback，之后抛 Einner。deep callback 抛 Edeep。每次实际登记保留独立身份。

| registration | 来源 | 尝试数 | 子登记 | 终态 |
| --- | --- | --- | --- | --- |
| old-1 | 原 install | 2 | attempt1 产生 inner-1，attempt2 产生 inner-2 | exhausted |
| inner-1 | old-1 attempt1 | 2 | attempt1 产生 deep-1，attempt2 产生 deep-3 | exhausted |
| inner-2 | old-1 attempt2 | 2 | attempt1 产生 deep-2，attempt2 产生 deep-4 | exhausted |
| deep-1 至 deep-4 | 各自父 inner 的对应 attempt | 每个 2 | 无 | 各自 exhausted |
| outer-1 | 原外层 replace 的接管资源 | 1 | 无 | released |
| 原 SDK instance | 原 create 返回对象 | 1 | 无 | api_returned |

因此资源图是 1 个 old、2 个 inner、4 个 deep、1 个 outer，共 8 个 first-party registration。callback 总数为 15，SDK destroy 为 1。七个持续失败 registration 最终 exhausted，一个 outer released。新增登记来自有限深度的原 callback 图，不能用“同 key”或“同函数”合并预算。

## HV003 返回与通知的精确 ledger

该 ledger 保持原 fixture 的同步步骤。完成原 initial 返回／首轮通知断言后，连续执行原 final dispose 与 repeat dispose，不在它们之前新增 await。随后有界 drain 至已登记集合终态。

原 initial outer replace 返回 `[Eold, Einner, Edeep]`。ready 结果 cleanupErrors 保持 `[]`，因为这些操作发生在 ready 返回之后。原 final dispose、repeat dispose 与终态后的额外 dispose 都返回 `[]`，晚到 API 的 Error[] 按各自调用单列。

`nestedReturns` 的完成顺序为以下七项。

表中的 open／closed 指外层 G2RenderScope.closed。各 registration 内部 CleanupScope 的失活状态独立记录，不能用它替代外层登记分支。

| 完成序号 | 登记参数 | 当时状态 | Error[] 返回 |
| --- | --- | --- | --- |
| 1 | old-1 的初始登记 | open | [] |
| 2 | old-1 attempt1 登记 inner-1 | open | [] |
| 3 | inner-1 attempt1 登记 deep-1 | open | [] |
| 4 | inner-2 attempt1 登记 deep-2 | closed | [Edeep] |
| 5 | old-1 attempt2 登记 inner-2 | closed | [Einner] |
| 6 | inner-1 attempt2 登记 deep-3 | closed | [Edeep] |
| 7 | inner-2 attempt2 登记 deep-4 | closed | [Edeep] |

deep-2 的调用先完成，因此其返回先于外层 inner-2 返回。deep 的原 Error 不自动并入 inner-2 API 的返回数组，inner-2 自身抛出的 Einner 是该次返回项。

raw notification 必须保持以下五批及顺序。

| 批次 | 触发 API／registration | raw Error[] |
| --- | --- | --- |
| B0 | 初始 outer replace drain old-1／inner-1／deep-1 | [Eold, Einner, Edeep] |
| B1 | closed deep-2 首次调用 | [Edeep] |
| B2 | closed inner-2 首次调用完成 | [Einner] |
| B3 | closed deep-3 首次调用 | [Edeep] |
| B4 | closed deep-4 首次调用 | [Edeep] |

原 registration 的第二次失败没有再生成一份首次错误通知。closed 新 registration 的首次失败有自己的返回与 raw 通知，虽然 Error 对象与之前同名／同身份，仍须保留独立 batch。

在上述原同步步骤和最终 drain 下，完整 callback 参考串为下列 16 项，其中包含一次 SDK destroy。

```text
old, inner, deep,
old, inner, deep, inner, deep, deep,
outer, destroy,
inner, deep, deep, deep, deep
```

正式比较可以使用真实 registration／attempt 的因果偏序与精确通道 ledger。允许的等价交错必须预先定义，不能交给 actual 决定。原 first-attempt 投影仍是 old、inner、deep、outer、destroy，排除的是已识别 registration 的第二次调用事件，禁止按字符串去重。

## 其余七条的通道封闭

三个非 HV003 的 HV callback 图没有 closed 新 registration。old-1 成功一次，inner-1 持续失败两次，outer-1 成功一次，SDK 一次。两个 nested 登记返回都为 []，closed 新增返回集合为空，late notifications 为空。初始 raw 通知均只有 [Einner] 一批。

HV001-008 的 reporter 抛 Enotify，outer replace 返回 [Einner, Enotify]，ready 结果仍为 []。HV001-010 在 setup 内替换，onCleanupErrors 发生在 attempt 结束之前，所以 ready 结果必须保留 [Einner]。该字段不能从其它三个 HV 复制。

四个 G2OWN 的 retry 只增加原失败 registration 的第二次 cleanup。首轮顺序继续逐项保持。G2OWN-022 的 new-1 也必须有明确的一次成功和 released 观察，不能仅检查 bad-1 两次及 SDK 一次。所有四条的 raw notify 都只有原首批，G2OWN-023 的 Enotify 仍按原返回顺序追加。

## 原非事件断言与反例

正式适配必须继续运行原实例身份、同 scope、closed／isCurrent、原 status、failure code、originalError／cause 与主 Error identity、Error[] 数组身份／顺序、返回快照和 reporter Error 检查。SDK 仍按原对象实际进入一次，正常返回只贡献 api_returned。原其它 15 helper、6 reentrant、18 component 与后继保护保持原责任。

每次 retry 的实际 callback 抛错也要保持原 fixture sentinel。只检查 firstError 会漏掉后续 AssertionError 或替代 Error。当前原 nestedRegister 对所有返回无条件断言 []，在 closed 分支会让测试自己的 ASSERTION 取代后续 fixture sentinel。需要用上面的精确 ledger 改进该断言，callback 的登记、抛错与重入动作保持。

本轮基于独立 expected 对八个真实控制的规范化 transcript 做了 63 个受控变异，全部被拒绝。覆盖去掉最终轮、SDK 双 destroy、漏 raw notify、替换原 Error、预算重置、exhausted 误报 released、事件字符串去重，以及 HV003 合并 generation、closed 返回一律 []、合并／重排晚到通知、HV010 丢 setup 结果错误、reporter Error 丢失。

这些变异证明本轮精确谓词拒绝所列反例。后续正式测试中的插桩与比较代码仍需实际接线，不能把本轮 transcript 控制当作原两个入口已更新通过。

## 控制执行与一轮集中修订

四个 helper 控制复用原 check.mjs 的 environment、operation Error[]、通知、primary／cause 和返回断言。只按实际 registration 的 attempt 标记投影重试事件。

四个 HV 控制从原 runner 提取 execute 和原 fixtures，仅在内存中用事先冻结的 nested ledger 替换旧 [] oracle，移除旧事件／次数 oracle，再独立比较新精确预期。原 callback 动作及其它 Error[]／通知／closed 断言保留。所有原生产、测试、候选和旧证据文件保持只读。

首轮自有控制构建因 alias 路径没有补 .ts 扩展名失败，尚未执行生产 helper。修正本输出脚本的解析后重试成功，记录见 control-execution-record。独立推导文件在该失败及后续运行前均已冻结，未依据 runtime 改动。

建议一次集中修订以下内容。

1. 将 HV003 七项 nested 返回、五批 raw 通知、八 registration 因果图及每次 sentinel identity 变为明确数据。
2. 将 HV002／008／010 的无 closed 新增、无 late notify 明确为空，保留各自 setup／reporter 的原返回区别。
3. 为八条补实际 registration／attempt／phase 映射、正常资源一次、SDK 一次与终态读取边界，继续原首轮顺序和全部非事件断言。
4. 固定后续 adapter 的反例要求并保持原脚本历史，随后短 Delta 核对，再授权原测试写域适配。

候选的 scope_delta 文字只表示已批准 F03 的演进追溯。它不自动增加用户审批前置，也不授权缩小原分母。真正新增或删减义务继续显式列明。当前没有必要重开原架构审查。
