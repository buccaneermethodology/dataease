# Java源码修复：同一候选第2轮独立 Delta 验证

**当前r002源码/合成反控有界通过：PASS_BOUNDED_R002_SOURCE_AND_SYNTHETIC_NOT_RUNTIME。当前阻断0、必修非阻断0。首轮B01/B02在当前源码层均独立修复。** 原r001源码与独立FAIL、首轮全部反例保持，不改写为首轮曾通过；真实Java3＋1、实际Playwright CLI/终态和最终传播仍not_run/Unknown。

仍由原Reviewer `/root/s052_smoke_independent_validation` 对另一作者 `/root/s052_independent_builder` 的同一Java候选进行第2轮，mode=delta，不重置首轮。有效卡canonical SHA `f9ad16e91982504f5c6afde679e3497caa89c522f5ce919748ad43083fc40b3a`，接收端validate/render/context通过。本轮复用首轮完整未变基线，集中修复的环境/时钟及其扩散family，完整读取Reporter/test/README的修复diff、累计diff及本六件，不重复无关toy矩阵。前端Builder交付由另一独立Reviewer处理，不在本卡自验。

## B01：宿主输入与运行环境已分开

`java-exit-reporter.mjs:113–120` 仍逐项精确校验宿主PATH/TMPDIR/DEBUG/两binding键；constructor额外要求当前成熟runner必加的PLAYWRIGHT_TEST=1。BROWSERSLIST_IGNORE_OLD_DATA允许缺失，存在只能true，来源是固定common/index.js transformHook cache miss赋值；该成熟文件SHA `640dae1b3000215f9152c2f33c2d380eb67635e59aec63b4c0c99a9558fd5992` 已加入loadBinding验证与run identity。没有把条件项说成每次必有。

平台项只在darwin/uid501允许已观察的精确 `__CF_USER_TEXT_ENCODING=0x1F5:0x19:0x34`，也允许缺失。本lane使用固定Node、仅PATH的有限宿主env另读回platform/uid/该已知键，实际匹配；不读用户profile，不把它归因于Playwright，不推广到其它locale/host/uid。未来其它值会fail closed，需另核来源，而非开放任意CF值。合法值检查本身也不独立鉴别变量的OS来源；宿主collector实际输入仍须严格五键，由新runtime请求与准入落实。

检查没有被删除：host缺错值、mandatory marker缺错/空、optional键错误/空，以及未知env仍拒绝。30个原作者新增**实际Reporter constructor**的隔离控制独立重跑，4允许、26拒绝，合法案实际发布init，非法案不发布；argv/env/umask恢复都断言。它们只spawn固定Node，在子进程模拟已核marker赋值并替换测试argv，没有执行Playwright CLI或Java。

此外，本lane另写内联控制直接构造当前实际Reporter，验证当前mandatory marker＋实际平台键成功、cache miss且平台键缺失成功；真正的 `PWTEST_WATCH=1` 和空值未知键UNEXPECTED均被EXACT_CLI_ENV_REQUIRED拒绝。共4案2允许/2拒绝，所有全局状态恢复、无配置或java-start；临时根删除。此附加控制不依赖作者constructorProbe函数，也不是只重跑作者绿。

所以B01可记 `independently_fixed_in_current_r002_source`。这解除已定位的源码入口冲突，但不声明真实标准CLI已启动或其所有未来派生环境已观察。

## B02：先核类型/格式，再比较顺序

`java-exit-reporter.mjs:147–152` 对start、TERM、exit、close统一先要求monotonic_ns为十进制字符串，at为与原writer的Date.toISOString一致的规范ISO字符串，再执行原seq递增、monotonic递增、墙钟不倒退。writer本身未改，合法143/null与null/SIGTERM、原非passed不升级和intent/identity/exit-close合取均保持。不会再通过regex/BigInt/Date.parse强制接受数字。

当前ISO口径明确跟随既有writer：无毫秒、offset等通用ISO可解析形式不会被当作该writer输出；没有改变实际writer已发出的有效格式，也不冒称支持任意外部ISO协议。该明确口径已写README，未新增时钟/转换平台。

新增反控在每个位置分别变异11类monotonic_ns和12类at，共92个evaluator及92个真实0600文件Gate案例。数字/null/布尔/对象/数组/空或错误格式均覆盖；文件案实际读取记录、要求EVENT_CLOCK_FORMAT_INVALID、原子发布failed，避免仅因另一个顺序错误而“误测通过”。有效原82案及两允许pair仍保留。

本lane还原样重放首轮独立21个evaluator探测：19个冻结要求的正/反预期均符合，原来四位置数字monotonic_ns与数字at现均拒绝；H01/H02仍是2个可选hardening观察，不计失败、不新增must-have。首轮独立文件Gate脚本只reroot到本lane临时目录重放：valid仍accepted并落passed；numeric_monotonic与numeric_wall现在均EVENT_CLOCK_FORMAT_INVALID并落failed。没有修改作者源码、原首轮脚本或旧结果来制造修复。

