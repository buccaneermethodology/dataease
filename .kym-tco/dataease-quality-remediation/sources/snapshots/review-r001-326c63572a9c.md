# S049 私有 renderer 与 picture timer 残余独立核查 r001

本轮结论为 `triage_complete_with_findings`，即有界核查已完成并保留发现。生产 r003 的两条 session-ABA、U01 compensation-fails-W16 与 picture carousel 原失败均独立复现。两项生产恢复问题成立，picture 的局部句柄残余成立，附加“仍指向已退役候选”字段存在观察器误判。补充 thin 退役路径得到有界静态缺口，其实际运行边界独立列明。

## 固定输入与执行

Lane Card 为 `SP007-S049-RENDERER-RESIDUAL-r001`，canonical SHA-256 为 `60cd2eac1969d5321573beb69e9033f1d3d99590007103a6ae10befab8c898b1`，接收端复验通过。

生产归档为 `production-vendor-repair-output-r001/production-candidate-source-r003.tar.gz`，SHA-256 为 `4eceb37f4672c4b026217b937ff67be59d93cb6c479794d6dabb06853e98896d`。测试归档为 `observer-repair-output-r001/observer-repair-tests-r002.tar.gz`，SHA-256 为 `dedd411e874920c4e7a7e1835fedce21a5978c36ea0d37c6757bff72ae0f7e12`。自有隔离树中的 2334 个生产文件和 14 个测试文件逐一匹配各自清单。依赖只复用既有 node_modules。

四条独立执行均经原 `check.mjs --trace <原ID>` 入口，固定测试源码指纹为 `1f6ee0b68f35978f2df6b6ec9f44481666291909689c17ddd954b3f06be9dfe1`。均为 `contract=valid / execution=ok / behavior=fail`，实际退出码均为 1。

| 原轨迹 | 独立观察 | 原失败裁决 |
| --- | --- | --- |
| session-ABA/external-first | 当前外部文档根保持，私有 activeKey 悬空，component 终态为 undefined | 原三项违例保留 |
| session-ABA/external-last | 同上 | 原三项违例保留 |
| U01/compensation-fails-W16 | W17 补偿实际返回并恢复前像，随后被同步 watcher 清空 | 原 other_owned_slot_values_restored 违例保留 |
| picture carousel/handle-then-unmount | timer 已取消、scope 终结，但 carouselTimer 直接变量保留同一 Timeout | 原 final_owner_strong_references=1 违例保留 |

原 stdout、stderr、run_id、argv、耗时和摘要保存在本目录的 `01` 至 `04` 证据及 `independent-executions-r001.json`。前三条既有失败原件另存只读投影。原 expected、fixture、case/trace 身份与历史报告均保持。

此外通过 `createWrapperHarness` 的正常入口增加只读同步 watcher，独立观察两种故障中的 component 身份变化，生产与测试源码未修改。另以真实 disposePicture 方法体和 CleanupScope 执行对象／数字句柄两组最小控制。

## F01 的生产首因与合同

`design-r002.md` 第 34 行要求按 journal 项的真实 target、键、前像、写后值和外部写入记录判断补偿。第 49 行明确规定，owner 已替换时，继续补偿仍归属旧 target 的私有候选项，当前新画布保持。r003 继续继承该有限恢复政策。

真实 coordinator 在补偿循环中对每项统一检查 `!prepared.isCurrentRoot()`。wrapper 传入的 root 判定同时绑定 owner 身份、canonical view 与 element。session-ABA 在 W16 写后替换 owner，之后该判断为 false，补偿跳过全部已登记项。

固定观察器已经把 owner 替换后的 `otherSlots` 收窄到仍属 wrapper 的 W16/W17/W21/W22，保留当前外部根。其失败不要求回滚新画布。当前轨迹在 W16 写后中断，实际需恢复的私有 W16 未恢复，compensation_attempts 为空。candidate binding 也保留 active，候选虽被退役，其原 isCurrent 回调仍可因 activeKey 相等返回 true。当前真实组件已有失活保护，本轮未观察到该回调导致后续业务写入。

最小方向为把补偿资格绑定到每项真实 owner。文档及 Store 目标继续使用原 root 保护，wrapper/node 自有项继续使用同对象、无同键外写、当前值仍等于本次 next 的保护。`persistent=false` 无法承担该分类，因为缓存与私有 ref 均可为非持久项。前向采用继续核当前 root。

同循环覆盖 binding、chartExtRequest、drillFilters、activeKey、component、operation、nodes 与 root-bound 项。当前具体运行确认 W16 和 binding 的残余，其余同类路径需按实际发生的写点复验。

## F02 的精确时序

原 U01 在 W22 前向写后制造主错误，在 W16 补偿赋值之前制造持续故障。该故障项允许以残余报告结束。原策略还要求其余补偿继续，并维持已恢复项的结果。

独立只读身份观察得到下列顺序。

1. W17 前向写将 chartComponent 从旧组件对象切到候选组件对象。
2. 逆序补偿中，W22 恢复采用之前含旧节点及候选节点的数组。
3. W17 补偿真实返回，chartComponent 恢复为原旧组件对象。
4. W16 在补偿赋值之前按计划抛错，activeKey 保留候选 key。
5. 其他补偿继续，原 `other_compensations_continue=true`。
6. wrapper 退出采用段，`pasteAdoptionRunning=false`。finally 退役并移除候选，将 nodes 切回仅含 old-renderer-0 的 previousNodes。
7. `index.vue` 第 562–566 行的同步 renderer watcher 找不到 activeKey 对应节点，取得 undefined，并将已恢复的 chartComponent 改为 undefined。

