# 真实Java终态与最终CLI传播：单服务最小薄接线设计

当前只完成Design，不实现、不运行、不发信号，不读取秘密值、运行配置或DB内容。归属S052 / CR22 / QAC09，原24CR / 11QAC / 7Sessions、20/24不变。

本设计补两项可见缺口：记录真正Java直接child的exit/close原始code与signal，并让不被接受的终态影响标准CLI。标准Playwright仍负责正常启动、等待、TERM、超时和KILL。完整合同见completion-contract.json；来源与行号/SHA见input-manifest.json。

## 已有证据与成熟能力选择

r002独立报告c94344da...已经给出私有环境就绪有界通过，明确Java真实终态仍Unknown。本设计消费这项已发生的独立事实，不把它升级成Java退出通过。r001失败、r002实际报告与固定toy27/23原结果均保持。

| 已有能力 | 复用方式与缺口 |
| --- | --- |
| 标准webServer | 继续唯一正常owner。已装1.65.1的runner922–970会在teardown前写Terminating、调用成熟gracefullyClose，并向标准拥有的组发送配置SIGTERM；底层launchProcess的log回调却为空，onExit只服务ready promise。更多DEBUG不能补出被丢弃的raw终态。 |
| Node内置ChildProcess | 复用spawn/error/exit/close，直接知道自己spawn的Java结果。新增薄observer没有转发、定时、重试或组扫描。 |
| 公开custom Reporter | constructor可在Java启动前写run-init；onEnd可在成熟teardown后校验并返回更紧status，影响真正CLI。 |
| 旧fixed-toy observer/reporter | 保持原target、枚举、27字节包和zero政策；采用原子独占记录、身份绑定和只收紧思想。原代码不可直接重指向Java。 |
| shell wait / JVM新hook / 第三方manager / 内部API修改 | 不选。shell wait丢失code143与raw signal区分，改Java或新manager扩大面，内部API/monkeypatch不是必要能力。当前Node标准事件和公开reporter足够补本缺口。 |

不安装新依赖，不造第二个runner。来源绑定的是当前已装库和node_modules锁，不宣称fresh npm或完整跨平台依赖闭包。

## run-init的精确公开入口和真实顺序

**初始化入口固定为custom Reporter class constructor(options)，不使用onBegin，也不调用内部onConfigure。** 公开testReporter.d.ts52–61直接给constructor示例。当前runner的真实调用链为：

1. runAllTestsWithConfig7225–7250先await createReporters。
2. createReporters5472–5501加载custom Reporter并立即new reporterConstructor(options)。constructor中的同步校验和run-init发布此时完成。
3. 随后才构造tasks并runTasks；createGlobalSetupTasks6603–6608包含plugin setup，6636–6648实际调用webServer plugin.setup并启动进程。
4. onBegin位于后面的run-tests阶段，无法作为“observer启动前已经初始化”的屏障。

constructor只使用公开Node文件API、自己的冻结options和显式binding。它核固定source/工具/Jar、当前argv和独占root，并以lstat/fstat核**主CLI fd2**与host事先O_EXCL0600打开的私有stderr是同一dev/inode（bigint stats转十进制字符串，避免JSON数字精度），随后同步wx/atomic-link发布java-run-init.json。单webServer保证来自固定派生config源码断言及精确CLI/source摘要；constructor不假装自己此时已经收到了onBegin的FullConfig。错误必须在Java启动前非零结束，不假造child见证。

observer本身的stderr是标准webServer pipe，不能把observer fd2当成该CLI诊断文件。observer读取的始终是冻结binding里的私有CLI stderr路径，且核对constructor写的collector身份。

## 单Java正常运行与记录协议

新派生config继承当前private config，不改原prepare、private-startup spec或base config。仅将webServer command改成exec env -i + pinned Node +固定Java observer；原Java参数由binding确定，没有自由command/argv接口。正常case复用原request-only/engine spec。

observer在成熟webServer创建的组内直接spawn绑定Java，shell:false、detached:false、stdio继承。Java环境只含原固定PATH/TMPDIR，私有home/work/null、Jar、desktop和双配置保持。observer核parent PID为run-init中的CLI PID；实际child PID来自ChildProcess对象，和observer/CLI身份分开。

所有事件回调无await地注册，使用observer内严格递增seq、monotonic_ns与ISO时间。实际spawn写start；exit与close分别保留真实code/signal，close须与exit一致。observer自身退出状态另列，不能冒充Java。

```mermaid
sequenceDiagram
  participant CLI as 标准Playwright CLI
  participant R as 公开Reporter
  participant W as 标准webServer
  participant O as 薄observer
  participant J as 真Java child
  CLI->>R: constructor 同步run-init
  CLI->>W: 任务setup
  W->>O: 启动同组observer
  O->>J: 直接spawn固定Java
  J-->>O: 实际spawn事件
  W->>CLI: 私有诊断写Terminating
  W->>O: 标准组TERM
  W->>J: 同组TERM
  O->>CLI: TERM回调时只读当时日志前缀
  J-->>O: 实际exit/close事件
  O-->>R: 原子start/terminal与前缀快照
  CLI->>R: 成熟teardown后onEnd
  R-->>CLI: 只收紧最终status
```

## 先行框架意图与不可回填的因果边界

旧toy的“observer收到TERM”不足以单独表示本次框架预期停止。新observer收到自身SIGTERM时，只做一次同步观察：读取此刻已可见的标准私有stderr前缀，保存长度/SHA、collector dev/inode，以及精确匹配的launch/Process started/available/Terminating行。

