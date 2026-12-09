# R4 当前设计与源码的隔离上下文独立核查

**当前冻结设计和源码有界通过，新增源码阻断0、非阻断0、待答问题0；历史分派偏差继续保留。** 本报告的准确结论为 `PASS_BOUNDED_CURRENT_R4_DESIGN_AND_SOURCE_WITH_HISTORICAL_G01_RETAINED`。这只补足当前候选的独立接受来源，不把真实身份测试写成通过，也不把原Goal写成完成。

## 本轮身份、原目标与来源

本Agent为 `/root/s052_r4_clean_context_validator`，本次任务由父协调者明确以 `fork_turns=none` 分派；本Agent接收本任务卡与文件入口，没有继承父聊天历史。此为实际接收上下文及分派声明，不伪称宿主签名凭据。先独立执行官方card验证，canonical SHA为 `9252c1c7d1b31405fb0e65449c129d471d931632fb369c00324e8864a412f2a7`，结果pass；官方context结构校验exit0。

已读原启动授权、原Goal及执行合同、R4设计/源码合同、真实四源、作者六件、完整差异及修前/修后固定快照；按条件补读前一源码审查三件和偏差记录。50个去重安全引用的摘要/bytes核合见bindings。未读取/hash秘密、DB、storageState内容或raw。

原Goal仍是24项发现、11项验收条件、7个Session全范围，当前20/24只是已有进度。QAC-08要求真实副作用与可靠失败传播，QAC-09及CR21–24要求维护driver、退出语义、图片和Python等原义务；本片只为技术身份测试提供明确语言条件，不能替代这些完整义务。未批准任何Scope Delta，未关闭CR、Session或Goal。

## 冻结设计与真实差异

独立比较R3和R4合同，30个合同活动指针及manifest两个活动指针均是精确run-r003→run-r004迁移。manifest除两个活动字段与新增R4说明外，原对象逐项相等；2411源码、137直接依赖、1127包条目、46个scope、139 optimizer，以及frozen_cases、真实auth/cache/state、HTTP、网络和原R3诊断块均保持。没有重新扫描5994输入。

独立从四份固定before和当前after重建完整统一diff，与冻结patch逐字节相同，SHA `09d434f09eadfeb936670e49c646c2c909779c46ee5ff0ce06de91a41d10ee92`；四after快照均等于当前源码。before与source-before、已接受R3 after/B01修后after、可取得HEAD/index字节一致。旧card中的可变before引用只证明历史输入身份，不要求授权改动后的current回到before；历史写前通过仍不能证明实际分派合规。

helper只有第7/9/10行的plan、designSha、manifestSha绑定变化，config全文不变。删除spec唯一locale选项和四条新增观察/断言行后，**整份spec字节精确等于B01已接受修后版本**。原ready、16键投影/B01、getter/cache读取、auth/HTTP、事件计数、网络零失败、close及fixture因此保持。没有重跑旧AST或296/754/1007矩阵。

## 原生语言检查与实际有限控制

公共guardedContext的唯一newContext传入合同固定zh-CN，保留serviceWorkers:block和仅恢复时的storageState；FI01/FI02空context与FI01恢复共用。两次原bootstrap成功后各进行一次原生navigator.language精确比较，只返回布尔，再走现有严格requireTrue。没有新增Store/cache/身份读取、认证请求或语言注入；false和evaluate拒绝继续进入原安全失败及清理。

已读锁版Playwright的手动newContext及创建前hook：config.use.locale同样可传播，显式选项的理由是调用点明确，并非框架缺少继承能力。实际产品语言缓存/浏览器初值及reload条件支持该候选假设，但R3实际语言与8次取消因果仍未证明。

固定Node24.21.0的三项语法检查分别exit0；无动作helper import/loadDesign exit0，直接得到run-r004、zh-CN、139 overlay、147合并项/140唯一项。没有import整个spec或注册测试。已审focused-controls.cjs后独立原样执行，exit0，13条记录全部通过：

- 2条整份源码不变证明、2条实际guardedContext空/恢复选项控制；
- 8条实际runIdentityCase及原生回调控制：FI01/FI02正确语言、两案空context语言false、恢复语言false、空/恢复evaluate拒绝、语言正确但网络8失败仍拒绝；
- 1条run-r004不存在检查。

这些是实际源码片段加合成browser/bootstrap/auth/filesystem接口，不是13条真实浏览器测试。git diff --check exit0。README保留R3真实失败和因果Unknown，不声称当前R4已运行。全部预声明维度及同类分支已核完，当前输入未见新增源码阻断残余。

## G01历史保留与本轮后的边界

前一报告 `source-validation-r004` 的 `S052-FI-R4-SOURCE-G01` 仍是有效历史事实：R4预审、Builder和前一Reviewer实际fork_turns=all，与各自card.fork_context=false冲突。旧报告及偏差记录摘要均已复验。本次新独立核查只解决当前冻结候选缺少隔离上下文接受来源的问题；**不把G01标为历史合规或删除，不补签旧预审/Builder的写前程序合规，也不要求为此回退源码或重复旧大矩阵**。最终状态审阅仍须如实吸收该偏差。

在继续执行的通常路径下，当前结果足以另拟准确前端准备卡，仍需绑定本报告、当前四源、R4合同/manifest、新根、准确动作/写域及准入；这不是对未来prepare、binding、request、collector或runtime的预签。前后端实际准备、统一输入核、外部双摘要一次新冷运行与原两FI均未由本报告完成。

父协调者本轮转达用户最新指令“本轮检查结束后，就不要启动新的轮次了，尽快结束Goal”。本Agent因此仅冻结本三件后停止，不启动新检查轮、实现、prepare或runtime，也不发准备卡。当前R3的FI01仍为network_boundary失败/FI02未运行，R4真实FI、Java raw/全进程组、CSV/业务链、生产库与真实权限仍未验；原CR21–24 open、S052 doing、S053 todo及延期责任不能因用户要求收尾改成通过。用户停止后的Goal收束状态、原未完成清单、最终状态绑定和Stop Gate由root处理。