`renderer-observation-result-r001.json` 保留 old → candidate → old → undefined 的同对象身份、W17 补偿前后记录及 watcher 栈。session-ABA 的补充观察也得到 old → undefined，终态 activeKey 仍为候选而 nodes 只有旧节点。

因此 W16 本身的计划残余与 W17 的额外破坏应分别处理。原 U01 失败成立于 W17 成功补偿后又失效。最小方向为区分“找不到 active node”与“存在节点的 component 实际变化”。候选清除后没有匹配节点时，应保护已成功补偿的 W17，同时保留正常已存在节点的重绑定和真实组件卸载语义。W16 继续保留原 residual、错误和一次补偿预算。

## F03 的 picture 句柄残余

真实 `disposePicture` 先令 pictureAlive=false，首次捕获 cancel、carouselTimer、innerRefreshTimer 后登记清理项，继续处置相同 scope。它没有将 carouselTimer 和 innerRefreshTimer 从组件局部变量清空。

独立原轨迹观察到 picture:carousel 首次 before-effect 故障，第二次尝试成功，completion=released，terminal=true。scope 的 retained callback 已清空，最终直接 owner 路径只剩 carouselTimer。该变量仍等于同一个已取消的 Node Timeout，其 `_destroyed=true`。后继实例的身份、timer 与业务观察保持。

真实 disposePicture 方法体与 CleanupScope 的对象／数字句柄控制进一步确认，两个 timer 局部变量都保留捕获前值，清理仍可按两轮终结。这支持 innerRefreshTimer 的同类结构残余。cancelImageWait 在真实等待 finish 中已有 compare-and-clear，本轮没有确认其终态残余。

原设计第 63 行已纳入本地 ref 清理，第 78 行要求 owner 在有界终结后释放资源强引用及队列闭包。现有 initCarousel 和 onBeforeMount 也采用 clear 后置 null 的方式。没有下游有效生命周期用途要求保留已退役的 timer 变量，pictureAlive 已阻止重新创建与业务更新。

支持在原范围内捕获句柄后 detach 组件活动变量，清理回调继续持有捕获值直到重试或终结。这样保留首次失败所需的资源身份及有限预算，同时清空退役 owner 的活动句柄。

浏览器 setInterval 通常返回数字。本轮数字控制只能说明标量句柄残余，Node Timeout 对象引用观察只适用于当前 harness。timer 已取消，浏览器堆内存增长、持续资源泄漏和用户画面影响均未测量。当前成立的是原固定观察条件下的 owner 句柄清理缺口。

## F04 的观察器附加误判

原 `retired_candidate_pointer` 比较 chartComponent 与 `child.component` 或 `child.handle?.component`。本轮两场景终态的 chartComponent 为 undefined，实际 handle 根本没有 component 自有属性，因此 `undefined === child.handle?.component` 返回 true。

真实 W17 采用对象来自 `node.renderer.component`，在 harness getter 中是 `child.component.component`。原比较没有绑定该真实对象，也未要求比较双方为非空对象。

后续观察应在退役之前捕获真实 renderer component 身份，只对实际对象比较。undefined、未观察和真实候选身份分别记录。原字段为 true 不能证明当前指针仍指向候选。activeKey 悬空及 W17 恢复后被清空都有独立证据，三条正式失败继续保留。

## F05 的条件扩读

按父 Agent 的原 conditional evidence_gap 指示，只读扩读 `source-r003-slot-representatives-r002` 的 thin 报告，并绑定其冻结测试 r003 归档。该归档 SHA-256 为 `bc31b078e6d98534b77adb7a16ef0b4a75d753c38819ae0d82e163a5d4ec8f97`，与前述四条测试 r002 分开记录。本轮没有独立重跑该 thin 轨迹。

真实生产 `retireFilterPasteHandle` 只尝试 handle.dispose，捕获后输出脱敏日志，返回 void。它没有消费 CleanupReport，也没有在同 handle 身份下吸收有限退役调度。wrapper 的 retirePasteNode 与 Thin 的 late-ready 分支使用该 helper。原 F03 第 74–80 行要求 wrapper retirement、late-ready 与 child 共用原预算及报告，当前共享入口存在静态接线缺口。

补充固定报告中 thin late-ready 一条为 execution ok／behavior fail，`released_success_count_per_slot=0`、`expected_fault_slot_attempts=1`，原 expected 分别为 1 与 2。冻结测试把故障放在 `retireFilterPasteHandle(result.handle)` 表达式之前，首 attempt 抛错而表达式 body 尚未运行。该计数描述 helper 表达式的进入，SDK 内部尚未由该表达式进入。runner 另有实际 handle.dispose 直接调用，因而 body=0 也不能证明全部底层资源最终未释放。

后续需按原同 handle 身份核共享退役报告吸收与明确 before-effect 失败的有限恢复。child 内部已有 scope，预算不能在 helper 新建时重置。SDK 已进入后的未知结果仍保留 partial_unknown。当前薄层受控表达式失败与共享 helper 静态缺口共同构成后续验证入口，完整 family 行为仍待匹配版本运行。

## 复验边界与交接

建议后续有界修复覆盖 coordinator／wrapper 的私有项补偿资格与 watcher，picture 两个 timer 活动变量 detach，以及真实 component 身份观察。具体写域由父 Agent 依据本轮证据签发。首先沿原三条 renderer 和 picture 轨迹复验，再按实际影响复验同键外写、owner 替换、新代资源及补偿故障。thin 的报告与调度另按固定版本补核。

本轮生产、测试、合同和执行状态均保持只读。原 24CR、11QAC、七 Session、10/24 与 QAC-02 关闭集合、原架构预算继续保持。完整 733、浏览器和业务库未执行，修复效果及最终独立验收待后续。所有本 lane 命令均已退出，自有临时树清理记录与输入/输出摘要保存在 read-manifest。
