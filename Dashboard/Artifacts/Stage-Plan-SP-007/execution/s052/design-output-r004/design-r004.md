# S052两项合同问题的集中修正

本轮继续已授权DE-QUALITY-001，修正独立第二轮的B01/B02。原24CR/11QAC/7Sessions及20/24有界处置不变。只交Design、业务输入和原始shape反控，不安装、不启动服务、不写产品或测试实现。前两轮及r003保持原件；本轮是第3/3轮，不重置预算。

## 对操作者意味着什么

维护者运行旧证据检查时，应能直接给它实际采集的JSON；不能因为旧记录没有测试作者新造的resourceId/request_id而被误判。角色控件测试也应直接从权限unknown开始切角色，而不是偷偷多做一次复制。无保存场景的恢复应与这次独占fixture实际服务器基线比较，不能在同一张表里同时要求恢复200和重开500。

## 当前唯一合同与引用顺序

1. [整合用例表](cases-r004.json)是当前执行输入；保留299迁移与旧planned身份/顺序，覆盖原78证据用例的新输入，并增加8个离线shape检查定义。没有新增Web UI场景，267个派生定义不是267项产品义务。
2. [业务场景表](business/business-scenarios-r004.json)是56场景的当前业务合同；[逐15源说明](business/business-repair.md)解释动作、来源及本轮恢复细化。41缺字段对象与r003解析语义精确相等。15特殊家族的non_normative_provenance不能被runtime读取。
3. [网络合同](wire/contract.md)、[输入清单](wire/fixture-manifest.json)和[ZIP](wire/wire-fixtures.zip)定义实际shape、资源/配对/mark规则和原78输入替换。两份captured正控events与历史原文件逐字节一致；合成摘录明确标注。普通/-O引用同一输入条目和SHA。
4. [CSV及窗口具体预期](wire/fixture-oracle.json)只是作者对六个正控输入的自洽核对与期望冻结，未运行待修复checker，不是GREEN或独立验收。

business/cases-r004.json中非OBS旧证据记录保留为子lane的追溯基线；运行时不得绕过本目录整合表又读取旧observed或r003新造schema。原1300/1pair属于另一合成实例，由新输入/CSV预期替代；业务校验规则不减。新增wrong_order、missing_response和wrong_load_resource只为证明B01修正的目标敏感性，不增加新的CR或产品功能。

## 行为保持与有来源的细化

controls没有copy/paste/save；只保留角色隔离、deny/unknown原因、按钮、deny优先及0query，不强制target树200、clipboard500或session常量。inflight角色六案则各有自己的copy500和area200前置，两种合同分开。

empty/field/history/repeated/region原脚本仅采样恢复诊断，旧表的固定恢复200等没有原assert来源。本轮按父清理/干净fixture义务细化为：修改前只读绑定同资源服务器last_saved的完整树/type，原退出拒绝草稿重开后与该基线比较；失败传播，不能只记日志。没有新增save，不把当前草稿当已保存状态。该细化与原脚本已断言之处分开标明，交独立预审判断，未预签通过。

原件已有恢复200断言的role-inflight、S2、save-failure及日期语义恢复保持。region仍止于探针，不把不可达copy/paste/save改成产品正链。股票、日期、numeric 6761/5093、图片120×80等独有oracle保留。

## 工具、验证成本与现态

成熟工具路线仍是Playwright Test及少量DataEase业务步骤、标准fixture/网络/报告；PNG用pngjs与明确的严格RGBA/尺寸判断；CSV用Python标准库与小业务函数。不写通用浏览器平台、PNG解析器或先造完整进程管理器。

精确候选与env事实引用原[依赖补充](../root-dependency-addendum-r001.json)：@playwright/test 1.65.1及pngjs7.0.0；webServer.env与process.env合并是锁版源码已确认行为。安装、归档许可/NOTICE、Chromium、真实退出/同组清理和后端fixture隔离仍未验证。元数据不是安装或产品验收。

本轮新增反控全部是廉价离线数据，不是增加8个UI流程。56场景的旧新映射保留；实际产品回归按父QAC10“受影响类型重跑关键链路、未受影响旧证据说明复用依据”决定，不把259/267派生清单当原Goal完成分母或默认全量新UI验收要求。当前不删除任何原已承诺场景/类型义务。

## 交接与继续条件

独立第3/3轮检查R401–R404、B01/B02与必要影响，分别给设计冻结有效性和实施入口判断。若仍有当前合同的实质阻断，集中列明，不将未来GREEN尚不存在当设计失败，也不以记录风险关闭原must-have。

设计通过后先创建匹配的最小实施准入：离线业务checker/图片与标准依赖能力验证按相应环境推进；需要DataEase服务的场景仍须明确隔离账号、资源、fixture和恢复。全量S052不能在准入前启动；CR21–24/QAC09/Session与父Goal均保持未完成。
