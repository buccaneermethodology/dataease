# R2实际失败后的最小安全诊断设计

当前R2真实CLI1/collector1，FI01 empty_real_bootstrap/unclassified，pageError1/requestfail8，login POST0，FI02 skipped。actual optimizer noDiscovery/147/140、后端就绪和公开Vite close通过；浏览器pageerror正文被当前listener丢弃。当前实际独立核进行中，本lane不预签因果或恢复。

只设计原四维护源内必要的安全诊断增量及新冷R3输入绑定，不实现、不准备或运行。不增加业务case/新平台/新manager/resolver，不盲目扩大139 include或改生产loader，不降低原FI/auth/cache/HTTP/零网络失败断言，不改collector资格规则。

优先复用Playwright原pageerror/requestfailed事件：原计数/失败保持，补固定安全分类和必要来源。任何输出只能是固定enum/布尔/有限计数，或已冻结公开dependency ID白名单命中的键；绝不输出原错误name/message/stack、任意正则捕获字符串、URL查询/动态路径、token/口令/原Axios对象。只分类无法解释当前失败时明确Unknown，不猜。

建议评估：pageerror缺export等常见模块错误可只返回固定kind；确需模块定位时，只能返回合同139公开ID whitelist中的键，借当前自有optimizer metadata的文件名映射精确匹配，无法匹配返回null，不输出任意路径/export name。requestfailed仅公开标准net枚举计数，不转储errorText。bootstrap保留原完整ready谓词，增加最后安全布尔观测：模块可导入、uid/oid是否原期望、cache是否匹配、token/time/exp条件是否满足。只记真假，不记实际值；expectedToken只是布尔。浏览器回调catch不抛原错误。不得为收诊断多登录/额外请求/新case或更改poll超时/重试数。

R3应为全新run-r003，旧R1/R2源码快照/raw/DB/cache/报告完整保留。R2 metadata可作为当前失败公开证据，原139候选来源R1仍精确保留；仅活动路径结构化reroot，不能全局替换历史run-r001/run-r002。新Design需独立预审、仅源码独立核→各精确准备→统一独立准备/请求→root外部双摘要一次运行；未来实际SHA不可预签。当前CSV设计不接线进FI，不在当前R2结果独立核前修改四源。

交四件短Design，明确成熟复用/最小写域/合同不变与诊断正反控制（少量，不重复296/754/1007）/未知和首次有界观察；可指出更薄方案。不输出secret或读取配置/凭据/DB/state/raw内容，不运行任何工具main/CLI/Vite/browser/network/prepare。原24/11/7、20/24与S052/S053状态保持。
