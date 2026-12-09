# S052 独立 Builder 接续设计 r001

当前可交独立预审；尚未获得实施准入，也未交付新的实现候选。本轮只写本目录三件。新独立 Builder 为 `/root/s052_independent_builder`；root 原型来源、原失败和独立验证历史保持。最终实现候选仍须由独立 Builder 在匹配卡及准入下实际处理、集成和交付，再由另一独立 Validator 验证完整包及实际差异。本设计不以签名、改作者名或重写正确代码解除原角色偏离。

## 维护者要得到的结果与现状

维护者需要在独立 fixture 上运行所需业务观察，知道“离线证据不成立”“应用自然失败”“预期停止”“测试失败”和“清理无法确认”分别发生了什么。贯穿反例是应用已 ready，HTTP 检查通过，随后自然退出7：旧标准运行返回0，维护者不能据此判应用成功。新的必要补充必须读直接 child 的实际退出结果，并使该运行失败；toy 自报 `exit_event:7` 不能替代操作系统交付给父进程的 code/signal。

本轮对23原型文件逐项核SHA、完整阅读可执行源码/测试/文档，解析所有JSON，读取3个ZIP的全部172条目字节（包含故意损坏JSON）及内嵌PNG字节；并核23条目源码包。tar以 `s052-tooling/` 为相对根，与manifest去掉该前缀后一一相等。fixture读取/摘要核验不是新行为运行，也不声称对约65MB载荷的每个字段完成产品语义验收。10项context引用无漂移，卡validate/render及context校验通过。详见 `readback.json`。

采用的有效合同是 offline O01–O06、image effective-r002 I01–I06及webServer固定10案。图片合同的 `case_dispositions/current_required_behavior` 是有效处置；`cases` 中两项旧拒绝oracle只保留历史，不能据它们要求重造PNG parser。已读离线第3轮、图片状态第2轮及新增webServer首轮独立报告。webServer独立报告确认当前唯一实现验收阻断为角色偏离；行为测量真实性没有第二项返修阻断。原14次结果逐一核SHA读取；10身份、11初始变体、3次受影响重跑分开，不虚增case。

## 23文件的独立采用判断

全部文件原作者来源仍为root原型；“采用”表示本lane独立读源后建议纳入后续候选，尚未表示新的Builder交付或独立验收。

| 原型模块及文件 | 处理 | 具体依据与剩余工作 |
| --- | --- | --- |
| business/evidence_check.py | 原字节采用 | 结构解析先于业务判断；显式异常区分2/1/0；Decimal独立聚合；完整树区分bool/number；固定mark及全Symbolic查询范围。与离线r003绑定一致，无本轮新增需修源码问题。 |
| business/tests/test_evidence_check.py、test_boundaries.py、test_priority.py | 原字节采用 | 94原矩阵＋10选择守卫＋10原边界＋16同类＋12优先级原例＋16同类，每轮158 CLI。普通/-O同bytes；没有用任意非零替代目标拒绝。原四轮执行证据复用，不称本lane新跑。 |
| business/fixtures/{wire-fixtures.zip,fixture-manifest.json,fixture-oracle.json,boundary-fixtures.zip,boundary-manifest.json,priority-fixtures.zip,priority-manifest.json} | 原字节采用并保护 | 原捕获/合成来源、期望与SHA保持；ZIP只读不执行。负例不自动修正，新增业务采集不能改写冻结输入。 |
| business/README.md | 采用；集成时只补实际入口链接 | 边界与2/1/0准确；保持离线通过不证明UI、reload动作、真实后端身份/权限。 |
| image/compare-png.mjs、compare-png.test.mjs、fixtures.json、observe-decoder-tolerance.mjs | 原字节采用 | pngjs解码、尺寸显式不可比较、逐像素RGBA且多通道只计1；30必需断言与2库宽容观察分列。旧30过2失败历史、29身份和两退役处置不改。沿图片已有独立证据，不新增完整格式验证承诺。 |
| image/README.md | 采用；集成时只补实际入口链接 | 明示受控截图用途、库宽容与未集成边界；不称上传文件安全校验或浏览器截图已验。 |
| package.json、npm-shrinkwrap.json | 原字节采用 | private包，@playwright/test=1.65.1、pngjs=7.0.0及传递精确版本保持。当前无scripts；后续只补标准CLI别名所需scripts，不升级依赖/重建全锁。安装来源证据复用，不假称本轮npm ci或纯Git可得性。 |
| webserver/capability-http-server.mjs | 作为固定测量fixture原字节采用 | 固定模式、4s自限、同组子孙stdio ignore均保持。exit_event只作应用日志，不能改名raw wait。 |
| webserver/playwright.config.mjs、webserver-capability.spec.mjs | 保留测量入口；新增结果补充需独立入口/显式修订 | 当前标准API确实能收集有限事实；after-ready分支仅等自报事件，不能复制成最终应用成功gate。原日志与原预期不覆写，未来补充单独保存差异。 |
| webserver/README.md | 采用其能力测量说明 | 后续链接新增维护gate并分开旧测量与新应用失败结果；403当前止于HTTP状态断言，不能声称kind/case断言也触发；parent_error只证明spec主动throw，非manager故障。 |

