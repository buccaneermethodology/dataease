# S048 设计 r002 的有界独立复审

审查者：`/root/s048_pre_review`。审查模式：delta；受审快照：`SP007-S048-DESIGN-r002`；父审查：`pre-review-r002.md`及document-activation补充。仅复审两个P1、ABA激活边界、精确写域与案例身份保全；沿用已读原合同/源码及五案RED，不重复全量审查或重跑probe。

## 双裁决与准入建议

| 裁决 | 结果 | 中文解释 |
|---|---|---|
| Design Freeze Validity | **PASS WITH FINDINGS** | 两个P1及ABA补充已作具体修订；原范围、unknown保护、证据上限保持。下文两项非阻断解释约束须随Builder卡交接，不能改写冻结case或扩大能力。 |
| Implementation Entry Readiness | **PASS** | 当前设计已具备小型共同保存执行实例、公开/terminal双时序、同步激活边界、23个精确路径和保全基线，可据此生成匹配准入。 |
| Overall Verdict | **PASS** | 通过的是r002设计的实施入口审查。未运行新增terminal/ABA场景，未验证生产实现，不关闭S048六项或完整Goal。 |

建议root基于**实际r002摘要、本报告、当前topology及23条精确路径**生成并验证新的execution admission与Builder card；不能复用绑定r001设计/案例的旧准入。无需为本次已解决的P1再启动Designer轮次；若Builder发现超写域或实质合同偏离，按既定delta路径处理。

## 接收与绑定时点

接收端已对 `pre-review-card-r004.json` validate/render通过，canonical SHA为 `3ca2c2427ed315a79be72780deabb8d4197592f4b2dee1be104af388bbd0a452`。本lane仅获准写本报告及 `pre-review-output-r002/`；旧报告、补充、设计、案例、trace、生产和测试保持只读。

本次受审文件：

| 输入 | SHA256 |
|---|---|
| design-r002.md | `b080e04bc1a5fc554fabc78674fc2e9690f33230dcdf9d10a640215a74c2eaef` |
| cases-r002.json | `930e7362dfd5c56378a5dc27102baabec37d964dc402ff658b4435337ed3341d` |
| source-trace-r002.json | `f446aad4a416e342db96ae41cb12c1d2f2b70e1068d8295c5593aaa619fa3c19` |
| baseline-final-r001/manifest.json | `67af4bd718ff299f809e684bf913574a674384f18e9fd9210d7aabf654278557` |

已读上述四个delta输入及其父审查；核对trace的15个引用实际SHA匹配。baseline-r001、baseline-extra-r001、baseline-final-r001的现有文件与备份字节相等，新增路径缺省状态也与记录一致。该检查绑定审查时点，不替代Builder首次写前的drift检查。当前Goal/authority/完整24项与11QAC、topology和claim ceiling未被本版缩改；user.ts新写域已用追加baseline保全，未改旧manifest。

## 上轮问题的逐项裁决

| 上轮问题 | r002变更与独立判断 | 处置 |
|---|---|---|
| P1-01 两公开入口返回契约混写 | canvasSave继续await但不return，managed/legacy均undefined；canvasSaveWithParams managed已知远端success返回原response，identity_only/none不触发成功callback；unknown/阻断undefined。legacy保留precheck后早返回，async callback不被公开Promise等待。S048-SAVE-COMPATIBILITY按入口、mode、application观察返回值及时间。与已读canvasUtils真实wrapper一致。 | **设计问题已解决**；实现待验。 |
| P1-02 legacy早返回时缺真实终态通知 | canvasSaveWithCompletion返回同一执行实例的publicCompletion和terminal；两Promise不能分别发HTTP。terminal始终恰好resolve，覆盖HTTP与同步/异步callback完成；旧wrapper未消费handle也有一次脱敏错误报告。toolbar仅以terminal的releaseOnce释放，clean+publish callback必须await publish，移除原callback内部重复hide。 | **设计问题已解决**；以现有三案时序与定向负控验实现。 |
| ABA补充 只读最终tuple漏中间变化 | canvasSaveActivation以flush:'sync'观测语义tuple，单调applicationGeneration不回退；createInit、非preview加载启动、真正失效和user.clear前置hook覆盖同值激活/登出。user模块只依赖无Store导入的局部模块，不引入user→dvMain循环。 | **设计入口已具体化**；ABA/static oracle尚未运行。 |
| ABA保护性例外 | tuple相同的普通snapshot整体替换不推进generation；已核scalar create以狭窄票据采纳ID/必要身份字段，异常tuple变更仍立即失效；旧token仍能定位退役/归档，unknown不因新generation清除。CREATE-SCALAR及六个既有TARGET/OPTTYPE/IDENTITY案增加保护性子轨迹。 | **可实施**；不扩为跨进程恢复或新草稿nonce。 |

r002明确区分remote success、application、local outcome及callback；response存在不再能被压缩为“当前版本已保存”。原r004关于precheck期间同文档编辑仍发捕获版本、旧create ACK只采纳身份、unknown/重入和重叠顺序不确定的条款仍保持。

## 随Builder卡交接的解释约束

以下属于当前设计条款在真实调用链上的必要落实，不是新增Goal/案例、未来强化或重新设计要求。Builder和Validator须按这些边界解释冻结子轨迹。

