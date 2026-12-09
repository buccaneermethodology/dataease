# S049 生产r006、资源观察与旧入口兼容接续

## 当前目标与继续条件

DE-QUALITY-001 / SP-007 active，无预算。用户先要求核实原指令/报告/Agent判断，再执行。24CR、11QAC、S047–S053七Session固定顺序保持。S047/S048累计10/24与唯一QAC02关闭，S049仍在推进，S050–S053未启动。最新receipt-r051为valid/CONTINUE/final_allowed=false。不能在本阶段最终partial收口。

authority-root-r001.json固定SHA为42cd0d50c56bb46e5674f8f7d1e9b2a9da05e767d554790a1527d2477fbdc088。恢复先核get_goal与真实工作区，再运行Stop Gate并继续首个就绪入口。主仓库HEAD仍b7edf94903f4b26d5124294ee51febb5ca1135a5，分支pr@dev-v3@update_sge_governance_skill。其它任务.codex/skills修改保留。

## 最先收取的运行与任务

root完整r006/r009的733正在执行，unified exec session为34467，目录production-full-r006-r001。不要重启或因无输出认定结束，先poll同handle。该树绑定完整2334生产和14测试，选择原733全部ID，1200s/256MiB上限，run.py在finally删除其自有临时树。当前结果尚未出来。

旧root两个运行已经结束。production-full-r004-r001的handle9453与production-legacy53-r004-r001的handle36387已终态，两个临时树均删除、source_drift=[]。完整r004为733已尝试，697execution ok/36error，636行为pass/50fail/47待证，run29085fd2-55ab-479d-925b-211a71e059c3。原53为43通过/10失败。原始失败与diagnosis-index-r001保持。

/root/s049_builder现在是旧回归测试维护角色，生产全部只读。唯一包legacy-regression-package-r001/prompt.md，canonical card SHA481d8cb5c04a168cfb6efe1a3eb28a92144a9c2329ac954b0905b3003c92b38f，准入legacy-regression-r001-admission.json，target repo://dataease/SP-007/S049/legacy-regression-adapter。六列明旧harness与必要s049-legacy-regression支持目录、新legacy-regression-output-r001可写。G2纯check/reentrant两原文件暂只读。其旧生产r006任务已完成停写，禁止用旧生产写域继续实现。

/root/s049_runner_builder的lifecycle-observer任务刚完成停写。其最终五件待root重算读取。该lane最终r006/测试r009有151个不同原trace全部execution ok/behavior pass，C2 90条exit0/overall pass/政策缺证0。其余61条逐序列通过，wrapper/Thin各case CLI exit1为所选集政策缺证，保持原件。下一步root完整733收全同run政策，不把151跨run合并成完整GREEN。

/root/s049_validator正在八条历史oracle候选独立预审。唯一包legacy-policy-pre-review-package-r001/prompt.md，canonical card SHA6b27d8b341f11b6ee4843c10ea908d2675b885b67f6bc232d8d64f3dd2362f6c，仅validation-legacy-policy-r001与自有tmp可写。四件尚待完成，先收集中意见。

## 完整生产r006已经冻结

production-lifecycle-repair-output-r001/五件全齐，作者已停写。完整归档production-candidate-source-r006.tar.gz SHA c72edd3fbb614fe6c823ac86731b6a07013f74ce3504b4e535d2124ea9e5d566，2334源，指纹a24866c8513ced7af109d6d488219f3577b680256d811166d1816ef32f0362ba。root已逐2334与主源、245最终绑定输出重核匹配。final-readback SHA3c9465b06a14a1ba4b1ab175427a68ef3d8ea4b4b9c219289fab99e9c58a8db5，bindings SHAb90565dd1eb7c82a6c90e8145a41f42192ed9b477705b025fcc567575cf816e9。

相对r004实际5/6路径变化，cleanup模块保持。最终最小diff是lifecycle-repair-r002.diff（375行），完整candidate-full-r006.diff为3410行/原22路径。lifecycle-repair-r001.diff属于provisional r005，不能误当最终diff。provisional r005原件与83行r005→r006差异均保留。

r006实际补齐receiver逐登记scope与registered/off顺序、Thin逐prepare的settlement/timer scopes、G2/map活动句柄/observer detach、query debounce/off隔离、post-adopt脱敏反馈、地图refresh新chart与旧bridge所属关系、G2 scope.instance稳定T/identity及Error[]/重入多代drain兼容。Thin持续reject故障时保留原12/32s deadline，真实Promise settle后才退役timer，避免新增无界等待。

原96轨迹在最终r006/r009源上行为全通过。38实际生命周期方法、8helper兼容、29核心、11退休控制通过，22路径syntax/eslint/diff check0，四入口strict0，owner图仍仅原TS7016/TS2790两项。原23helper为19pass/4事件差异，10reentrant为6pass/4事件差异，原文件/失败保持，Error[]等非事件兼容已恢复。

