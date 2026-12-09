# S052 B02 业务合同修正候选

本轮只修合同，不运行产品、旧JS、服务或Builder。最大声明是“可交独立第3/3轮复核的Design候选”；不能说产品通过，也不关闭CR、Session、Goal。

原56场景、299迁移、planned case身份与顺序保留。41个MISSING-COLUMNS对象与r003解析后的JSON逐对象精确相等。15个特殊家族的通用type/ID/threshold/axes/initial_business_views/save_count等adapter来源移至non_normative_provenance；该区域递归禁止runtime读取。真实前置、复制、动作、保存、恢复统一由逐案action_contract给出原源行号和可达范围。expected仍保留数值6761/5093、图片120×80、九项字段兼容、S2分页、日期和历史等原独有业务。

controls的顶层与expected各六role_cases一并移除target_tree=200、clipboard_tree=500、session不变的无源断言。保留角色隔离、reason、按钮、deny优先、全allow copy可用及总0query。controls没有copy/paste/save，也没有树恢复动作；不能借用inflight六案每案copy500的路线。

恢复分两类：原件明确断言的200（角色inflight、S2、save-failure、date语义恢复）保留；empty/field/history/repeated及region仅读重开诊断的绝对恢复常量归入非规范来源，恢复断言改为动作前绑定本fixture服务器last_saved，并在退出拒绝草稿重开后比较同资源同target的type与完整customFilter；不把编辑时200当已保存200。额外fixture cleanup明确属于环境owner，不新增产品断言。

numeric的6761/5093来自既有业务oracle，本轮原JS仅assert阈值/成功，不自称这些聚合数是JS显式断言或当前实跑。图片与symbolic重开仍保留原业务oracle，但上下文、数据和环境必须由owned fixture提供证据。

每案说明如下（行号均对应scenario.source_ref的冻结SHA原件；各原件已完整阅读）：

## OBS-EMPTY-TARGET-NETWORK

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-empty-target-network-r003.js`，SHA256 `fc3b59c875965a8a1c4beddcd1d54ed8d1f80e65ef4a9004f1f4df351e68896f`。

可达范围：主try 35-67；finally 69-88可达。

前置（35–50行）：选择source并实际复制，要求clipboard首条件500；再选target删掉条件使copyReason=empty_source、pasteReason=null。目标历史200不是通用fixture前置。

复制：1次（36–38行）。空目标直接粘贴，不出现覆盖确认；观察query结算、快照窗口与可见dialog采样。（51–67行）

保存尝试/成功：0/0。恢复（69–83行）：原脚本finally退出、丢弃草稿、重开并记录target诊断；未在原脚本断言恢复阈值/类型/clipboard常量。运行时取owned fixture的last_saved实际baseline，不能硬填200。

## OBS-FIELD-COMPATIBILITY

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-field-compatibility-r002.js`，SHA256 `fb808d28deec54ce7aaa3628057b222cd90f728645ee7c9a440f7e2fecffe088`。

可达范围：9案循环17-60；仅51-55分支执行paste。

前置（16–39行）：复制source500后，9项依次改变target字段目录：loading/network_abort/missing_reference/same_name_different_id/different_type/duplicate_reference/malformed_arrays/valid_empty/unreferenced_removed。保留原ID与deType，不按同名替代。

复制：1次（16–16行）。loading门释放前禁用、释放后恢复；其它错误保持原reason。仅unreferenced_removed允许粘贴并确认，实际clipboard应与本次copy一致；每案释放route。（40–60行）

保存尝试/成功：0/0。恢复（62–69行）：原finally退出丢草稿重开target并记录诊断；没有恢复200/clipboard常量的源断言。以fixture实际last_saved观察恢复，九案不新增save。

## OBS-INFLIGHT-TARGET-SWITCH

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-inflight-target-switch-r001.js`，SHA256 `62a8ee9d40fef73503c46e20751aa5fa29080ac5408a45897873ca4b7c1c25b6`。

可达范围：20-34；35是try/catch/finally之后的权限复位。

前置（21–28行）：原目标area200、source500；copy后持有target area500真实请求，pending时切换到source200。

复制：1次（22–22行）。原样继续真实请求，返回后重选原target；旧target完整descriptor、clipboard、session和同区域canvas保持before；唯一HTTP200/code0 wire。qobs在重选后可能reset，不能由null推断失败。（29–32行）

保存尝试/成功：0/0。恢复（34–36行）：原脚本无离开/重开/恢复流程；末尾仅权限设unknown。额外owned fixture cleanup由fixture owner承担，不是本案产品验收动作，不假设重开500或200。

## OBS-MAP-REGION-PROBE

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-map-region-probe-r001.js`，SHA256 `d71930ab5197ce525ab77ff51e109bbbda6f244bb94db8e6b637f4e7c7ad5d64`。

