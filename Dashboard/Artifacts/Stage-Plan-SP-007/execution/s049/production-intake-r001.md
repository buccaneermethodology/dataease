# S049 生产修复准入核查

## 当前判断

原目标继续为24 CR、11 QAC与七Session。S047/S048已独立收尾的10 CR和QAC02保持。S049的CR05/07/11/13、QAC04和贡献QAC06/08进入生产修复，当前未关闭。用户要求先核实再执行，沿当前源码与调用方判断，不能把旧报告或测试fail总数一律当生产缺陷。

当前2331生产源、28候选摘要或absent及20最终交接摘要逐项匹配。source-form独立验证pass_with_findings，唯一OD2-F01解决，支持准备匹配生产准入。原pre-review-r003的测试阶段前置已有独立RED核对和观测器修正支持，无新架构审查轮。

## 允许工作与冻结边界

按design-r002及design-r003覆盖的最新规则修复采用有界恢复、按项有限清理、通知容错和局部协调/能力来源。28生产路径为候选上界，只修改确有依赖的路径，三个拟新增文件仍按实际需要决定。旧设计r001被r002/r003替代的多checkpoint API、无限恢复或普通重复dispose禁止重试规则不得复活。

原89case、733trace、147slot、51fixture、expected/ID/argv及全部历史证据冻结。所有测试和Runner源码本阶段只读，实际新接口需要适配观察时先报告准确shape及影响，由root登记独立测试适配任务，生产修复继续推进自身可独立部分。不可为兼容测试源提取布局而扭曲生产结构，不把新API缺席当业务RED。六阶段type与未来item/report/recovery/legacy/slider等原义务保持。

采用恢复保护G-OWNER/G-SAVE/G-WRITE。snapshot第三个内部token可选，全部两参旧调用兼容。保存事实不回滚。按r003核实先ACK后补偿的真实文档变化标记。watcher使用逐写投影许可，不豁免整个operation。每项资源最多两轮，vendor内部异常维持partial_unknown，终结释放本地强引用。通知与报告逐项隔离并脱敏。

DEV非扩范围源约束仍须按最终实际diff/接线独立复核。原S041–S046、未接线候选不接产品、SymbolicMap已有Handler+H2及历史真实库证据边界保持。数据库/真实权限缺口留S053评估。

## 交付与验证

Builder先复验卡、准入和baseline，读取真实调用方再实施。按最小依赖切片自检，运行当前能兼容的定向同身份测试与原回归，不默认重跑长733来发现同一缺observer。运行指纹、具体argv、退出码、环境/来源及未观测逐项保留。需要完整执行时使用原20分钟/256MiB并完整捕获，不能把上一个版本的运行称为新源码执行。

交五件handoff、results、baseline-bindings、candidate-files、finding-dispositions及完整实际diff、测试适配需求、公共接口调用方兼容说明。只能声明生产候选及实际层级的自验，独立Validation和最终Dashboard/BDD由root继续。无安装升级、Git写操作、启动服务或业务库操作授权。
