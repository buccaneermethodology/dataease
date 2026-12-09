# 新TCO候选的设计与边界

用户本轮原文为authority。原Goal现场paused，本轮只建候选TCO、阅读稿与导航。冻结KYM输入是.kym-tco/dataease-quality-remediation/kym/drafts/goal-rebuild-r001.json（r007，SHA15b8dda3…），保留全部7Profile、25条源要求、26M。旧TCO的15独立能力与新26M显式保留对应：不变能力沿用内部id；history/save/dispose/query/diagnostic/regression六个合并能力改为同id分组并展开独立孩子，其余保留；新增粘贴通道单独定义。旧模型与Coverage文件不写回，不把分组或新M数当进度。

主模型v4保持Scope只存边界；详细流程、步骤、例子保存在reader语义展开底表，由同底表派生主模型、TP树Markdown和HTML。每M包含topic/purpose/included/excluded/input/output/owner/operation/steps/example/source_statement_refs。steps是[短标题,详细说明,[[后续步骤号,条件],…]]，5–9步为指导，必要时更少或更多；边终点均存在，末端无后继。流程图、Process正文和去向从同一steps生成。TSP不掺实现状态，历史贡献和待验证单列。

6实施切片与原长期总览分别呈现；一M在多个TP下引用同一身份；关联要求一次映射，可映多非组M。未知原位醒目，推断说明可见。原S052两阻断、N01、已有地图保护/真实权限延期/保存重开等保留。Coverage先复用实际可信报告与当前维护入口的相关部分，不向拆分M无条件复制旧聚合结论，不新造运行见证；最高test_bound，未落地项design_only，原产品无本轮状态升级。progress按旧15→新26显式迁移和本轮证据整理贡献展示，不用task完成率替代能力。

CLI0.4.6 doctor ready，但tco_ops读取kym/revisions/kym-r007.json，而本轮最新KYM只有草稿，完整package审计仍阻断。本轮不将草稿偷偷放入revisions，不改CLI/Skill、不回退到r006/r004冒充最新。实际validate/package/audit结果保留；可交付人工阅读候选和独立schema/来源检查；官方tco-preview缺失则明确不可用，不伪造官方文件或ready。external-run不得拼接旧KYM包。

参考路径已定位为icf_aibspm/docs/kym&tco/r001/tco.html（用户旧路径不存在）。复用原生details、过滤、逐层展开和离线SVG模式，不复制该项目业务数据。不写新的通用测试平台，不安装浏览器库。来源链接使用同目录UTF8-BOM sources.html及稳定锚点，内嵌原文，文字走转义/textContent；JSON/MD下载明确charset。无CDN/fetch/file跨域依赖，中文与空格路径URI编码。优先复用既有reader适配能力；历史浏览器file策略拒绝不允许另起服务、换浏览器或裸CDP绕过，实际外部浏览器未观察时不能签通过。

拓扑：root负责M1–13及模型/coverage/progress/收尾；detail作者只写M14–26语义分片；reader作者只写阅读器及生成输出；唯一独立审查者做入口预审和实际最终审查。三张卡按固定摘要复验，最终审查不代改作者。触发独立审查的理由是共享身份、流程推断与证据/范围绑定，而非新增产品执行。无稳定产品规则/BDD行为变化，KB/BDD不写。Dashboard只加本轮入口与候选边界，不改原Session生命周期/修复数。无Session registry工具不声称程序化对账。
