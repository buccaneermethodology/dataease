# 新TCO详细阅读候选的交付说明

本轮按[用户原文](source-user.md)把最新KYM草稿r007展开为按Target Profile组织的详细TCO候选。原修复Goal继续暂停，原24CR/11QAC/7Sessions及20/24项有界处置保持；本轮只制作模型、说明和阅读器，不恢复修复，不改生产测试，不安装或启动产品，不执行Git交付。

## 实际交付与原意对应

7Profile保留25条源要求，26独立M保持最新KYM身份。每M的TSP详细说明使用情境、范围和收益，Scope内有流程图、IPO及具体例子。179个步骤与224条转移共用一份steps；HTML离线SVG和Markdown Mermaid、Process正文/去向从同底表生成。共享M在多个TP内展开，不复制身份。长篇逻辑不缩成标题，推断与待确认醒目，状态独立于TSP。

旧15项能力的显式拆分和沿用见[投影台账](projection-ledger.json)。长期总览26M的阅读关联与25M直接映射分开，M9在TP3/TP4承担明确要求；TP1浏览器入口关联M20，TP4共同规则关联M4/M6/M9。原Target条款未删未增。S052两业务合同堵点、原额外N01、已有地图回归、真实权限延期、保存重开两场景边界保持。

输入KYM仍是草稿，独立结构/出处检查不替代正式登记。新模型source_kym_revision=r007并在lineage绑定真实draft路径/摘要；没有手写正式revision，也没有使用旧KYM冒充最新。旧KYM/TCO、旧Coverage、历史progress和冻结证据不修改。

## 验证结果与明确限制

独立入口预审为VALID_WITH_BOUNDS（设计有界有效）及READY_FOR_HUMAN_REVIEW_CANDIDATE_ONLY（只准制作人工阅读候选），实际准入已绑定预审再复验。模型与Coverage的JSON Schema结构检查通过，人类可读语言审计通过；TCO候选语义审计0错误、3提示。独立内容基线确认179步骤未见实质超源或矛盾，3项artifact-only提示按实际动作与输入输出有界处置，不豁免机器Gate。

完整CLI模型/Coverage验证与官方预览实际因缺正式kym-r007.json阻断；package尝试的实际结果另为policy_blocked（读取策略阻断）/PACKAGE_PROTECTED_READ_FORBIDDEN，summary指向Dashboard位置的projection-ledger.json被视为不允许的bound list ref，不能将这次package错误改称缺revision。两项未满足条件分别保留；[实际工具记录](model-validation-final.json)、[包记录](package-attempt-final.json)、[官方预览记录](official-preview-final.json)保留。没有生成可交接的官方tco-preview，也不把自定义HTML改名冒充官方结果。候选保持candidate_not_approved（候选，未批准）；external-run上游不齐未执行。

103项来源输入build/verify通过。注册verify只核旧来源字节，不是26M行为通过。progress独立validate与render通过，原35历史项和events保留，本轮1文档贡献暂为partial（部分完成，待最终候选收尾）；新CLI report为空，总体Coverage未知。原产品状态没有本轮新运行升级。

HTML采用原生details、离线SVG、精确筛选与来源HTML包装，按source_id绑定98份原文。UTF-8 BOM/meta、下载charset、中文空格路径、hash揭祖先、图/步骤/条件及链接静态核查和模板函数已检查。真实外部浏览器打开、中文显示、点击、下载、窄屏与键盘仍not_observed（未观察），这是用户义务的证据缺口，不因执行受限被删除。历史file策略拒绝没有被换浏览器、localhost或CDP绕过。

## 实现变更与风险

没有DataEase产品实现变化。新增编制脚本将最新KYM的26M解释为同底表的v4模型、Coverage和详细流程；新增reader适配器将其投影为TP树、SVG、Markdown及来源页。复用用户示例结构与原生浏览器能力，不引入通用测试平台、不复制参考项目业务数据。输入转义、来源摘要和行范围、唯一ID、深链、图步骤一致与错误传播均在本轮静态边界内核查。

风险包括未实开浏览器、CLI正式登记依赖和历史运行证据不能升级为当前全产品验证。M20–24的规划不写成已实现，M25不把H2或历史真实库泛化为全部数据库/真实权限。本轮工具代码只影响阅读产物，未改变维护产品Gate/BDD或稳定产品法则，故KB和BDD同步不适用。

## Dashboard、独立审查与后续

五个Dashboard面仅新增TCO导航及决策：[主入口](../../../README.md)、[Artifacts索引](../../README.md)、[BI](../../../Big_Ideas.md)、[决策](../../../Decisions.md)、[SP-007入口](../README.md)。Session记录及生命周期、原累计处置保持不变。缺项目registry工具，不声称程序化对账；KB不更新。完整本轮限定diff与交付清单交独立审查，不把整个脏工作区当成本轮差异。

唯一独立审查者负责[最终审查](validation/final-review.md)及[实际字节绑定](validation/final-bindings.json)，覆盖原意、最终阅读稿、5组Dashboard差异、实际closeout、全清单和后置读回。内容基线或作者检查不能预签最终通过；最终报告实际生成且绑定后才支持本轮有界候选交付，不支持完整CLI包/浏览器/产品/原Goal通过。

后续先由用户审阅本稿；原Goal恢复仍需单独指令。恢复后先处理S052两个合同阻断，再最小实现并由S053核完整链路与原分母。本轮没有批准缩小范围、启动原延期功能或发布。

## 验证交接包

交接包含source-user、A01–A06、design/预审/准入/context、最新KYM与旧模型血缘、reader-data/v4/Coverage/progress、Markdown/HTML/来源页、机器失败/成功记录、作者与独立检查、5组Dashboard前像/限定diff、交付清单及本说明。

Closeout language verdict：通过（仅收尾中文表达检查）；实际结果见[语言检查](closeout-language.txt)。

最终独立裁决与摘要绑定单列，作者不以自检或工具零错误替代它。原Goal的暂停投影仅解释继续暂停，不产生Goal完成授权。
