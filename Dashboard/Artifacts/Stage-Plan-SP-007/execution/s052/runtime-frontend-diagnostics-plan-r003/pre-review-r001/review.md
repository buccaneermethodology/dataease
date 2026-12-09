# R3最小安全诊断Design独立预审

**Design Freeze Validity = PASS_BOUNDED_R3_DIAGNOSTICS_DESIGN（本设计可冻结）；Implementation Entry Readiness = READY_TO_FORM_SOURCE_ONLY_ADMISSION（可拟准确源码卡，尚无源码、准备或runtime准入）。** 阻断0、非阻断0、待答问题0。Reviewer为`/root/s052_independent_builder`，作者为另一前端lane；本轮不自审backend、不实施。卡canonical SHA `26fa196c…` validate/render/context及10卡内引用通过；新增manifest直接引用、当前四源和锁版API摘要一致，完整绑定见bindings。

本片只增加失败诊断。R2实际仍是FI01 bootstrap失败、FI02未运行；证据核通过不等于实际FI通过。b028报告中的11处ECONNREFUSED均早于ready/FI01，不能归因为browser8次聚合失败、proxy或cleanup；原pageerror正文已丢弃、原因未知。

## 全维核得结果

- **路径和冻结数据：** 独立重建30个合同活动leaf、2个manifest leaf迁移，均仅run-r002→run-r003；source产物写域为builder-output-r003。R1 metadata/Jar/source历史与R2失败报告/旧根保留。manifest的2411源、137直接metadata、1127包、46 scope、139 ID及相关清单逐对象与R2一致；原case/auth/network/runner/依赖/Vite/backend政策仅活动路径reroot。未重扫全部依赖或读取DB/cache/raw。
- **标准事件：** 锁版Playwright声明支持pageerror(Error)、context requestfailed(Request)和failure()的null/固定errorText输入。HTTP404/503属于response，不混作transport。pageerror先保留原+1，新增6类/首样本/固定phase和ordinal；requestfailed仅事件桶，原route/WS/event三来源的active/teardown聚合不去重、不被桶总和替换。阶段是handler采样，不证明浏览器错误起始或因果。
- **bootstrap：** 已读原完整函数，原uid/oid/cache匹配、正token/time/exp（exp0允许）和empty分支不可缩小，30秒poll及原间隔不动。内部catch仍false；外部evaluate拒绝须标记并重抛，不转false加重试。锁版expect实现的`actual()`在matcher重试catch之外，故此异常边界有实际源码依据。最后完成快照可以陈旧，拒绝标志不能把它变成当前成功；未尝试项null。
- **隐私与失效：** 固定投影只用enum/布尔/null/有限计数和一个首pageerror对象、两个bootstrap holder；不返回原name/message/stack/cause、正则捕获、URL/path/query/export、header/body/Axios/秘密或摘要。import类别只用于确已捕获的import异常，不把后续Store/cache错误改称import失败。分类/投影故障标incomplete或固定fallback，不能吞原计数/异常或替换ready；既有methodPaths不扩作错误回显通道。
- **最薄复用和风险：** module_public_id恒null是本轮有界选择，能分类、不能保证一次定位139中的具体依赖或恢复；optional exact139适配未选，不是新的must。原4源当前SHA未改，不盲扩include、不接CSV、不新增FI/平台/loader/manager。有限正反控制是未来源码验证计划，本轮未执行候选或合成矩阵。

## “原表达式保持”的精确实施解释

允许只在原比较子表达式外加固定纯记录赋值包裹；剥离这些记录包裹后原ready AST一致。原&&/?:短路、Store/cache getter读取顺序及原有重复次数保持；禁止第二遍读值、Proxy、预计算短路分支。未到达flag为null。literal指原判定和读副作用，不要求诊断插入后源码字节完全相同。

这属于原“不改ready/poll/读取与失败语义”的源码卡具体化，**不是修改Design或新增oracle**，当前没有相互冲突的“代码字节完全不动又观测17项”承诺。snapshot_keys实际为16个固定布尔/null键，另有optional importFailureKind；不得为凑flags提前读被短路的getter/cache。源码卡应将上述AST剥离比较、读取顺序/次数、未尝试null、诊断故障不覆盖原ready，以及evaluate拒绝保留last样本并重抛列为少量定向控制。诊断phase应独立采样，不能顺带改原primaryFailureStage语义。

## 入口和未核边界

可拟source-only卡：绑定当前四源before与本Design，只有既定诊断/新Design指向及README边界；实际after SHA、完整diff和定向控制须另独立核。源码独立通过后，各前端/backend准备准确准入，统一实际准备/request/collector独立核，再由root外部双摘要一次冷R3运行。未来源码/派生SHA、准备和运行不能预签。

全8维已完成，未发现当前合同内同类残余或必修；没有将optional定位器/新平台当hardening blocker。尚未核的是未来具体模板/投影实现、真实浏览器类别与快照、诊断是否足够定位、实际R3身份/资源释放；原因是本卡仅设计且源未实施，不是observed pass。当前FI仍失败，Java raw/OS全组/全部IO仍Unknown。

只写本三件，无prepare/CLI/Vite/Java/browser/网络/信号、配置/凭据/DB/state/raw读取或源码改动。24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo及原业务/延期/父Goal责任保持；交后停写。
