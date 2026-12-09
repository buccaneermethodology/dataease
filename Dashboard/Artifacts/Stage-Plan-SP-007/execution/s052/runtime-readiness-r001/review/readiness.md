# 后续受控运行环境只读准备评估

本轮形成了环境准备建议：**优先复用系统Chrome的公开channel与全新任务profile；后端优先准备文件H2元数据库和私有JCache。当前不能声明环境已就绪，也不能声明当前源码、保存重开或产品验收通过。** 本轮没有启动浏览器、应用、数据库或缓存，没有联网、安装、下载、构建，没有读取Chrome用户profile/窗口，没有触碰现有服务或TCO file访问策略。

本轮为新的独立只读设计评估，不重开旧图片第2/3轮或Python第3/3轮；没有写正在实施的webServer或退出见证代码。接收端已validate/render卡片，canonical SHA为`92d203e174e6f7523957208af0ce93a1400a405a8824a30e3196466a27fd3a51`。8个合同required refs摘要全部匹配。事实、建议和未观察项在readiness.json逐项列出，bindings.json绑定本次实际输入。

## E01：浏览器可优先复用，但兼容性仍待首次受控执行

事实：本机Chrome Info.plist为158.0.8127.38，bundle为com.google.Chrome，摘要与事实表相同。安装的Playwright为1.65.1，其coreBundle公开chrome channel在macOS映射到系统Google Chrome标准可执行路径；BrowserType在未提供持久profile时通过mkdtemp建立独有临时profile并登记清理。这支持优先使用`chromium.launch({channel: 'chrome'})`与新context的设计选择，无需先下载另一浏览器。元数据和路由可用不等于实际浏览器启动、协议兼容、签名可信或企业策略已验证。

建议：下一次有匹配准入的独立运行，先做一小段任务自有HTTP页面/接口烟测，回读实际browser.version、页面DOM/交互、固定viewport/deviceScaleFactor/locale/fonts下的截图、关闭context/browser后自身进程和profile清理。使用全新任务资源，不使用connectOverCDP、不连接已有窗口、不传用户Chrome配置目录。headless/headed固定为一条证据路线；页级请求限制不能声称完全阻断Chrome所有后台网络。现有file访问策略继续保持，不用启动另一个浏览器来绕过它。

风险：158与锁版159跨主版本；系统Chrome自动更新使后续重放漂移；企业策略/系统字体/渲染后端、不同headless路径及截图AA可改变结果。功能交互证据和像素比较应分别记录浏览器身份及渲染条件，不跨浏览器直接复用黄金截图或把差异自动当产品回归。

备用：本包锁定清单为headless shell 159.0.8154.6/revision1255，附加ffmpeg1013。后续确有不兼容或锁版重放需求时，绑定本包锁文件/本地CLI、mac-arm64平台、官方来源、私有浏览器缓存路径和清理范围，再执行标准`install chromium --only-shell`路线；先dry-run核定下载集合。不要执行install chrome来替换系统Chrome，不加with-deps，不升级Playwright或全局安装。当前未执行下载，备用并非已准备完成；若需要headed覆盖，only-shell不满足，须明确完整Chromium的额外范围。

## E02：JAR有历史构建身份，当前源码来源未闭合

实际JAR为228250797字节，SHA-256为`0e9840bea80caefc3d353a7b62d203505c280396923f91001769f62d7c3e66e5`。它与SP-005的Backend-built-identity.json及S047后端baseline依赖manifest一致。SP-005构建报告给出SDK install和后端standalone package成功，但明确是非clean增量构建、测试跳过、前端复制既有dist，未独立证明所有生成资源来自当前源码。因此这是**可追溯的历史产物身份**，不是本次当前源码已重建或任何现有服务归属证明。S047把它作为七个当前生产Java源临时编译的其余依赖，同样没有把整包认作当前产品。

实际ZIP检查：包内主类io.dataease.CoreApplication、JDK21/产品3.2.0/Spring Boot3.5.15，与事实表相同；包含H2 2.2.220、Ehcache、desktop配置及真实DataVisualizationServer类。主配置已过滤为standalone；主配置仅按profile/version替换后等于当前源配置，desktop和standalone配置逐字等于当前源码。包有1314个static资源文件，没有git.properties/build-info。四个关键核心class与现有target/classes一致也不能证明与当前Java源码一致，target/classes本身仍是生成产物。嵌入SDK、当前前端src与旧static的完整源码映射仍未知。

结论：可继续把这份JAR当明确SHA的历史基线/依赖；如果直接运行，最多说明这个历史JAR在隔离环境的行为。要用来验收当前修复，必须先由独立Builder建立实际当前backend/SDK/frontend源码到运行产物的来源绑定，或给出足够精确且独立复核的未变化/另编译覆盖证明；不能仅凭文件名、版本、mtime、历史绿构建或已有监听判定。当前不建议直接将旧包内static作为当前修复前端。

## E02：desktop/H2与缓存隔离的实际条件

