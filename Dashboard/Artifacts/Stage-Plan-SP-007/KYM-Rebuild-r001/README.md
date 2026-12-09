# 第三个Goal修复工作的KYM重建候选

本材料归属DE-QUALITY-001 / DE-QUALITY-BI01 / SP-007。本轮只重新说明原Goal及执行历史，原修复Goal仍暂停，24项发现中20项有界处置不变。S052第二轮预审仍有两个业务合同阻断，S053未开始。

## 从哪里阅读

- [离线思维导图：逐层展开、按切片与状态筛选](reader/DE-QUALITY-001-KYM-思维导图.html)
- [KYM Markdown：由CLI从同一JSON生成](../../../../.kym-tco/dataease-quality-remediation/kym/views/goal-rebuild-r001.md)
- [候选JSON：草稿r007，尚未正式入库](../../../../.kym-tco/dataease-quality-remediation/kym/drafts/goal-rebuild-r001.json)
- [历史核查与阅读范围](validation/history-assessment.md)、[历史入口分类](validation/history-index.json)
- [本轮收尾与限制](closeout.md)、[最终独立复核](validation/final-review.md)

打开HTML后，先看Product的Scope了解6个切片；再看Business Rules里的M1–M26；Project的Schedule分别列出旧顺序、实际失败与修正、下一步建议。每个M的首个分支是TSP，接着是输入与结果、具体逻辑和例子。内容未被缩成标题或半句话。待确认问题使用粗体与醒目颜色，推断正文末尾标“（推断）”。全局问题不会自动归入每个切片。

## 内容怎样组织

本轮有26个独立单功能、6个新切片候选、1个保留的长期总览、14项待确认。切片分别关注可信回归、编辑与保存、粘贴与资源、查询与异步、诊断成本、辅助工具。S053是跨切片最终对账，不另当一个新功能。

原分母仍为24CR、11QAC、7Sessions。现有5项QAC有界关闭不代表产品完成率。M24保留保存离开重开的原义务；M25说明已有地图过滤行为及兼容保护，不是第25项审查缺陷。额外S050-V-N01仍未修，单独显示。

## 这份候选通过了什么

JSON结构校验、CLI Markdown渲染、98项来源输入冻结与复验通过。HTML完成静态完整性、来源回读及过滤函数检查；真实浏览器显示、点击、筛选和下载未观察。

CLI与项目build-kym发行标记均为0.4.6。工具默认不允许本轮用户明确要求的M/TSP布局；最新审计有0项error、93项warning，其中84项需要处置。完整package-candidate仍为candidate_audit_blocked（候选包审计阻断），没有正式生成r007 revision，也没有创建accepted状态。逐类人工判断见[audit处置说明](audit-disposition.md)，不能把它说成完整工具包通过。

本轮不更新TCO/Coverage，不拿旧TCO匹配这份新KYM。未来恢复修复仍须单独授权和匹配准入；本材料不授权安装、启动或执行修复。

## 追溯与重生成

[source-catalog.json](source-catalog.json)以source_id区分同名历史文件；[source-inputs](../../../../.kym-tco/dataease-quality-remediation/source-inputs-rebuild-r001.json)及[来源冻结台账](../../../../.kym-tco/runtime/source-ledgers/quality-rebuild-r001.json)固定本轮所用字节。模型由model-authoring.py和finish-model.py组织，Markdown由kym render生成，HTML由reader/render.py消费同一JSON、Markdown及catalog。

原用户本轮请求见[source-user.md](source-user.md)。参考页面的CSS、details、来源dialog和搜索方式被复用，参考项目业务内容没有复制。材料数量不等于全部原始日志已逐行阅读；全文、引用复核、仅索引和未读底层日志分别记录。