所以B02可记 `independently_fixed_in_current_r002_source`。证据仍为合成协议/实际文件Gate，不是Java真实事件时间。

## 完整差异、来源与保全

从r001 after→r002 before→当前after逐字核链；当前6源与after快照SHA/bytes相等，只有Reporter、记录测试与README追加发生变化。独立重建修复diff **17,673字节**、原始空新源/README原件到当前的累计diff **48,850字节**，分别与交付patch精确相等。README保持r001修前5934字节前缀及最早2500字节原件。原observer/config/barrier spec和private三源等未变。

41条保护引用（原40＋新核common源码）逐件重算，包含toy27、原private三源、固定Jar/Node/Java/CLI、已装成熟源/锁；46个旧builder-output-r001/source-validation-r001档案引用逐件保持，首轮FAIL和67/82测试证据未改写。当前r002的最初294测试尝试也作为历史保留，最终296另有原始输出；没有把后者覆盖前者。未读取旧秘密/DB内容或其单项摘要，也不扩称已重算所有旧秘密文件。

原scope、authority、原Goal、claim ceiling和源码公共接口保持。新增common成熟hash是B01来源补全，不改变单owner/固定caller或Goal分母。没有其它当前合同内遗漏或新增finding；不因已有H01/H02重复开第三轮全面审查。

## 独立执行和测试质量

先读完整执行路径确认：新测试只spawn固定Node的constructor隔离脚本，不import prepare、不启动observer/Java/实际CLI，不联网或发信号。原onEnd/record family复用首轮已核基线，新增脚本确实new实际Reporter，未stub/替换关键判定。私有fd1/fd2、init存在与否、全局恢复和无java-start/config均实际断言；不能把合成binding、替换argv、模拟marker说成真实CLI。

原测试对S052_RECORD_TEST_ROOT的尾名限制在本lane自有tmp内用相同尾目录满足，源码不改。独立固定Node --test结果：**296 tests、296 pass、0 fail、exit0**。分组精确为：

| 组 | 数量 | 独立结果及上限 |
|---|---:|---|
| 原6family | 82 | 原合法pair、identity/intent/event/status/文件/发布反控保持；不重跑旧toy23 |
| B02 evaluator | 92 | 四位置×23时钟变体拒绝；仍只是纯记录判定 |
| B02 文件Gate | 92 | 实际读0600文件、核format拒绝和落盘failed；不是OS/Java时间 |
| B01 actual constructor | 30 | 4允许/26拒绝；真实类、私有fd和init，模拟argv/marker，不运行CLI |

本lane另有21个首轮evaluator复放、3个首轮文件Gate复放、4个独立constructor及1次Node平台键读回。两个改动mjs独立语法检查exit0；未变其余3源按精确字节与首轮语法/语义基线复用。TAP stdout/stderr、实际argv/env/窗口、296清单和附加脚本/结果内嵌bindings，未用汇总代替原记录。所有自有临时子树清理，最终仅本目录三件。

## 未变接口与未来真实准入

当前源码仍是固定repo cwd、固定Node/Java/Jar/CLI、端口18357–18360、playwright.java-exit.config.mjs和对应spec、单webServer、host env-i五键的**窄入口**。除已审派生env外未放宽caller。frontend-identity的私有cwd/VITE环境、自有config/spec或任意argv不能直接import后称已兼容；具体前端接线仍须另封最小source/argv/env/spec delta、独立review与匹配准入。

首轮未变的真实child spawn/error/exit/close、TERM当时prefix不可晚填、CLI fd2与collector bigint身份、原子不覆盖、143/TERM合取、onEnd只收紧、标准owner发送组信号、full_group与OS sender Unknown继续适用。新增代码没有改这些路径；H01 array-like term/H02 falsy spawn_error仍按原非当前必须观察保留，不升级为新阻断。

本轮没有准备真实运行root、配置、凭据或DB，也未启动Playwright CLI/Java/Vite/Chrome/业务或网络/信号。真实3＋1、实时prefix可见性、实际raw pair与shutdown、最终CLI传播/collector、完整组/子孙、OS sender和OS全IO网络均not_run/Unknown。源码有界PASS不替代这些实际结果。

下一步root可用当前r002实际八源SHA及新增mature common hash，冻结每case新root/端口、完整binding/target/argv、宿主精确五键、O_EXCL0600 stdout/stderr与fd映射、对应runtime卡/准入；敏感case另绑唯一variant和单点传播patch，原源保持。随后才另执行已审3＋1并独立Validation。本卡不授权或执行它们，不关闭CR22、S052或Goal，原24CR/11QAC/7Sessions、20/24与全部延期/业务义务保持。
