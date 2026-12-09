# S052 独立退出候选首轮实际验证

**结论：PASS_BOUNDED_INDEPENDENT_EXIT_CANDIDATE（独立Builder首个退出见证候选有界通过）。当前阻断0、非阻断修复项0。** 本判定覆盖实际27文件候选、23对象采用、EXIT-A–H固定结果和独立记录反控。原角色B01的“当前候选独立接续”部分已满足，可在这一明确范围独立处置；root历史偏离仍保留，不能追认为历史合规，也不把该结果推广为完整S052或后续所有包已恢复。

独立来源为 /root/s052_webserver_api_pre_review，本实际候选实现验证第1轮。接收端重新validate/render，card canonical SHA为 0b31f86d1fe4478e35c5ef5032f7880d546f66729303408d98f705af42803502；context校验及卡/context、准入、manifest/durable/raw引用摘要通过。新的退出见证源码由 /root/s052_independent_builder 编写，23项固定unit由Builder执行；10次固定服务命令由root按有效卡和宿主批准运行。本人独立读包、分析原始证据并另跑定向node:test，既不冒称服务重跑，也不让root receipt代替本验证。

## 角色B01与实际包：当前处置范围

原Goal要求root做Design协调/Closure、独立Builder实现。实际新卡/匹配admission/预审、adoption ledger、四个新源码和完整交付包表明：独立Builder实际处理并交付了本候选，原23对象保留root原型血缘，新增实现没有改署名代替工作。root承担固定宿主collector操作，不写这四个实现；独立Builder的unit执行、root的服务操作、本人验证分别记载。实际topology事件对中断、恢复和runtime operator交接均有说明，没有补造角色豁免。

因此 S052-WEBSERVER-V1-B01 的**本27文件候选实际独立接续要求已独立满足**。这不是仅签Design/采用表，也不是由机械admission通过推导语义合规。原root原型、旧不合规准入、失败报告及运行数据保持，只能将当前处置附加到它们之后；不回写旧报告为PASS或认定旧作者实际独立。其余新包/业务集成仍按原职责推进，root不得据此继续写生产/测试实现。

源码包有且仅有27个安全相对路径普通文件，逐项与manifest和当前候选相等；package.json与锁在包内，node_modules不在。对比保全before重建完整patch，按工件a/b头名逐字节相等，精确为四个新增文件与webserver README追加。23原型中22字节完全不变；README原文是完整前缀，新追加五链接均存在。25项before/protected对象中只有该获准README变化，生产package/default58和business/image/依赖/旧测量config/spec/toy保持。

本27对象明确不含并行runtime-smoke四文件；没有以当前package目录另有那四文件误判本归档缺件，也没有读取其进行中运行数据。无变化Python/PNG按精确源码/fixture/锁和原独立报告复用，不声称本轮重做158/30/14。

## 源码与结束见证规则

完整阅读新增观察器、reporter、应用config和unit文件及旧spec/toy调用关系。观察器只spawn固定SHA的toy和枚举case，shell:false/detached:false，与框架拥有的组保持关系；child环境为明确有限键，没有任意命令/argv/可执行路径入口。标准webServer继续负责等待、timeout、TERM/KILL，观察器没有再实现调度、转发TERM、组扫描或外部监工。

ChildProcess返回后无await地注册error/exit/close；start与terminal记录同run/case、固定path/SHA、observer/child PID。terminal取直接child exit(code,signal)并核close，未从toy日志或PID消失补OS码。0600临时文件以原子hard-link发布，目标已存在即失败，再unlink临时路径；这避免rename默认覆盖。结果读取检查0700规范root、0600普通非symlink文件、schema/目标当前SHA/身份一致、PID和code-signal合法、exit/close完整与互相一致。重复结果不覆盖，I/O/缺坏错记录不能成功。

reporter原failed/timedout/interrupted保持；实际非零优先于TERM；signal不自动当预期停止；groupCases即使child0也因组Unknown拒绝完整成功。正常无额外子孙的C可以在直接child0+close+TERM观察后有限成功，full_group仍Unknown。reporter显式处理读写错误并返回收紧状态，准确记录final_status只为本gate决定。标准JSON仍按test.outcome计数，不被手工篡改；最终CLI独立读回。

当前代码/证据没有宣称TERM发送者已鉴别、观察器同时被KILL时还能取得raw signal，或完整组成员已清空。上述原能力上限仍未闭合，不能从本候选通过反向关闭CR22。

## 独立unit结果与测试层级

本人使用当前四新源码运行已有标准node:test固定记录反控，**23/23通过，exit0，cancelled/skipped/todo均0**。测试只写本validation下临时根，所有测试子根无残留，临时根随后删除；完整stdout/stderr、argv及摘要保存在bindings.json，未增第四个持久输出。没有启动toy、browser、产品或DB。

这些反控覆盖缺/坏start-terminal、错run/case/child/observer/目标、缺exit/close、非法code-signal/close不符、spawn error无child PID、只toy日志、结果写失败/不覆盖旧结果、原三非passed保持、TERM后code7优先与自然0组Unknown。其身份PID为明确合成常量，不能当真实OS观察。本次独立运行验证小业务判定；真实child见证/标准CLI整合来自下面已存在原始轨迹，本lane没有另启动它们。

## 118原始文件和10轨迹的独立重算

