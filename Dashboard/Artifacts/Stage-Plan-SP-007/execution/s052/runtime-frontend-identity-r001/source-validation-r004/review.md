# 第四轮语言设置源码的独立增量核查

**源码检查通过，但本轮审查的实际上下文分派不符合任务卡，当前晋级被阻断。** 源码维度0发现；新增治理阻断1、非阻断0、待答问题0。准确结论为 `BLOCKED_CONTEXT_TOPOLOGY_MISMATCH_WITH_SOURCE_CHECKS_PASSED`，当前不能凭本报告进入准确准备阶段，也不证明R4身份通过或R3取消原因。

## 当前来源与完整差异

当前validator card canonical SHA `fef4797658cbe2a88dc3e1a357868b59ae4e05ae097593992bc7f67840a1aee3` 独立复验通过，context以官方validate_packet验证通过。当前卡、六件、来源/快照和必要历史入口共42个去重安全引用逐摘要/bytes核合，详见bindings；没有全扫5994或重复旧矩阵。

独立按四源修前固定快照与当前after重建完整统一diff，与冻结patch逐字节相同，SHA `09d434f09eadfeb936670e49c646c2c909779c46ee5ff0ce06de91a41d10ee92`。四after快照均等于当前源码，源码集合未增删。helper只改第7/9/10行：plan、designSha、manifestSha；config全文不变。README准确保留R3实际失败、语言/reload因果Unknown和R4候选上限。

写前身份单独判定：source-before四源摘要/bytes与已接受R3 after相等，spec使用B01修后after；能取得的HEAD/index blob字节也与这些固定before相等。源Builder card/contract中的旧可变源hash是写前证据，不能要求授权修改后的current仍等于before；本次以固定快照和source-before验证其历史绑定，其它稳定card/contract/context/pre-review/topology/admission引用当前摘要仍准确。admission为builder、target精确原四源目录、status approved；作者记录的首次写前gate为pass，本Review核其可重建来源，不重跑必然遇到预期源变化的旧写前card。原卡及失败不回写。

## 最小改动与判断保持

同一guardedContext仅新增 `locale: contract.locale_fixture_r004.fixture_locale`，当前独立加载合同该值为zh-CN。原storageState条件展开与serviceWorkers:block保持，FI01/FI02空context及FI01恢复context共用，未在config重复设置。

两次原bootstrap成功后各新增一次实际 `navigator.language === expectedLocale` 的原生只读Boolean回调，以及一次现有requireTrue严格断言，分别保留emptyContextLocaleMatchesFixture/restoredContextLocaleMatchesFixture。不新增Store/cache/用户读取、认证请求或注入。回调false和evaluate拒绝均进入原外层安全失败及清理路径，没有转换为成功或新增重试。

独立核去掉唯一locale参数与精确四新增行后，整个spec字节等于B01已接受修后before。因而原ready/16键/B01记录完成性、auth/HTTP、事件计数与分类、assertNetwork零失败和close/fixture原文均保持；这不是只比较函数名。新增语言观察不会豁免ERR_ABORTED或覆盖网络失败。

## 实际执行的有限检查

固定Node24.21.0下三语法检查逐项exit0；无动作helper import/loadDesign exit0，实际得到run-r004、zh-CN、139 overlay和原合并147/唯一140。没有import整spec、注册tests或创建phase。

读完现有focused-controls.cjs后，独立使用env-i原样复跑，exit0。13条记录由2条完整源码不变证明、2条实际guardedContext选项控制、8条实际runIdentityCase/原生回调控制，以及1条run-r004缺席组成，不称13条真实浏览器测试。

| 真实源码片段的合成场景 | 独立结果 |
| --- | --- |
| 空/恢复context选项 | locale精确zh-CN；serviceWorkers保留；仅恢复context含原storageState。 |
| FI01、FI02语言正确 | 合成原auth/网络前置成立时走原候选成功分支；FI01两次evaluate/一次storage，FI02一次evaluate/零storage。 |
| FI01、FI02空context语言不符 | empty_real_bootstrap阶段失败；未执行login或storage。 |
| FI01恢复context语言不符 | new_context_real_bootstrap阶段失败，原清理继续。 |
| 空/恢复evaluate拒绝 | 分别在原对应stage失败，观察字段未伪写true。 |
| 两次语言正确但首网络失败8次 | 仍在network_boundary失败，原零失败条件有效。 |

这些控制执行真实guardedContext/runIdentityCase和原生回调片段；browser、bootstrap、auth、filesystem为公开合成seam，不能代替真实FI。其它18个函数由完整spec最小差异还原证明不变，无需重开Acorn、旧296/754/1007矩阵。源码git diff --check exit0，run-r004在检查前后均不存在。

## 收束前新增的实际上下文分派差异

root在本三件写出后、最终读回冻结前直接披露：本轮R4预审、Builder及当前Reviewer实际spawn使用fork_turns=all，而各自card声明topology.fork_context=false。当前Reviewer也确已收到父线程继承上下文。此事实晚于源码检查，触发重新评估晋级结论；旧卡、源码、已有检查和历史报告均不回写。root将另保存实际事件，本报告只记录其直接披露，不伪造宿主凭据或未来摘要。

按全局SGE执行不变量6，fork_context=true不得作为合规独立lane放行。因此登记唯一治理阻断 `S052-FI-R4-SOURCE-G01`，覆盖本轮三类lane的同类差异。角色作者分离、写域和实际字节检查仍成立，13纯控制等直接观察没有被否定；但不能声称本次实际上下文分派完全符合卡，也不能维持原拟的独立PASS/READY准备预测。该条不是新产品CR25，不要求修源码或重跑旧大矩阵。

可行恢复是root保留实际事件，用显式fork_turns=none另派新Reviewer，按新卡核同一冻结R4源码、原Goal/Design/写前身份及本次检查事实；新Reviewer决定必要独立复验范围。纠正后的当前源码审查可形成新的接受来源，历史Builder/预审/本Review的分派不合规仍须保留，不能被新报告追认为历史合规。此为可继续的内部恢复入口，不需要重复申请已授业务授权；当前报告不预判新Reviewer或后续Gate的结论。

## 当前剩余与下一准确入口

全部预声明源码维度和同family已核完，源码当前输入无新增源码阻断残余；上述实际拓扑差异另计治理阻断。实际浏览器语言、FI01/FI02、R3因果、R4前后端准备和固定request/collector、Java raw/全组、CSV/业务与生产库/真实权限均未由本轮观察。

本报告当前不能作为下一prepare准入的充分独立接受来源。root先保存下述实际拓扑事件，另以不继承父上下文的新Reviewer核同一冻结源码及实际检查记录；纠正后的独立审查通过后，才能另拟准确前端prepare卡/admission。实际frontend/backend准备、统一实际输入/request/collector核与外部双摘要一次新冷runtime仍各自完成，不能预签未来绑定或复用R3根。现有源码检查不保证未来运行通过，也不改变R3失败。

原24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo及延期保持。Reviewer仅写本三件后停写，未修源、未读取/hash秘密/DB/state/raw，未prepare/CLI/Java/Vite/Chrome/网络/信号/安装，未关闭CR、Session或Goal。父Goal状态与Stop Gate由root负责。
