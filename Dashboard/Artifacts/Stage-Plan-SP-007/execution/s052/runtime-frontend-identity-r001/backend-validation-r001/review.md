# 新backend准备与固定身份请求：独立核验

**后端准备：PASS_BOUNDED_BACKEND_PREPARATION_STAT_AND_NONSECRET（非秘密与文件状态范围有界通过）。当前collector运行入口：BLOCKED_CURRENT_COLLECTOR（阻断3、非阻断0）。** 已准备的backend无需重做；当前固定script/request不能直接进入runtime，须修复本报告三项并以新revision绑定/复核。它们是任务采集器的证据判定问题，不是生产缺陷或新CR25。

本轮delta复用已审前端源码/准备基线，重新核未变引用与新B实际状态，完整读取固定host script/request。接收端卡canonical SHA `bda23345832b83e057d394c4e71a39848eb6dd210b8f6c28df0ab9c706dc3d37` 已validate/render，context validate exit0。Builder卡canonical SHA `83f15e53c0753cbb5bc24fd864e2beacdcc0af53531f55f325db672a0dc6d448`及builder action/新B绝对target admission复验通过。仅对collector做AST语法解析，未import或执行它，也未运行任何fixture、Java、Vite、Chrome、网络或信号。

## 已完成且不受collector发现否定的准备事实

| 核对域 | 独立结论及证据上限 |
| --- | --- |
| 新B结构/stat | 实际23个真实目录全0700、5个普通文件全0600、无symlink，路径集合等于作者库存。metadata/engine/cache/logs及其余13个规定空目录均为空；沒有元库/engine文件或服务日志。两份application.yml和两份credential只stat，不读内容/摘要。非秘密B/evidence/preparation.json可读并绑定，其他秘密生成结果不由本lane直接回读。 |
| 双配置/28映射 | 作者内存检查报告28策略、26实际键、2省略秘密策略、双配置相等、新随机账号/口令形状、两个credential初始{}。非秘密policy/control仍匹配已审合法换根和短engineURL/metadata file URL；本卡禁止读取实际配置值，因此这些实际配置内容结论保留reported_pass＋既有prepare源码关联，不提升为独立值/秘密内容核验。未来固定caller在获准后另作内存前置校验。 |
| 唯一准备记录 | 固定旧prepare源码SHA保持，prepare-execution记录一次Node调用，repo cwd、env_inherit=false、4公开键PATH/LANG/TZ/TMPDIR＋2准确binding键，03:18:04.261246Z至.415693Z、exit0、stdout固定成功行/stderr空。clarification仅把原错误环境计数更正为6键，原列举项和权限未变，无重跑证据。历史进程不是本lane现场执行；实际B与绑定记录吻合。 |
| 5001保护/5996请求refs | protected-before/after均5001逐项SHA/bytes清单，两个文件字节相同；当前全部逐项匹配。request.input_refs有5996个唯一非秘密path，当前SHA/bytes全匹配；无新配置/credential/state/秘密摘要。它们是具体清单，不代表全部依赖/Chrome/OS闭包。4维护源、3个旧private源、Jar/Java/Node/CLI、前端copies/wrapper/controls均在实际引用链内。 |
| 1127链接 | before/after拓扑逐行一致，和request.package_entry_links（含package.json引用）精确相同。当前1127链接目标及package metadata全部保持；未把整包所有文件字节说成不可变。前端已核2411copies/46scope/private cache边界沿有效基线保持，未重复无变语义审查。 |
| 旧cold/可变cache | 两旧cold共108项stat前后字节记录一致，当前mode/dev/ino/size/mtime逐项匹配；未读其秘密/DB内容或单项摘要。新窗口mutable-generated-before/after有3项实际SHA/bytes记录并相同，当前也匹配；stylelintcache仍07ce6628...，没有恢复为更早1db9616e...。原历史漂移及其因果Unknown保留，新窗口保持不抹去旧风险，也不作为行为或独立性证明。 |
| 真实固定请求 | 精确argv匹配标准Playwright CLI，cwd私有F，env_exact共12键，与已审合同逐项相同（占位SHA已换成实际frontend binding SHA）；env不继承。单Java标准webServer命令/cwd/18347及worker Vite方案保持，FI01/FI02当前固定source SHA9684b231...保持。backend/frontend binding path/SHA均实际绑定。所有13项运行输出/日志/state预期路径当前不存在；18347/18348未由本lane进程/网络检查，不预留端口。 |
| 宿主调用/秘密 | fixed-host-command只一个subprocess.run，直接env/cwd/argv、stdin DEVNULL、O_EXCL/NOFOLLOW0600预开stdout/stderr，无shell、重试、自制timeout/信号/额外服务。实际CLI returncode和collector_exit_code分开；cli_started标志/时点是调用前标记，不能当具体PID/成功spawn证据，spawn失败应not_ready/raw code未得。配置只在未来获准调用的内存校验，不输出值/摘要；原异常仅固定stage/class，不把raw request/Axios/秘密装入receipt。当前未执行。 |
| EOF有限观察 | eof_read用lstat/fstat的dev/ino/size/mtime和实际读长核一次读窗口，UTF8错误、缺失/变化记失败，不承诺以后不再写、全组消失或所有资源清理。日志原内容留私有0600，不打印或记录内容摘要。此机制本身有限且合理，但B02使坏shape时的完整扫描/落盘承诺未覆盖，B03使预期事件豁免过宽。 |

