# 单 Java 终态薄接线：首轮独立静态预审

**Design Freeze Validity = PASS（设计范围可冻结）；Implementation Entry Readiness = PASS（可作为受准入约束的最小 Builder 输入）；Overall Verdict = PASS_BOUNDED_SINGLE_JAVA_DESIGN（单 Java 薄设计有界通过）。当前阻断 0、非阻断返修项 0。** 这只审设计静态可行性，没有运行、实现或签 Java 实际终态通过，也不直接授权任何 runtime。

Reviewer 为 `/root/s052_smoke_independent_validation`，作者为 `/root/s052_independent_builder`，身份不同。本轮有效卡 canonical SHA `9b0395a7e3cd283a2cd47c85c035d85a4d4c4af101f9ff32a219035ec3ebde47`，接收端 validate/render、context validate 均通过；按 semantic recipe 同时检查范围边界与实施入口，完成首轮完整基线后才给裁定。只写本目录三件，不改作者四件、其它维护源、旧报告或 Dashboard 状态。

本片补的缺口具体是：标准 Playwright 启停当前真实 Java 时，把 direct child 的原始 exit/close 保留下来，再使不被接受的终态收紧标准 CLI 的退出结果。标准 webServer 仍管理正常启动、等待、组 TERM、超时和 KILL。单个 Java owner 是本设计适用边界，Agent 先前选择多个服务不能反过来变成用户新增的多服务平台义务。

## 确定性预检与原义务

卡/context 的全部 required refs 与原 Goal 摘要相符。作者 manifest 的 required/additional/protected/toy/tool 分组共 **65 条引用、55 个不同路径**逐件 SHA/bytes/普通非 symlink 核对通过；另绑定本次 required refs、原执行 Goal 与 r002 独立报告。Node、Java、当前 Jar、标准 CLI 的字节身份保持。5 个拟新增源当前确实尚不存在；README 的 before 摘要相符。这是当前输入一致性，不是新实现或运行证明。

原执行 Goal 保留 24CR / 11QAC / 7Sessions、20/24、CR21–24 open、S052 doing、S053 todo 和原延期；CR22/QAC09 的 direct child 证据只是其中一片。r002 独立报告的实际裁定为私有环境就绪有界通过、Java raw 终态 Unknown。本 Design 正确消费其边界，没有让 r002 API/engine/log 通过替代 Java raw 或新实例就绪，也没有把旧 toy 有界通过视为真实 Jar 证明。

## 成熟复用、最小规模与输入出口

| 检查面 | 独立核对结果与证据上限 |
|---|---|
| 成熟 webServer 为什么仍缺 raw | 当前 runner/index.js:941–970 给 launchProcess 的 log 是 no-op；onExit 仅拒绝就绪阶段 promise。coreBundle.js:10374–10383 在 child close 获得真实 code/signal，但 log 路径被丢弃。更多 DEBUG、应用 shutdown 日志、CLI0 或监听关闭不能补 raw。继续复用成熟 owner、只增加 ChildProcess 观察是合理缺口补充。 |
| 不直接修改旧 toy | 旧 observe-fixed-application 固定 toy SHA/枚举，旧 reporter 正常有限允许对是 child0＋TERM观察；它拒绝其它非零。Java 保守允许 143/null 或 null/SIGTERM，且增加先行框架 intent；不能把旧 zero 政策换个 target 就当 Java 验收。旧27包/23记录层结果受保护。 |
| 5 个新文件＋README | observer 只采 fixed Java 事件；reporter 负责早期 init 与最终 Gate；unit 仅测记录判定；派生 config 不改原 base；barrier spec 仅给受控 TERM 反例。每个文件有清楚单责；README 追加使用和上限。没有 registry、通用 command 接口、runner、forwarder 或 manager。 |
| 原私有复用 | 原 prepare 的显式 binding path/SHA、verifyBoundInputs、verifyPrepared 继续复用；base config 与 request/engine spec 不改。每个新 case 要生成自己的 controls/self-path/base refs 和新私有根，不能把旧 DB/log/config/密码复制来“ready”。 |
| 输入与输出闭环 | 输入明确包含原 Goal/本四件/当前 Jar-Java-Node-CLI/源 SHA/r002 独立报告/每case绑定。输出含完整 before-after/diff、init/start/terminal/gate、原始 CLI、诊断 prefix、API/log 与敏感copy对照。schema或汇总不替代这些实际关系。 |

