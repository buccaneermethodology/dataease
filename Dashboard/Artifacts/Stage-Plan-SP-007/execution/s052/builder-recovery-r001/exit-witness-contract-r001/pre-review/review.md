# S052 独立 Builder 退出见证首步：独立设计预审

**本步设计可进入严格匹配独立 Builder 的最小实施准入。新增设计阻断 0，非阻断文字修正 2。** 判定为 `READY_FOR_MATCHING_INDEPENDENT_BUILDER_ADMISSION`，只表示“当前冻结设计已具备准备对应准入的条件”。本报告不签发准入，不证明新源码或 EXIT-A–H 已运行通过，也不关闭历史角色阻断 B01、CR22、S052 或 Goal。

独立来源：`/root/s052_webserver_api_pre_review`。接收端重新 validate/render 卡片，canonical SHA 为 `f574e76715e8e1eddfc5763802c827e728b0fe7f9544c0864c928d132a285380`；context validate 通过。卡、context 和合同显式必读引用摘要均重算相等。原 webServer 首轮验证报告和14次事实保持原字节，原型23文件与保存归档/当前树全字节相等。具体输入、静态核查和输出摘要见 `bindings.json`。

维护者要得到的变化很具体：应用准备好之后自然退出7，新的维护 gate 应读到操作系统交给直接父进程的 code7，使标准 CLI 非零；不能继续只看到“HTTP检查过了、1 passed”。如果只能看到 toy 自报、观察器也被组KILL杀掉或记录损坏，结果须保留 Unknown 并拒绝成功。当前仍是设计要求，没有新实现或 GREEN。

## 原范围、独立接续与旧证据

独立 Builder 三件设计明确原23文件作者为 root，逐文件给采用判断和后续职责，没有改作者名或把已有独立行为验证当成角色合规。root 冻结合同的23项 adoption_dispositions 与独立计划 file_dispositions 完整对象相同；23个path/SHA/bytes均与原型 manifest及归档相等。Builder readback 的17个引用摘要和14个原正式结果摘要经独立重算相等；原webServer验证绑定中的142份运行相关原始文件也保持摘要一致。没有重跑这些不变轨迹。

X01的机制可行：独立 Builder实际接续、处理必要实现并交付包含原23文件和新增差异的完整候选；作者血缘、采用判断、新实现和独立验证分别记载。正确旧字节可有依据采用，无需为换作者无意义重写。**设计签名、采用表、归档或本预审本身都不解除旧 B01。** 本预审支持进入恢复工作，不追认 root 历史实现已合规；旧独立报告原判定保持。

X04的完整余项覆盖 ADOPT、CR21、REAL-START、CR23-24-INTEGRATION、QAC08及FINAL；原56业务家族/浏览器helper与产品fixture、真实JAR/私密配置/最小env、维护入口集成、纯Git可得性、DEV49与S053责任没有被本步代替。24CR/11QAC/7Sessions及20/24不变。环境未就绪记未运行/setup失败，不skip补绿；本阶段不需要先具备全部产品环境才可实现有界退出见证。

## 实际框架公开API与源码依据

重新核对安装的 Playwright 1.65.1 公开 Reporter 类型与 runner 源码；其摘要与原验证基线相同，未修改 node_modules。

| 核查面 | 静态事实 | 对当前设计的结论 |
| --- | --- | --- |
| onEnd公开返回值 | `playwright/types/testReporter.d.ts:147–160`允许返回status并影响runner退出码 | 用标准reporter显式收紧passed→failed可行，无需第二runner |
| Reporter顺序 | runner `index.js:1728–1734`按配置顺序await每个onEnd，再将返回status写入同一result | 将应用gate放list/json之前有依据；原非passed不得返回passed |
| 从onEnd到标准运行结果 | runner `index.js:6592–6601`消费modifiedResult.status，执行onExit后返回status | 实际CLI非零须以后用当前锁版真运行确认；阅读不是GREEN |
| Reporter异常 | 公开types:132–133警告异常会被吞；实际runner `1768–1774`记录_hasReporterErrors，`6599–6600`将仍passed的最终结果改failed | 显式捕获I/O并returnfailed是本业务契约；不能声称当前锁版只有throw就必然CLI0。见N01 |
| JSON与统计 | runner `4345–4402` JSONReporter输出config/suites/errors/stats，stats按test.outcome累加，没有序列化FullResult.status | 自定义gate失败后标准JSON仍可expected1；必须联合小gate记录和实际CLI码，不伪造unexpected1或手改原报告 |
| 标准JSON落盘异常 | runner `4537–4541`实际await mkdir/writeFile；异常由上述reporter保护路径处理 | 后续reporter还可将退出收紧；本gate写下的final_status只能说明本gate阶段决策，不能提前冒称实际CLI最终码 |
| 组关闭 | runner `941–969`固定webServer启动与gracefulShutdown向自身组发信号 | 新观察器与固定child同组、不转发TERM、不接管停止/租约/组扫描，符合复用边界；组KILL可能杀双方，缺见证不得补造 |