## B01：candidate谓词未绑定固定FI结果的必要组合

`S052-FI-BACKEND-VAL1-B01`，位置fixed-host-command.py:168–188，尤其172、184–187。当前只用两份case的actualResult字符串；FI02的applicationRejected/wrongPasswordMessageMatched只用来计算allow_wrong，后者不进入passed合取。因此在**静态反例输入**中，即使FI02缺login/拒绝资格，只保留actualResult=observed_pass_bounded_case_candidate，若CLI0、stats2/0/0/0、fixture关闭布尔和无ERROR日志等其余项成立，当前passed谓词仍可为真。同时未显式检查report.errors，不能单凭统计四键取代标准全局错误观察。

这不是指当前固定spec会在正常执行中产出该矛盾组合。实际spec的SHA已被request/source binding锁定，它在通过真实模块/HTTP/精确拒绝/网络assert后才写pass；该源语义基线保持。问题发生在**collector消费可缺损的持久观察**时，它没有验证自己依赖的必要形状/合取，不能把文件中的成功标签或CLI统计代成独立拒绝证据。此反例是源码控制流分析，未执行collector、fixture或伪造任何runtime文件。

最小修复不需要重实现浏览器/业务断言：只验证当前固定协议的必要形状和组合——两份case对象的schema/caseId分别为已审FI01/FI02且actualResult通过；FI01正常login/token/cache及0600state/新context消费的必要完成标志相容；FI02必须有dict login、真实应用拒绝/精确错口令匹配true、tokenReturned false/cacheTokenAbsent true，及已审source所记录的真实POST/响应/dekey资格；fixture用其当前固定schema和关闭/失败布尔；standard stats形状与全局errors空列表。继续由已绑定spec承担完整业务assert，不引入通用schema框架、重新登录或另跑fixture。allow_wrong只能从已验证FI02资格派生，并与candidate总谓词合取。缺少/矛盾字段一律not_ready，不能转成真实拒绝绿。

## B02：坏的可空/非object层会跳过完整EOF持久化

`S052-FI-BACKEND-VAL1-B02`，位置optional_observation:49–55及main:168–199。optional_observation只约束顶层dict：FI02.login=null/list/string等仍进入172的链式.get并抛异常，发生在四文件EOF循环之前；report.stats=null/list/string等会在184抛错，发生在已读raw之后、188持久化final-eof-observations之前。173的logs目录枚举缺失/不可读也会先于固定四路径循环退出。最终host receipt会not_ready，因此此点不是已经观察到漏绿；它破坏“缺/坏观察仍扫描已有raw并保留完整EOF观察”的明确承诺。

本family已穷举：顶层四份可选文件缺失、坏JSON、非dict目前归{}，可安全not_ready；case.actualResult缺失/非目标值通常安全false；fixture关闭标志采用is True/False，非bool安全false。真正会异常短路的是FI02.login与report.stats两个消费层，外加前置log inventory；report.errors及FI02.network等新增必要消费字段在修复中也须按有限类型拒绝，而不是继续.get或迭代未知形状。固定request本身由外部摘要锁定，不为此扩成任意JSON执行器。

