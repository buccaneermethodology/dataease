# Java五源候选：首轮独立源码验证

**源码包一致性 PASS；源码合同验证 FAIL；实际运行入口就绪 FAIL；Overall Verdict = BLOCKED_SOURCE_CANDIDATE（当前源码候选阻断）。本轮有2项阻断、0项当前必修非阻断项。** 作者82项合成记录测试独立重跑82/82通过，但未覆盖实际constructor环境冲突，以及冻结事件时钟类型的错误接受。不能以82绿或当前源码包一致性进入真实Java运行。

Reviewer为 `/root/s052_smoke_independent_validation`，五源作者为 `/root/s052_independent_builder`。有效卡canonical SHA `0f629a1dd184dccfe423d5a49e02b901de79e18b79b02d5d1952265803f240d6`；接收端validate/render/context通过。按首轮完整基线核实际五源、README追加、完整diff、来源、六个冻结family、公开成熟接口时序、独立反例与原目标。发现第一个阻断后继续完成全部面，没有改作者实现、合同、旧报告或Dashboard状态。

## B01：宿主五键输入不等于Reporter时刻的完整环境

`S052-JAVA-SRC-V1-B01`，P1阻断。`java-exit-reporter.mjs:180–181` 要求process.env的键集合恰好等于PATH、TMPDIR、DEBUG和两个binding键。可是当前成熟runner的 `runAllTestsWithConfig:7226` 先执行 `setPlaywrightTestProcessEnv()`，之后7230才createReporters；固定coreBundle:9114–9115明确设置 `PLAYWRIGHT_TEST=1`。正确env-i五键进入标准CLI，也会在Reporter构造时多此键并触发 `EXACT_CLI_ENV_REQUIRED`，还没到webServer启动。

`common/index.js:1133` 的 `BROWSERSLIST_IGNORE_OLD_DATA=true` 是transformHook cache miss路径的**条件添加**，不能称每次必有；仅PLAYWRIGHT_TEST必加已经足够成立B01。本机固定Node的受控有限env子进程还观察到 `__CF_USER_TEXT_ENCODING` 额外平台键；这是Node-only实际观察，不把它说成Playwright添加。宿主非继承输入、平台/框架派生运行环境必须分开。

本lane用实际Reporter类做无服务constructor反控，既不改源也不调用Java/Playwright：合成binding、精确替换的测试process.argv、O_EXCL0600空fd1/fd2，全部限验证临时根。首个五键host输入probe因平台额外键被拒，结果保留；随后只在测试子进程内移除该平台键作隔离正控，constructor可发布init；同样条件加入PLAYWRIGHT_TEST则拒绝。process.argv、umask及平台环境在probe finally恢复，子进程退出，临时根删除。这里证明实际constructor谓词冲突，**不是已运行标准CLI或真实Java**。可重现脚本、环境键及结果在bindings。

最小修复应把宿主五键合同与已核来源和值的框架/平台派生env分开，保留非法reporter/UI/watch/远端/凭据注入拒绝；不能删全部检查、放行任意环境或另造启动器。需补constructor级反控。当前82测试通过只因I/O测试通过 `JavaExitReporter.prototype.onEnd.call(...)` 绕过constructor；这适合记录层隔离，却不能支持实际入口可用。

## B02：冻结纳秒字符串和ISO时间类型未被拒绝

`S052-JAVA-SRC-V1-B02`，P2阻断。原Design合同 `/identity_and_event_protocol/ordering` 明确monotonic_ns是字符串并带ISO时间；实际writer `observe-bound-java.mjs:15` 写 `String(process.hrtime.bigint())` 与 `new Date().toISOString()`。而 `java-exit-reporter.mjs:140` 直接对输入做regex.test、BigInt和Date.parse，隐式强制转换后比较，没有先核字符串/ISO类型。

独立反例从有效143/null基线逐次只把start、TERM、exit、close某一个monotonic_ns改成数值，4案均accepted/passed；把全部at改为数值1也accepted/passed。另创建独立0600合成init/start/terminal/诊断/stdout文件，经**实际runGate读取和原子发布**：valid正控、numeric_monotonic、numeric_wall三案都落盘passed。这不是只在一个未接线纯函数中构造结果。全部是明确标识的记录层合成，不是实际时间、Java raw或真实CLI。

纳秒字符串是冻结协议约束，用来避免JSON数值精度折损；ISO时间也不是任意Date.parse可强制转换的值。最小修复是在四事件统一先核冻结字符串/时间语义，再做当前seq/单调/墙钟比较，并补四位置与文件Gate的对应反控。不要借此新增时钟平台、扩真实矩阵或修改143/TERM允许政策。

另观察到array-like非数组term对象与spawn_error=false也可被接受。生产writer当前写数组及null/对象，但冻结合同未另给这两项严格schema形状，因此这里只列H01/H02 **后续hardening观察**，不将它们升级为新增第三、第四阻断或当前必修义务；也不因这两项替代B02明确冻结类型的证据。

## 全基线、完整差异与保全

六个交付引用、实际5源和README、before/after快照逐SHA/bytes/普通非symlink核对通过。独立从新文件空前像和README原件重建整份unified diff，与37,388字节complete-diff.patch完全相等；README原2500字节完整前缀保持。没有用空git diff断言忽略/未跟踪文件无差异。

protected-before共41条，其中README按已授权追加处理；其余40条当前源/锁/工具/Jar逐件保持，protected-after的40条与之对应。包含旧private三源、toy27、已装成熟源/锁和固定二进制。原candidate/raw和首个67测试尝试仍在，82是补充source身份参数后的当前测试，不改写旧结果。旧DB/凭据内容没有读取或单项摘要，故不额外冒称独立重算了全部秘密旧文件；本轮写域和实际测试调用均不触及它们。