## 最终资源测试快照

lifecycle-observer-output-r001/lifecycle-observer-tests-r009.tar.gz SHA928bd36d453bcead4320ce3a18f80f9b4e3703262e5e686e5ef47fe67bbcd9d3，14测试。它和更早observer-repair-output-r001的r009不是同一包，后者SHA为bed50a4b，不能混称。当前root完整733消费的是928bd36d这份。

本lane最终六路径1178行diff，final-artifact-bindings-r001.json SHA3671079ac700370a1b1da88949639f5eb21a54a167315a23adcc581a396177ab。源已停写，旧261/原56输出、另八测试、Runner/clock/fixture保护匹配，14源与归档一致，临时树已删。root还须重算五件最终绑定。

重要观察纠正均有原件。Thin的后继timer与null no-op不再计为旧target重试。首次map快照与同scope终态分别记录。C2按真实currentPrimary/SDK调用栈/父子scope/errors绑定，历史exhausted_before_effect仅由raw exhausted/callEntered=false/attempt2及同item两次before-effect联合投影。LIFECYCLE原合同未指定SDK故障slot，root核cases/steps后选择真实s2:debounce，要求非空实际后续资源。TYPE从原wrapper renderer完整区域AST编译，同Vue、原props/ref、真实S2挂载，实际ChartLibraryType枚举提取修正继承空边界。当前证据仍为Node源码片段/实际SFC层，浏览器及完整SDK另属后续。

## 历史八条G2政策拟稿与独立预审

legacy-regression-output-r001/legacy-policy-proposal-r001.json已经root按字节复制冻结为legacy-policy-candidate-r001.json，SHA31b7d8eed3a3e58f30d3296ab36546643f0f0f8d6d59de8e67fb4b608cc0dc12。原23/10/18分母、原oracle/fixture和两原测试源SHA保留。此文件仍为候选，不能直接作为已批准当前oracle。

独立validator已先冻结推导再做r006方法控制。HV003总old2/inner4/deep8/outer1/destroy1成立，但原候选closed返回/晚到通知的描述性字符串不足正式oracle。其最新独立消息给出返回完成顺序[]、[]、[]、[Edeep]、[Einner]、[Edeep]、[Edeep]，raw通知五批[old,inner,deep]、[deep]、[inner]、[deep]、[deep]。HV002/008/010无closed新增登记，late通知应空，初始各一批[inner]；HV008 reporter Error仅进入返回Error[]，HV010 setup结果cleanupErrors=[inner]。以最终独立四件为准，勿只凭这份转述维护oracle。

收到预审后让Builder出集中r002拟稿，root另冻不覆盖r001，再独立Delta。正式当前contract须固定精确身份、错误、阶段/偏序、预算与反例，保原非事件断言。原两测试文件获得后续匹配准入前保持只读。不要靠抄actual、同名事件去重、修改历史JSON或跳过case求绿。原架构三轮预算不重置，这是当前oracle候选的独立审查。

## 旧六harness维护进展

原53中C2派生失败由资源lane修，check-harness派生失败随paste修。旧六入口为maps/check-dot-loaded-r001、maps/check、paste/check、renderers/check、tooltip/check、g2-render-ownership/component-check。

Builder已接真实cleanup/Carousel/owner/coordinator依赖，未知import拒绝。paste原assert全部通过；renderers原120s挂起解除至2.5s结束，仍在补有据host端口。component-check需保留原受控enqueue/dequeue/lookup时序，用真实cleanupForChart/cache/scope承接新API，不能用noop。该lane最终快照与五件尚待交付。

## 其它限制和最终披露

无安装升级、Git暂存/提交/推送/发布或擅自服务/业务库操作。必要后续验证按实际隔离条件与既有执行授权安排，不能将阶段卡的限制扩大成永久无服务禁令。SymbolicMap已有真实Handler+H2及历史真实库证据，S053核具体DB/Provider/权限缺口，S041–S046延期保持。没有Session registry工具，不声称程序化注册表验收。

最终交付须再次说明生产r001曾提前消费未完成formatter旧tmp覆盖晚近改动，已按固定保全来源恢复并全量重验，原format-recovery-r001/record.json保留。root一份未派发准入草稿曾误指Tiny专属review，派发前改原完整预审并保留admission-correction记录。各fixture/observer误判与范围上限保留在对应交接中。

个人memory仅只读使用。最终末尾唯一citation可用MEMORY.md的本任务262–274行与rollout/thread01a1b02f-dfe1-7b72-b738-2ca0b44692df。当前CONTINUE只能进度并执行后续，不能最终结束Goal。