最小修复是分离形状判定/候选判定与固定四路径EOF采集：坏形状给固定非秘密状态并置not_ready，仍逐路径尝试读取；目录库存失败作为失败项，不阻断其它已存raw；只要evidence可写，收尾应保留final-eof观察（包括每个缺/错项）。不能让stats/login类型异常绕过该落盘。文件系统本身无法写入时保留失败，不承诺凭空生成证据，不用异常吞掉后标成功。

## B03：整块搜索错口令cause会豁免其它ERROR事件

`S052-FI-BACKEND-VAL1-B03`，位置error_counts:85–99，尤其95。当前只要某个ERROR事件block任意位置含精确的io.dataease.exception.DEException错口令文本且不含初始化patterns，即整事件归expected。它不限制header来自当前错误口令处理器，也不限制错口令异常是该事件顶层。

静态反例为一个正常时间/ERROR header来自其它logger，消息为unexpected storage failure，后续Caused by包含精确错口令DEException；只要FI02 allow_wrong为真且无init pattern，95分支会把这个其它ERROR计为expected。未执行该例，未声称实际运行出现它。这超过“只豁免预期wrongpwd DEException事件”的当前要求，可能把无关包装错误或其它错误含因果文本的事件放绿。

当前格式有可定位依据：bound源码的GlobalExceptionHandler.deExceptionHandler对DEException记录两次，LogUtil.getLogClass/getLogMethod标定调用类/方法并构造Method[deExceptionHandler]消息，logback-spring.xml按时间/level/logger/msg输出。最小修复应仅接受这个已知处理器/方法及精确公开拒绝消息/顶层DEException的规定事件形状，允许该格式正常stack续行，但不因任意nested cause、其它logger或其它顶层错误包含同文就豁免。未知格式/额外错误仍unclassified/not_ready，不改生产日志、不实现通用日志系统，也不将整份error.log忽略。

## 正则判断更正与边界

审查过程中曾把工具JSON/repr显示转义误当成实际双反斜杠，暂疑第2个初始化pattern；已在解码字符层核实前缀码点[92,98,69,82]，实际是正确的单反斜杠word-boundary模式。该暂定判断不成立，未列finding，不要求修改request转义，原请求未动。正式有效发现只有上述3项。

所有反例均为对当前源码分支的静态推导，不是执行过的unit/RED或runtime失败。AST通过只说明语法，不证明collector/fixture/CLI通过。当前3项是同一固定collector首次完整消费面审查发现，不应靠另开revision重置原证据或覆盖原五件。

## 修复后的准入预测与当前未知

后端准备状态可有界接受；3项只阻断**当前collector/runtime入口**，不要求重新prepare、不恢复旧cache、不改四份前端源或生产代码。建议在新revision保留原五件，集中修复固定collector及必要request引用，给精确完整差异/新SHA、有限shape/谓词/事件分类的正反例证据，并由独立delta核当前3项及其同family。若这些均解决、实际准备/源/5996refs/1127links/controls未漂移且日志/元库仍为空，预计可进入单次runtime的准确卡/匹配admission；本报告不批准当前script运行。

执行前仍须核18347/18348无监听（未预留）、当前fresh B/配置内存政策、12键非继承env、私有F cwd、准确argv、O_EXCL输出、实际frontend binding SHA及collector/request/Python源身份。新request要用真实脚本SHA与外部固定request SHA，不能自摘要循环。CLIcode、collectorcode、标准JSON统计/全局错误、两案资格、fixture有限关闭、四个EOF与初始化/预期/未分类ERROR均分列；日志和秘密保持私有，不把error对象或秘密摘要输出。

真实Java薄helper未在此caller集成，raw code/signal仍Unknown；另一lane材料不在本卡验收范围，不能以single owner、标准stop intent或此前r002有界PASS推退出成功。真实FI01/FI02、Vite/Chrome/auth/state/WS/最终EOF/实际错误分类与所有清理均not_run；配置秘密内容/双配置相等仅作者内存reported，并非本lane直接读值。原历史stylelintcache漂移的未知因果保留，不影响当前固定backend输入，也不作为行为/独立性证据。

本lane只写backend-validation-r001三件，未读实际秘密/DB或其摘要，未import执行collector、修改作者或重做准备。原24CR／11QAC／7Sessions、20/24及全部原义务/延期/三个业务oracle不变，CR21–24、S052、S053和Goal均未关闭。
