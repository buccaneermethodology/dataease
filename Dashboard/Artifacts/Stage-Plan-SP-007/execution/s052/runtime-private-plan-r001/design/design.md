# PRIVATE-H2、社区身份与原CSV fixture的精确设计候选

下一步先做**一次私有后端冷启动与只读入口观察**，暂不导入CSV或跑业务场景。前置是另一lane交付并独立绑定的当前backend/SDK产物；旧Jar不能替代。通过冷启动与真实Java停止观察后，再用正常身份和产品UI准备一份原CSV fixture，最后才进入原三个独立业务场景。这个顺序把环境失败、身份失败、fixture失败和产品失败分开，避免用辅助层绿测代产品通过。

本轮只写Design四件，接收端已validate/render卡，canonical SHA为`5282f5416b5a754aadf28fbe9aa8450471e9a37709617fdcd4e5457a9f58d48a`。没有实现、启动、构建、安装、联网，未读用户profile/实际配置/旧Token/业务数据库或XPack实现。源码读取只输出必要结构/键名/摘要，未输出配置秘密字面量。原24CR/11QAC/7Sessions、20/24和S041–S046延期保持；已通过smoke4源与原结果、固定Node toy候选都不改。若引用smoke保护统计，应为3786条记录/3785个不同路径。

## 首个匹配Builder切片

拟新增`tests/quality/s052-tooling/private-runtime/`下prepare-owned-config.mjs、playwright.config.mjs、private-startup.spec.mjs和README.md。只写这4文件与`Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-private-r001/run-r001`私有资源；具体写域须由后续card/admission批准。配置准备器仅生成固定结构和目录，不启动/终止进程；标准Playwright Test webServer管理一个Java应用，不新建manager或信号发送者平台。

首例PRIVATE-COLD-START只做：新0700目录及0600配置/凭据空对象→标准webServer启动已绑定新Jar→request核/model、/user/info和自有文件/监听/迁移事实→标准teardown停止并保留原始状态。没有browser、CSV写入、fixture资源或业务save。前置新Jar/Java绝对路径、新port、精确run root未绑定时不得启动；这些不是用旧Jar补齐的空项，也不影响当前完成设计。

未来命令模板为：

```text
cwd = <P>/work
exec /usr/bin/env -i PATH=/usr/bin:/bin TMPDIR=<P>/work/null <ABS_JAVA21> -Duser.home=<P>/home -jar <CURRENT_SOURCE_JAR> --spring.profiles.active=desktop --spring.config.location=classpath:/,file:<P>/config/application.yml
```

这里P的拟定绝对路径及完整配置键映射见completion-contract.json。另一lane的产物引用、Java和端口须在下一card固化，模板当前不可直接执行。标准env -i只给任务JVM明确环境，防止webServer.env合并父process.env时携入外部Spring/JVM配置；不输出父环境，不复用HOME/CODEX_HOME作任务变量。use标准webServer的reuseExistingServer=false、loopback新port、stdout/stderr、180秒启动上限、SIGTERM/10秒gracefulShutdown；不认领7070/8100/8110或现有服务。/model=true只是就绪候选，仍须结合本次spawn、绑定Jar、监听归属和新文件证明任务身份。

## PRIVATE-PATHS：两条配置路径都必须生效

P下固定home、work/null、config、metadata/meta、engine/data、cache、logs、credentials和data子树。JVM user.home指向P/home；主类会把java.io.tmpdir写成字符串null，因此必须从P/work运行并预建P/work/null，首次实测实际临时路径，不能声称-Dtmp能覆盖。主元数据库与引擎H2文件分开，沿MODE/大小写参数，单进程候选不启用AUTO_SERVER；实际冷启动仍须确认兼容。

Spring只加载Jar classpath配置和明确的任务override，并强制单一active=desktop。ConfigUtils另外读取P/home/opt/dataease3.0/config/application.yml；该固定文件必须同时写入dataease.path.ehcache/data/excel/report的绝对任务路径，不能只配Spring yml。Initializer设置Ehcache系统属性，StaticResourceConstants再从data派生map/map-origin/geo/appearance/report/plugin/i18n/front等目录。Spring侧还要显式定向engine、font、driver/custom-drivers、static-resource、exportData、i18n，以及substitule和share-secret文件。logback-spring.xml确实读取logging.file.path，须设为P/logs。完整28项映射与来源差异见合同，不复制任何源模板口令或秘钥值。

保持JCache，不启动Redis；H2 console关闭；日志不输出SQL值或完整配置。substitule/share-secret先创建{}且0600，父目录0700；SubstituleLoginConfig会原位生成新pwd/tokenSecret，ShareSecretManage生成新secret，均不能进入源码包/报告/trace。未知路径、符号链接、目录已存在、默认共享路径或监听非本次任务，均fail closed，禁止覆盖或借用。

