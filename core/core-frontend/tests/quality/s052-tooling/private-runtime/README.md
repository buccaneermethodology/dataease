# S052 私有后端首片冷启动

本目录只提供固定双配置准备、标准 Playwright `webServer` 配置和单个 request-only 案例。
实际 Jar、Java、Node、CLI、端口18347、私有根和启动argv由本轮精确合同绑定。
准备和标准CLI均必须显式传入 `S052_PRIVATE_BINDING_PATH` 与
`S052_PRIVATE_BINDING_SHA256`；缺失、路径不符或摘要漂移立即拒绝，无旧合同fallback。

先用绑定Node执行 `prepare-owned-config.mjs`，仅允许尚不存在的新任务根。
准备器生成新随机H2用户名及密码、两个字节相同的私有配置，并预建两个空秘密JSON。
JSON作为合法YAML交给现有Spring解析。28项策略中两个默认秘密键省略，由应用正常生成；
不复制模板凭据。配置与秘密文件0600，目录0700，失败目录和新库保留。

唯一运行入口是合同中的标准Playwright CLI命令。配置在真正CLI进程设置umask0077，
Java通过标准webServer继承；Java环境由合同的`env -i`重建。
标准webServer是唯一启动及停止owner，禁止复用已有监听。

案例保留GET `/de2api/model` 与 `/de2api/user/info`，增加标准 `expect.poll` 在10秒内
只读观察 `/de2api/engine/getEngine` 的HTTP/业务成功、非空字符串id及type=h2布尔。
不存configuration、完整body或真实id，不调用engine/save/validate，无浏览器、CSV或业务保存。
不记录完整响应、请求头或凭据，不录trace/HAR/视频/截图；标准报告及应用日志只留私有根。
应用启动会对新空库执行正常初始化和迁移，因此request-only不等于无副作用读取。

HTTP200和社区用户响应不单独证明私有进程身份或真实权限。
Jar/本次PID/端口/profile/文件/迁移必须关联核对；准备文件不证明运行成功。
首轮因engine URL含file:被既有guard拒绝，原失败目录和完整四源patch保留。
本轮只在新root的engine URL采用已有合法 `jdbc:h2:/绝对路径`，metadata仍用file:，
不修改生产guard、Jar或POM。引擎目录暂空不是独立失败准则。
环境Gate须另核完整启动日志中原JsonUtil/Listener初始化错误及连接初始化错误；
API案例绿不能掩盖日志中的实际初始化失败。
标准停止意图、Java实际code/signal、shutdown和监听消失分别记录；不可见时保留null/Unknown，
不得由Playwright CLI0或旧Node toy填补。本片失败不自动重试或修产品，后续auth/CSV/UI另卡。


## 单Java退出薄接线（源码候选，真实运行另卡）

新增 `playwright.java-exit.config.mjs` 只替换原单个webServer的command并把公开Java Gate排在list/JSON reporter前。标准Playwright继续独占正常启停、组TERM及超时KILL。observer只spawn固定Java直接child，记录spawn/error/exit/close及自己收到TERM当时可见的标准CLI诊断前缀；不forward、不计时、不重试、不扫描或管理进程组。多webServer数组直接拒绝，本结论不能泛化到多服务。

运行前宿主须另封精确新binding和runtime admission，按原prepare生成新root；本source-only片不准备root或DB。binding保留原private公共字段，并增加 `java_exit`：`schema_version=s052_java_exit_runtime_v1`、唯一`run_id`、四个固定`case_id`之一、八源精确`source_sha256`、固定`java={path,argv,cwd,env}`、本run的`collector_path`与`stdout_path`。八源为原prepare/baseconfig/startup与本次五个mjs。Java参数由root和case固定派生，J-EARLY仅缺必需Spring配置，路径必须不存在；没有任意Java argv接口。工具/Jar路径与摘要固定。允许端口18357–18360，执行前由宿主确认。