可达范围：209-234与307-345可达；235-306被234无条件throw截断。

前置（209–233行）：原source500/source200与target200经assertTree检查；UI临时切map、配置province与SUM(amount)，打开地区选择器。

复制：0次（234–234行）。234行捕获实际selectorHtml/dropdowns/treeLabels后无条件抛REGION_PROBE_ONLY_NO_SAVE；后面的baseline/copy/paste/save正常路径均不可达，不能新增产品正链。（234–234行）

保存尝试/成功：0/0。恢复（307–326行）：catch内已开始UI修改则取消可见dialog、离开、重开、拒绝草稿并采样last_saved。原脚本未断言该采样为bubble-map200、clipboard=null或dropdown=false；保留实际fixture基线而非假常量。

## OBS-NUMERIC-GAUGE

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-numeric-gauge-r001.js`，SHA256 `b1875a6f61db91ab5c353b902585a9cd77d26ec7bdba30848947edd838f092af`。

可达范围：3-9；s02Select是既有外部helper，类型/数据环境需独立fixture证据。

前置（1–6行）：fixture提供既有gauge类型；脚本先选target检查200并更新取数/截图，再复制source500。类型准备在外部helper/fixture，不能拿通用initial_business_views替代。

复制：1次（6–6行）。粘贴覆盖确认，等实际成功并截图；数值6761→5093与series断言保留既有numeric业务oracle，不把这些数当原JS内显式assert。（7–7行）

保存尝试/成功：1/1。恢复（8–9行）：一笔正常save code0后退出重开并拒绝草稿，记录诊断/截图；成功链保留已保存500，不恢复200。异常只catch记录，没有自动回滚/补save。

## OBS-NUMERIC-LIQUID

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-numeric-liquid-r001.js`，SHA256 `49f5e2439d61f994d4bff5822720403ffe14fb5f9406278ac676e4f04ca81a13`。

可达范围：3-9；类型/数据环境仍需owned fixture独立证据。

前置（1–6行）：fixture提供既有liquid类型；脚本先选target检查200并更新取数/截图，再复制source500；不借用gauge或通用adapter初始状态。

复制：1次（6–6行）。粘贴覆盖确认，等实际成功并截图；保留numeric原6761→5093及liquid series oracle，JS本体不显式assert这些聚合数。（7–7行）

保存尝试/成功：1/1。恢复（8–9行）：正常save code0后退出重开并拒绝草稿；成功保留保存500，异常只记录，不重试save或自动恢复200。

## OBS-PASTE-HISTORY

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-paste-history-r001.js`，SHA256 `7e98cf5028d617c0c5a78599f53c083d09ec7a72ac640ba53b76f80eb30bda20`。

可达范围：3-14；外部s02EditThreshold仅编辑，不证明保存。

前置（4–5行）：原生编辑target为200并更新查询，再复制source。后续redo匹配500；不从通用adapter生成source条件。

复制：1次（5–5行）。paste成功→undo匹配200→redo匹配500；保留200/500/200/500顺序、实际query及截图。（6–8行）

保存尝试/成功：0/0。恢复（10–14行）：finally正常退出、拒绝草稿、重开并记录restored；源无恢复200/clipboard常量assert，运行时读本fixture实际last_saved，不把编辑时200当已保存200。

## OBS-PICTURE-SAVE-WIRE

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-picture-save-wire-r004.js`，SHA256 `39d6930541aec42c5eca1c1b46b7e200752ac00d8beec16471808e15f1cb67b3`。

可达范围：7-19；picture ID在1行独立声明。

前置（1–9行）：复制source500，picture目标检查200；不是普通target组件。

复制：1次（8–8行）。覆盖确认后query成功，必须有可见complete 120×80图片；截图后显式save HTTP200/code0。（10–14行）