可接受前缀必须来自同一新run/init/固定observer command，恰好一个owner的launch与Terminating，尚无Terminated；handler记录child exit当时是否已经观察。终态接受还要求：有效前缀快照的TERM事件seq早于child exit，再早于close。后续最终日志必须仍以此原字节前缀开始。

如果TERM时没有框架intent，或child exit已经发生，terminal就不能通过；onEnd后来看到teardown的Terminating也不能补写或升级它。这样ready后人为终止、自然早退与后来的框架清理不会混为“预期停止”。同毫秒时间不靠墙钟猜先后，而以当时可读前缀和同observer事件顺序作观察链；时钟/owner/前缀有歧义就Unknown。

**这仍不独立证明OS信号发送者或全部内核时序。** 它证明的是已绑定的标准诊断来源与观察事件顺序，不能宣称任何TERM都一定由框架发出。

## onEnd、结果写失败与真正CLI

普通标准CLI的TaskRunner.run6413–6416先await cleanup；runTasks6575–6582随后才finishTaskRun，6592–6601调用公开onEnd。Multiplexer1728–1734依配置顺序await并传递返回status；cli/testActions91–93把最终passed转0，其它非interrupted转1，interrupted转130。本设计明确不适用UI/watch/defer-cleanup路径。

reporter顺序冻结为新Java Gate、标准list、标准JSON，不允许CLI覆盖reporter。onEnd读取并核start/terminal/init、固定工具/目标/source SHA、run/case/root、CLI/observer/child身份、真实exit-close、TERM时前缀及其顺序。schema有效或一份绿报告都不能代替这些关系。

| 情况 | Gate与CLI要求 |
| --- | --- |
| 原standard passed，真实Java143/null或null/SIGTERM，身份与先行框架意图/exit-close/同run关闭旁证均成立 | 可保留passed；仍仅direct child，完整组Unknown。 |
| 143或TERM没有先行框架意图，或意图仅晚到 | 不接受，passed必须收紧failed。 |
| Java0、7、SIGKILL，或缺/坏/错/不完整见证 | 不复制toy0政策；拒绝或Unknown，passed必须非零。 |
| 原failed/timedout/interrupted | 不得由Java正常退出升级。 |
| Gate文件写失败、已存在、发布失败 | 显式返回非passed，不能只throw或留一份gate.json。 |

start、terminal、init和gate均0600普通非symlink文件，以wx临时文件和atomic hard-link独占发布，不能rename覆写。真正CLI由host另采，Gate状态不是CLI退出替身；标准JSON的测试计数保持原行为。

成熟超时KILL可能同组杀掉observer，terminal来不及生成；这时只能Unknown/非零，不编造Java raw SIGKILL，不增加备用manager。正常close也只证明此direct child，不能证明全部子孙或进程组已清空。

## 克制的真实轨迹和记录反控

拟定每个新root/端口18357–18360均只是后续绑定计划，当前未创建/未运行；执行前须再准入并确认无占用。共三条真实轨迹和一条私有敏感副本，无自动重试：

1. J-NORMAL：当前Jar和新私有H2正常冷启动，复用原request/engine case。真实Java143或SIGTERM＋先行框架intent与close支持有限成功，最终CLI0。
2. J-EARLY：同真实Java/Jar仅以固定不存在的必需Spring配置作为启动输入，预期真实code1 before-ready；标准setup失败、CLI1。它是受控无效启动输入导致的自然非零，不是业务缺陷RED。
3. J-UNEXPECTED-TERM：正常ready后专用spec写一次ready barrier并等待terminal；root按绑定当前Java PID仅注入一次TERM。spec可通过，Java实际143/TERM但没有先行framework intent，因此Gate失败、最终CLI1。必须写成受控外部TERM，不能冒称自然非零。身份不确定不注入，不扫描/杀其它进程。
4. J-SENSITIVITY：上一case的私有Reporter副本只改onEnd最终status传播一处。Gate仍failure，标准case仍passed，但CLI预期变0；精确patch和变异SHA保留，工作区默认实现不变。

少量固定记录family覆盖143/SIGTERM两种允许对、无/晚/歧义intent、run/child/parent/SHA/collector错误、缺exit/close或不一致、原非passed与结果写失败；它们明确是合成记录层，不当成真实Java/OS观测。原toy23/27全部保留，不为本片再跑旧完整矩阵。

## 实现范围、适用边界与后续准入

拟新增5个小文件：固定Java observer、公开reporter、记录反控、派生config、受控反例barrier spec；只追加README。原prepare/private-startup/baseconfig、旧toy27、依赖和生产源码/SDK/Jar/POM/guard保持。每个新增文件对应一个缺口，不加registry、转发器或调度平台。

**本设计只支持一个Java webServer。** 标准Terminating/Terminated没有service name，派生config对数组/多owner直接拒绝；不靠LIFO或任意一条stop文本归属。多webServer是Agent可能的实现选择，不是原用户新增must-have；若后续采用保持单Java webServer的其它成熟前端方案，本设计不要求扩大多owner能力。如果以后确实选择多个webServer，需要另有可审归属来源和review，未证明前仍Unknown，不默认扩矩阵。

Builder前需要本四件独立预审、r002实际独立报告与当前Jar/工具/source SHA、每case精确新合同及builder/runtime准入。当前r002独立report已绑定，只证明环境有界，未验证Java终态。实现后的维护Gate/BDD同步和后续业务driver接入由root按原任务路由；本Design不预签实现或产品完成。

未知继续包括实际JDK终态及observer收尾、TERM时日志前缀的真实可见性、多owner实现适用性、全组清理/OS sender/全IO网络及业务验收。最终本片若通过，也不能独自关闭CR22、S052或Goal。
