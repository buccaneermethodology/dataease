# S049 正式测试实现与未修基线RED交接

## 原目标与本阶段授权

用户授权执行DE-QUALITY-001，并要求先核实原审查及指令。S049仍负责CR05/07/11/13、QAC04及QAC06/08相关贡献，完整24CR/11QAC与固定七Session顺序保持。独立第3轮已消除语义阻断，唯一机械argv修正完成并经root确定性读回后，方可消费匹配test-harness-only准入。生产修改须在正式RED经独立核对后另获匹配准入。

本阶段只实现正式测试harness、冻结fixture的派生输入、测试runner/重放与现行c2版本入口。所有src生产源码、后端、XPack、原冻结设计/cases/审查/历史报告/S048测试资产均只读。Builder不得修改oracle、case身份或错误指纹求绿。root承担控制与收尾，Builder交候选及证据，不自报独立验收。

## 固定设计与执行分母

设计以design-r003为语义来源，cases-r004为两处机械argv修正后的正式冻结输入，source-trace-r004与机械读回绑定实际SHA。沿已冻结纯物化规则读取733轨迹、50fixture、89原case和147资源slot及50c2演进，逐条消费id/case/fixture SHA/步骤/观察/argv。数量以实际冻结包校验，不能用数量代替覆盖。

case输入只在设计端物化，harness按物化值创建真实初态并读回，禁止按case名称再覆盖library/dirty/saveActive/dataPrepareState。PREPARE-OFF与UNMANAGED按冻结no-op轨迹观察写计数0。当前正式执行数0，政策探针与旧5设计RED只作背景，不能替代本阶段正式证据。

## 真实入口与可信反例

复用已有Vue/Pinia/原SFC编译与S048真实Store loader的可靠实现，保持旧资产原字节。通过wrapper原setup/接收请求、真实dvMain/snapshot/owner、实际renderer prepare/dispose、真实clipboard/receiver/user.clear观察调用链。API、SDK、DOM尺寸与editor可用具名seam，生产控制流/Store/snapshot不得替换成简化模型。AST仅用于明确暴露/注入，记录原源码SHA、唯一锚点、无故障对照和真实注入命中，不能把生产函数改写为新算法。

对前后写、恢复自身异常、外部action/watch前后顺序、先ACK后补偿及后ACK的真实digest保护，分别观察实际值/引用/自有键/保存事实/dirty代次。真实资源先实际创建和登记，再逐slot注入，观察后续释放、失活与晚到、parent/child两顺序、两轮预算和完成/partial/unknown报告。vendor入口throw、SDK体、before-invoke及实际完成分轴，不能凭harness知道未delegate就允许生产不安全重试。

正式基线RED在未修src实际字节上运行。每条轨迹分别记录contract/execution/behavior与指纹，原来已成立正例可pass，成立缺陷需要业务断言fail。模块/新API缺失、未知mock、loader/fixture错误属于execution_error，修harness后再跑，不能签为可信业务RED。针对未来新内部API，应先从已有真实入口观察原行为，不以函数缺失替代反例。确有冻结包无法执行的语义歧义反馈root并保留原分母，Builder不得自行改预期。

## harness、runner与重放质量

每案/每run独立tmpdir，finally恢复globals/descriptor、卸载组件、清理timer/listener/observer/module cache，主异常与清理异常分别保留。未知import fail-fast，故障前后无全局污染；并发双run、加载/断言/报告失败及遗漏/重复/未知trace负控均须有效非零。禁止预期值自断言，故障测试应证实实际observer能捕获误植Store/快照/请求/资源副作用。

当前53入口与52原前缀path/argv/顺序及S048无参validateInventory返回57source契约保留。新显式s049-v1扩展与现行c2版本报告清楚列源版本及新旧映射，旧extensions_r001字节/hash保留，新扩展独立验证。旧c2冻结原件与historical-r003归档源码绑定，新版本按32正常/18故障演进。受影响README只加必要当前入口/历史回放说明，保留历史事实与证据。原39/184、40owner/7shape/9演进和4负控完整纳入回归责任。

重放包应包含实际需要的ignored源码、cases及harness，完整列来源/版本/依赖与输入，不能靠本机绝对路径。沿S047既有create-replay协议增量维护，保留旧输入及历史runner。新测试主入口可按--case/--trace执行单条以及全registry，实际命令与fixture/源SHA进入结果。

## 验证、交付与下一步

使用当前已安装依赖，类型/lint按本阶段实际测试写域定向选择。保留全Vue TS6504、allowJs OOM和外域carrier既有限制，避免重复OOM或改全局配置掩盖。阶段类型反例独立列明真实诊断与目标约束，结构缺项不冒充业务RED。

交付harness源码/精确输入和实际diff、逐733结果/执行错误与业务指纹、负控/清理记录、定向检查、未修生产SHA读回、重放输入及candidate manifest/handoff。原src与冻结输入必须零漂移。有效RED及执行正常性由独立lane核对，之后再冻结本阶段测试字节并给生产修复准入。本阶段既有正例/RED或Builder自检均不关闭CR/QAC/S049/Goal。