实际观察至少包括：profile/H2Dialect/两个新H2文件、JCache目录、logs与资源目录、凭据文件存在及权限/键存在布尔、本次PID/port归属、迁移组1/2/3成功或具体失败。禁止查询actuator/env/configprops来转储秘密。InitSqlListener、CoreDataInit、EngineManage和ApplicationReady listeners会写版本、菜单、默认设置、演示数据、引擎/任务，不能把“desktop”解释成无副作用启动。只允许新空库、自有fixture，绝不导入旧业务元数据/连接。此设计不承诺OS级网络屏蔽；如实际可见任务/日志出现非自有连接，先停止并保留事实，不能用“没传凭据”当无外连证据。

## 真实Java停止：不套固定Node toy的结论

现有退出见证的27个固定Node toy候选保持原字节/范围。其child0/SIGTERM结果不是Java的维护入口证明。真实JVM在正常TERM后可能体现code143/signal=null，也可能由父观察到signal=SIGTERM；本轮未运行，不预造哪一种结果。

下一启动片必须冻结窄分类：标准webServer是唯一停止owner；记录其stop intent与绑定子进程身份，任何在stop intent之前的早退（包括0或143）均不能当预期停止。只有本次stop intent先于实际exit、无先行崩溃、正常shutdown日志及listener关闭，并且真实code/signal支持新策略，才判expected stop。超时强杀、状态不明或自然非零不记clean stop。

首次用标准框架现有可见日志/回调核实际code/signal、teardown时序、shutdown和监听；如果标准输出不能提供子退出状态，保留null/Unknown，不从CLI exit0推导，更不把Node toy observation拿来填Java空值。需要补窄Java observer时再给精确匹配设计/准入；不在此新造平台或回改旧toy。第一片可以产出有界启动事实与停止未知，不能提前声称完整Java退出见证已完成。

## LOCAL-IDENTITY：社区账号可生成，但desktop与DEV门禁有差异

当前核心SubstituleLoginConfig在loginServer缺失时启用，dataease.path.substitule被new File处理，因此默认classpath样式字符串不能当私有持久化方案；需上面的绝对任务文件。新文件为空时会生成当前任务口令和tokenSecret，不需要创建XPack用户、导入旧账号或读取已有Token。核心localLogin只允许admin，正常流程为GET /dekey→既有rsaEncryp加密name/pwd→POST /login/localLogin；服务返回签名token/exp。/user/info社区substitute返回id1/oid1，不能由此推出真实权限或所有后端请求上下文都已证明。

发现一处必须观察的兼容点：permission.ts在/model=true时允许无token进入并setUser；setUser沿用原cache token/time，不生成它们。而DEV复制readIdentity要求uid/oid/token/time都有值并与Store/cache一致。因此新profile的“编辑器可达”和“DEV会话可用”是两个不同观察，不能用自动desktop路由掩盖后者，也不能page.evaluate写Store或伪造model/Token绕过。

最小正常auth setup候选：使用新私有口令调用真实dekey/localLogin，随后标准Playwright storageState只搬运该真实登录token/exp及实际登录时间，新context由应用正常bootstrap setUser填充uid/oid。序列化复用已安装web-storage-cache，不手写其c/e/v格式；useCache的user.*前缀按真实pathname计算（根页面为de_v3_），origin必须是本次新前端。不得预填app.desktop、uid/oid假装后端结果。此处是明确的正常API身份setup方案，仍须独立预审；不是已经实现可用的结论。登录加密应复用已绑定前端协议/成熟库，不能新造密码协议。

首次安全观察先在全新context核真实/model、/user/info、路由和DEV诊断reason；若token/time缺失，再按审定的真实auth state进入新context，核身份一致性布尔/DEV session有效。token/口令/secret/state只保留在任务0600私有文件，不打印、不写HAR/trace/报告附件；只报状态、uid/oid和字段存在/一致性布尔。请求的V3UserUtil上下文属于实际运行依赖边界，本卡未读XPack实现；正常业务setup的createBy/readback失败应保留，不改鉴权或用默认放行掩盖。

## OWNED-FIXTURE：正常CSV入口与实际字段ID

原种子是已绑定的TeaMaterialExtended-r001.csv及Source/Oracle/Plan。30行、19列；基础id/date/shop/amount/purpose保全，其余扩展列的合成来源由原Plan声明。静态200条件14行/6761、500条件8行/5093已有来源支持；不是本轮私有导入/API结果。

按原Plan优先做一次产品正常UI导入，使用自有名称/folder，不改历史S01/S02资源：