## 下一最小实现候选：实际退出见证与标准失败传播

首个候选只补已实测的 `R-APPLICATION-EXIT`，不承诺同时闭合CR22。优先保留webServer负责等待、timeout、TERM/KILL和进程组；项目只增加一个固定应用启动记录器及一个标准reporter，另给显式维护config和最小spec。优先新增文件，原测量四文件及14报告保持可复查。具体拟写路径见 `implementation-plan.json`，须由root冻结后发新卡，当前无实施授权。

固定启动记录器只调用 `spawn(process.execPath, [已绑定toy绝对路径, 固定case])`，`shell:false`、`detached:false`，不是任意命令CLI。当前仅接受既有固定情境及明确的0/7选择；不接收自定义命令、可执行路径、任意argv/env或eval。真实JAR有独立preflight依赖，不能把toy入口推广为任意JAR执行器。标准webServer命令仍为正确shell quoting的固定 `exec node <记录器>`，不会包第二层测试runner。

spawn返回ChildProcess后同步立即注册error/exit/close回调，期间不await或进行其它异步工作；以新0700运行根中的专用0600记录写开始身份、固定目标SHA、实际child.pid、child `exit(code,signal)` 和 `close`观察。终态唯一且绑定同一run/case/child，不能用退出意图、HTTP或PID消失补码。实际code/signal原样可空，必须互斥合法；spawn错误单列。先在私密目录写临时记录再原子rename；禁止覆盖既有终态或读取上轮目录。stdout/stderr保持可供webServer捕获ready，记录器不造轮询器/调度器/回收器。

固定记录器与child共享框架所有的组。SIGTERM回调只记录“收到框架关闭信号”，不会重复发TERM，不延长grace；可在child结束后落记录并退出。**组SIGKILL可能同时杀死记录器和child，此时不保证raw signal可持久化，缺终态必须Unknown并使需要该见证的维护gate非零。** 不为补KILL见证另建脱组监工、PGID扫描或外部kill平台。child自然退出后记录器不额外keepalive改变框架清理路径；自然leader后子孙仍有原Unknown边界。

标准reporter `onEnd(result)` 在当前锁版标准生命周期结束后消费终态。已核安装的Reporter公开声明允许返回status影响退出；类型说明同时明确reporter抛错可能被吞，因此读取/解析/写记录失败必须显式处理，不能只throw。只在输入原状态为passed且应用/必要见证不满足时返回 `{status:'failed'}`；failed/timedout/interrupted原样保持，绝不返回passed覆盖原错误。终端打印具体原因并保存很小应用结果附件/记录，分别保留标准run状态、应用code/signal及归因、关闭信号观察、清理观察。把此reporter排在标准list/json之前；标准test统计仍可能显示1 passed，应联合实际CLI非零及应用结果读取，不伪造test count或修改原报告。配置加载/原始报告保存失败同样不得报成功。

预期停止策略提前按固定情境冻结：自然7即使随后收到TERM也仍为application_failure；非零不能被宽泛expectedShutdown布尔掩盖。正常服务在标准teardown收到TERM并实际code0，可记录“预期停止已观察”；单有TERM不证明来源或完整清理。lease是标准timedout，应用raw0不把超时改成功；test主动throw保持原失败。未预期signal、缺/坏/错run记录为Unknown或failure，维护gate非零。自然0仅在明确允许的有限应用情境算应用成功；持久服务提前退出0仍需标准测试判定服务需求是否满足，不自动补成正常teardown。

“完整group_empty”不由本记录器提供。无子孙的直接child观察只声明直接child已结束；要求组全集的原案继续Unknown，最终完整能力验收不得pass。若后续需更强证据，先列确切原义务及现有标准能力缺口，由root作有界方案裁定，不先承诺进程平台或跨OS矩阵。

## 冻结后最小验证与敏感反控

下列均为待执行预期；旧14报告只复用原事实，不代替新实现GREEN。由独立Builder先交差异和候选，另一Validator按影响运行；不机械重跑无变化的14变体、Python158或PNG30来凑数。

