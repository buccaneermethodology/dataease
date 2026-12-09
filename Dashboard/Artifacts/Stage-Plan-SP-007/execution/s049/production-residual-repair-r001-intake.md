# 私有渲染补偿与退役入口的集中修复

## 原合同与固定失败

当前修复承接原 CR-05、CR-07、QAC-04/06/08，保持 24 CR、11 QAC、七 Session 与原 10/24、QAC02 关闭集合。原 design-r002 的 G-WRITE、四种恢复结果与 F03 两轮退役生命周期已有独立预审。原架构审查历史继续保留。本轮按固定生产 r003 的实际残余补齐实现，完成后的实际效果继续由独立验证判断。

生产 r003 归档 SHA 为 `4eceb37f4672c4b026217b937ff67be59d93cb6c479794d6dabb06853e98896d`，含完整 2334 源。主任务逐源和五件摘要已核对。测试 r002 的原 86 轨迹全部执行成功，83 通过、3 失败，见 production-contract-focused-r003。U02 的 24 条全部通过，保留该层结论及 Tiny 同 ID 的已明示边界。

session-ABA 两条在 owner 变化后跳过所有补偿，其中包括仍归属当前 wrapper 的私有字段，最终 activeKey 对应的候选已从 nodes 移除。U01 compensation-fails-W16 按合同保留 W16 自身的补偿失败，但 W17 已恢复的 component 值在 finally 删除候选时被同步 watcher 再次改为 undefined。这三条原 expected、注入与失败必须保留。

原 retired_candidate_pointer 的比较还含测试误判，chartComponent 和缺失的 handle.component 都是 undefined 时会误报。实际首因以悬空 activeKey 与 W17 恢复值被覆盖为准。observer 负责修正真实 renderer component 身份观察，生产不得为该误判增加无关机制。原节点 isCurrent 回调在退役后仍可能按 activeKey 得出 true，需沿真实生命周期使候选失活。

picture 的清理 scope 到终态后已释放回调，carouselTimer 和 innerRefreshTimer 仍保留旧句柄。原 F03 已要求终结后释放本地引用。捕获资源后 detach 原 owner 字段，重试仍只持捕获的旧身份，并保留晚到后继对象。Node Timeout 对象观察和浏览器数字句柄分别记录，浏览器内存影响保持未验证。

FilterPasteRenderer 的 late-ready 真实 retire helper 调用前故障使本次 delegate body 未进入。当前 retireFilterPasteHandle 仅吞错与日志，没有原 F03 中 wrapper/late-ready 同身份 scope、有限最终轮和报告。该受控故障的层级为第一方调用边界，不能解释成 SDK 内部故障。必须核实整个声明 family 的真实 handle/dispose/report 调用，不依据已有五件推定实现齐全。

## 实施边界

仅允许 wrapper、局部 coordinator、cleanup、FilterPasteRenderer、picture、必要的内部 paste 类型六路径，以及新 production-residual-repair-output-r001。只有确实需要的路径才修改，允许清单是上界。Rich、G2、S2、地图、SDK、所有测试/Runner/ERBE/fixtures/registry、旧证据及其它任务 Skill 保持只读。生产与测试写域继续分离，当前 observer 在固定旧生产归档上运行。

私有字段和文档/Store 字段按真实所有权处理。文档 owner/root 的保护继续。仍由该 wrapper 持有、仍等于本次 next 且没有同键外写的私有项，可按原合同补偿。新 owner、新根、新 renderer、外部同键 ABA 和新 nodes 各有保护，不能一律回写旧引用。补偿自身故障仍每项一次，W16 残余和原错误照实保留，其它字段继续恢复。收尾与同步 watcher 不得再次覆盖已经恢复的 component。退役候选的发布/事件/回调资格应先失效。

退役入口需按真实 handle 身份保持同一预算、重入保护和最终轮，实际读取和保留子 CleanupReport。外层调用与子资源完成分开，正常返回不能升级未知 SDK 完成。已知尚未进入 delegate 的故障允许有限重试，已进入后状态未知时不得盲重放 SDK。终态释放资源闭包与队列引用，重复 dispose、父子卸载和 late-ready 不重置预算。保持旧调用方忽略返回值的兼容性。不得引入永久强引用注册表或仅测试可达的重试 API。

开始时先报准确最小方案及实际受影响调用方，然后在匹配准入内继续。实施中如发现当前卡缺必要文件，先给具体依赖证据，由 root 修正卡，不能擅自越域。原 89 case、733 trace、147 slot、51 fixture 和所有错误原件保持，不通过修改 oracle 求绿。

## 验证与交接

自验至少包括三个原 renderer 反例、新文档/同键外写/后继 renderer 保护、W16 自身失败而 W17 保持、候选退役后 isCurrent 为 false、picture 对象/数字句柄、退役入口首故障/持续故障/重入/重复/父子顺序/late-ready、子 report 未知及最后释放引用。沿真实 Vue/Pinia、原组件回调和真实模块运行，合成控制与完整 SFC/浏览器证据层分别声明。原 U02 与 owner 额外 mark 回归保持。

可消费冻结的本轮测试快照在隔离树运行最小原 case，测试源仍只读。不得使用演进中的主测试作为固定见证。交付五件、相对 r003 最小 diff、相对原生产写前完整 diff、完整生产 r004 2334 源归档、逐源/旧证据/索引/完整输出摘要读回后停写。root 继续匹配测试版本的完整运行及独立验收。无安装升级、服务/业务库或 Git 写操作。