1. ExcelDetail的uploadExcel发送multipart到/datasource/uploadFile，file是原CSV，id=0、editType=0。当前Server允许csv，ExcelUtils会解析表头/预览并保存到desktop ConfigUtils的excel目录，返回ExcelFileData/sheets和随机deTableName。上传成功不等于已入引擎。
2. 正常ExcelDetail选择sheet、清空传输用data/jsonArray，把sheets序列化Base64 configuration，POST /datasource/save，type=Excel、不传旧id。当前Server解码/文件校验、生成新ds id、createEngineTable并extractExcelData；先回读新ds/表和30行，不把HTTP/code0单独当导入完成。
3. 用新datasourceId调用/getTables与/datasetData/tableField，经正常DatasetUnion/CreatDsGroup创建一个非跨库单表dataset；POST /datasetTree/create的union/currentDs/currentDsFields/allFields沿真实UI生成。具体mode/type/临时ID形态需第一次正常UI请求确认，不猜DTO。DatasetGroupManage允许前端生成table/field ID并重写dataeaseName，不能把旧ID或f_字段名当新环境值。
4. POST /datasetTree/get/{id}和/datasetField/listByDatasetGroup/{id}回读真实字段；后者会listEncode。图表侧用现有getFieldByDQ→/chart/listByDQ/{dataset}/{chart}及CalculateFields解码，逐列核originName、id、dataeaseName、deType/聚合。Long全程按字符串，不能转JS number。
5. 正常UI创建每场景独立dashboard/chart与保存基线，或只在已冻结UI请求shape后允许API setup重放并重绑自有ID。原Plan要求native两条件树由真实UI产生：外层AND，amount gt 200或500，另含OR子树shop六枚举。当前ChartViewBaseDTO.customFilter为FilterTreeObj，必须保留完整items/default/null/enum/axis顺序；不直接写Store或构造假query响应。

owned-fixture.json只记非秘密归属：instance/resource/chart/dataset/datasource/deTableName、原CSV SHA、19列原名→新字段ID/dataeaseName/类型、预期树的语义映射与实际目录来源。映射不唯一、字段推断不合法、导入失败或原聚合不一致均setup_failure，不猜字段、改数据或降为首叶阈值。开始业务前，正常chartData/getData必须用真实全树得出原6761/5093；静态CSV计算不能替代。

DataVisualizationApi的saveCanvas/updateCanvas/findById是现有入口；findById当source=MAIN_EDIT可能恢复snapshot而写库，不能把所有读回都说成无副作用。基线需区分保存主表、编辑镜像和原场景重开语义，并保留实际请求。完整API/参数责任表在合同。

## FROZEN-ORACLE：三个身份分开，setup与业务分账

| 身份 | 固定动作/保存口径 | 恢复与读回 |
| --- | --- | --- |
| OBS-NUMERIC-GAUGE | 合法gauge目标200/6761，copy500→paste500/5093，candidate query1，业务save尝试1/成功1 | 正常退出重开保留已保存500/5093、空clipboard，不为清理另save回200 |
| OBS-PASTE-HISTORY | 先绑定实际服务器last_saved，编辑200→paste500→undo200→redo500；业务save0 | 退出拒绝草稿后，同resource/target/type和完整树与动作前last_saved相等；编辑200不能当已保存200 |
| OBS-SAVE-FAILURE | bubble-map已保存200，paste500，浏览器发送前abort save一次，成功0、不重试；800ms无成功提示/loading释放 | 释放route后退出重开bubble-map200/空clipboard，服务器完整树不变；不是后端事务故障 |

三个scenario的当前JSON pointer、expected/action_contract摘要和原source SHA都保存在input-manifest与合同。non_normative_provenance不可作runtime输入。不把undo塞进gauge，不给history补save，不把abort改成写后失败。

fixture_setup的create/save与业务观察窗口分开记全，setup完成后才启动该scenario的wire/marks；不能用setup名义隐藏业务窗口内的额外保存。环境owner的独立删除/回收不是业务save。首轮先停止自有服务并保留私有DB/原raw供独立回读，敏感凭据不公开归档；不能删除失败目录或已有服务。后续按原oracle完成恢复，再按匹配准入仅回收自己资源，保留主错误与恢复/清理失败。

## 最小反例、未知和交接

合同给了4个窄正反例：私有路径/所有权、真实身份与DEV一致性、原CSV导入及字段映射、真实Java预期停止与自然早退。当前所有运行结果均not_run。未知包括新source-build产物/Java/port、H2迁移与启动任务实际兼容、Java退出code/signal可见性、auth state实际消费与请求uid、CSV类型推断/图表合法配置和三个业务结果；每个未知均给了首次安全观察，不从旧报告或同名JAR填值。

下一步先独立审Design，再固化source-build引用和首片精确card/admission。冷启动片不顺带CSV/UI业务；正常身份与fixture另有小准入，首条业务仍gauge，其后按共享保存/快照影响跑history/save-failure。保留56映射及DEV49/Provider/真实权限/S053责任，不默认56UI全跑、不关闭CR或Goal。
