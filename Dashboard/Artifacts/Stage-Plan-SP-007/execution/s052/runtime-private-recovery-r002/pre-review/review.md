# 私有engine初始化：最小配置恢复的独立静态预审

**Design Freeze Validity = PASS_BOUNDED_CONFIG_RECOVERY_DESIGN（最小配置恢复设计有界通过）；Implementation Entry Readiness = WAIT_FOR_FIRST_RUNTIME_INDEPENDENT_REVIEW_AND_MATCHING_BUILDER_ADMISSION（须先取得首轮实际partial包独立报告并形成匹配Builder准入）。** 阻断0、非阻断0，无需Design返修。当前不运行，也不将新写法已知可绕开该guard推成实际引擎已就绪。

本片修的是测试环境Design给engine URL的形式，不改生产安全policy/SDK/Jar/POM，不改metadata URL。原run-r001接口case1/1、engine初始化异常与Java终态Unknown三层记录保留，新run-r002重建空环境/新随机凭据，验证引擎记录和启动错误；不会直接进入auth/CSV或产品业务。

独立审查者 `/root/s052_smoke_independent_validation`。接收端card validate/render通过，canonical SHA `5e5442db65682306c77ec80150bf5afb5f846209c9d1380f0d8c9a49786662a8`，context校验通过。读取了新合同/config-policy/cause/Design/topology、首轮候选result和脱敏observations、原4源及完整patch、原绑定/已审policy、公开H2/guard/EngineManage/JsonUtil/Listener/EngineApi/EngineServer/DTO及必要Calcite初始化调用。完整Read Manifest与SHA见bindings.json。

没有读旧私有配置/秘密值/DB内容或XPack，没有执行prepare/测试/服务/构建/网络，也没有写作者实现。首轮失败事实在此用于设计原因分析；首轮runtime的完整独立裁定仍由另一Reviewer给出，不以作者候选自报代替。

## 原因与只改engine URL的依据

公开源码显示：EngineManage用engineUrl填H2配置，`JsonUtil.toJSONString(h2).toString()`在保存引擎记录前执行；Jackson读取H2.getJdbc时进入现有JdbcUrlSecurityPolicy。guard的COMMON_DANGEROUS_FRAGMENTS明确包含`file:`，而H2 URL设置白名单接受本计划MODE/MySQL及两个boolean键。当前`jdbc:h2:file:/...`因此与guard不兼容；JsonUtil捕序列化异常、记录错误并返回null，随后toString触发NPE；DataSourceInitStartListener捕获初始化异常后仍会让HTTP可响应。这与候选脱敏记录的两项具体错误相互支持。

新引擎形式`jdbc:h2:/绝对任务路径/engine/data;MODE=MySQL;CASE_INSENSITIVE_IDENTIFIERS=TRUE;DATABASE_TO_UPPER=FALSE`沿EngineManage既有默认URL同族，保持相同私有文件目标和设置，只去掉显式file:片段；不是修改或削弱guard。Spring metadata URL直接由Spring datasource消费，不走这个H2 DTO序列化链，故metadata仍保留`jdbc:h2:file:`，不顺带改动。真实连接、序列化和启动是否成功仍待新运行，不由静态分析签通过。

## 完整继承、输入与安全边界

| 核对面 | 独立结果 |
| --- | --- |
| 28键/双配置 | 将原policy路径整体替换为新root后逐对象比较，config_key_map只有dataease.path.engine一项语义变化；键集合仍28，Spring/ConfigUtils双配置、4固定读取键、tmp=null/work/null、H2分文件、JCache/log/资源与凭据路径保持 |
| 路径与命令 | planned paths、first_builder_scope artifacts、cwd、Java TMPDIR/user.home/config location、stdout/stderr和新artifact scope全部指run-r002；没有误用旧run-r001的执行写目标。仍引用旧run-r001 Jar来源是只读来源绑定，不是旧私有运行复用 |
| 新旧保护 | 新run-r002当前不存在；旧run-r001、秘密配置/DB/raw和原4源patch不覆盖。未来先保存4源前像、精确delta和旧run非秘密保护记录，credentials新随机/{}，目录0700/文件0600保持 |
| 小参数而非平台 | prepare不再硬编码旧r003，改为必须给S052_PRIVATE_BINDING_PATH/SHA256；缺失/不符立即失败，无旧合同fallback。合同只描述digest策略，实际SHA由单独execution-request与准入传入，无自引用hash循环；仍只原4小源，不加registry/manager |
| 成熟复用/一次执行 | 同Jar/Java/Node/CLI摘要当前相符；标准Playwright配置/expect.poll/框架webServer复用，timeout180000与grace10000，唯一stop owner。只一次prepare+一次CLI，无自动重试/补种/修产品/删除失败目录 |

低层继承policy保留通用命令占位和“尚未绑定”的历史说明，当前精确bound合同显式提供实际命令/写域并规定首轮独立报告前置，不能把低层模板单独执行。该层次没有造成当前命令或路径冲突。

## 新就绪观察与错误gate

EngineApi的`GET /engine/getEngine`是当前查询入口；EngineServer读取引擎记录、序列化并加密configuration后返回DTO，没有调用engine save/validate。DatasourceDTO.id具有ToStringSerializer，非空字符串id与type=h2判断有契约来源。客户端只保留HTTP/业务状态、id/type存在或相等布尔，不记录configuration、完整body、header或秘密；正常加密/缓存等副作用明确受私有边界约束，不把GET解释成OS零副作用证明。

新case保留原model/userinfo身份，增加10秒内标准expect.poll等待实际引擎记录，不是CLI重跑；请求/业务失败、id缺失或type不符不能被HTTP200掩盖。同时实际日志若出现原JsonUtil file:拒绝、Listener初始化异常或Fail to init engine connection，即整体环境未就绪。它补齐原“HTTP就绪不等于初始化成功”的最小观察，不改业务oracle或新增CSV路径。

引擎目录暂空本身不作独立失败条件：EngineManage首先保存记录，物理文件/连接是否已创建应按源码和实际事实说明。engine id/type与无已知初始化错误也只是当前环境首片就绪证据，不证明完整查询/后续业务通过。实施后仍须独立核实际错误gate是否落实、日志窗口和秘密输出边界，不能只因CLI0写环境PASS。

## 停止、未核与准入

java_stop_policy与原policy逐对象完全相同：无stop intent的早退/自然非零不能当预期停止；标准webServer唯一停止owner；实际code/signal/时序不可见仍null/Unknown，不从CLI0、143惯例、监听消失或旧Node toy补值；engine修复不能关闭CR22。

当前无阻断/非阻断发现和同类路径残余。实际Builder前仍须取得首轮完整partial候选的独立报告，保持API pass/engine error/JavaUnknown分层并绑定字节；再将本预审、新合同SHA/policy、Jar/工具/4源前像、execution-request的两个env输入、实际topology/action/target写面纳入匹配准入。执行前重新核18347无监听、run-r002不存在和所有输入未漂移。等待这份独立报告不是静态Design阻断，也不允许提前实施。

本轮未验新的H2连接、engine API实际权限/响应、新错误gate实现及运行、Java终态/完整进程组、OS全网络I/O、auth/CSV/业务/真实权限/保存重开及Goal最终收尾；原因是本轮只设计且原运行独立Review未到，未知保持。没有修改或重新定义原24CR/11QAC/7Sessions、20/24及延期。仅写pre-review三件，不关闭CR/Session/Goal。