保存尝试/成功：1/1。恢复（15–19行）：退出重开拒绝草稿、重新选择picture并记录图像/诊断；成功重开保留已保存500及原图像要求，不另外恢复200；异常仅记录。

## OBS-REPEATED-PASTE

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-repeated-paste-r001.js`，SHA256 `2babb25273b087e1bf3ff217c9c51ff114dcb44cdf28dd91b1711a12f54f4632`。

可达范围：2-14；两次循环4-7，之后才退出。

前置（3–3行）：复制source并assert clipboard500，选择target并记录实际before。

复制：1次（3–3行）。严格两次paste/覆盖确认，各次operationId大于各自实际previous、success；每次query分开计数，不固定1/2；clipboard与本次copied比较。（4–8行）

保存尝试/成功：0/0。恢复（10–14行）：finally退出、拒绝草稿、重开记录restored；没有恢复200/clipboard常量assert，恢复取fixture真实last_saved baseline。

## OBS-ROLE-INFLIGHT-PERMISSION

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-role-inflight-permission-r001.js`，SHA256 `fc993b1e9c83c7cc1a0cd340fa56f19dc228a60f6a08c9b5f0080dfdfa62add4`。

可达范围：20-53六案；54-59显式恢复；finally只解绑和记录。

前置（19–27行）：每个role×deny/unknown共6案均重新allow、copy source500；target必须area200且paste ready，记录本案before canvas/descriptor/clip/session。

复制：6次（22–25行）。每案paste暂挂唯一真实area500 query，pending后改单角色；原样放行HTTP200/code0但必须拒绝adoption且outcome=failure；旧target/clipboard/session/实际canvas保持。DEV端口不等于真实后台撤权。（28–53行）

保存尝试/成功：0/0。恢复（54–59行）：原脚本明确退出、重开拒绝草稿并assert target200、clipboard=null；随后权限unknown，cleanup也无save。这里200有58行来源，不套用controls。

## OBS-ROLE-PERMISSION-CONTROLS

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-role-permission-controls-r001.js`，SHA256 `1835099d8b60104a72693eb64679e8e0bbfc9d07b8723e7d0b7789e5aee0607c`。

可达范围：12-53正常路线；54-60记录失败/解绑；全脚本无copy/paste/save点击。

前置（12–24行）：reload后选target，fieldsReady，所有角色必须unknown，legacy权限combobox唯一。没有建立500剪贴板的copy，也未声明target树阈值。clipboard/target tree只按实际initial采样，不作新增固定断言。

复制：0次（12–52行）。每案aggregate allow后只改单角色deny/unknown：copy/paste reason、两个禁用按钮、其它两角色allow；全allow时copy可用/reason null；混合unknown+deny时deny优先；role窗口总query0。没有copy/paste点击。（25–52行）

保存尝试/成功：0/0。恢复（50–60行）：末尾aggregate unknown并记录final，没有离开/重开或树恢复断言。额外owned fixture cleanup不属于本案产品语义；不得套用inflight的预复制500/target200/session不变。

## OBS-S2-CANONICAL-PAGINATION

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-s2-canonical-pagination-r002.js`，SHA256 `03a5ad6831a41f5c57abcd5d804f29705c54f079b59f36bd0a405c01d4f8f580`。

可达范围：209-344正常可达；345-383异常；177-203 openSaved函数未调用。

前置（209–268行）：target初始200后UI改500，临时table-info、shop列、分页page/simple/10；500 baseline query后copy source200。

复制：1次（258–265行）。paste200只计一笔candidate；再page2(goPage2)仍200，再原生编辑300更新；page2/300各两帧间隔300ms是采样，不伪装ready事件。（269–327行）

保存尝试/成功：0/0。恢复（328–364行）：正常路径原脚本明确退出、拒绝草稿、恢复saved bubble-map200、clipboard=null，权限unknown；catch重开last_saved不作同值保证。openSaved辅助函数177-203在此成功路径未调用，不能将其table-info重开要求提升runtime oracle。

