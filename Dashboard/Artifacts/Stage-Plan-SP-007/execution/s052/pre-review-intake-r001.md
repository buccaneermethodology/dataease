# S052 独立设计预审，第1/3轮

你是独立Semantic Reviewer。用户已启动DE-QUALITY-001并要求先核原指令，当前20/24，S052 CR21–24/QAC09，原24/11/7/DEV49和延期边界保持。Design作者已停写。root做确定性摘要和覆盖检查，不代替你的语义判断。先复验card/workflow，再独立核原意、设计三件、180文件逐项来源/版本/真实引用与独有场景、所有维护合同、可信反例和限制。

必须分别给Design Freeze Validity与Implementation Entry Readiness。首轮穷尽全部面，遇首个FAIL不能早停；列全部阻断/非阻断、已查无问题、未覆盖原因、同类残余和修后准入预测。按工件身份最多3轮，revision/rebaseline不重置。不要把可更严格的未来hardening一律当当前阻断。

CR21重点检查：180/168与108JS/62家族等数字的定义、逐文件独有逻辑/版本差异/调用方来源及维护归档理由，不能按路径或数量假定全废弃。维护场景不能只列ID/标签，必须对应明确的正常UI步骤、输入、字段轴/目标映射、动作后置观察点/oracle、wire配对及错误/缺上下文处理。归档私有owner/WeakMap取证不等于丢弃原S049/S053的行为义务。通用driver不得成为调用任意外部step的空壳，也不得硬编码历史业务ID/路径/global。实际S051 details内pre需展开后读取，检查driver真实展开/读/恢复、重复执行及失败的监听/定时器清理。测试用明确page/browser/fixture适配域可验证工具合同，但不能冒充真实浏览器/DEV49/业务权限；检查是否确实执行driver自身逻辑、未知方法/场景fail-fast、可注入bug负控是否目标敏感。

CR22先核所有已定位消费者与旧外层0/结果returncode的不同语义，不预认历史验收误报。新维护的自然0/自然非零/信号、预期stop/parent TERM/lease、manager error、清理失败必须明确输出与exit。不能把预期停止一律视为应用失败。保留0700 root/0600 config、JAR摘要、xb文件、只管理自建process group、最小env等既有安全边界。真实Python子进程测试要可控、有限时、finally兜底回收，不因自然父退出漏子孙；不启动实际JAR/数据库，不新增任意命令CLI。命令工厂seam须严格限定测试层并由真实Popen执行，故障/kill升级/信号handler恢复按声明覆盖。

CR23检查尺寸不等显式不等和不可比较、同尺寸同/异、RGB/RGBA/filters0–4、格式/损坏/不支持失败及普通/-O语义。明确compare与equality gate退出码，不能把比较结果不同自动当工具执行失败。保留需要的兼容字段，pixels diff语义不能误读；不强行新增图片规范化需求。可靠格式校验按实际decoder支持范围，错误图片不输出equal成功。

CR24检查实际CSV/wire聚合/代表行/过滤/save-load/hard reload与有效匹配样本非空；合法过滤结果为空仍应可验证。缺wire/缺save-load/错ID/坏JSON/HTTP业务错误/聚合错误/重复或漏坐标不能静默成功。两checker普通Python和-O的正负例必须同义。不把旧脚本普通模式历史证据抹掉；新入口只写声明输出，不覆盖历史报告。其余授权/prepare脚本仅只读评估，无数据库操作授权。

独立复跑最小旧RED/正控（复制探针到你自有输出并只改输出定位，或保留原脚本不写旧报告的调用策略），确认execution ok、目标fingerprint、合成fixture及所有权/清理。对新维护合同的每个关键声明必须有稳定case/具体oracle/输入/观察层，Builder不可自定义expected。Design阶段代码探针不是未来GREEN。不要重跑无差异长733；58入口及各旧分母保持，新维护入口/inventory/replay依赖、argv、顺序和失败退出要可从干净树得到。

## 写域与声明

只写pre-review-r001.md、pre-review-findings-r001.json、pre-review-output-r001/（含index.json与自有隔离复跑材料）。Design/源码/测试/台账/Progress/旧证据/Skills只读，不代修、不签准入；不安装、启动服务、业务库、Git写，不绕过旧Progress展示拒绝。三件交齐停写。预审双pass只支持后续匹配准入，不是实现/独立验收/Session/Goal完成。
