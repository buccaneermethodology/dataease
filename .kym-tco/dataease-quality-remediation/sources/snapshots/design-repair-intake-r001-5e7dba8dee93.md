# S049 设计首轮发现的修订输入

## 当前授权与修订依据

当前Goal已恢复active，仍处理原24CR/11QAC与S047–S053顺序。S049设计首轮由独立预审检查全部已登记范围。预审要求修复恢复oracle、adapter完成判定、重试生产生命周期与资源family遗漏。root沿label-layout和G2 resize实际源码读回，确认这些属于已声明范围的漏项。旧设计r001、cases-r001、来源、探针与审查全部保留原字节。

本轮只修订设计，产物为design-r002.md、cases-r002.json、source-trace-r002.json及design-repair-output-r001/。不进入生产Builder，不修改生产/现有测试/历史合同/状态台账。独立预审累计仍为同一S049设计身份第1轮已出发现，修订后进入第2轮集中Delta Review，不能通过新文件名重置预算。

## 需完整处理的四项发现

- F01拆分正常一次故障恢复、补偿自身失败、同步外部编辑/身份变化及save事实变化。明确每个guard和写点的真实所有权，pending/unknown/saveSeq/ACK始终独立。采用有界补偿，继续其余项，主错误及补偿错误可定位，外部状态保留且不虚报restored。此为授权范围内内部工程处理，无新增重载页面或人工恢复产品流程前置。U01据已有AC填写有界可执行oracle，不能统一规定dirty=true或回退外部变化。
- F02依据已安装S2/TinyMCE及其他有限adapter实际API，区分调用返回、已知完成、部分完成及未知完成。顶层retry正常返回或destroyed/removed单字段不足以证明全部释放。明确可安全重试的独立项、完成观察与未知保留/报告，不改vendor，不新增任意第三方内故障最终恢复保证。U02按实际接口事实冻结，原义务仍保留。
- F03撤回把历史c2全部no-retry/sentinel数值当现行硬约束的预设。保全旧冻结证据，列现行回归逐case演进和依据。保持成功项不重复释放、代次隔离、活性失效及错误可定位。给真实owner/调用点/卸载和late-ready可达性及有界终结，避免只有helper能重试、实际生产无人持有的名义方案。无需永久全局registry或人工清理页面。受影响旧测试可设计独立现行入口或明确版本演进，不直接改历史预期求绿。
- F04补label-layout真实first-party根因、owned resize、legacy legend三子adapter、mapTimer和S2结算项等声明family内部遗漏。逐资源slot给path/function、创建与退役owner、fixture/入口、故障位置、case/variant和实际观察。扩展精确候选写域并保留原case身份与有效失败，重新计算实际轨迹数，不以数量冒充覆盖。

## 规模与证据要求

处理N01/N02。优先评估预分配、缩短可抛发布段与安全尾部标记等最小手段，保留journal/checkpoint时给实际必要性及窄接口，不能为33文件候选上界修改全部文件。正式registry每条实际轨迹有唯一身份，复数when展开到明确事件/条件，不把设计数量当已运行数量。

保留原七library及metadata/timeout/DEV边界、S04839案例/184轨迹、当前53入口及原52前缀、原40owner/7shape/9演进与4负控。旧c2按F03显式映射当前有效义务与改变理由。正式RED测试harness阶段须有独立可消费的冻结case/fixture/argv、原生产基线和业务fingerprint，环境错误分轴。完整浏览器/DEV49及原延期仍由后续原责任承担。

新设计必须逐F/N给disposition及来源，保留U01/U02 ID并明确当前oracle来源，不擅删原分母。需要新增极端保证才登记scope候选，已有可逆内部决策按原授权完成，不自动请求用户批准。root已保全33候选路径的HEAD/index/working与不存在状态于baseline-r001；新增写域先核实当前状态并追加新基线，不改旧保全。
