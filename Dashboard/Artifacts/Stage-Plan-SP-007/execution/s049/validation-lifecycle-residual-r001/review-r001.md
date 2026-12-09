# S049 r004 生命周期残余独立核查 r001

本轮判定为 `bounded_validation_with_findings`，即原已修反例在本轮通过，原生命周期残余继续成立。支持在原 CR-07／F03 范围内签发有限修复任务。当前证据不签发完整产品验收，原 24CR、11QAC、七 Session、10/24 和 QAC-02 关闭集合保持，原架构及预审预算继续。

## 输入与实际结果

Lane Card 为 `SP007-S049-LIFECYCLE-RESIDUAL-r001`，canonical SHA-256 为 `61bd04fbe1c11046703774687e50168360de1095bc42f383fac15f831a01ff4e`，接收端复验通过。

生产固定为 `production-residual-repair-output-r001/production-candidate-source-r004.tar.gz`，SHA-256 为 `1c09b6dfe9a37dc497d7b18c35f81d24404aa763ed89d7e96ab7fb0ef0cf366e`。测试固定为 `observer-repair-output-r001/observer-repair-tests-r009.tar.gz`，SHA-256 为 `bed50a4b0b2031f7db54c501e1452946af935dabe4263d474ea4a7b71ad23941`。自有隔离树的 2334 个生产文件、14 个测试文件逐一匹配冻结清单，依赖仅复用既有 node_modules。

独立执行 9 个原 CLI 选择，共 23 条原轨迹，全部 execution ok，14 条 behavior pass、9 条 behavior fail，source_drift 为空。保留全部原 ID、fixture、expected、argv 与历史失败。原始输出和运行摘要在 `01` 至 `09` 证据及 `independent-executions-r001.json`。

| 本轮选择 | 轨迹数 | 结果 |
| --- | --- | --- |
| OWNER-FOREIGN 全部原序列 | 10 | 10 pass，包含原 session-ABA 两条及外写／保存事实／新 owner 保护 |
| U01 原 compensation-fails-W16 | 1 | pass |
| picture 原 carousel 反例 | 1 | pass |
| receiver 两种次序 | 2 | 2 fail |
| Thin 原资源全部序列 | 6 | late-ready 2 pass，native timer／reject 4 fail |
| G2 owned／legacy 的 g2-timer | 2 | 2 fail |
| 首次 map500ms pending 退役 | 1 | fail |

另执行真实 registerMvpPasteReceiver 函数体与已安装 mitt 的最小方法控制，正常注销及 off 首轮 before-effect 故障各一组，断言通过。该控制保留真实 closure 内 registered 门控，空 subscriber 通知采用显式 seam。

## 上轮修复的实际效果

coordinator 已增加每项 canRestore，前向保持原 root 判断。wrapper 将私有恢复资格绑定到真实 node／operation／renderer，原外写与新根保护在本轮 10 条 OWNER-FOREIGN 中保持。

session-ABA 两条中，当前外部根保持，activeKey 和 nodes 都回到 old-renderer-0，候选已退役，原实际 isCurrent 回调返回 false。真实 renderer 身份已在退役前捕获，原 undefined 相等误判消除。

W16 反例仍按原计划让 activeKey 补偿失败并报告残余。新 watcher 在不存在匹配 active node 时保留已恢复的 component，W17 原前像稳定，候选 isCurrent=false，原其他自有项恢复谓词通过。该结果保留补偿故障项本身的真实残余。

picture 原 Timeout 在 scope 首错后仍被捕获回调保留，第二次尝试完成，终态 retained callback 已清空，直接 owner 路径为空。新代码先捕获旧句柄再清空活动变量，原失败转为本轮 pass。

Thin late-ready 两序列通过真实 handle 对象的 WeakMap retirement record 观察到 attempts=2、handleEntries=1、terminal=true，invoke thunk 已释放，子报告资源项分别保留原状态。外层 API 返回仍只记 api_returned，子 SDK 的未知结果继续由其原 scope 保留。

