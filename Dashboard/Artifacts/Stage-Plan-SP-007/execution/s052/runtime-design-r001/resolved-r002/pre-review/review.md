# S052 runtime Design 第2轮独立短Delta预审

**Design Freeze Validity = PASS（本轮有界设计修订通过）；Implementation Entry Readiness = READY_FOR_MATCHING_MINIMAL_ADMISSION（首片可准备匹配的最小实施准入）。** 首轮B01已在设计层独立确认处置；N01的后续Maven settings设计要求已补齐。当前新增阻断0、非阻断0。本报告不签准入，不证明环境/实现或运行通过，也不关闭CR/Session/Goal及旧webServer角色阻断。

同一审查者 `/root/s052_webserver_api_pre_review`，runtime-design-r001 第2轮，未重置轮次。接收端validate/render卡通过，canonical SHA为 `380df3e2bdaa71c831dc8ff8e7573b860d16068b9b919cff9689634e8ccf64e3`；context validate及卡/context全部required引用摘要通过。原r001四件和FAIL报告保持不变。本轮完整阅读resolved-r002并对原合同做全量结构差异检查，审查范围仅集中修订与相连边界。

## 首轮全部发现的处置

| 原发现 | r002实际修订 | 独立裁定 |
| --- | --- | --- |
| S052-RUNTIME-PRE1-B01 | 采用标准browser/context/page fixtures，use.channel=chrome；只保留小Node HTTP fixture；不调用launchPersistentContext、不传profile路径 | 设计层已修复，消除无持久需求的手管浏览器生命周期 |
| B01派生承诺撤回 | 合同明确列出逐case独立persistent browser、profile必须在证据根、逐case断连/profile删除三项withdrawn_agent_derived_obligations及依据 | 明确处理而非静默省略；不减少原CR/QAC或两技术oracle |
| B01改路环境联动 | config若存在PW_TEST_CONNECT_WS_ENDPOINT、PW_TEST_REUSE_CONTEXT、SELENIUM_REMOTE_URL任一键即配置失败；只查存在，不读/打印值 | 覆盖已装标准fixture/普通launch的连接、复用及远端入口；不扩环境管理器，不声称当前环境实际有这些键 |
| S052-RUNTIME-PRE1-N01 | 两条未来Maven命令均加自有user/global settings的-s/-gs；条件要求必要JVM env与全部路径由对应卡固化 | 后续入口的设计注意已处理；仍不是现在允许构建或证明settings文件已存在/生效 |

标准fixtures的实际隔离与收尾来源沿首轮已读锁版实现复用，本轮相关源码摘要相同。项目finally只关闭自己的HTTP连接/server；框架负责browser/context/page生命周期，主错误及teardown失败走标准结果。SM01不再要求worker browser在该case结束时断连；SM02明确相同browser fixture下独立context。此责任划分与成熟工具边界一致。

## 保持不变的行为与边界

独立对象比较确认：首片id/purpose、四个拟新增文件、唯一新0700artifact root及已有目录拒绝策略、固定cwd/argv/env、workers1/retries0/forbidOnly、20s/60s、chrome/headless/640×360/scale1、list/json、RED说明、禁止事项及父分母均未改变。

两case仍为SM01和SM02：正常marker、真实按钮0→1、实际browser.version、PNG原件/SHA/640×360尺寸；错误HTTP200页实际marker=wrong-runtime-fixture，由同一身份函数拒绝并匹配S052-SMOKE-IDENTITY_MISMATCH。核心when/then与指纹相等；变动只有Given的标准fixtures表述与收尾责任。浏览器缺失、超时、断连等仍不能冒充身份负控成功；PNG不自比较，不推出产品视觉正确。

后续PRIVATE-H2全对象及RESTRAINED-REGRESSION全对象与r001相等。CR21三个scenario frozen_refs、首条/后续身份、proposed files、scope及依赖完全相等，未混写gauge1/1、history0、save-failure1/0或恢复oracle。CURRENT-SOURCE变化仅为既定settings隔离修正；Maven模板占位路径仍是下一card前置，不是可直接执行的新命令。首片不运行Maven/Vite/JAR/H2/产品，不因这些后续Unknown被阻。

新增fixture_seed_ref准确绑定已读root静态报告，SHA为 `0d419661594cd19356423cc7fa3f9cf190c3fbce4ea89743f14e584038775844`。修订明确原30行CSV及基础5列来源、root标准csv/Decimal重算6761/5093，且不把它当私有导入、真实字段/API或保存重开通过。本lane沿首轮读取/来源摘要核验复用，未重算聚合或运行产品。

原source-and-runtime-inputs容器、冻结业务表及相关锁版fixture源码摘要保持；复用首轮3570源、214依赖、三业务oracle和56集合验证，不重做不变大清单/矩阵。本轮未把新文档状态当新运行证据，也没有复用另一个正在实施候选的未完成结果。

## 可推进的最小入口与未验边界

root可为**RUNTIME-SMOKE**准备新的独立Builder卡和匹配execution admission，绑定resolved-r002完整合同、本预审、有效context与实际topology/action/target/写域。准入只涵盖四拟新增文件、既定自有artifact根和两技术用例；不含后续产品/构建/安装，不触退出见证写面。实现时应实际验证标准fixtures、三个控制键的拒绝、正常身份/点击/PNG、错误身份具体指纹、自有HTTP收尾及标准错误传播，不以本次设计PASS替代。

后续CURRENT-SOURCE/PRIVATE-H2/CR21仍须各自精确输入与准入；Maven settings路径/必要env、依赖closure、私有配置/端口/字段ID/API/真实图表来源等尚未运行证明。Chrome实际启动及158与锁版159兼容、截图/fixture清理、产品保存重开均not_run。原24CR/11QAC/7Sessions、20/24、S052进行中/S053未完保持。

本轮只写pre-review三件，没有实施、运行server/browser/Playwright/产品/构建/安装/网络，没有读用户profile/settings或环境值。没有新增finding，无需重开首轮全基线；后续实际实现由独立Builder交付，再交独立Validation。
