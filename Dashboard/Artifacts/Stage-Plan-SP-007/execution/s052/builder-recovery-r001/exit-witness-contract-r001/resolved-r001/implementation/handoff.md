# S052 独立 Builder 首个退出见证候选交付

当前交付为 **Builder 候选，等待另一独立 Validator 核验**。本lane `/root/s052_independent_builder` 实际写入四个新源码文件及原README的链接增量，实际采用并交付完整27文件源码包；不以设计签名或改作者标签替代接续。原23对象仍保留root原型来源，其中22文件字节不变，webserver README原文完整保留且仅追加链接。角色B01未由本lane关闭，CR21–24、S052和父Goal也未关闭。

## 本次维护者能观察到的变化

应用ready且HTTP检查通过后自然退出7，新入口记录直接child实际code7、signal=null及close，并通过标准reporter使标准CLI返回1。标准JSON仍为1 expected、0 unexpected，这是原spec的测试统计；JSON没有序列化FullResult.status，不能据此说应用成功或篡改统计制造失败。小gate记录的final_status只是该gate当时决定，最终退出仍以原始CLI结果为准。

四个新文件为 `observe-fixed-application.mjs`、`application-exit-reporter.mjs`、`playwright.application-exit.config.mjs`、`application-exit-reporter.test.mjs`。实际维护入口继续使用本地标准Playwright CLI、原request/expect/spec、webServer及其等待/timeout/TERM/KILL。记录器只spawn已绑定toy固定模式，不接受任意命令/argv/可执行路径，不增加调度器、组扫描、第二runner或外部监工。新config通过原spec检查，不改旧测量config/spec/toy或任何旧报告。

start和terminal分别记录同run/case、固定目标路径/SHA及observer/child身份，使用新0700根和0600文件。终态来自直接child的exit/close，原子hard-link发布并拒绝覆盖；不从toy日志、HTTP或PID消失补OS码。reporter核实际当前目标SHA及start/terminal的身份，显式保留或收紧原标准状态，并处理记录读写错误，不依赖reporter异常是否被锁版最终保护传播。当前1.65.1确有reporter错误收紧保护，不能说“只有throw必然CLI0”。

## 实际运行和原始结果

固定记录反控由本独立Builder执行：标准 `node --test` **23/23通过**。其中包括缺/坏/错run/case/child/observer/目标记录、无exit/close、非法code/signal或close不符、结果写失败、不覆盖旧结果、原failed/timedout/interrupted保持、自然0组Unknown和TERM后code7优先。以上是明确合成记录反控，不能冒充真实OS退出或真实TERM竞态。

下面10条固定服务运行由 **root作为宿主操作协调者实际执行本lane的一次性collector**；root没有写四个实现文件，也不承担独立Validation。root receipt和每案原始command、stdout/stderr、raw exit、标准JSON及有限进程读回已绑定在 `result.json`。不是本Builder亲自执行服务，也不是Validator重跑。旧Python158、图片30及原14轨迹没有重复运行。

| 情境 | 实际直接child与gate观察 | 原始标准CLI |
| --- | --- | --- |
| 同A缺gate RED，原测量入口 | 有效执行，HTTP/退出barrier/toy自报7；无直接child终态及gate，不补raw7。标准1 expected，无法满足新冻结的必要见证/失败传播 | 0，目标断言RED |
| EXIT-A ready后自然7 | 实际code7、signal=null、close；原passed由gate收紧为failed，应用failure | 1 |
| EXIT-C 正常teardown | 实际child0、close、SIGTERM观察；direct-child有限通过，不证明TERM发送者或完整组 | 0 |
| EXIT-D ready前自然7 | 实际child7；标准setup全局错误Exit code7，没有test失败计数 | 1 |
| EXIT-E lease500 | 原标准timedout保持；gate读取时terminal尚不可读，应用Unknown；collector稍后采到child0终态，不能倒填gate。JSON为global timeout errors＋skipped1 | 1 |
| EXIT-E spec主动throw | 原标准failed保持，child0/close/TERM观察另列；完整组Unknown。只证明主动测试错误，不是manager/父OS崩溃 | 1 |
| EXIT-B/H 自然leader0子孙 | 实际child0/close；原passed，完整组Unknown按合同收紧failed | 1 |
| EXIT-H 自然leader7子孙 | 实际child7/close；应用failure与完整组Unknown分别保留 | 1 |
| EXIT-H TERM_then_KILL | 已执行影响路径；同组观察器终态缺失，gate为Unknown/failed。已知对象消失不能补成raw SIGKILL或group_empty | 1 |
| 同A敏感副本 | 私密副本只将reporter返回改为原标准status；实际child7及小gate中failed仍保留，但取消传播后CLI恢复0。工作区原源码不变 | 0，证明传播敏感性 |

