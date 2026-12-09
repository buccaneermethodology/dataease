# Java退出薄接线：源码候选交接

本lane已按独立PASS Design交付五个新源码及README追加。固定Node语法检查5/5通过，合成记录82/82通过；这是Builder自核，独立源验证尚未进行。首次67项与补齐工具/源码身份参数后82项的原始输出分别保留。本片没有启动Java、Playwright服务或browser，没有网络、发信号、准备真实root/配置/DB；真实Java终态与CLI退出仍Unknown/not_run。

## 本次贡献与证据

原来标准webServer只有停止诊断，缺少Java raw退出见证。现在源码候选通过公开Reporter constructor同步run-init、内置ChildProcess事件及公开onEnd收紧，补足记录和Gate入口；正常组TERM/timeout/KILL仍由标准webServer负责。只允许143/null或null/SIGTERM，且要求唯一先行标准intent、TERM当时字节前缀、严格seq、真实exit/close一致、身份与shutdown旁证。Java0/7/KILL和缺坏晚错记录不通过。observer退出码单列，不推导Java；Gate发布失败显式返回收紧状态，旧目标不覆盖。

完整before/after在本目录，`complete-diff.patch`包含六源全部差异，`source-manifest.json`绑定当前源及快照。旧private三源、toy27、已装依赖/锁、固定工具/Jar摘要重算保持；README原2500字节前缀不动。`record-tests-result.json`及`synthetic-cases.json`仅是记录层证据；原始故障发布诊断属于预期反控，不是实际应用故障。所有synthetic临时目录finally清理。

## 精确公共接口与未来binding

保留原prepare公共binding字段：`bound_private_root`、`bound_port`、`base_contract_ref`、四个`bound_*`工具/Jar项、`cwd`、单个`webServer`对象和`binding_input_policy.path`；原prepare/baseconfig按现有实现消费，不重写。新字段`java_exit`固定如下：

- `schema_version`必须为`s052_java_exit_runtime_v1`，`run_id`唯一，`case_id`仅J-NORMAL/J-EARLY/J-UNEXPECTED-TERM/J-SENSITIVITY。
- `source_sha256`须恰好八键：prepare-owned-config.mjs、playwright.config.mjs、private-startup.spec.mjs及本次五个mjs。精确SHA从source-manifest及保护记录取；README不进入执行source集合。成熟runner/coreBundle/testActions与已装锁也在源码内固定验证。
- `java={path,argv,cwd,env}`必须等于源码`expectedJava(binding)`的固定派生结果。Java/Node/CLI/Jar均固定路径与SHA，无任意命令入口。正常Spring配置仍classpath:/加本root application.yml，J-EARLY仅换为必需且不存在的required-missing.yml。cwd=<root>/work；env仅PATH=/usr/bin:/bin、TMPDIR=<root>/work/null。
- `collector_path`固定为<root>/evidence/playwright.stderr.txt，`stdout_path`固定为<root>/evidence/playwright.stdout.txt。root必须在java-exit-runtime-r001下的新规范绝对路径且0700，evidence0700；宿主另卡O_EXCL0600预开空stdout/stderr传给真实CLI fd1/fd2，constructor用bigint dev/ino核对，不把observer pipe误认collector。不得复用旧run/root。
- J-SENSITIVITY另需`reporter_variant={path,sha256}`，path恰为<root>/java-exit-reporter.variant.mjs；仅本case允许，0600，精确SHA绑定。副本可独立import Node内置模块，固定REPO不依赖副本相对目录。唯一敏感变更是onEnd的`return { status: gate.status }`改为`return { status: result.status }`；只换传播，不改Gate落盘/observer/target。该副本与单点patch本轮均未准备。

标准CLI argv严格等于固定Node、固定Playwright cli.js、`test --config /Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s052-tooling/private-runtime/playwright.java-exit.config.mjs --workers=1 --retries=0`；cwd固定工作区。env-i只允许PATH=/usr/bin:/bin、TMPDIR=<root>/work/null、DEBUG=pw:webserver、S052_PRIVATE_BINDING_PATH、S052_PRIVATE_BINDING_SHA256这五项，不允许额外reporter/UI/watch/远端控制环境。派生config把单webServer command生成为固定exec env-i observer入口；binding的webServer仍保持正常成熟等待策略与SIGTERM/10000ms，stdout/stderr=pipe、reuseExistingServer=false。port仅18357–18360，尚未预留或检查。

## caller兼容限制与下一入口

**当前不支持任意caller。** `loadBinding`、固定源码SHA和Reporter constructor的`process.argv`把实际CLI配置锁定为playwright.java-exit.config.mjs。J-NORMAL/J-EARLY只选择private-startup.spec.mjs；受控TERM与敏感case只选择java-exit-boundary.spec.mjs。后续frontend-identity自有config直接import本配置、换spec或额外CLI参数，不能据此称已兼容；不同config会被EXACT_STANDARD_CLI_REQUIRED拒绝。当前唯一可用接线是另卡精确绑定的这套单Java3＋1；真实验证后由root针对具体前端caller另冻最小源码/argv/env/spec delta、独立review和runtime admission。不能为了未来caller松开本冻结约束。

下一步由root消费本六件、安排独立源验证，再为J-NORMAL/J-EARLY/J-UNEXPECTED-TERM/J-SENSITIVITY封实际源码SHA、私有新root、端口和完整argv/env与runtime admission。NORMAL复用原request-only API/engine spec；EARLY受控缺配置真实自然code1；UNEXPECTED与SENSITIVITY由spec发布ready barrier后，另卡宿主只向绑定Java PID单次TERM，明确受控外部故障，spec不发信号。门禁/原JSON/真正CLI由宿主分别采集，不手改统计。runtime Gate若看不到TERM当时前缀必须Unknown/失败，禁止晚填。

## 声明上限

全组/子孙清理、OS signal sender、OS全部IO/网络、多webServer归属均Unknown。单Java源码或未来窄运行均不独自关闭CR22、S052或Goal；原24CR/11QAC/7Sessions、20/24，CR21–24 open、S052 doing、S053 todo和S041/S046延期均保留。业务driver和其余原Goal验收由root继续。本lane交接后停写，真实运行等待另一张精确准入卡。