| 关联 | 固定情境与观察点 | 必需预期 |
| --- | --- | --- |
| EXIT-A / CR22 | 原after-ready7经相同/exit barrier，读取直接child回调 | raw code7、signal=null；应用失败；标准CLI非零。旧run0和toy日志7保持RED事实层，新的可信RED须对新冻结应用gate断言而非旧spike测试自报失败。 |
| EXIT-B / CR22 | 同一固定应用允许自然0的分支 | raw code0、signal=null与明确自然退出政策；直接child结束不冒充完整组清理。 |
| EXIT-C / CR22 | 原normal ready后标准teardown | 关闭信号观察＋child raw0、标准run0；新根清理，独立sentinel按影响复用/验证。 |
| EXIT-D / CR22 | 原before-ready7 | 实际child7＋标准setup失败/CLI非零；不要求test failed计数。 |
| EXIT-E / CR22 | 原lease500和spec主动throw两条 | 标准timedout/failed与应用/清理分轴，均非零；不增manager崩溃矩阵。 |
| EXIT-F / CR22 | 删除、坏JSON、错run的终态记录；reporter写结果失败 | 必要见证不足不得返回passed，不能只靠被框架吞掉的throw。固定非运行输入反控即可，不需另启动服务。 |
| EXIT-G / CR22 | TERM后仍code7，以及只存在toy exit_event7而无child终态 | 仍失败；不可套预期停止或从日志补raw码。 |
| EXIT-H / 原清理上限 | group SIGKILL/自然leader子孙影响 | 记录器被杀可无终态，输出Unknown/非零，不捏造SIGKILL或group_empty；只有代码影响到旧grace/子孙路径时补相应固定原案。 |

敏感反控在独立临时源码副本中去掉应用结果检查，after-ready7应重新出现CLI0，从而证明新gate确实依赖退出结果；不修改冻结oracle或工作区原源。实现者先以原子缺见证/非零例建立可信RED，不能拿缺import/权限错误作目标RED。标准reporter API顺序、退出码与终态写入竞争需一次真实锁版GREEN确认，源码阅读不算已证实。

## 完整维护交付仍须完成的工作

本候选是接续路径中的第一项，原CR21–24及QAC09仍未闭合。完整实施合同须同时列出以下余项、owner和准入依赖，不用阶段数当产品进度。

1. 独立Builder对完整维护包形成采用清单、实际新增/修复diff、源码包及来源绑定；Python/PNG无变化沿原独立证据复用并给具体SHA。缺陷导致变化才重跑受影响矩阵。
2. CR21按r003/r004原业务映射实现标准Playwright Page Object、test.extend业务fixture和spec。原56业务家族、41方向与15其它、6历史归档及49/9说明保持。保存/重开等只能在明确非生产fixture instance、账号、资源归属、数据及恢复授权就绪后执行；缺环境明确setup失败/未运行，不能skip补绿。页面helper真实浏览器层与产品层分别验。原DEV49由S053负责对账，S052提供可追溯入口及证据，不替S053签通过。
3. 真实启动前以固定JAR SHA、私密0700根/0600配置、loopback、明确fixture及清洁最外层env作最小preflight，配置值不输出。env合并已实测；webServer.env不当替换。实际JAR入口/准备恢复机制当前未核实，依赖保持Unknown；不能用toy身份或403反控替真实身份验收。若需HTTP200错身份反控，只增这一个业务差异；当前403只证明status拒绝。
4. CR23/24将已采用小函数/CLI接入实际维护使用处，按现有quality README/inventory标准分组登记。当前package无scripts、旧58默认入口不含新包；后续只增加明确标准命令和版本化索引，不把E2E塞进旧fast选择，也不造第二runner。QAC08纯Git可得性另核tracked/ignored/依赖/fixture及源码包闭包，本次安装树可读不等于干净检出可运行。
5. 独立Validator最终核完整新包、完整diff、旧原义务、入口/输出与全部未覆盖。BDD reader按实际维护gate同步，再由root处理Dashboard/收尾及后续S053；这不授权root写测试实现。原24CR/11QAC/7Sessions、20/24、S050 N01、S041–S046延期、产品/权限/数据库/DEV49/S053边界均不变。

root先合并本设计与新独立webServer报告，冻结完整合同及EXIT预期，做独立预审，验证绑定实际独立Builder topology与精确写域的execution_admission，再另发实施卡。本lane仅返回设计；不关闭B01、CR、Session或Goal，也不请求用角色豁免替代实际接续。