## OBS-SAVE-FAILURE

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-save-failure-r002.js`，SHA256 `4c77654cd03a6dfc7a776844507cf251d0c177bac856ff60f588eb02e917c07f`。

可达范围：23-35；save请求1/成功0，与save_count=0的成功口径须区分。

前置（23–27行）：先离开再openSaved，从真实findById读baseline bubble-map200；复制source，paste后明确assert500。

复制：1次（25–26行）。只点击一次save，在浏览器route abort_failed_before_backend_send；800ms后无保存成功、loading释放、编辑500保留；不重试save，不宣称后端事务故障。（28–31行）

保存尝试/成功：1/0。恢复（32–35行）：unroute后退出重开，server saved tree逐JSON等于savedBefore；明确bubble-map200、clipboard=null，权限unknown。

## OBS-STATIC-DATE-POSITIVE

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-static-date-positive-r003.js`，SHA256 `d67ac44520e396855cc1572811338e1f93c8ab0b08a6e6740c7db06f988cde94`。

可达范围：31-40；首次save是业务日期，第二次save是原脚本语义恢复，都计入2。

前置（31–32行）：findById确认目标bubble-map amount200、源amount500；UI在目标编辑date大于2024-03-15，叶值必须2024/03/15、timeType=date、dateValue、日期fieldId。

复制：1次（33–35行）。日期query成功后copy，贴到原source并逐树相等；第一次正常save两图日期并重开确认日期field、空clip；不是通用500 paste。（33–36行）

保存尝试/成功：2/2。恢复（37–40行）：原脚本原生恢复source amount500与target amount200，分别query再第二次save；再重开检查bubble-map/symbolic-map、fieldId/value/空clip，权限unknown；只保语义不要求原own-key/timeType字节等。

## OBS-SYMBOLIC-PANEL-REOPEN

来源：`Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/MVP-20261027/runtime-state-tools/observe-symbolic-panel-reopen-r001.js`，SHA256 `b89f7f470d8ce88f69b7958c3a86025bd6010b629abd29b103692b03d024be7c`。

可达范围：2-9；外部s02ReopenPage/context的创建由fixture owner证明。

前置（1–4行）：独立owned page/context打开资源，source保存阈值500；刷新取数再copy。

复制：1次（4–4行）。只copy而不paste/save；退出重开拒绝草稿并重新选source，记录树/clip/截图。find/getData仍按原HTTP/code oracle；upstream身份未由常量8110确认。（4–6行）

保存尝试/成功：0/0。恢复（5–9行）：重开保留既有保存500并清clip；finally关闭自己的context/page，不关闭借用browser。异常也关闭owned context，不新增save或类型恢复。

## 自检与交接

checks.json仅记录结构/摘要/语义对齐自检：56唯一场景、41对象相等、15来源SHA匹配、299迁移原样、非OBS计划原样、OBS oracle及fixture路径同步、controls两份六角色全域清理。未运行产品、Playwright、旧JS或任何服务，未预签独立审查通过。

root后续整合B01，保留第1/2轮记录，交独立第3/3轮核B01/B02与必要影响；通过Design也不代表Builder GREEN、产品验收或原义务关闭。

## 恢复oracle来源差异与本轮细化

empty、field、history、repeated、region五案的原JS只执行退出/拒绝草稿/重开并采样诊断，未assert绝对恢复200，也未assert与动作前服务器状态相等。本轮没有把清理降为只记录：按父恢复义务，在任何本案UI修改前只读服务器findById，绑定独占fixture/resource/target、type及完整customFilter，结束后按原退出重开路线与该基线比较；没有新增保存。不能拿当前草稿、adapter initial_business_views或通用200/500充当服务器基线；缺上下文则setup failure，恢复不等或失败则整体失败并保留主错误。此比较明确是r004合同细化，尚待第3/3轮独立判定，不冒充旧JS已有assert。

父来源：stage-plan.md:40“全局恢复…清理”、goal.md:34 QAC-09“清理与环境文档”、execution/completion-contract.json 的CR-21 verification“干净fixture可独立运行，缺上下文明确失败”。controls不在这五案中，不新增树/clipboard/session断言；inflight-switch无原重开动作，额外环境清理由fixture owner合同承担，不新增产品重开流程。

同类扩散检查还移出了region两处固定三标签/HTML和last_saved_type/tree的probe_fixture、helper_region_fixture，以及field初始合成metadata和九案固定metadata响应。field规范输入改为对本轮实际route.fetch目录逐案变异，保留九案name/transport/理由/禁用/clip对照/查询数量及顺序；合成数据只在non_normative_provenance留档，禁止runtime读取。