RED是同一业务情境下原入口缺少新必要见证与失败传播的目标反例，不把原spike采集成功倒改成历史测试失败。敏感副本保留单点变异源码与SHA；gate当时failed而CLI0恰好说明小gate记录不能自行保证最终pipeline失败。新入口A才是实际传播GREEN，C的CLI0正控排除“一律exit1”的伪修复。

全部10次collector自身exit0、无operator timeout。每次独立新根最后均已删除，最后有限已知PID均ps_exit1且stdout/stderr为空；这只说明已知对象和目录的读回，不证明成员全集。没有扫描或停止外部PID，没有浏览器、JAR、产品、数据库、网络安装或新依赖。

## 失败、恢复与来源

首次宿主权限工具请求长时间未返回并被中断，没有已开始的服务run或可恢复session。随后root取得固定路径宿主批准，接续原卡。collector首次定位repo错误导致exit1、尚未创建run或spawn；本lane只修一次性collector的发现起点为从自身目录逐级向上。这是执行错误，不算目标RED。root的错误读回明确是工具结果转录，没有预先落盘的原始stdout/stderr，不能升级为原始pipe证据。原卡与builder admission在恢复后双方均复验通过。

`adoption-ledger.json`逐23对象记录原作者、采用理由、前后SHA和实际变化；`implementation-manifest.json`绑定当前27文件、原合同/准入/来源、完整差异与源码归档。`source-package.tar.gz`全部27安全相对路径普通文件与当前源逐字节相同；归档未带node_modules，锁版依赖仍是既有安装，不声称fresh npm ci、纯Git可得性或跨平台验收。`complete-diff.patch`对保全before生成，精确仅新增4源码和README链接，不混入工作区其它任务。

离线Python原独立r003每轮158调用、图片有效合同27原必需＋3边界＝30断言及另2库宽容观察，按不变源码/fixture/锁SHA复用已有有界独立证据，未冒称本轮新跑。图片旧30过2失败、退役处置和root历史均不改。

## 明确剩余工作和下一责任

本候选只兑现退出见证的第一步；完整组证明仍Unknown，SIGKILL raw见证没有闭合，真实JAR身份/配置和浏览器/产品环境也没有验证。必须继续冻结合同 `full_remaining_delivery`：CR21的标准POM/test.extend/spec、56家族旧新映射和非生产fixture/account/resource/data/恢复；真实启动的固定JAR SHA/私密权限/loopback/清洁最外层env；CR23/24实际维护用处、标准命令/inventory集成；QAC08纯Git可得性；S053的DEV49和全量最终对账。环境未就绪保持setup失败/未运行，不能skip补绿。

新维护gate的BDD reader同步不在本卡写域，本lane没有擅自多写，作为后续维护集成/收尾的明确职责交回root安排。另一独立Validator应先核本次实际完整包、diff、原义务及EXIT-A–H，再独立处置角色B01；root继续只做协调和Closure。原24CR/11QAC/7Sessions、20/24、CR21–24未闭合、S050 N01、S041–S046延期、真实权限/数据库和S053责任全部保持。
