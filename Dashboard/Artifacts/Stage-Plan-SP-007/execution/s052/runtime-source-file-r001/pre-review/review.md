# 独立预审：新增标准file仓库的一次真实SDK观察

Design Freeze Validity：**PASS**。Implementation Entry Readiness：**READY_FOR_MATCHING_MINIMAL_ADMISSION**。当前阻断0，非阻断0。root可以据冻结摘要/action/target给独立Builder签发新的匹配准入；本报告本身不签准入，不意味着file实测或SDK构建成功。

本lane按唯一卡 `pre-review-card.json` 接收，canonical SHA `1dc845567c0ea645289c2ed8e847abe860a47dd62da9d8dc5e24fc506a73f9b2`；重新validate/render与context validate通过。审查的是root新写的精确Design/contract/manifest；前轮只读选型作为有摘要的来源依据，不把建议当实际执行证据。只写本pre-review三件；没有准备新root、执行Maven/Java/安装/网络/应用，没有改作者文件、原五次失败或旧root，没有读取用户settings/rc/.env或配置凭据。

## 确定性输入与配置核对

| 面 | 独立核验 | 裁定 |
| --- | --- | --- |
| 1169源码 | 所有原文件逐项重新计算SHA/大小，检查普通文件及非symlink；与原source_files整行相等。再次独立枚举SDK/backend实际POM与src/main，排除target/static/dist/flattened/DS_Store，集合1169精确相等。 | 14 POM、SDK722 Java、backend419 Java及14资源保持。当前main完整分母没有改成旧二进制或小main；本条不等于逐行业务审计。 |
| 559 seed | 所有原文件摘要/大小通过；独立从原502加四份实际supplement-copy清单重建，新增分别36、6、6、9，共57，映射精确等于559。无多/缺/重复。 | 不夹带第5次失败后尚未补入的15候选，不复制旧root结果或自有3.2.0安装物。license-sdk保持既有外部binary例外。 |
| 5工具链 | 与原5项逐行相同，实际文件SHA/大小/普通文件均复验通过。 | 本轮共1733项输入重新绑定。另重新核115份选型来源输入，无漂移；没有运行版本命令或声称完整toolchain闭包验收。 |
| 路径 | 新run-r001目前不存在，且不是dangling symlink；祖先未发现symlink。paths全部在新独占根内，source/seed相对路径无absolute/..，实际源解析各在repo/cache根内。 | 同原source/缓存逐文件复制，不copytree全库；source不带旧target/static/Q/.mvn或用户配置/XPack。 |
| settings XML | 两个完整UTF8字符串均解析有效。global无子配置；user只有profiles与activeProfiles，一个id=s052-local-cache-read的profile并同名激活。 | repository和pluginRepository各一项，id均为s052-local-cache，URL精确为file:///Users/xiaomei/.m2/repository/，release=true、snapshot=false。无mirror/server/proxy/localRepository覆盖或pluginGroups。 |
| 私有准备 | 合同要求新根0700、标准Python umask0077意图、settings O_EXCL0600，源/seed/toolchain先复验SHA，生成settings只用冻结文本。 | Builder须使用Python3合法八进制写法0o077落实umask语义；本设计没有冻结可执行prepare代码，不能据文字声称已创建。原深层目录mode精度问题已由本次明确umask要求覆盖。 |
| 替换env | manifest env与single_command.env完全相等，env_inherit=false。将旧根名换成新根后，各env键/值没有其它变化。 | 固定JAVA_HOME/PATH、私有HOME/user.home/TMPDIR/java.io.tmpdir/MAVEN_BASEDIR；MAVEN_SKIP_RC=1。不继承MAVEN_ARGS/CONFIG/DEBUG_OPTS/JVM注入等未列变量。repo当前仍无.mvn，隔离副本不带它。 |
| 唯一命令 | manifest与contract的single_command完全相等。除根路径整体替换外，argv与原SDK-INSTALL的唯一新增是-X和-Daether.offline.protocols=file，-o保留，唯一goal=install，-f仍是根pom。 | 仍为12模块SDK reactor，不执行core聚合/前端、backend package或clean。must_complete_before字段只是原顺序依赖，不授权backend。 |
| 日志与写域 | stdout/stderr、repo.local、settings、cwd和JVM私有路径全部指新根；原五次失败与旧run-r001未作为写目标。 | -X是一次私有观察的明确delta；配置URL出现与实际HTTP传输严格区分，不因debug列出central URL就误判联网。 |