原Goal/Design/Builder卡与准入、当前源码包自报均明确source-only，未将其升级为真实Java或CR22通过。原24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo与全部延期、业务oracle保持。Dashboard为执行状态来源，不当产品真源。

## 六family测试质量和独立执行

先完整读测试调用链，确认只import reporter的Node内置能力，没有import prepare、spawn Java、网络或信号。5源独立node --check通过。原测试的临时输出强制尾名为 `/java-exit-runtime-r001/builder-output-r001`，本lane在自己的验证tmp下建立同名尾目录，未改测试；以固定Node --test执行原文件，**82 tests /82 pass /0 fail，exit0**。所有synthetic子目录finally清理，再删除本lane临时子树；stdout/stderr、82项清单、实际argv/env和清理结果内嵌bindings。没有重跑旧toy23。

| 冻结family | 实际质量和独立判断 |
|---|---|
| REC-ALLOW | 两种143/null与null/SIGTERM均有有效基线，正常status=passed断言有意义；不是一律拒绝假绿。 |
| REC-INTENT | 无/晚/多intent、prefix被改、多owner、seq/monotonic/wall倒退、shutdown缺失与final重复stop都有拒绝断言；独立late/hash/owner反例也拒绝。类型强制接受是B02，不被这些合法字符串的顺序绿覆盖。 |
| REC-IDENTITY | 三个record分别变run/case/root/binding/source/tools/target，工具path与SHA独立轴；CLI/child/observer/PPID与collector dev/ino/path另测。基线匹配和不同轴实际被检查，不是只断言抛任意异常。 |
| REC-EVENTS | spawn/exit/close观察标志、非法pair、缺record/坏JSON/文件symlink/mode/init被改都有真实读取或判定反控。独立PID/seq/code字符串与truthy boolean也被正确拒绝。 |
| REC-REJECT | Java0、7、SIGKILL明确拒绝，没有套旧toy0允许政策。源在exit/close保留真实pair，不由observer0补Java。 |
| REC-STATUS-IO | 原failed/timedout/interrupted保持；实际onEnd调用与已有Gate wx失败、注入publish异常均收紧；真实文件不覆盖、无tmp残留。publish故障是明确合成I/O反例，不是产品故障。真正CLI传播仍not_run。 |

额外独立21个evaluator探测包含1正控、5个明确冻结类型错误、2个hardening观察及13个已拒绝的类型/事件/identity/intent反例；另有3文件Gate探测和3constructor探测。每层的实际作用和模拟部分均区分，不把合成PID、源码里pinned tools或shutdown文本当真实Java观察。

## 其余源码维度与当前caller限制

observer只从已绑定固定Java path/argv/cwd/env spawn直接child，shell:false/detached:false/stdio inherit；无forward、timer、retry或组扫描。error/exit/close在无await注册段，spawn event取实际child.pid。自身SIGTERM时只读当时collector前缀，保存child_exit_seen、event.seq/monotonic/at、collector与原bytes/hash；close后发布terminal，observer自身planned_exit_code另列。observer返回0不被Gate解释为Java0。当前没有运行它。

固定来源、八源集合、Jar/Java/Node/CLI和成熟库hash、root/evidence0700、collector path、主CLI fd2/fd1 bigint dev/ino/空文件、PID三角色、exit-close允许对、prefix重算/唯一先行intent和同runHikari旁证在落地代码可定位。前缀当时无效/exit已见不能在onEnd用晚到日志回填。超时KILL缺terminal仍Unknown/失败；全组和OS sender保持Unknown，不增加备用manager。

公开constructor先于plugin.setup、普通onEnd晚于cleanup、Multiplexer按配置顺序传递status到最终CLI的成熟调用链仍与Design吻合。源码的onEnd显式返回 `{status: gate.status}`，失败发布只收紧、不升级原失败；设计路径正确，但被B01当前入口冲突阻断，不能据静态调用链说实际CLI已传播。

派生config只替换base唯一webServer command，Reporter顺序为Java Gate/list/JSON；J-NORMAL/J-EARLY固定private-startup.spec，受控TERM/敏感case固定barrier spec。barrier只读取ready/init/start、发布wx记录和标准poll，不发信号。J-SENSITIVITY仅接受root下精确variant path/SHA，默认源码和observer身份仍核，未来需独立确认单点传播变异，当前副本没有准备。

**当前不是任意caller接口。** 允许工具/端口、固定CLI argv、cwd=repo、所选config/spec与env都写死；frontend-identity的私有cwd、公开VITE环境、自有config/spec或其它argv会被拒绝，不能直接import/拼接就说兼容。现阶段修复B01只需匹配本已冻结单Java3+1，不要求擅自放宽成通用helper。未来前端集成必须另给具体caller源码/argv/env/spec最小delta、独立review与准入。

## 完整未核与下一动作

尚未执行：真实Java3条轨迹＋1敏感copy、实时TERM前缀可见性、真实direct-child exit/close、应用shutdown与最终标准CLI传播、实际端口归属/全组清理、OS sender、全IO/网络、frontend/auth/业务。源复核中private root只为合成记录/constructor控制创建，没有生成应用配置/DB/凭据，未运行Java/Vite/Chrome/Playwright服务、网络或信号。源码/测试/原包均保持。

原Builder应集中修B01/B02，保留原六件、当前失败裁定与反例；交完整修复delta和对应constructor/类型family反控，按同一候选第2轮验证，不重置首轮。修复后若source通过，再由root冻结每case实际source SHA、root/端口、binding、argv/env、collector fd、单owner及敏感variant，形成匹配runtime卡/准入；不能先准备或启动。当前不能声明源码候选通过，更不能关闭CR22、S052或Goal。