1. **查询能力退出与真正document失效分开。** 当前配置confirm失败曾调用dvMain.invalidateQuerySingleSelectSession；r002给该动作接application失效hook后，普通日期/多选/多条件的同文档确认不能继续走这个“真正文档失效”动作。配置失败使用已有设计要求的私有latch；已知普通形态只退出query受管能力，可在同一owner/Store内使用狭窄query-only动作，保持原保存document/generation及账本。实际卸载、目标/模式/UID/OID变化、clear/显式新文档才撤销保存应用资格。这是r002“document只在真实变化推进”的直接实施约束。否则会重新出现同文档create ACK不绑定、下次重复create的偏差。可纳入既有CONFIRM普通形态与PRECHECK/INFLIGHT保存案的交错子轨迹，不新增case ID，也不能删接线关闭整个lifecycle求绿。
2. **时序表按实际发生事件断言，额外lease按是否取得断言。** TOOLBAR-CALLER-EFFECTS中的clean+no_publish普通保存未必执行withPublish的额外tryShowLoading；这时不能机械套“额外引用持续=1”要求新增loading，而应断言没有多取得或多释放引用。取得withPublish额外lease的路径，才必须保持到真实terminal/发布结束且恰好释放一次。managed公开Promise应在HTTP后settle；legacy公开Promise可以在HTTP前settle。LOCAL-THROW里复用的“legacy post-early-resolve HTTP reject”标签只在对应legacy轨迹成立，managed网络reject断言managed的公开拒绝时序。枚举轴不是强制制造不可达状态；每个子场景需列实际初态/路径，不能借解释静默跳过可达故障或减少39案。现有case身份、原DTO/headers约束与negative control保持，Builder不修改冻结oracle。

该两项不改变当前PASS入口判断：实现位置已在精确写域内，目标行为由现有条款唯一限定，不需要用户决策、另一套公共API或新框架。若实际实现选择反而改变上述语义，则当前审查不覆盖那种偏离。

## 写域与案例保全结果

cases-r002与source-trace-r002中的builder_write_scope逐项、顺序一致，共**23个唯一具体文件路径**，无通配或“必要路径”兜底。19个现有路径均在三份追加式baseline里有实际原字节备份，4个新路径当前不存在：

- `core/core-frontend/src/utils/canvasSaveActivation.ts`
- `core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs`
- `core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs`
- `core/core-frontend/tests/quality/s048-lifecycle-save/fixtures-r001.json`

user.ts已单独补入baseline-final-r001，SHA为 `f6df395cdaf628101440bc52df47c8ab952496244adcb6ccd263863e0737b159`，备份字节相等。其hook仅前置撤销保存应用资格，不顺带重构S049清理异常。r002未选择API源码、dashboard/dataV页面、panel/preview或其他callback调用方作为写域；共同createInit/initCanvasData和既有unmount入口足以承载所选方案。若发现确需额外路径，先报具体差异并补baseline/准入，不扩用src/**。

39个案例ID及原有顺序与r001**完全一致**，没有删除/改名/新增第40案。差异仅为已评审P1/ABA的更准确oracle和子轨迹：两个保存入口/terminal时序、本地异常通道、toolbar释放负控、sync ABA/clear及create合法采纳等。原6个CR、24项总分母、11QAC、原52维护入口/顺序保护、S053 browser_obligation与原延期责任均保留。

上轮独立重放的五案执行与RED仍只覆盖其已运行的真实模块偏差。该五案的原始观测/断言结果未被本轮改写；新增terminal/ABA子轨迹为**冻结静态oracle，尚未执行**。本轮没有再运行probe、安装依赖、启动服务、连业务DB、改生产/测试或Git发布。

## 最小下一步、实施梯级与声明边界

root下一步是验证匹配r002的准入和Builder卡，然后由Builder先落正式真实链测试。在改生产前，针对未被现有五案覆盖的待修偏差补contract-valid/execution-ok的业务RED；已通过保护项记GREEN preservation，不能伪填39案全部RED。原五案证据的API函数seam与setupState调用边界仍存在，正式harness仍需真实API包装在request边界控制、至少一条真实render确认button、真实Pinia/store/snapshot/controller/canvasUtils整链。

实施顺序保持：正式witness→CR01/02同根→CR03分流/latch→CR04/06身份与结算→CR14局部共享及调用方→同case GREEN与负控→独立Validation/Closure。两个Promise共享一执行实例、unknown不被普通结果清空、callback仅clean、真实generation不被配置失败滥用，是Validator必须观察的生产行为，不能只看helper结构或设计存在。

本报告可支持的压缩状态是“**S048 r002设计预审通过，可生成匹配实施准入；实现与39案验证未完成**”。不得缩写为“S048完成”“保存一致性已通过”或“ABA已修复”。S047当前4/24有界完成；S048仍未关闭六项，完整Goal active。后续仍按S049→S050→S051→S052→S053顺序，真实浏览器保存离开重开、DEV49对账、完整diff独立最终审查与最新有效Stop Gate均不由本报告代替。

KB review：无稳定产品truth变更，本报告留作执行审查证据。Dashboard review：root按实际准入/执行进度推进状态，不回写旧失败报告，不把设计PASS升级为实现验收。本次不签发Goal终态或Stop Gate回执。
