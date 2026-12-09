# 固定r008的C2测试接线候选交接

## 交付与范围

本lane按 `test-c2-r008-adapter-package-r001` 卡片及准入执行，卡片摘要为 `b0d5d7fd84ead57d9a6d6233ac35e880dc5b296d3bd6ca5e1a20b8aab3640afb`。候选仅修改 c2-current.mjs、resource-harness.mjs、observation-evidence.mjs 三测试文件，写前原件、三路径diff、完整14测试快照及最终摘要均已提供。

完整14测试快照位于 `final-r001/test-snapshot.tar.gz`，SHA-256为 `95d00136bb7c2b9cd20ace2328a7a89bef857d2c9cc502ca1a1cc5f949955178`。其中三文件变化，另外11文件与写前逐字节相等。生产r008、正式oracle五源码、maps测试、原case/fixture、registry、controlled-clock、runner和旧输出保持保护读回。

当前状态为候选交接，root继续执行正常54与独立窄Delta Validation。原89 case、733 trace、147 slot、51 fixture、24CR、11QAC、七Session及10/24与QAC02关闭集合保持原范围和原状态。

## 已确认的接线差异

根任务正常54-r008-r001的两个失败入口使用旧map SDK源锚点与报告职责，旧记录已保留。生产map-r008实际在 mapCleanupFor 中登记动态 `chart:map-refresh:<seq>:sdk`，callback读取局部destroy并执行 `destroy.call(instance)`。原C2计划仍寻找 `chart.destroy()` 和 `chart:sdk`，因此地图before-invoke未命中，当前SDK scope与父报告也未对应。

新计划精确匹配动态职责前缀与sdk后缀，要求唯一callback和精确API锚点。call形式的resource绑定实际第一个接收者参数instance。注入在原callback体进入SDK标记之前进行，原const destroy仍保留在原词法作用域，原API表达式、接收者、参数、返回和throw语义沿原函数体执行。

原line/bar与严格map桥继续采用各自真实入口。所有原assert调用token保持，c2原14个、resource-harness原31个调用均有机械映射。observation-evidence只有vendorCleanupObservation函数演进，其余expected比较、适用性、policy及source约束函数token保持。

## 真实owner与报告观察

只读内存hook观察实际ownerCleanup赋值和WeakMap对象关联，核实际child scope等于mapOwnerCleanup.get(owner)。同时保留mapRefreshReports内原report reader的函数引用，按component真实reports数组内包含的同一reader建立component父scope、refresh父scope和SDK child scope链。

SDK调用栈和两次注入记录绑定实际scope/item。报告选择同时核当前target、实际职责和唯一对象关系。other_items_attempted需要真实非空其它职责项且每项均已尝试，单SDK scope没有该证明。旧返回报告快照、原reader报告历史以及当前同scope报告分列，后继资源保持独立身份。

历史exhausted_before_effect投影继续要求同scope/item两次明确原表达式前故障、原始completion exhausted以及callEntered=false。原errors()首错身份和SDK进入后的未知故障只尝试一次的预算保持。

## 最终实际执行

全部入口在独立临时树执行，固定叠加基础003bba、完整生产r008 cf676e、lifecycle最终14测试928bd3、legacy六入口c7487、maps最终d790b6、正式oracle最终a71137以及本lane最终14快照。正常oracle需要的冻结policy JSON d4faab按声明摘要复制。只复用既有node_modules。

最终6个入口全部exit0，reason均为空，完整argv及日志摘要在 `final-r001/results.json`。

| 验证 | 结果 |
| --- | --- |
| C2完整family | 90/90通过，含原86演进与4summary |
| 原c2-refresh-disposal入口 | 原50映射、86/86 current trace通过 |
| U02完整family | 24/24通过 |
| harness完整family | 8/8通过 |
| 受影响原resource SDK职责 | 24/24通过 |
| 真实callback控制 | 3组通过 |
| 锚点、scope、role和报告负控 | 12项全部拒绝 |

C2、U02与harness的执行错误、业务失败、policy失败、policy未知、适用观察缺口及source drift均为0。受影响资源调用原check入口的--case/--trace，逐条核实际ID、fixture摘要、退出0、execution ok、behavior pass与source drift空。

真实callback控制执行生产mapCleanupFor原函数体及真实CleanupScope，周边WeakMap由测试环境提供。persistent故障两次均在SDK标记之前，SDK进入0次并exhausted。transient故障第二次正常进入SDK一次，返回api_returned。SDK进入后throw仅尝试一次，保留partial_unknown。原接收者、空参数和首错Error对象身份均实际核对。

12项负控分别是缺失锚点、重复callback、缺失role、owner观察锚点歧义、错误WeakMap owner、错误child scope、缺失parent scope、错误role、单SDK空其它职责、其它职责零尝试、重复target binding和多父报告歧义。负控明确区分loader输入变异与实际观察字段变异，实际结果在 `final-r001/03.stdout.log`。

隔离树2557个文件运行前后摘要逐项相等，运行输入和读回分别持久于 `final-r001/input.json` 与 `final-r001/results.json`。自有临时树在finally中删除。

## 资源计数事实更正

本lane早先给root的进展消息写了“受影响资源28+U0224+harness8定向”。28是枚举前未经核实的口头估计，缺少冻结registry集合依据，现撤回该计数。按冻结733 trace中原SDK职责一次枚举得到24个实际ID，包含G2 owned/legacy四条、Scene六条、Map View八条和Dot Layer六条，24条均执行通过。

`resource-selection-count-correction-r001.json` 保存原消息措辞与可追溯来源说明、精确选择谓词、完整24 ID、遗漏检查和运行证据。其它resource slot及完整89/733/147义务继续保持，root正常54和独立Validation负责完整对账。

## 过程事实与静态检查

adaptation-r001的首个地图persistent回放通过。adaptation-r002完整family实际90/90，原C2入口也退出0，但family输出超过复用运行脚本原16MiB声明，已记录reason=stdout_limit并保留原件。最终明确将本lane证据输出上限设为64MiB，最终family输出28216604字节，六入口均符合声明限制。每入口超时300秒。

三个改动MJS的完整定向ESLint退出0，git diff --check退出0。源码保全、三路径diff和原registry/clock/runner固定归档核对均已保存。保护读回与最终五件摘要见 `final-readback-r001.json` 和 `final-bindings-r001.json`。

## 后续责任与证据上限

root接收本候选后启动正常54-r008-r002，并由独立validator核生产r008、正式oracle包及本次三测试修复包的最终Delta。当前lane停写，由root继续最终状态与BDD等治理收束。

本lane执行了表中入口和控制。完整733、正常54、真实浏览器及真实SDK完整产品链路由对应验证负责。当前结果只支持固定r008的测试输入与观察接线候选，CR/QAC/Session/Goal状态沿原authority另行决定。

## 中文收尾检查

Closeout language verdict: PASS（中文说明）

本交接使用中文说明实际结果、计数更正、过程输出限制和未验证边界，路径、ID与技术字段保留原标识。实际语言门结果保存在 `closeout-language-r001.json`。