现在没有新增观察器/reporter/config/test源码；仅原README存在。未来源代码须通过实际差异、真child回调和标准命令验证，而非由本表自动证明。

## 直接child见证与判定顺序

当前设计要求与固定case相容，可实施。以下是对冻结规则的合并读取，供后续Builder/Validator核对，不新增原义务：

1. 标准原状态failed、timedout或interrupted均保持，不能被应用raw0、expected stop或reporter返回值改为passed；应用code/signal与清理观察仍单独保留。
2. spawn error、必需记录缺失/读取解析失败、错run/case/target SHA/observer-child身份、非法code/signal组合或所需close未见，须failure/Unknown；原passed时明确收紧为failed。不能从HTTP、toy日志、PID消失补OS结果。
3. 合法真实自然非零优先判application_failure，包括先观察TERM、之后child code7；TERM不能盖过非零。EXIT-G需要明确验证这个优先级，不能仅测一个expectedShutdown布尔。
4. 合法raw0与close只证明直接child结束。EXIT-B要求的完整group证明仍Unknown，故该gate必须非零；EXIT-C的固定正常teardown情境只承诺无额外子孙的直接child，raw0+close+SIGTERM观察满足时可为0。不把同一raw0一律改成失败，也不把C的有限通过外推B或全组。
5. 信号事实与发送者身份分开。SIGTERM回调仅记录收到信号，不证明OS发送者。未规定可接受的signal不能自动套预期停止；同组SIGKILL缺终态则Unknown/非零，不捏造actual_signal=SIGKILL。

记录器只spawn绑定toy与固定模式，shell:false、detached:false；标准webServer外层仍是正确quote的固定exec命令。启动后立即同步注册error/exit/close，不插await。新0700根、0600记录；start身份、终态和reporter结果应分清写者/生命周期，确保exit/close重复回调不覆盖唯一终态。原子rename本身通常可替换目标，后续实现须落实已冻结的“禁止覆盖/复用”要求，不能只调用rename就自报唯一。可在单写者、新根、明确一次终结的最小实现内满足，无需注册平台。

读取方须同时核start和terminal中的同run/case/child/target绑定，不能只验证字段形状或仅比较记录内部自洽。正常close/实际code-signal互斥是否合法、spawn_error路径有无子PID，以及读写错误都进入现有固定反控；不要求另造通用schema或任意OS矩阵。

这些是实现必须履行的既有规则，不是已观测源码缺陷；未来GREEN不存在不构成当前设计阻断。

## EXIT-A–H全量可实施性

| 冻结情境 | 必需观察与判定 | 静态结论/边界 |
| --- | --- | --- |
| EXIT-A 原after-ready7 | 直接child实际code7、signal=null、close；应用failure，标准CLI非零 | 可实施；旧run0/exit_event7保持历史，不冒充raw7或新GREEN |
| EXIT-B 原leader0子孙 | 原raw0保持、signal=null；要求full-group但证据Unknown，gate非零 | 可实施；与C不同profile是已冻结的明确差异，不是偷偷放宽组证明 |
| EXIT-C 原normal teardown | SIGTERM观察、直接child0、close；direct_child_only_no_extra_descendant，CLI0 | 可实施；TERM不鉴别sender，完整组不外推；正例能防止所有场景一律失败 |
| EXIT-D 原before-ready7 | 实际child7记录、标准setup失败/CLI非零，不要求test failed计数 | 可实施；观察器自己的退出不能替代记录内child原始码 |
| EXIT-E lease500与test throw两条 | 标准timedout/failed原样保留，应用/清理分轴，均非零 | 可实施；不能将取消skipped改绿，也不新增manager故障承诺 |
| EXIT-F 缺/坏/错run/case/child及结果写失败 | 在原passed输入上明确返回failed；测试实际原因而非任意非零 | 标准node:test固定输入可验证业务返回；真实CLI整合另由A/C等证明，无需每个合成输入都启动服务 |
| EXIT-G TERM后真实code7、仅toy日志而无terminal两条 | 前者仍failure；后者Unknown，均不成功，不伪造OS码 | 可实施；固定记录输入反控可检优先级，但需标明其合成层，不能冒称实际TERM竞态已实跑 |
| EXIT-H 组KILL与自然leader子孙影响 | 需要的terminal缺失即Unknown/非零；不据有限PID或日志补group_empty/KILL | 可实施；新观察器成为组内父/child，已经影响组关闭和自然退出路径，因此此候选应命中“按实际差异触发”的条件，验证对应最小原轨迹，不能以条件尚未判断为由省略 |