项目当前desktop profile确实声明H2 driver、H2Dialect、ddl-auto:update，包内也有H2库；EngineManage桌面分支从独立dataease.path.engine初始化本地H2引擎。原保存链为当前canvasUtils捕获并调用saveCanvas/updateCanvas → src/api/visualization/dataVisualization.ts → SDK DataVisualizationApi → DataVisualizationServer → JPA资源/快照等持久化。故文件H2在结构上可以承接原MVP保存离开重开所需的本地持久化，不需要为此另造数据库模拟器或通用进程平台；实际接口、迁移和重开结果尚未运行证明。

但单独启用desktop不构成完全私有环境，必须同时封闭以下边界：

- 元数据库URL默认写/opt/dataease3.0；H2引擎是另一条默认文件路径，两者都必须指向新任务目录，使用不同文件，保持必要MODE/大小写语义。文件H2优先于内存H2，才能验证进程重开。AUTO_SERVER可能带来额外监听，单进程候选可评估禁用但须实测兼容，不能把默认值等同纯文件无网络。
- EhCacheStartListener经ConfigUtils读取JVM user.home下固定opt/dataease3.0/config/application.yml，再覆盖dataease.path.ehcache系统属性；只传普通Spring属性或-Ddataease.path.ehcache不足。候选需私有JVM user.home，并在该任务home固定位置生成最小显式配置，同时为Spring使用明确的任务配置位置。禁止复制/读取真实用户外部配置。LocalModelUtils按单一profile字符串转枚举，建议明确active=desktop，不附加逗号profile名来凑测试环境。
- JCache为当前默认成熟路径，持久disk缓存必须私有。该方案不必启动Redis。若后续确需redis分支，须用独有进程/端口/dir/pid/log和凭据；仅命名空间或借用现有实例不足，因为RedisCacheListener启动会扫描删除含de_v3_的key。JCache默认一分钟/引用存储与Redis逐键TTL语义有差异，一条路线不能替代另一条路线的合同覆盖。
- 日志、字体、share-secret、driver/custom-driver、static-resource、exportData，以及ConfigUtils路径下data/excel/report等都需盘点并定向任务私有路径。主类将java.io.tmpdir硬设为字符串null，-D同名参数会被覆盖；在不改产品前提下，候选需私有工作目录及work/null目录并核实际临时文件去向，或由匹配准入另行处理，不能误称tmp已由-D隔离。
- InitSqlListener会执行版本组1/2/3的迁移并写成功/失败记录；CoreDataInit新库会建立菜单、设置、图表/演示数据等；DataSourceInitStartListener还初始化引擎/连接池/任务，主应用启用Scheduling，XpackTaskStarter尝试初始化任务。只能用全新空白私有库及明确自有fixture，不能借用现有元数据库、导入真实连接配置或因“desktop”跳过这些副作用审查。当前静态检查不证明所有迁移H2兼容或无后台外连。
- 显式loopback、新任务端口、关闭H2 console；当前dev配置代理固定7070→8100，下一运行必须由独立Builder准备最小任务配置令当前前端准确连任务新后端，禁止认领现有7070/8100/8110。替补单用户与DEV桩边界保留，H2环境不等于真实权限通过。

最小安全下一步是由独立Builder冻结小型运行输入清单和匹配准入，列出上述任务home/work/config/data/cache/log及新端口的归属、读写目标、启动身份、只清理自己资源的规则与current-source产物证据。先受控冷启动并核有效profile/数据库与缓存路径、迁移结果、监听/日志/后台任务，再逐步跑当前真实组件和保存创建→更新→离开重开/进程重开的原场景，保留失败输入和可定位日志。可用现有成熟启动/测试入口，不新建进程管理平台。

已知外部约束：facts记录mysqld --version因缺protobuf动态库实际失败，不能把路径存在当MySQL可用；Docker不可用；Redis版本probe成功只说明可执行版本，不说明服务可用或归属。本轮未重复probe/修全局。低成本成熟替代首选项目自带H2/JCache；如果其实际隔离启动失败，应记录具体迁移或兼容失败，再考虑任务独有的成熟数据库二进制/容器方案及相应准入，不自动修Homebrew或连现有服务。H2无法代替生产数据库方言、Provider及真实权限的原缺口，这些义务仍留待原S053评估。

## E03：只读执行及一次输出卫生偏差

除本review目录三个产物外未写文件。没有运行安装、构建、应用/浏览器/DB/cache、联网命令，没有读取Chrome用户profile/窗口、真实外部配置或业务数据，也没有修理全局或认领服务。

必须记录一次偏差：早期源码配置摘录的脱敏规则漏掉aes-key、aes-iv、apisix key字段，工具输出含仓库模板字面量；这里不复述值，也不推断这些字面量是否在任何实际环境使用。因此不能声称全过程“无敏感常量输出”，E03输出卫生不是完全通过。后续已改为白名单语义布尔值、必要代码和摘要读取；已即时通知root。

## E04：完成边界

原24CR、11QAC、7Sessions与当前20/24保持，S052仍进行中、S053未完成。CR21/退出见证独立Builder任务、业务维护入口、实际浏览器/产品连接、DEV49/Provider/权限及最终完整diff/全量回归/独立收尾/Stop Gate均不因这份建议而完成。Chrome兼容、隔离H2启动、当前运行产物和真实保存重开均为not observed。此报告完成的是准备评估，不提供运行准入、环境ready、任何CR关闭或Session/Goal终结结论。
