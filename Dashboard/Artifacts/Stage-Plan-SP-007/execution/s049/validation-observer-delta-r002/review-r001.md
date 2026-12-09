# S049 OD三组修正的第二轮独立Delta

## 裁决

本轮裁决为 **partial，原三组修正已有有效增量，仍有一组源码形式映射阻断**。当前六条相关测试应完成最小修正及明确Delta复验，再由root授予S049匹配生产修复准入。该结论针对当前测试接线，保留原已有可信生产反例，不把未来API缺席或未完成产品验收自动设为生产前置。

承接本人完整基线及observer-delta-r001快照，原三轮架构预算和身份保持。接收卡 `SP007-S049-VALIDATE-OBSERVER-DELTA-r002` 的canonical SHA为 `cc0302e24e8f9b46c119c8788d0d1e2954dbfeaca30cd0e8836eaac93abc2f65`，开始复验通过。原89 case、733 trace、147 slot、51 fixture、expected、fixture摘要、argv及顺序均逐值保持。原24 CR、11 QAC、七Session、10/24及QAC02状态保持。

## 候选、执行与复用的真实来源

精确归档SHA为 `d41e93d263bb366d784c962c27a6fbd4c8a0573b083f6edbc94eabaf31782214`。独立安全解包并逐2545文件核manifest，全部匹配。相对0106fa最终包仅六个S049文件变化，2539文件完全相同，无新增或删除。12条候选源及原生产、输入边界保持其显式摘要。

root后补的21项固定交接逐SHA核对，漂移为零。绑定文件SHA为 `e4839ea72cf0e99c1f2185b97a30e6a5b73a677baef1877eb57118e04081addd`。handoff、results、dispositions、manifest、两份完整command及stdout的明确摘要已纳入最终read manifest。

本轮实际重新执行的是完整S049入口一次及原限C2一次。其余52个旧入口复用上一6dc738实际完整54中的exit0证据。独立逐入口核源码、argv与2539保持集合，Node及声明依赖版本/路径一致。逆向扫描只有C2是S049可执行调用方，另有inventory/replay元数据引用。C2已经实际重跑，未发现需要补跑其它旧入口的实际影响。本轮没有重新执行54，也未把两次不同版本的行累加为新的单次54。

完整733 run为 `241dfb5b-7f0b-47cc-b474-2f20648efcf7`，测试源指纹为 `08406ca5384c7e66f3dd9891d532100f83e51ecd0405a461377be9a4a5cd5caf`。实际851.922362秒，Runner施加1200000ms/268435456B，exit1，error/signal为空，stderr为零。stdout为154968276字节，SHA为 `927f94e5bbd9594b9c0c3915703fbf0429ffe719062420de3a017aa70be422b8`。

733条全部execution ok，报告分类为94 pass、421 fail、218 not_observed，6阶段类型和4匿名timer结构缺口包含于unknown，source_drift为空。身份、run/source、fixture及argv均独立匹配。21822条source_refs、87个唯一路径全部与独立冻结树或显式已有依赖匹配，421个actual fingerprint独立重算全部一致。421是驱动分类数，仍需按原始反例、入口层级与具体谓词理解。

C2原120000ms/16777216B捕获9597164字节，23.987460秒，exit1、error/signal为空，stderr为零。86条全部execution ok，36 fail、50 unknown，与本次完整733对应86行逐身份、执行、行为和violations一致。两次运行前后均各有2545项源列表，全部匹配精确归档。

## OD三组修正的独立复验

### OD-F01 timer原态

新generationState捕获timer身份及running/destroyed标量，compareGeneration使用捕获值。独立复用原真实G2 SFC对照，capture时timer运行，clear同一timer后身份保持、destroyed为true，比较返回false，running及destroyed_state违例均出现。原可变before对象导致跳过检查的问题已消除。

Builder枚举8类实际prepare状态，4类创建了运行timer并完成同identity clear拒绝，另4类仅贡献当前未创建运行timer的条件边界。此区分已核原控制及源接线，不从空数组every推断负控完成。原24项整代normal/dispose/replace和picture九项/四实际负控的代码路径保持，新增unknown状态不会伪装为已观察通过。

### OD-F02 有界政策收集

独立运行有界终态、超预算、终态仍有待恢复项、明确无界调度和缺证五种机械输入，得到pass、fail、fail、fail、unknown。1坏加23好见证的同源收集仍fail，原存在性收集不能掩盖违例。无条件抹除infinite_recovery_promised actual的不可达路径已消除。

这些是helper合成控制。24条真实U02仍缺同资源预算、终态与待调度量的联合事实，recordBoundedRecoveryCheck当前没有被真实driver调用。当前代码明确记录该缺口及未来具名入口，不能把机械可达性当作生产政策GREEN。原once正常返回和vendor内部异常政策继续分轴。

### OD-F03 语义映射与层级

独立G2正向的customFilter已由canonical_filter具名check接回并通过。POST old-first的cleanup_errors已经接回真实report检查，保留实际旧node跳项/报告违例，未因别名修复改变生产结论。完整8个POSITIVE通过，6个POST仍保留实际失败。