A–H是新gate的固定派生验证集合，保留原source_case/变体映射；不改变原10身份、14次事实或父CR分母。H和E允许一个case含多个必要分支，不能只做一个替代全行。

RED/GREEN方案在设计层成立：新冻结断言须对同语义执行的“无gate/缺必要见证或未拒绝实际非零”建立目标敏感RED，保留原标准CLI0和原因；缺依赖/权限、任意抛错、安装失败均非目标RED。启用正确gate后同case应满足预期，再在独立临时源码副本移除该gate恢复CLI0，证明敏感性。C的有限成功正例与E的原失败保持用于防止“统一exit1”。不得拿已装框架本来就有的reporter异常保护制造虚假缺陷或伪RED。

## 两项非阻断文字修正

**N01：reporter异常解释应绑定实际锁版。** 独立Builder设计依据公开types说明风险是合理的，显式returnfailed也有必要作为小应用结果契约。但“只throw被框架吞掉而成功”不能写成当前1.65.1已证实行为；本地源码存在_hasReporterErrors最终收紧。准确说法为“本gate显式处理并返回失败，不依赖reporter抛错是否传播；后续实际CLI验证锁版行为”。root已在本lane通信接受该文字纠正，未把它当作EXIT预期变更。

**N02：X03图片复用计数应写全。** 冻结合同X03“27/2图片”对应有效合同原27必需身份/2观察；当前图片标准测试还含3边界，总30项必需断言。独立Builder正文和现有独立报告均明确30/30、另2观察，原23文件/有效合同SHA也未删3边界，所以这是非阻断摘要省略，不是发现实际删减。最终解析/交付须写“27原必需+3边界=30标准断言，2宽容观察另列；离线每轮158”，不把2观察计拒绝通过，也不额外重跑不变矩阵。此文字整理不改变oracle、输入或运行要求。

无其它新增blocking、non-blocking repair或阻断当前oracle的问题。N01/N02可由root在最终解析/绑定时准确记载；若修改任一冻结输入字节，后续卡/准入必须绑定新摘要，不能继续沿用旧digest。无需因此重跑旧矩阵或无边界重开预审轮次。

## 匹配最小准入的条件

- 实际Builder身份为 `/root/s052_independent_builder`，root只协调/Closure；新卡与execution admission绑定当前有效Goal、完整合同、context、本预审、actual topology、action/target及精确写域。旧root准入不可复用，当前尚无本步准入。
- 只允许四个拟新增文件与webserver README精确链接增量、新证据域和新私密临时根。其余23原型、package/lock、business/image、既有测量config/spec/toy、全部历史报告/RED/fixture保持。进一步所需改动先返回具体差异，不静默扩大授权。
- 只用本包已装标准CLI/request/expect/timeout/list/json以及固定child回调；不接任意命令、JAR、browser、产品、DB或新依赖。最外层清洁env、loopback、自有对象、4s自限、grace150/lease500、workers1/retries0保持。
- 以A–H对应真正受影响路径运行和读回；合成反控与实际child/标准CLI分列。记录code/signal/close、start/terminal身份、original标准状态、本gate决策、原始CLI退出、标准报告和清理读回。自定义结果不是第二runner或能覆盖子失败的总成功协议。
- 保全14旧轨迹/两轮源码及所有历史。Python158、图片30及2观察只按不变SHA和原声明上限复用；本步不以签名或重复绿数解除B01。交付完整候选/采用清单/新diff/归档和原未完义务后，再由独立Validator核实际包及旧B01处置资格。

X01：实际独立接续机制设计可用、尚未交新包；X02：A–H有明确有界预期与标准失败传播路径、全部未运行；X03：原字节/证据复用成立，计数需N02精确表述；X04：完整余项与owner/依赖保留。四项支持准备匹配最小准入，不支持任何终态完成声明。

本轮没有写实现、运行server/Playwright/浏览器/产品/JAR/DB或联网安装；只做静态读取、归档/摘要比较和报告生成。未重新解析65MB载荷的全部产品语义、未重跑Python/PNG/14服务轨迹，也不把Builder readback自述当新独立行为结果。后续实际源代码、原子终结、I/O失败、时序、公开reporter退出传播仍待独立实现验证。历史B01、CR21–24、S052、Goal保持原未关闭状态。