## F01 receiver 的身份、异常与字段

真实注册入口为 `mvp-chart-filter-paste.ts` 的 registerMvpPasteReceiver，返回捕获 key、listener 与 registered 的注销 closure。真实 wrapper 在 watcher 更换和 onBeforeUnmount 中直接调用 `unregisterPaste?.()`。卸载入口的注销后面还有 invalidatePaste 与所有 node handle 的退役。

| 原次序 | 同一旧 closure 的尝试／实际进入 | 旧登记终态 | unregisterPaste 字段 | 原 handle 退役 |
| --- | --- | --- | --- | --- |
| change → unmount | 2／1 | 已清除 | 仍持旧 closure | 原 handle 已进入 |
| unmount → change | 1／0 | 仍保留 | 仍持旧 closure | 原 handle 未进入 |

第二条首个注销表达式前的故障中断同一卸载回调，后续 handle 退役没有执行。组件已卸载后再改变 props，没有形成原 callback 的第二轮。第一条虽然后来成功注销，onBeforeUnmount 没有清空字段，仍违反原终态 owner 引用清理观察。当前原真实 closure 的后继 listener 非干扰控制保持。

同根的实际方法控制还发现，注销 closure 在 emitter.off 之前就令 registered=false。若 off 在实际执行前受控抛错，第二次调用直接 no-op，旧 listener 仍登记。正常对照可清除登记。该控制属于原 first-party off 异常语境，未声明正常 mitt 条件会自然抛错。

最小方向是将每个真实 registration closure 作为独立 first-party item，捕获后 detach 活动字段，由原 scope 持有旧 closure 到有界终结。watcher 更换与卸载共享该身份与预算，注销异常仍继续 invalidate 及全部 handle 退役。registered 状态要与 emitter.off 实际完成一致，保留按 key／listener 精确解绑及通知隔离。

wrapper 另一个 onBeforeUnmount 直接连续调用 queryDataDebounced.cancel 和 registeredQueryEvent 的 emitter.off，首项故障会阻止后一项。这是相同按项隔离缺口的静态职责候选，本轮没有单独注入其原 target。原 147 slot 分母保持，其职责补核作为下一修复的影响分析输入。

## F02 Thin 原 target 的有限策略缺口

Thin 的 race timer 是每次真实 prepare 的词法局部 timer，rejectRender 保存失败 Promise 的 resolver callback。当前 finally 直接 clearTimeout(timer)，之后清空 rejectRender。onErrorCaptured 和 onBeforeUnmount 直接执行 rejectRender optional callback。它们没有与本次 native 资源身份绑定的按项清理 scope 或最终轮。

最终 r009 观察器按实际对象／函数固定原 target。本轮独立原轨迹得到以下结果。

- race-timer 两序列的原 target 都是 identity1 的 Timeout，只有一次原表达式前尝试，实际 body 为 0。报告时该 Timeout 的 destroyed=false。另一个成功 clear 的 identity2 属于后继 timer。
- render-error-reject 两序列的原 target 都是 identity1 的函数，只有一次 before-effect 尝试，实际 body 为 0。后续 optional 调用的 resource 为 null，same_target=false，其 no-op 不贡献旧函数恢复。
- late-ready 两序列的 handle retirement 已有独立预算和报告，并已通过。该报告没有覆盖 Thin 本地 timer 或 reject callback。

四条 native 原失败成立，缺口属于原 F03 的 first-party 有限恢复与报告责任。当前故障均发生在真实 first-party 调用之前，SDK 内部没有由该表达式进入。race timer 的活动状态是当前 Node harness 时点观察，该 timer 有自然到期边界，永久泄漏与真实浏览器运行均未证明。reject 的字段终态可已为 null，字段为空不能补足其未完成的原结算尝试。

