# CURRENT-SOURCE 精确隔离构建入口设计

本设计把既定“当前完整SDK/backend正常Maven”路线落实为可执行输入，供独立预审和之后匹配Builder准入；当前未构建、安装、联网或启动程序。已复验卡片与context。已冻结的退出候选27源不变；Chrome smoke已由root实际2/2，本片不重复设计浏览器。原24CR/11QAC/7Sessions、20/24和全部未闭合义务保持。

维护者下一步需要知道运行后端来自当前源码，而不是旧Jar同名或七源合成main。此入口只交当前SDK安装物与backend包的来源证据；实际启动、私有H2/配置、当前Vite DEV、真实字段/资源ID和业务验收仍由后续卡承担。

## 固定输入与准确范围

执行根固定为 `/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-source-r001/run-r001`，首次执行必须不存在。其内只有 `source/`、`m2/`、`home/`、`tmp/`、`control/`、`logs/`、`artifacts/`。目录0700、两个settings0600；已存在不得删除重跑，root另给revision和新卡。

`input-manifest.json`列明**1169个实际输入**：14 POM、SDK main722个Java文件、backend main433个文件（419 Java＋14资源）。它们涵盖Spring主类、controllers/manage/DAO/substitute、保存SDK与资源；不是旧3570泛前后端清单，也不以7个Java文件代整应用。初盘1171项中的两个`.DS_Store`已明确排除，属于Finder元数据，不是业务范围缩减。源码闭包按文件逐项SHA复制，禁止无界copytree。

复制根/SDK/core父/backend POM和这些main文件，不复制target、dist、生成static、flattened POM、QueryDSL生成Q类、前端源码/依赖、`.mvn`、用户配置、`.env`、测试目录或XPack实现。当前14资源均为Git已跟踪仓库资源；本轮仅枚举和SHA绑定，不读用户外部配置或输出配置值。后续PRIVATE-H2必须显式覆盖运行配置；本片不把仓库配置当作可安全启动的连接配置。

root POM只聚合SDK；core父POM只供backend正常解析，不执行core聚合。根正常install会在私有树生成flattened和SDK target并安装本轮3.2.0到私有m2。然后单独backend `package -Pdesktop`，该显式profile使默认standalone不活动，保留substitute实现，不构建distributed/XPack。其APT/build-helper正常生成QueryDSL并编译全部当前backend主源码；不替换生成类或SDK二进制。

desktop的antrun在generate-resources会把`../core-frontend/dist`移动至`src/main/resources/static`，因此只在**隔离source**创建明确空dist目录，避免读取旧前端产物；这是后端来源构建，不是前端交付。不要用`clean`、core聚合、`build:distributed`或带安装的`build:flush`。`maven.test.skip=true`及现有Surefire skip均明确记录，构建成功不得写为测试通过。

## 成熟工具和真实启动输入

直接使用已安装固定脚本 `/opt/homebrew/Cellar/maven/3.9.11/libexec/bin/mvn`，不用Homebrew外壳的默认Java选择；JAVA_HOME固定到 `/opt/homebrew/Cellar/openjdk@21/21.0.12.1/libexec/openjdk.jdk/Contents/Home`。已绑定实际Maven脚本、classworlds和JDK release摘要；本片没有执行`mvn -v`或`java`，未来首次执行再记录实际版本，不声称完整工具链二进制已经静态验收。

已读本机Maven脚本：31–42行会在MAVEN_SKIP_RC为空时读取brew/etc、/etc及HOME/.mavenrc；182–183行读取basedir下`.mvn/jvm.config`，216行注入MAVEN_ARGS。采用成熟进程API的`env=固定字典`或等价`env -i`，只传PATH、JAVA_HOME、HOME、TMPDIR、LANG、TZ、MAVEN_SKIP_RC=1、MAVEN_BASEDIR和固定MAVEN_OPTS。后者只含任务私有`-Duser.home`、`-Djava.io.tmpdir`；不继承MAVEN_ARGS/JAVA_TOOL_OPTIONS/JDK_JAVA_OPTIONS/_JAVA_OPTIONS/CLASSPATH等。原repo没有`.mvn`，复制清单也不带；任务source不得另加extensions.xml/maven.config/jvm.config。这是此次具体入口封闭，不建立通用env平台。本轮没有读取任何rc/settings或环境变量值。

两份任务新生成的空user/global settings完整内容已冻结在`completion-contract.json`，每条命令都显式`-s`和`-gs`。仅repo.local不能隔离settings。空settings没有server、mirror、proxy、profile或凭据。全部构建使用`-o -B -ntp -Dmaven.test.skip=true -Dstyle.color=never`及私有repo.local，不静默联网或沿用用户Maven配置。

## 私有缓存：初始白名单与真实缺项恢复