118文件逐SHA与Builder result及root receipt的引用集合完全相等，未发现漏件、替换或以摘要汇总冒充原记录。逐案核command.argv与标准report.config.argv相等、固定cwd/最小env键、workers1/retries0/forbidOnly、grace150、lease500/其它global3000。标准附件按原tmp root的相对路径解析到durable副本；owned-toy-events附件与最终events前缀一致。gate的stderr JSON与落盘gate对象一致，raw CLI/result/汇总互相对应。

| 固定轨迹 | 原始结果与独立判断 | 原CLI |
| --- | --- | --- |
| 同A缺gate RED | 原测量入口实际HTTP/exit barrier完成、标准expected1；没有直接child终态/gate，toy自报7不补raw7。新必要见证/失败传播断言不满足，是有效目标RED，不改旧spike采集成功含义 | 0 |
| EXIT-A ready后7 | start/terminal同child；真实exit7、signal=null、close；原passed被gate收紧failed，APPLICATION_NATURAL_NONZERO；标准JSON仍expected1 | 1 |
| EXIT-C正常teardown | 真实child0/close、TERM观察；gate与标准原状态passed，直接child有限成功。不是一律exit1，也不是完整组证明 | 0 |
| EXIT-D ready前7 | 真实child7/close；标准setup global error明确Exit code7，没有test失败计数；原failed保持 | 1 |
| EXIT-E lease | ready与blocked_request实际到达；501.493ms标准全局timeout，suite/teardown两错误、skipped1。gate当时terminal不可读，Unknown且保持timedout；collector之后获得child0，不能倒填gate为已知或passed | 1 |
| EXIT-E父test错误 | 标准spec主动throw，unexpected1；child0/close/TERM与全组Unknown分列；原failed保持。非manager或父OS崩溃证明 | 1 |
| EXIT-B/H leader0子孙 | child0/close真实保留；原passed因FULL_GROUP_CLEANUP_UNKNOWN收紧failed；已知子孙在读回已消失，没有虚构残留 | 1 |
| EXIT-H leader7子孙 | child7/close，应用failure与完整组Unknown分开；不因TERM或清理表象补成功 | 1 |
| EXIT-H TERM/KILL影响 | toy接TERM、已知对象消失；同组观察器terminal缺失，gate Unknown/failed。未捏造raw SIGKILL或group_empty | 1 |
| 同A敏感副本 | 私密副本仅取消reporter返回的状态传播；child7及gate failed仍在，但CLI恢复0，证明小gate文件不保证最终pipeline失败。工作区原源未变 | 0 |

这10条是8个必要影响轨迹加1 RED及1敏感副本，不扩原case/CR分母；合计7次CLI1、3次CLI0，不能把7个非零当执行基础设施失败，也不能把3个零当产品通过。敏感副本逐字比较确实只把 return outcome.final_status 改为 return result.status，另存patch和变异源码，未改变业务oracle或工作区。

每个start的child PID与toy started的pid/ppid/pgid对应；有终态时start/terminal同一身份且exit/close相等。实际有限已知PID全集包含observer、child与明确spawn的descendant，均进入最终ps读回且无记录残留；root与collector没有扫描/杀未知外部进程。10个原tmp root的删除记录为true，本lane只读文件存在性核验也均已不存在。此处不把有限已知对象子集升级为group_empty。

## 失败、恢复与来源保护

宿主权限请求被中断、collector首次repo定位失败都独立保留为执行/操作恢复，不作业务RED。后者发生在创建run/spawn前；root错误读回是工具结果转录，没有原始pipe，报告没有将其提升为原stdout/stderr证据。collector修正仅为一次性取证路径发现，其SHA与root receipt相等，不进入27文件维护包或另造长期runner。

本人没有重复服务执行；root操作记录只作为可审原始证据，最终判定由本lane从实际代码/原报告重新计算。23原unit日志与本次独立unit分列，旧14运行结果SHA保持；原158 CLI/普通与-O、图片27原必需+3边界=30断言及另2观察按旧证据精确上限复用，不冒称新运行、fresh npm ci、纯Git或跨平台完成。

## X01–X04与保留义务

- X01：本27候选的实际独立Builder接续、完整23采用、来源/新差异/包一致性通过；旧角色偏差保留，不追认历史。
- X02：EXIT-A–H在本步规定的有限作用域通过。F/G的记录反控是合成层；A/C/D/E/B/H与RED/敏感副本是已存在真实固定CLI轨迹。缺terminal/group proof按Unknown/非零处理本身符合合同，不等于缺口已解决。
- X03：Python/PNG及旧测量来源/字节复用准确；没有将2库宽容观察计拒绝保护，也没有把旧失败覆写成绿。
- X04：原CR21/22/23/24余项、真实JAR preflight/最小env、POM/spec/独占业务fixture、入口/inventory、QAC08、DEV49/S053与最终包/状态对账均保持。新维护gate的BDD reader尚未同步，Builder已明确不在本卡写域并交回安排；这是后续维护集成/收尾未完成项，本报告不验收其集成状态。

当前无新增阻断、非阻断返修或oracle待决。当前通过仅限实际候选与固定toy结果保护，不能宣布完整组能力、SIGKILL raw见证、真实JAR或产品运行完成，也不能关闭CR22/S052/Goal。后续不需要为本候选再机械刷旧14/158/30；按实际新差异和原余项推进必要工作，安排BDD/维护接入后再做相应验证。

本轮没有启动服务、browser、产品、JAR、DB、网络或安装，没有读runtime-smoke进行中数据，没有改作者实现/旧报告/台账，没有执行Goal收尾。保留当前20/24、24CR/11QAC/7Sessions、S050 N01及S041–S046延期边界。
