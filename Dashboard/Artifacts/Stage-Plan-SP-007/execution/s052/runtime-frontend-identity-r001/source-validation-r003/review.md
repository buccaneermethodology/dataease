# R3 安全诊断源码的有限独立 Delta 核

**BLOCKED_CURRENT_R3_DIAGNOSTIC_SOURCE**：当前1项阻断、0项非阻断；不能接受当前诊断源码或据此进入prepare。阻断只涉及一个诊断字段的完成性，不是FI ready漏绿，也不推翻已冻结Design。本轮已审完全部声明维度，未在发现首个问题后停止。

本卡canonical SHA `af9977327606c7991a9da166d0b3f79fbd99cb6731288f19d8f1ce1637b8221a` validate/render/context及18个来源引用通过；source-only admission的action/源目录target和引用复验通过。作者与Reviewer独立，本报告不把作者自核green当验收。R2真实失败及本R3设计基线复用，不扫描旧大包或重跑旧矩阵。

## B01：部分检查的true被当成完整合取结果

位置：`identity.spec.mjs:353`。storeTimePositiveFinite先记录 `Number.isFinite(store.getTime)`，随后同字段记录 `store.getTime > 0`。若第1/2次getTime为123、第三次读取抛错，或第三次返回Symbol使>0抛错，原/新ready均false、读序/次数也完全相同，但字段会保留前一步true；实际positive比较没有完成。

独立纯控制复现了两种情况。再提取实际projectBootstrapSnapshot、Node bootstrap及holder控制，观察该shape被接受并保存为lastCompletedSnapshot：storeTimePositiveFinite=true、ready=false、diagnosticIncomplete=false。因此它不是仅存在于未完成局部对象中的值，会进入“最后完成样本”。这可能令后续分析跳过实际未完成的时间条件。

作者8组控制虽通过，但主要比较ready/error/readtrace；time_getter_throws在第一次读就抛，未覆盖第三次读在finite赋true之后失败。**AST/读trace相等只证明原资格读取保留，不等于新增诊断值语义正确。**

同family已查：tokenIsNonemptyString两次赋值的第二步只读已证明为primitive string的length，没有同样getter窗口；其它flag是单次或整个合取赋值。反例对照也已核：finite=false应为false；如果第三次positive检查已成立、到后面的getExp才抛错，此时true应保留，不能用catch统一清空来丢失已完成观察。

最小修复：不增16键/schema、不增加getter读取或第二遍采样，保留原ready剥离AST、&&/?:短路、读序与原重复次数，只修记录完成性。positive比较未完成时不能保留合取true；同时保留已完成false和后续exp抛错前已证明true。补上述第三次读取/比较失败及后续exp失败的诊断值控制，不能只重跑ready/trace等价。

## 已完成的其它源码和控制核

before4固定件与R2 after一致；after完整快照与当前四源SHA/bytes一致；独立重建完整R2→R3 delta，与1e5064ac… patch逐字节相同。累计来源是原a40b5f3c…完整源码patch＋本delta＋当前4件after，不要求复制旧大包。helper只有4个已审R3路径/摘要绑定行；config字节不变，10个原关键函数正文不变，原两FI/auth/cache/HTTP/零网络失败/cleanup保留。

已完整审读focused-controls.cjs后，用固定Node24.21.0、env-i原样独立复跑；已装Babel7.29.9，exit0。3Node语法检查及无动作import/loadDesign通过，overlay139/include147、R3 phase仍不存在。没有import整个spec、注册tests或执行动态imports/browser。

原8组AST/短路/getter-cache trace控制通过，包含positive exp0、empty、短路和第一读抛错；evaluate拒绝保持原对象外抛、last样本可陈旧；投影多键/错型/私密marker拒绝、坏投影不覆盖独立ready、溢出incomplete均通过。这些通过与B01并存，不能合并成所有诊断都正确。

事件沿原监听点先原资格计数+1，再做固定分类；6种pageerror、首样本phase/ordinal及module_public_id=null、requestfailed6字面/8桶和route/WS/event三来源active/teardown均已核。纯控制验证分类getter抛错不吞原计数、首样本不被后续覆盖、HTTP404只进response；503同一response源码分支核，不冒充另跑。固定投影只输出16布尔/null及枚举importKind，模块分类仅import自己的catch；无metadata定位器、原错误/name/stack/URL/export/秘密回显。

只复用了Babel纯片段，不再运行旧Acorn。作者记录两自有Acorn latest检查session经窄授权Ctrl-C退出130，记录及clarification绑定保留；未将其当应用故障、runtime或新的审查轮次。作者曾修复的分组AST自检问题与当前剩余B01分列。

## 边界与修后入口

真实R3事件、读取/导入、快照、具体故障定位、FI恢复、prepare/运行和Java raw/OS全资源均未验证。module_public_id恒null和最后完成样本可能陈旧是设计允许的上限，不新增optional定位器或hardening blocker。

若修复仅限B01记录完成性及相关控制，可在新冻结revision做短Delta核源码/摘要/局部诊断值，复用本轮其它基线；源码通过后仍须前后端分别准确prepare准入、统一实际准备/request/collector独立核及root外部双摘要一次冷运行。当前不预签任一后续阶段。

Reviewer没有改源/Design/历史证据，也无prepare/服务/CLI/network/信号、秘密/DB/raw读取。原24/11/7、20/24、CR21–24 open、S052 doing、S053 todo及延期/父Goal责任保持，不新增CR25、不关CR/Session/Goal。只交三件后停写。