清单当前有**128个具体坐标、502个已存在文件**，仅当前POM直接依赖、实际生命周期插件、必要父/import模型POM及json-path范围metadata。它们是初始有依据白名单，不声称完整传递依赖、全部嵌套BOM或plugin realm已齐全。POM的直接parent/import读取仅为静态盘点，不新增依赖解析器；最终选择仍交标准Maven。

复制文件精确到artifact/POM/已有checksum和同坐标`_remote.repositories`；不整目录、不复制`.lastUpdated`、resolver-status、settings或全m2。原本机m2只读；任务m2承载全部安装/解析写入。自有dataease/common/api/extensions 3.2.0不能从旧缓存补来，必须由本次root install产生。`dataease-license-sdk:3.2.0`仅作为当前POM明确依赖的既有外部binary保留摘要，不复制XPack实现，不把它冒充本次当前源码编译。

两个具体初始缺项需准确理解：DmDialect6有JAR而没有POM，不能造POM；由真实Maven区分warning或block。json-path的2.10.0缓存没有JAR，但另有2.9.0及3.0.0和原metadata；源码范围`[2.9.0,)`保持，不要求下载所有候选，也不偷钉旧2.9.0，实际离线选择后绑定真实版本。已核Boot3.5.15 BOM的ehcache **jakarta classifier**管理为3.10.9且本机存在；root无classifier的3.10.8不是同一个管理键，不能据字面属性误报缺项或换库。

先按初始白名单运行离线SDK install。缺嵌套BOM、POM、插件realm、传递JAR或范围metadata时，保存标准非零日志及具体GAV/type/classifier/extension/仓库ID，只盘点那个本机坐标；存在则追加有限seed manifest、重新绑定匹配准入后续跑。真正本机缺失，交root一个明确坐标及正常依赖准备入口，进入单独来源/下载准入，不自动联网、升级或改POM。新增missing坐标不是为设计先证明全库齐全的理由，也不把工具输出当产品失败。编译/API/资源问题保留当前源与日志，另路由独立修复，不能换回旧SDK/Jar或更小main。

## 准备与执行顺序

精确路径、env、argv、settings内容见两份JSON；命令不含未定占位符。未来Builder可用Python标准库按以下固定操作准备，不新增持久构建平台：

1. 验证新卡/准入和清单摘要；根已存在即停止并回root分revision。创建任务根0700和既定子目录。
2. 对`source_files`每项先核原文件SHA、普通文件/非symlink和仓库内相对路径，再复制至`source/<原相对路径>`；对`initial_seed_files`同样核SHA，复制至`m2/<relative_to_private_m2>`。不遍历其它源码或全cache，不把未知本机文件复制进来。
3. 创建空`source/core/core-frontend/dist`及两份0600任务settings；记录source/seed/settings/工具链/配置存在性及必要env键，禁止打印继承环境值。
4. 以JSON固定env字典和cwd执行`commands_not_run[0]`的SDK install，分别保存stdout/stderr、实际退出和开始/结束时间；成功后绑定私有m2新SDK安装物，再执行`commands_not_run[1]`的backend package。任何非零不吞、不跳到后一步。
5. 记录本轮生成的flattened、QueryDSL、target/classes/SDK JAR/最终boot包及实际BOOT-INF/lib；源码原件及原工作区/用户cache保持。最终JAR候选通常为本任务target/CoreApplication.jar，必须按实际产物核对，不从原树拿同名文件。

本片不额外调用go-offline/help插件来“预证明”全部闭包，不造新resolver。正常标准Maven的真实失败就是下一个精确补种输入。额外命令或源/版本变更须先返回root更新合同/准入，不能在Builder里静默改预期。

## 来源核验与不升级的结论

成功时不能只给Jar SHA。必须保存当前源码副本manifest及原件前后保护、两步正常Maven命令和完整退出/日志、每份SDK target物与私有m2安装物相等、backend包内当前Spring类与保存API链class、实际BOOT-INF/lib中当前SDK SHA，以及资源/配置/依赖/生成文件到最终包的绑定。旧`0e9840...`Jar只保留历史来源说明，不进构建闭包、不被补class。

当前`sql/sqlTemplate.stg`在源码闭包中，但POM资源includes没有`*.stg`；正常构建可能不打包，要按实际Jar条目记录，留后续资源/产品使用核验，本片不改POM。SDK/backend源码正常构建并不证明应用已正常启动或Provider/权限/保存重开有效。

下一步是独立预审本设计、root冻结精确输入并给新独立Builder匹配准入。构建后另由独立Validator核实际包/原义务，再把实际产物交PRIVATE-H2和当前Vite DEV。种子CSV已找到且原数值6761/5093已有来源，不能再写seed缺失，也不能把未导入种子当私有ID/字段/API已验证。完整56家族、CR21/22/23/24、QAC08、DEV49及S053仍按原计划继续。
