# S049 测试观察器增量修复交接

本轮已形成五路径观察器候选，状态为 candidate_handoff_with_findings，含义是可复验交接并保留生产残余。原89 case、733 trace、147 slot、51 fixture、expected、ID、argv与原24 CR／11 QAC／七 Session范围保持。完整匹配运行、独立Validation和原关闭集合继续由root负责。

## 最终候选与准入

card SHA-256为`7fbad1145aeecfe9e9cddec105b0c26621102648e971ce7fbafe68317c4cbe9f`，接续时复验card与observer-repair-r001-admission通过。action为builder，target为repo://dataease/SP-007/S049/test-production-adapter。

最终测试为`observer-repair-tests-r009.tar.gz`，含14文件，SHA-256为`bed50a4b0b2031f7db54c501e1452946af935dabe4263d474ea4a7b71ad23941`。实际修改五个获准测试路径，其余九文件保持。README同步真实Manager、retirement、原资源身份及运行边界。相对本轮冻结r008基线的五路径diff共2155行，文件为`observer-repair-r001.diff`。

本轮最终匹配生产为生产Builder已冻结停写的完整`production-residual-repair-output-r001/production-candidate-source-r004.tar.gz`，SHA-256为`1c09b6dfe9a37dc497d7b18c35f81d24404aa763ed89d7e96ab7fb0ef0cf366e`，2334源文件。本lane在其归档、清单及最终读回齐备后复用既有隔离有界自验授权继续，执行前已向root说明此输入选择。实际运行均从完整归档叠加精确测试快照构建自有隔离树。

## 已实现观察

- Slider函数提取保留原真实cleanup import，严格装载器继续解析实际模块，未知导入仍拒绝。
- Tiny Manager复用实际get、add、remove与removeEditorFromList方法体，保留registry、按id查询、按对象移除、RemoveEditor事件顺序和递归。Editor入口独立记录phase、depth、身份、removed guard与真正body进入。r002的部分异常原失败、r003四型通过和六组补充方法控制均保留。
- 共根观察接入真实词法字段、scope身份、item首错转换、callback留存、queued/running及公开报告。公开item别名仅在实际scope唯一对应时选择。map listener使用真实callback身份，map SDK故障发生于原enterVendor前。Rich匿名timer沿原创建入口登记和故障绑定，Carousel按实际实例字段观察。
- map500ms只执行首次prepare，在原timer已登记而回调尚pending的窗口退役。公开ready尚无handle时，从生产已登记的preparedComponentCleanup只读取得原dispose闭包，执行真实卸载并等待原prepare拒绝，transport限制随报告保留。
- FOREIGN捕获非空真实renderer身份，原activeKey悬空和同owner W17断言保持。
- wrapper及Thin late-ready按真实handle绑定原WeakMap record，读取原round、invoke、handleEntries、report、childReport、terminal与原闭包留存。before-effect故障位于真实retirement invoke中的helper调用前，handle.dispose进入另行记录。
- Thin native按首次实际timer或reject函数身份固定target，后继不同timer和null optional no-op单列。receiver按原unregister闭包身份注入，分别读取生产字段、emitter登记和其它真实handle进入。

## 实际运行结果

最终r004＋测试r009的22条有界原轨迹全部execution ok，即装载和运行成功。结果保存在`source-r004-retirement-final-r001`。

| 选择 | 实际行为 | CLI退出码 |
| --- | --- | --- |
| S049-RESOURCE-WRAPPER，10条 | 8条handle退役通过，2条receiver失败 | 1 |
| S049-RESOURCE-FILTER-RENDERER，6条 | 2条late-ready通过，4条native失败 | 1 |
| S049-TYPE-STAGES，6条 | 6条通过，阶段混用唯一诊断与放宽约束负控保持 | 0 |

此前r004＋测试r007/r008的有界代表同时确认S2 scroll、mouse与observer、picture carousel、Rich paragraph和两匿名timer已通过。G2 owned／legacy g2-timer与首次map500ms仍各只失败终态owner引用计数1。每次实际生产、测试、argv、fixture、退出码和输出摘要均留在对应执行目录。

本轮147个slot均有实际历史运行原件，逐slot索引为`slot-observation-history-r002.json`，其中每个见证独立绑定其生产与测试版本。跨版本历史保留全部失败、错误和未知，最终同源完整733及147的结果由主任务重放后判定。

四个MJS的最终Node语法和定向ESLint均exit0，记录于`mechanical-r002.json`。三生产模块的观察插桩后parse均通过，记录于`final-transform-r001.json`。这两组是机械自检。

## 当前残余与未知

Thin race-timer和render-error-reject的四条序列中，原target只有attempt1、body0，释放成功0，原应第二次尝试未发生。race捕获Timeout的_destroyed仍为false。此前被累计的第二次调用分别属于后继另一个timer和已清空的null optional no-op。真实目标尚无最终轮，相关全部职责与函数帧引用转换继续保留具体unknown。

receiver的handle→unmount序列已成功注销，但生产unregisterPaste字段仍持旧闭包，终态引用1。unmount→change序列首错阻断原onBeforeUnmount后续handle退役，原unregister只有attempt1、body0，旧登记加字段引用2，其它handle未进入。两条原失败保持。

G2 g2Timer及mapTimer的实际清理与预算已满足，原词法字段仍持同一已清理Node Timeout，终态owner引用1。该Node对象事实、浏览器number句柄与真实堆内存影响分别保留，当前未执行浏览器堆测量。

完整Tiny Vue、真实浏览器交互、SDK初始化、vendor内部引用图、完整733同源匹配及独立Validation尚待后续。部分单trace的overall为not_observed，含义是本条政策见证不足，其当前序列可同时行为通过并返回0。原政策分母保持。

## 自验修正记录

首次G2 normal隔离树曾因macOS路径归一化失败，修正tree.resolve后重试，原失败保留。补充非干扰运行曾拼错两个trace ID，入口均exit2拒绝，正确ID重放通过。机械检查和补充parse命令曾有cwd／相对路径不匹配，纠正后最终命令全部exit0。第一次补充保护脚本误指fixtures位置，修正为原测试目录后完整保护匹配。语言门首次因verdict字段分隔格式未匹配被拒，修正后通过，原输出保留。

原Thin driver累计后继与null调用的缺陷已在r008/r009按实际资源身份修正。r007原观察留在过程历史中，修正后同target未重试的真实失败进入本轮发现。此项修正同时撤回了把早先native attempts2／body1解释为同资源重试的依据。

## 保护读回与验证交接

旧production-observer-output-r001的56文件、九只读测试、Runner、controlled-clock和fixture全部匹配冻结摘要。实际物化为89／733／147／51，原冻结输入摘要匹配。所有已结束隔离执行的source_drift为空，自有临时树已删除，本lane无活动运行句柄。最终14字节匹配r009快照，保护读回见`final-readback-r001.json`。

五件为本handoff、results、baseline-bindings、candidate-files和finding-dispositions。完整diff、逐版本快照、147实际观察索引、类型结果、保护读回和真实失败均在本输出目录。后续由root路由上述生产残余，固定下一生产版本并与最终测试快照匹配执行，再交独立Validation。原CR/QAC与Session/Goal关闭集合保持。

Closeout language verdict: PASS（中文收尾语言门通过，执行记录保存在本目录language-gate-r003.json）。