## 公开 Reporter 的真正时点和最终传播

公开 `testReporter.d.ts:52–61` 给 custom class constructor(options) 示例；本设计没有依赖内部 onConfigure。已读当前 runner：`runAllTestsWithConfig:7229` 先 await createReporters；`createReporters:5499–5501` 加载并 new custom reporter；此后才构造任务/runTasks，`createPluginSetupTasks:6636–6648` 在任务执行中调用 webServer plugin.setup。因此 **constructor 内同步发布 run-init 可先于 observer 启动**，onBegin 位于 run-tests阶段，不可用作该前置屏障。

constructor 验证固定 options/binding、当前 CLI argv、单owner派生源码/摘要和独占规范 root；它不假装此刻已有 onBegin 的 FullConfig。构造失败直接发生在启动前，不能生成假的 child 证据。实际实现仍须禁止 CLI reporter/UI/watch/其它覆盖并在精确外层有限 env 中排除额外 reporter/watch 注入；这是当前设计禁止任意覆盖的具体落实，不是开放新配置入口。

公开 onEnd 允许异步返回 `{ status }`。当前 `TaskRunner.run:6413–6416` await cleanup 后返回；`runTasks:6575–6582` 再 finishTaskRun；`finishTaskRun:6592–6601` await onEnd 并采用其结果；`Multiplexer:1728–1734` 顺序 await reporter 并更新 result.status；普通 `testActions.js:91–93` 把 passed→0、interrupted→130、其它→1。故只要实现按设计在 Java Gate、标准list、标准JSON 的冻结顺序返回收紧 status，就可影响真正 CLI。UI/watch/defer-cleanup 已被明确排除，不把本时序泛化到它们。

结果写失败要显式返回非 passed，不能只写失败文件，也不能只依赖 reporter throw 的框架兜底；原 failed/timedout/interrupted 不升级。标准 JSON 的 expected/unexpected 基于原测试结果，可能仍 expected1；不改计数制造失败，host 另采实际 CLI。私有敏感copy只去掉最终 status 收紧，Gate仍失败而CLI变0，能测试这一真实失效面。

## collector、前缀与真正 Java 事件

主 CLI fd2 与 host 预先 O_EXCL/0600 打开的私有 stderr 通过 lstat/fstat 的 dev/inode 关联，bigint stats 转十进制字符串，避免 JSON 数字精度问题。run-init 记录 run/case/root/binding/current tool-Jar-source/CLI PID 与 collector 身份；observer 自己 fd2 是 webServer pipe，设计正确拒绝把它冒充主CLI文件。

observer 在标准组内 spawn 固定 Java，shell:false、detached:false、继承标准 stdio；`exec env -i ... node observer` 使 observer 保持标准 CLI 直接子进程身份，核 PPID==CLI PID。Java 参数和有限 env 来自精确绑定，不开放任意 argv/command。spawn/error/exit/close 回调在无 await 的注册段完成，start 取实际 ChildProcess spawn 与实际 child PID；terminal 在 close 后保留 exit 与 close 的真实 code/signal、各自观察标志和严格 seq，要求互同，不能用 Java日志、observer退出或CLI退出补值。

TERM handler 只观察自身 SIGTERM，不 forward、不自设计时、不扫描/杀组。当时同步读取同run诊断的完整可见前缀，核collector、固定launch命令/Process started/available、唯一 Terminating、尚无 Terminated，保存原字节长度/SHA和规范化匹配行，并记录child exit当时是否已观察。接受要求 `TERM(valid-prefix) seq < exit seq < close seq`；最终诊断仍以该原字节前缀开始。onEnd 晚到的 Terminating 不得回填，墙钟同毫秒不替代事件顺序。前缀不可见、owner歧义、已exit或缺事件都只能 Unknown/拒绝。

这是**标准诊断来源与 observer 观察顺序**的有界关联，不独立证明 OS 信号发送者、每个内核时刻或所有外部同组信号。设计对此已有明确上限，正常允许对不靠143惯例单独放行。原应用初始化/关闭日志仍是同run旁证，不当 raw 替身。

## 判定家族、实际轨迹与秘密

