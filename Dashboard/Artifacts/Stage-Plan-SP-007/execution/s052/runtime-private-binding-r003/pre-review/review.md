# 首片PRIVATE-H2实际绑定：独立静态预审

**Design Freeze Validity = PASS_BOUNDED_ACTUAL_BINDING_DESIGN（实际绑定设计有界通过）；Implementation Entry Readiness = WAIT_FOR_ACTUAL_BACKEND_INDEPENDENT_REVIEW_AND_MATCHING_EXECUTION_ADMISSION（仍待backend实际独立通过报告及匹配执行准入）。** 当前阻断0、非阻断0、无需Design返修。绑定候选Jar存在且SHA吻合，不等于完整backend候选已经独立验收，更不是允许现在启动。

审查者 `/root/s052_smoke_independent_validation`，沿自己已审的PRIVATE-H2完整语义基线核具体Jar/工具/端口/目录与最小首片，不写实现。原卡在裁定前被root发现AC IDs继承backend模板，已停止消费并改用有效`pre-review-card-r004.json`，接收端validate/render通过，canonical SHA `a6b07b08be15716514bd64fcb4448bfd20b940a670dfa7f30688d2fe694f02f5`。卡差异仅card/snapshot/task身份和精确AC IDs；合同/范围/实际绑定字节均相同，旧卡及correction note保留，仍计同一首轮，不重置审查。相同context已复验。

## Read Manifest与确定性核对

完整路径/SHA见bindings.json。已读当前Design/合同/topology、有效卡及更正记录、原Design/独立预审、标准timeout解析合同和原72来源清单；重新摘要核72项来源全部相同，未重读秘密字面量或重复全源码语义审计。新增核Jar/Java/Node/CLI实际SHA、原来源评估、公开SQLProvider/SqlTemplate/SQLConstants调用与Jar目录。没有读取XPack专有实现、用户profile/配置/凭据或backend正在生成的独立报告，没有执行测试/服务/构建/安装/网络。

所有绑定引用当前SHA匹配。Jar候选SHA为`0bce5ec4ed0dbdd1ce2c9da3146543521625d3717829355ec1df45c0c0248003`，三个相关核心class存在；Java21、Node24.21.0、Playwright CLI精确路径/摘要成立。固定私有root当前不存在，四拟新增源码当前均不存在。端口18347是明确计划值，不是已预留端口；实际启动前必须重新核空闲和归属。

## 全部维度裁定

| 维度 | 实际Design判断与上限 |
| --- | --- |
| QAC08/09与首片范围 | 有效卡改为本片准确AC；4小源、1次request-only PRIVATE-COLD-START，只有/model、/user/info及私有资源/监听/迁移观察，没有browser/CSV/业务save。不因当前小片替原driver/56/DEV49或CR21–24通过。 |
| 双配置28键 | 本次继承标准解析合同原28键，Spring override与ConfigUtils固定home文件两链同存，4个固定读取键明确；固定port18347由本绑定覆盖原placeholder。metadata/engine不同新H2文件、fresh用户名/密码、JCache/log/font/driver/static/export/i18n及data派生资源都保留任务路径；JVM home与cwd/work/null对应主类tmp=null。 |
| 秘密和新库写入 | 准备所有目录0700、两配置及新substitule/share-secret {}0600；不取源模板/用户秘密。真实启动会迁移/初始化新空库及资源，request-only不是无副作用读取；不允许已有DB、身份fixture或业务写。报告只给存在/一致布尔，秘密不进trace/HAR/附件/公开记录。 |
| 标准webServer | startup_command与webServer.command一致；绝对Java命令env -i，显式user.home/单一desktop/config location，cwd固定。reuseExistingServer=false，实际标准键timeout=180000、gracefulShutdown.timeout=10000，原N01时间键映射在当前绑定层已核实。标准webServer是唯一启动/停止owner，无新manager/信号平台。 |
| 身份/真实Java停止 | /model/userinfo不单独证明任务身份，仍须本次Jar/spawn/listener/文件/迁移对应；HTTP403或端口ready不能替代。标准诊断只可观察已有可见stop intent/退出/日志；code/signal/时序不暴露则null/Unknown，不从CLI0、143惯例或旧Node toy填值，强杀/早退不作clean stop。 |
| 失败与后续 | 一次执行失败保留实际阶段/原目录/日志，不自动重试、修核心/权限/POM或删除失败目录。可以交启动事实与停止Unknown，不要求先造无限证明能力。backend独立报告未交是明确准入前置，不作为当前静态Design阻断。 |

新四源码尚未实现，所以本轮不把这些计划记成已生效的文件权限、完整私有运行或实际Java停止通过。后续Builder必须按这份完整合同落实、交另一独立Validator核实际候选，不能用当前Design PASS跳过实现验证。

## sqlTemplate.stg的独立有限核对

原root评估明确不是独立验证，本lane因此读取实际Jar目录和公共源码核对：包内没有`.stg`条目；当前`SQLProvider.java`第44/79/158行均使用`new STGroupString(SqlTemplate.PREVIEW_SQL)`，`SqlTemplate.java`提供Java内嵌模板；公开core-backend主Java/sdk Java排除target后，对`SQL_TEMPLATE/sqlTemplate.stg/STGroupFile`的定向搜索只见SQLConstants常量声明，未找到当前核心直接文件加载调用。这支持“包缺stg是事实，但不能据此先验认定当前核心查询故障或要求修POM”。

没有证明动态反射/专有扩展不依赖它，也没有运行实际query；保留这两个上限。不会追加新CR、修改POM或以Java模板存在声称查询产品已通过。

## 执行前必须补齐与未核域

1. backend完整实际候选交齐，由另一独立Validator给包来源有界通过，并绑定到当前Jar/source/SDK实际字节。
2. 新Builder/execution admission绑定有效r004卡、本合同/本预审、真实backend review SHA及实际topology/action/target/4源和artifact写面；本卡本身不授启动准入。
3. 执行前重验Jar/Java/Node/CLI及原公开输入无漂移、18347空闲、root仍不存在。冲突应新revision，不清旧结果或认领7070/8100/8110等已有服务。
4. 实现后按合同核双配置28键、port18347、路径/权限/无秘密归档，再执行唯一request-only首例；原环境失败和Unknown据实保留。

未核真实运行的profile/迁移/H2/JCache/资源/监听与身份、Java停止code/signal和时序、后续auth/CSV/浏览器/业务save/权限/保存重开及最终Goal对账；原因是本轮只Design且实际backend独立验收未到。它们不是被忽略或判通过，而是由后续精确小片观察。本次无新增发现或同类残余，无需返修；Design证据留在Dashboard，不升级canonical产品真源。

原24CR/11QAC/7Sessions、20/24及延期保持。仅写本pre-review的review.md、findings.json、bindings.json，不关闭CR/Session/Goal。
