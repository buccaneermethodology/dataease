# S049 测试观测器集中修正候选交接

## 当前交付状态

本轮针对DE-QUALITY-001 / SP-007 / S049筛选粘贴可靠性测试，消费完整独立反馈F01–F05与N01，集中修正现有测试观测器。当前交付状态为测试修正候选及未修生产基线观察，后续独立Delta、生产准入与CR/QAC/Session/Goal裁定由root承接。驱动输出中的失败数仍需独立核对其可信违例与适用范围。

当前有效卡为 `test-observer-repair-package-r002/card.json`，canonical SHA为 `6fb8e5a8107c0a17a665fff84952a09973c176039f37e2d87313aa3463832a56`，已复验卡及builder admission。执行目标为 `repo://dataease/SP-007/S049/test-harness`。

## 最终候选与真实运行包

完整运行base归档为 `candidate-source-r001.tar.gz`，SHA为 `6dc73862d1e1dd36327d3bc7f873bbbf1f5e545ba6f59b8de83c5896c0bccbae`。本任务唯一一次完整默认54在独立解包树 `/private/tmp/s049-observer-frozen-qar1uesc` 执行，只链接显式既有node_modules，2545文件在运行前后逐项SHA匹配。

最终交付归档为 `candidate-source-r002.tar.gz`，SHA为 `0106fa4f332fe12176d98bdbb0eb893db4acec452bdf30f9de322b383f2ffbcf`。完整运行自然结束后，按root明确指示应用README单行文案补丁，解释单trace局部退出与完整维护入口政策覆盖。最终包仍为2545文件，与已运行base逐文件对比仅README字节不同，2544文件完全相同。全部可执行源码、冻结输入、类型和Runner均有逐文件等价证据。最终归档已独立安全解包至 `/private/tmp/s049-observer-docs-final-sjpw8qld` 并逐2545 SHA核对。

完整54/733运行仅绑定base，最终包通过文档覆盖与该运行关联。复用依据见 `docs-overlay-verification-r001.json`、`readme-local-cli-docs-overlay-r001.patch`、`replay-manifest-r001.json` 与 `replay-manifest-r002.json`。最终文件索引使用 `candidate-files-r002.json` 和 `stable-source-bindings-r002.json`。原 `candidate-files.json` 等八份独立审查已绑定原件保留原字节。

## 冻结分母与来源保全

| 对象 | 完整分母 | 本轮覆盖记录 |
| --- | --- | --- |
| case | 89 | `results.json` 的cases |
| trace | 733 | 同文件trace_results及原始完整stdout |
| resource slot | 147 | 同文件slots，逐slot关联trace及未验谓词 |
| fixture | 51 | 同文件fixture_ids及逐trace SHA |
| resource域trace | 377 | 同文件resource_domain |
| 默认入口 | 54 | `suite-default-54-r001/suite-results/results.json` |

r005 registry canonical SHA为 `fc6397e94f7987168b47a1a628a69f403168cb48e91bd868dca99d30196d72c3`，fixture canonical SHA为 `24cdb97ce552b8e63df24b1a3f7350585cb85e16ed673ad521d699450b4f5e5e`。真实父输入为cases-r002，父SHA为 `02003e36d1ea7a4dbd7e58d75c3b2b1aea31d79249fb20ef5b3d62e3f4d9924f`，r004继续作为谱系比较。源码初始与最终读回均核2331生产源、28生产摘要或缺席哨兵、39冻结引用全部匹配，详见 `baseline-bindings.json` 与 `final-source-readback-r001.json`。

## 唯一完整默认54的实际结果

运行从 `2026-11-16T19:55:22.248360+00:00` 至 `2026-11-16T20:11:01.889596+00:00`，测得939.360411秒，命令整体exit1。逐54入口中52项exit0，首个C2桥和第54项S049均exit1，所有入口的error、error_code、signal为空，命令stderr为0字节。当前结果源于这次完整捕获。

S049 run_id为 `4311a8c2-844b-464e-b24d-a76a82121d3e`，test_source_fingerprint为 `f09a2e729a6b9dc32871f835981f87abab5c9d425df880b621b9b6b8073a7300`。733条全部execution ok，驱动按具名实际违例分类422条fail、62条pass、249条not_observed，overall_verdict为fail。6条阶段类型结构缺口包含于not_observed。source_drift为空，87项实际读取来源通过before/after核对。

377条资源域中，驱动分类为213条fail、8条局部pass、156条not_observed。此前独立审查保守划出的139条分区，在本轮按相同ID读回为10条有实际违例、129条not_observed。该分区的完整逐ID结果见 `results.json` 的original139_partition。

所有谓词累计3929项pass、933项fail、2997项not_observed。未验原因包括945项production_structure_absent、535项observation_boundary、264项production_recovery_not_reached、358项test_observer_missing，以及条件未触发或本条未创建的政策义务。每项具体原因、适用性、来源入口及后续观察入口保存在逐trace/case/slot记录。机械一致性核对中，predicate fail缺少对应violation及behavior分类冲突均为0项。

