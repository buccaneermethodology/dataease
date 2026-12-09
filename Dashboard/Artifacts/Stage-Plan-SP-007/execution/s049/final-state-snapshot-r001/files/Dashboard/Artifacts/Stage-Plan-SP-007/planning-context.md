# SP-007规划登记上下文与检查边界

## 本轮意图、基线与授权

本轮交付是用户批准方案的设计落盘：新增BI、SP、7个todo Sessions及24项台账，不是执行修复。用户原文见[source-request.md](source-request.md)。已退出Plan模式，因此原方案中“Plan模式只读”的时点限制已解除；“暂不启动修复”仍有效。原分母24项完整保留，无Scope Delta。用户追加两条更正/核查指令及本轮24项静态复核见[instruction-assessment-r002.md](instruction-assessment-r002.md)，对原方案事实和实现预设作显式修正；不以指令本身证明事实。

2026-11-10登记前重新读取到HEAD `b7edf94903f4b26d5124294ee51febb5ca1135a5`，`git status --short`无输出。来源提交仍为 `becc2c6ea413157b00243b8bbc5d7b5242e5b96f`。登记前时间点、Git tracked清单、完整porcelain状态和5个受影响索引页的原始字节已保存在[baseline](baseline/manifest.json)；本批次原先不存在。未覆盖或回退他人改动。

Intake分类：Dashboard规划登记；复杂度中；风险为状态/范围声明误读，非运行行为变更。Context profile按文档实现准备，仅覆盖规划与索引；实际修复的implementation/validation packet在启动时重建。未来修复Goal保持todo，不调用Goal创建工具、不派发修复Builder、不制作其execution admission或终态Stop Gate，不假造独立验收。当前仅Design/登记、规划审阅和Closure职责；文档登记不是未来产品Builder入口。

## 本轮读取清单与未覆盖

| 领域 | 已读取或核对 | 边界 |
|---|---|---|
| 原意 | 用户最初登记要求、批准的完整方案及当前实施登记指令 | 完整当前请求保存在source-request；不把整理投影当平台签发authority |
| 项目规则 | 根AGENTS指令；项目SGE kernel、intake、goal/loop、closeout、semantic、validation recipes及写前保全规则 | 不修改Skill，不以规则路由代替执行授权 |
| Dashboard | README、Big_Ideas、Sessions、Decisions、Artifacts索引及编号 | 原历史状态不重写；新记录使用项目README明确的便携状态 |
| Dashboard技能 | dashboard-governance、dashboard-method、既有结构 | 无项目registry工具；不引入advanced v2迁移，不宣称registry reconcile/validate |
| 审查来源 | 本聊天传递的24项审查上下文、来源提交及台账位置的文件存在性 | 追加核查后已针对24项读取相关源码/测试/必要契约；无全文件逐行重审或运行复现；旧行号仍仅导航 |
| 原MVP边界 | 现有Dashboard中的SP-006、receipt-r327引用及S041–S046延期记录 | 追加核查已读SymbolicMap现有Java/runner/cases及局部历史runtime review，并核其ignored未跟踪状态；未重验旧receipt和历史整包摘要、不改判历史验收 |
| 观察 | Goal-DE-GOV-003/protocol-v2及task-record模板 | 只追加本登记任务记录，不修改observer的state/census/报告，不把7个未来Session计成已执行样本 |

原审查覆盖的65个生产文件、56个测试/harness及Dashboard独有脚本是历史范围。历史哈希相同快照仅按追溯关系处理；部分大harness和历史副本不能声称逐行完整审计。本轮仅将24项发现落实为未来任务，不扩大本轮审查覆盖声明。

## 登记验收检查点

| ID | 本次登记要求 | 检查方式 |
|---|---|---|
| REG-01 | BI、SP及7个Session编号唯一、todo、TSP完整且唯一归属，Goal未启动 | 读取最终Markdown；按表头检查新增行 |
| REG-02 | 24项连续编号、每项唯一负责Session、来源/风险/改法/验证/AC齐备，处置全未完成 | JSON解析与映射复核；不等同发现成立性验证 |
| REG-03 | 原方案要求、Session依赖/固定顺序、DEV49和地图保护、历史/延期边界完整保留 | 对比原始请求、Goal、Stage Plan和台账 |
| REG-04 | 只新增规划材料与5个Dashboard索引变化，原历史条目字节保留，无产品/测试改动 | 基线备份对比、Git tracked/untracked/ignored清单及diff-check |
| REG-05 | 链接可达、JSON可读、无预填修复成功或终态回执；检查与独立审阅结论分开 | 本地限定自检、独立规划审阅；报告只针对登记 |

本轮自检结果记录于[registration-check-r003.json](registration-check-r003.json)；独立规划审阅输出槽位为[registration-review.md](registration-review.md)。输出槽位未产生时不代表通过。它们都不作为未来24项修复的验证证据，也不改变本批todo状态。修复Goal的RED/GREEN、独立验收、final state和Stop Gate均待启动后实际产生。

## 执行与声明限制

本轮仅写Dashboard内规划/索引、写前备份及本任务观察记录；未修改生产源码、测试、依赖、数据库、Goal状态或历史证据，未运行安装、构建、测试、应用、Git暂存/提交/推送。Implementation Delta不适用：只改变文档与导航，没有产品或测试运行行为变化；canonical KB及BDD无需更新。

项目SGE要求未来非平凡修复的独立预审、有效准入、Validation和Stop Gate；其依赖及平台可信authority在本轮不物化、不伪造，启动时重新核对。当前规划审阅不证明Implementation Entry Ready，也不准许执行。当前规划登记与追加事实核查不跑修复Goal的Stop Gate，因此不会生成或声明GOAL_COMPLETE。

下一项始终是等待用户明确启动，而不是自动执行S047。若启动时文件、authority、范围、合同或能力变化，重新建立基线和必要独立审查；不能复用本轮规划自检代替修复验收。