标准CLI唯一argv为固定Node、固定Playwright cli.js、`test --config <本目录>/playwright.java-exit.config.mjs --workers=1 --retries=0`，cwd为本工作区。宿主以env-i仅传PATH=/usr/bin:/bin、TMPDIR=<root>/work/null、DEBUG=pw:webserver和显式S052_PRIVATE_BINDING_PATH/SHA256；禁止额外reporter/UI/watch/控制环境注入。由宿主O_EXCL以0600预开本run空stderr/stdout，CLI fd2须与collector path的bigint dev/ino相同；observer自己的fd2仍是标准pipe，不冒称诊断文件。Reporter constructor同步发布0600 run-init后才启动标准webServer。见证均wx临时文件加hard-link发布，不覆盖既有目标。

J-NORMAL复用原request-only spec；J-EARLY为固定缺配置的真实自然非零，spec预期未运行；J-UNEXPECTED-TERM用专用spec只读ready、发布wx barrier并标准poll等待terminal，宿主另卡对绑定Java PID单次TERM，不能称自然退出。J-SENSITIVITY只允许本case绑定root下 `java-exit-reporter.variant.mjs` 的精确SHA，副本只移除onEnd最终status传播；默认源保持，副本及单点patch须另审。变异路径不是普通run的可选reporter入口。

Gate只接受真实exit/close一致的143/null或null/SIGTERM，加同run身份、TERM当时已可见唯一标准intent、严格TERM→exit→close序号、原passed及同runHikari shutdown旁证。Java0、7、SIGKILL、缺/坏/晚/歧义见证和写入失败均收紧passed为failed；原failed/timedout/interrupted不升级。保留标准JSON测试统计，宿主另采真正CLI退出；observer自身退出与Java原始对分列。TERM无intent不能在onEnd用晚到teardown日志回填。

记录反控：使用固定Node执行 `--test <本目录>/java-exit-reporter.test.mjs`，仅显式 `S052_RECORD_TEST_ROOT=<本任务builder-output-r001绝对路径>`；合成临时记录限该目录并finally清理。该测试不运行Java、网络或信号，不import prepare，不重放旧toy23。

本片只交源码候选及合成记录。真正3条Java轨迹和1条敏感副本另卡准入；全进程组/子孙清理、OS signal sender、OS全部IO/网络均Unknown。源码或窄运行通过均不独自关闭CR22、S052或原Goal；24CR/11QAC/7Sessions、20/24不变。


### 第2轮源码修复：宿主输入与constructor环境、时钟格式

上文五键env-i是宿主输入合同，不等于Reporter构造时的完整process.env。固定成熟runner在createReporters之前必加PLAYWRIGHT_TEST=1；固定common/index.js的transformHook仅cache miss时加BROWSERSLIST_IGNORE_OLD_DATA=true，所以该键可缺失、存在时只接受true。固定Node在本darwin/uid501有限env子进程另观察到平台__CF_USER_TEXT_ENCODING=0x1F5:0x19:0x34，未归因于Playwright；constructor只在这个平台/uid允许该精确值，也允许缺失。其它env仍拒绝，宿主五键值仍逐项精确校验；不是任意env/caller兼容接口，实际collector宿主仍只输入五键。

start、TERM、exit、close的monotonic_ns必须先是十进制字符串，at必须先是与writer的Date.toISOString()一致的规范ISO字符串，然后才比较seq/单调时钟/墙钟顺序，不强制转换数字。第2轮反控在原82项之外逐位置变异字段的数字、null、布尔、对象、数组和非法字符串，并经真实文件runGate确认收紧；constructor级控制只启动固定Node、替换测试argv后直接构造实际Reporter，合成binding/空collector均限builder-output自有临时目录，不执行Playwright CLI、Java、服务或prepare，finally恢复状态并清理。记录测试S052_RECORD_TEST_ROOT允许本source轮builder-output-r001或r002；生产runtime入口限制不变。