最小方向是按每次实际 prepare 绑定 timer、reject／settlement 和 late handle 的真实身份，接通 Thin 自有按项有限清理与 error／unmount／finally 路径。原 target 明确 before-effect 首错可以进入第二轮，其他资源仍执行。组件字段按同对象 compare-and-clear，后继 timer 与 null no-op单列，公开 PasteReady 及 FilterPasteRendererPublic 契约保持。

同根静态影响还包括 finally 的 clearTimeout 故障会跳过随后 rejectRender=null，onErrorCaptured 的 reject 故障会中断该 callback 剩余语句。Thin 本地职责应在同一 prepare 的联合观察中核对，子 handle 报告继续只贡献底层资源事实。私有函数帧的完整终态引用图当前保持 unknown。

## F03 G2／map 活动字段

G2 owned 与 legacy 的原 g2Timer 都得到两次尝试、一次成功清理，chart:g2-delay 终态 released，scope 捕获 callback 已释放。原 g2Timer 活动字段仍持同一已取消 Timeout。

首次 map 轨迹只有一次真实 prepare。原 500ms callback 已登记且尚 pending 时，公开 Promise 尚未交付 handle，观察器只读取得生产已登记的 preparedComponentCleanup 原 dispose 闭包，执行真实卸载及有界重试，再等待原 prepare 失败。chart:map-delay 实际原 scope item 最后为 attempts=2／released，mapTimer 字段仍持原 Timeout。该证据明确保留公开 transport 当时未有 handle 的限制。

三条 target 均为 destroyed=true，且已不在 harness pending timer／interval 集合。原 final_owner_strong_references=1 失败成立于活动字段句柄残余，实际取消与有限预算已成立。

真实 createComponentCleanup 捕获 scheduledMap 与 scheduledG2 后登记 clearTimeout，没有 detach mapTimer／g2Timer。支持按 picture 已采用的同代模式捕获后清空活动字段，callback 继续持有旧值到重试或终结，补齐局部可空类型并验证后继资源不受旧 dispose 影响。

同函数还捕获 resizeObserver／intersectionObserver 后 disconnect，未 detach 原变量。这是静态同类候选，本轮没有执行其原 target 终态引用轨迹，不计为额外已证运行失败。

浏览器数字句柄与当前 Node Timeout 对象引用分别保留。当前结果不证明浏览器堆内存增长、持续资源泄漏或用户画面故障。

## F04 map 报告时点差异

首次 map 的 cleanup_report_observation 仍选中首次 dispose 返回快照，显示 attempts=1／retryable_failed／terminal=false。同一原 target 的终态只读 scope item 已推进到 attempts=2／released，captured callback retained=false。投影的 other_scope_items 也列出了第二轮。

pendingMapTimerTrace 同时传入首次返回快照与后续 scope_reports，最终映射中 scope_identity 为 null。该选择需要将历史快照与当前同 scope 的终态观察分开绑定。不能凭相同 item 字符串替代资源与 scope 身份，也不能把旧 snapshot 的非终态直接作为当前生产未终结证据。

本轮保留 map 字段引用失败，同时把报告时点与身份关联列为观察纠正。没有据该投影差异新增生产“无法终结”的判定。

## 修复准入与后续

receiver、Thin native 与 G2-map 字段残余均有原合同内依据及本轮实际见证，支持限定路径、原资源身份与有限预算的修复任务。修复后先重跑上述同 ID／expected 的反例与相关后继非干扰序列，再推进原 147／733 和最终独立核对。共享 handle retirement、原 SDK partial_unknown 与已通过的私有补偿保护继续保留。

本轮条件查看 root 的完整运行目录时，`production-full-r004-r001/01.stdout.json` 为 0 字节，尚无可解析完整结果。未等待或重复长 733。该观察保存在 `conditional-full-run-read-r001.json`，后续完整运行与最终验收仍由 root 继续。

本 lane 只写独立输出目录与自有 tmp，生产、测试、合同、旧证据和执行状态保持只读。所有运行命令均已退出，自有临时树清理及摘要验证见 read-manifest。