wrapper candidate重放仅保留真实unhandled rejection违例。delegate/body/SDK计数单列，未来item的释放成功、预算和精确尝试数透明unknown，原包装幂等返回没有继续当成两次实际释放。

query、DEV、negative-controls和regression共享表按variant及同源矩阵接线，当前未创建的其它variant不再自动成为本条业务失败。仍有下文源码形式映射问题。owner/recovery复合义务、阶段类型和未来item/report保持其真实未验状态，没有把原358/116标签总量计为现行缺陷。

## 当前唯一集中阻断

### S049-OD2-F01 来源字节与字面布局被投影为业务

影响范围为5条DEV权限variant及1条metadata-mismatch，共6条原身份。

`wrapper-traces.mjs:2230–2254` 把两个允许修改的生产文件旧SHA保持作为capability_boundary_sources_preserved，再由 `observation-evidence.mjs:384` 映射成原deferred_modules_wired谓词。独立在自有tmp仅给useChartFilterCopyMvp.ts末尾追加注释，实际all-allow dispatch保持1，原case从pass变fail，新增capability_boundary_sources_preserved和deferred_modules_wired违例。原字节随后恢复。

`wrapper-traces.mjs:2325–2338` 使用字符串indexOf判断身份校验先于metadata读取。独立仅把同一表达式 `response.id !== wireRequest.id` 增加一个空格，程序比较语义与顺序保持，实际两次均返回paste_response_invalid，但新测试把response_identity_before_metadata_check改判fail。原字节随后恢复。

最小补丁和前后完整结果分别在 `comment-only-control.patch`、`source-comment-control-r001.json`、`layout-only-control.patch` 和 `source-layout-control-r001.json`。两者都属于来源/实现位置映射问题，不能据此确认生产接线或执行顺序出现业务缺陷。可修改源码也不能因此变成不可变测试前置。

原deferred_modules_wired主要承载Goal的非扩范围约束，即本轮不自动接入延期模块。最小正确见证可以由实际source/diff/接线审查绑定，所选运行的模块、调用、能力分派及permission请求只贡献相应层级事实。两个旧SHA相同只证明该版本事实，也无法单独覆盖其它允许修改路径中的接线。这里无需新增API、全局框架或固定false。

身份先于metadata读取是实际运行顺序义务，应在既有请求、metadata getter或副作用边界观察顺序。来源SHA、源码位置和锚点仍可用于绑定版本和定位观察。定位失效应明确为测试映射未观察并重新绑定，避免添加用户未要求的格式、注释或旧字节保持条件。原expected、ID、非目标和延期责任保持。

## 两项原始投影事实更正

rich-compare的fixture未给resultMode，原驱动以undefined作保留性oracle产生伪fail。新代码在run前捕获真实canonical的all，再与wire的all比较，原expected仍为preserved，fixture未改。独立重放及完整同源query8均通过。该before捕获位于实际run之前，使用的不是事后值。旧targeted伪fail原件保留。

owner40从实际child的40个case_results取数，shape7从identity.api_shape_guard_self_test_count取数。evolution9来自S048-QUALITY-EXTENSION的dependency-evolution-positive-and-negative子轨迹。独立读回九个固定fault身份，均非零且有EVOLUTION/ENOENT错误，normal exit0、case_count40、creation_regression exit0以及historical RED拒绝均匹配。它们是九个拒绝试验，39 case/184轨迹另行保持，未取最后九行或改称九个独立业务case。

## 剩余义务及阶段边界

本轮Node层仍有5项test_observer_missing，分别是TYPE-SWITCH的完整legacy模板后继renderer，以及4条slider释放故障未到达后的新代观察。slider已有正常处置后同identity callback保留、匹配remove零次的有界证据，故障、重试和故障后新代子义务保持待验。通用未观察分类覆盖了slider专用release_fault_not_reached的细分类，但unknown状态没有变成通过，应按实际阶段解释。

4条匿名timer、6条阶段类型、owner/recovery联合事实、未来item/report、vendor私有持有图及内部完成均保持原义务。真实U02预算/终态/调度缺口与本轮源码形式误判分开。缺未来结构本身不循环阻断已证缺陷修复，当前源码形式测试错误需要完成上述有界修正。修后按明确Delta复验实际影响，无需重开架构或无差别长跑。

原真实采用中断、通知中断、部分清理跳项、正常缺解绑等反例继续支持相应修复方向。S049及原QAC的关闭仍需生产实现和同身份回归，S053浏览器、保存重开、DEV49及最终产品责任继续按原合同承接。本轮没有执行浏览器、真实服务、业务数据库、真实权限或Git写操作，没有安装依赖或扩大产品范围。

各89 case和147 slot的实际分母、状态及未验原因在本目录决策表。原报告、失败、139分区和历次完整运行保持。最终read manifest绑定全部原引用、21项后补固定交接、两次真实命令与本轮独立对照。原CR/QAC/S049/Goal均未关闭。

Closeout language verdict: passed（报告中文标题和有界裁决完整，英文状态已给出中文含义。）