C2桥源为 `c1a681914932dd023e24b0845fa870d0c96220291b9f3052dd63b50bde6b3b1f`。本轮原120秒/16MiB限制下真实捕获9,568,346字节，86条execution ok，驱动分类36条fail、50条not_observed，业务exit1且无ENOBUFS。F05桥修改由Runner Owner提供，本轮只读集成。

完整同源政策覆盖中，8项timeout矩阵均pass，5个vendor内部异常政策及4个其它条件政策共9项not_observed。真实vendor body/error与生产终结报告的关联保存在policy_coverage，跨trace actual未复制到本行。

## 修正内容及定向验证

F01删除固定completion/report/retry及新代actual，逐谓词输出三态，具名实际观察与来源指针独立保留。最多两次尝试按at_most求值，精确两次由expected_fault_slot_attempts另行断言。缺生产CleanupReport/item结构、vendor私有图边界与测试观察缺口分开登记。当前序列未触发vendor内部异常时，条件政策保留本条未贡献，并关联同源U02实际异常及生产报告。

F02按family观察真实SFC活性、richtext editor与body/DOM、SDK实例、资源身份和发布副作用。8类family正常、真实dispose、真实replace共24项控制通过。picture两种顺序下各9项正常观察和4个真实变异负控通过，控制共用正式dispatch。原资源登记ledger按身份记录释放尝试，零直接引用仍保留嵌套vendor持有图边界。

F03的八wrapper轨迹记录delegate已经进入、原dispose body尚未进入，未来cleanup item入口保留结构缺席。renderer原表达式外注入只贡献原API进入前的证据。未来item/retireNode计划API出现后，沿原ID接入其实际边界。

F04的8条生命周期在原事件中真实注入清理异常并逐身份记录异常后的释放尝试，完整运行分类6条fail、1条pass、1条not_observed。22条timeout全部execution ok/pass，真实安全deadline执行deadline-1、deadline与晚到无发布，S2原500ms debounce和SDK异步继续实际调度。52条U01为49条有实际残留违例、3条not_observed，未到达恢复的补偿预算、继续补偿和主错/补偿错分离等子义务逐项保留待验。

TYPE-SWITCH完整legacy模板的后继renderer尚未真实挂载，作为test_observer_missing保留原义务，由后续真实模板挂载入口承接。当前允许部分序列已经获得证据，同时在完整包中保留适用未知和整体政策缺证。

N01使用实际具名违例集合SHA生成actual_fingerprint，冻结合同标签单列，expected_label_match为not_comparable。direct predicate fail传播与三态机械负控通过。

定向ESLint和git diff --check退出0。Runner维护入口退出0，Harness8条和Version1条均pass，6条阶段类型轨迹为结构not_observed，identity原负控pass。定向36代表、22timeout、24U02、52U01、86当前C2等原始运行均保留，最终统计统一来自上述完整733。详见 `maintenance-targeted-r001/results.json`、`runner-maintenance-r001.stdout`、`family-controls-r002.json` 和 `mechanical-controls-r001.json`。

## 局部CLI与整体政策的实际语义

`local-cli-policy-r001.json` 记录同源base实际命令 `node tests/quality/s049-paste-reliability/check.mjs --trace S049-U02/first-party-composite/normal-api-return`。该序列exit0，behavior为pass，behavior_scope为current_sequence_only，overall仍为not_observed，policy_unobserved为10，execution_errors为0，source_drift为空。完整多轨迹维护入口将政策缺证计入非零退出。本轮README文案覆盖已精确表达这两个范围。

## 历史失败与后续核对

旧完整归档 `1ed903d5f86ff5558ea3b93c6d40c0f159e00f134f7f60bed485f75ef10b6a23`、两次旧完整733、旧桥ENOBUFS、r001 partial和所有原始失败继续保留。旧588为producer分类历史，独立审查已经否定其全部可信的主张。本轮完整结果另行绑定当前run及源码。

本输出中的resource-partition-r001同进程尝试在整体JSON序列化时触发4GiB heap OOM并exit134，progress到377仅为诊断进度，stdout为空且没有完整结果JSON，未据此计377通过或分类。后续采用正式入口的逐trace独立child。family-controls-r001的S2 slot选择和Thin卸载后snapshot错误、timeouts-r001的旧evidence分类不一致均保留原件，修正后的证据分别见r002控制和当前完整运行。

逐finding处置和原义务后续入口见 `finding-dispositions.json`。后续独立Validator可同时核对base完整执行、最终docs-only候选、全部原findings与原89/733/147/51分母，并区分生产结构、vendor图边界、观察缺口及可信业务违例。当前生产修复的授权入口与正式结论由root处理。