| 家族/轨迹 | 当前设计要求与独立判断 |
|---|---|
| 允许对 | 仅143/null或null/SIGTERM，必须有同run有效身份、真实exit-close一致、先行框架intent、无spawn/先行故障、原standard passed及同run关闭旁证。保守政策明确；不同JDK结果保留而不自动改期望。 |
| 不接受与写失败 | Java0、7、SIGKILL、143无intent、只有observer TERM、late/多owner/bad-prefix、缺坏错身份/exit/close、结果wx已存在/发布失败都不能留下passed。原非passed不提升。 |
| 固定记录反控 | 六个family列出各identity轴与intent/event/status-I/O变体，合成常量不当成OS结果；固定记录的143/TERM允许与否用同reporter纯判定核，保留完整参数族而不跑旧23全矩阵。 |
| J-NORMAL | 新私有当前Jar-H2正常启动，复用原API/engine case，正常标准停止后采真实Java对、先行intent、exit-close、Gate及CLI0。全部待运行，不从本预审写绿。 |
| J-EARLY | 只把Java必需Spring配置位置换成固定不存在文件，预期真实code1且before-ready/setup失败。是受控无效输入导致真实Java自然早退，不是产品业务RED；若不同保留实值，不追改oracle。 |
| J-UNEXPECTED-TERM | ready后专用spec写wx barrier、等待terminal；root仅向明确同run实际Java PID一次TERM。observer不收到该direct-PID信号，原terminal没有有效先行框架intent；后续teardown文本不能救绿。标签必须是受控外部TERM。 |
| J-SENSITIVITY | 另一个新root/端口和实际见证，私有reporter副本单点取消status收紧；精确variant path/SHA由此唯一case合同/准入绑定，默认源不改，不开放任意variant接口。只破坏结果传播，不先让observer因默认source SHA不符而启动失败；设计的专属variant绑定可满足该条件。 |
| 权限/秘密与保全 | 新root/目录0700、配置/凭据/诊断/见证0600；wx临时＋hard-link独占发布不覆写。只绑定必要非秘密路径/SHA/固定Java参数；不读用户env/rc或密码Token/DB内容，不把随机密码单项摘要当证据。旧失败/raw/DB/log及27包保持。当前card禁止所有运行/信号。 |

## 适用边界、最小下一片与后续地图

可安全启动的最小 Builder 片是五个新小源和README追加：先按合同落纯记录判定与固定反控、接公开 constructor/onEnd 和精确单Java派生config，再在新case绑定/准入后分别做三条真实轨迹与唯一私有敏感copy；最后由独立 Validation 核源码、完整diff、真实Java raw、prefix、Gate/CLI与旧证据保全。这是一个单Java maintained adapter闭环，不需要重做旧toy矩阵或先建CSV/图表/UI。

现设计可作为 Builder 输入，不可“从本四件直接运行”：实际 source SHA、每case新controls/self path/argv/env/root/ports、host O_EXCL collector与故障权限、execution request/admission 必须先绑定。18357–18360只是计划端口，执行前重查；根已有不复用、不删除旧证据。maintained Gate 接入时 root 依原路由安排 BDD 同步；本预审未验收其集成。

后续地图保持：本片解决direct Java终态/CLI绑定的实际证据缺口 → 原当前前端身份与后续业务driver按各自已审合同接入 → gauge/DEV49与原业务oracle → S052/S053完整原义务及最终独立收尾。单Java外的数组/多owner直接拒绝，标准stop日志无service identity，不能靠LIFO或任意一条文本猜归属；若后来选择多服务，要另核适用性，不能把额外平台能力倒塞进原Goal。

压缩误读防线：

1. 一行“Java退出Design PASS”容易被误读为实际Java已正常退出：必须同时保留 **design-only / runtime not_run / 精确准入待绑定**。
2. 一行“143=expected stop”容易吞掉早退或外部TERM：允许对必须和身份、不可晚填prefix、seq、exit-close及原standard状态合取。
3. 一行“Gate failed”容易被误读成pipeline已失败：真实CLI另采，敏感副本专测Gate失败/CLI0的漏报。
4. 一行“single owner supported”容易被泛化到多服务、全组清理或OS sender：保留数组拒绝和group/sender/全IO Unknown，不扩分母。

本轮无尚未核且必须阻断设计的静态证据面。实际Java事件顺序、TERM时prefix可见性、正常143/TERM对、observer收尾与真实CLI、全进程组/OS sender/全IO网络均未运行或证明；缺失时失败/Unknown本身不等于缺口已经闭合。没有新实现、测试、构建、服务、安装、浏览器、信号或秘密读取；当前不关闭CR22、S052、Goal。