## 标准Resolver语义与范围边界

本次设置准确采用前轮较小备选：**无mirror，独立新增file仓库与plugin仓库，原central/fit2cloud仓库及ID保持**。本机DefaultOfflineController默认协议例外为空；保留-o并明确offline.protocols=file才放行file。HTTP仍受Resolver离线控制。这是已绑定实际实现的静态依据，不是本轮传输已观察通过。

前轮已核DefaultMetadataResolver的HTTP RepositoryOfflineException catch：若已有对应localFile，返回该metadata并跳过后续更新；新file仓库缺maven-metadata.xml只影响自己的repository key。新Design据此保留central metadata，且要求前后SHA/有无及独立file metadata negative/删除实际读回，没有把本地cache冒充正式发布仓库。原metadata-central的44d9a236...字节仍在559 seed中；不复制resolver-status。是否实际触及json-path范围和实际选版必须另列。

VersionRangeResolver合并各repo版本并保留版本→repo映射；DF/BF collector对已绑定RemoteRepository可返回singleton。因此缺失该版JAR并不保证改走file。合同准确写出这点；2.9/3.0现有JAR/POM不等于实际选版。当前唯一SDK命令若没触到范围，必须记not observed，不能拿SDK结果代backend范围。默认file仓库关闭snapshot只界定本次release观察，不声明未来SNAPSHOT支持。

file协议例外不限制到一个文件目录，也不约束插件所有IO/网络；合同已经明确这条证据上限，并要求实际其它file来源/越界/真实HTTP传输停止且保全回root。不能将“所有写私有”的任务写域承诺升级为OS自动强制沙箱。已知POM/正常生命周期的写目标可静态收敛；实际未知扩展行为仍按日志及输出读回如实报告。

## 来源、读取域Delta与当前SDK

ReadDomainDelta已经显式冻结：初始复制仍严格559文件，而运行时允许标准Resolver按冻结当前POM正常请求从本机cache按需读取artifact，替代逐坐标手工复制。这个域扩大不能伪称allowlist仍只559，也不授权扫描全cache、读取用户配置或XPack实现。新增访问的事后SHA对应只是当前源/副本对应；合同不把它伪称全部用户cache都有运行前像。已知559与另已盘点63候选的前后保护、实际新增访问集分列，是可执行且诚实的证据边界。

来源分三层：原tracking历史repo ID、本轮实际file URL、原file与私有副本SHA。没有复用central镜像alias，没有改tracking/metadata；日志repo ID或“downloaded”不能独立证明上游真实性。

原global有旧同版reactor候选，不能当current。新seed无这些自有安装物；未来若被file取用须列出用途，不能隐去。正常12reactor install全成功、每份target与私有installed POM/JAR相等，并结合当前源/实际编译/安装日志，才形成当前SDK来源候选。后端嵌入SDK SHA必须后续另核。本次许可不包括backend，也不因旧binary存在直接否定标准reactor路线。

## 最小可准入范围与未核域

可准入范围仅为：独立Builder在匹配新admission后，按本manifest准备尚不存在的新根和精确源码/seed/settings，执行**冻结的一次**真实SDK install；保存完整私有stdout/stderr、真实退出/时点、活动profile与普通/plugin仓库列表、实际file访问及源摘要、metadata前后、12reactor/compile/install事实、已知输入前后保护、required八件输出和有界handoff。失败保留阶段与missing，不自动补种/重试、改POM/版本/metadata；即便成功也不自动backend。

没有当前阻断或非阻断返修。未来完整依赖闭包、SDK成功或GREEN尚未出现，不是这张有界Design卡的阻断；它们只能在真实执行后形成证据。Builder实现固定准备/收集时仍须遵守普通文件/非symlink、路径/摘要/新目标独占与精确settings模式；不需要另建resolver、仓库服务或通用runner。

本轮未核实际准备、file协议放行、活动profile实际顺序、真实传输/版本/缺项、编译和安装物；未运行测试或产品。SDK成功不能替代backend、配置/私有H2/迁移、Vite、ID/字段/API/seed导入、业务保存重开、56家族、CR21–24维护整合/BDD、QAC08、DEV49、S053与最终独立验证/Stop Gate。旧五次失败、退出包结论和原设计报告保持；原24CR/11QAC/7Sessions、20/24与全部原Goal完成条件不变。当前不关闭S052或Goal。
