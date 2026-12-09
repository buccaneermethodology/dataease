# 固定r008的C2真实入口与owner观察适配

root正常npm run test:quality默认54已完整执行，52入口exit0，原C2入口exit1、S049733入口exit2。source_drift为空、tmp已删。733为676ok/pass、29error/not_observed、28ok/not_observed；29错误中28为C2七地图×两retirement×persistent/transient before-invoke注入未命中，1为汇总错误；28缺证均all_other_cleanup_attempted。原ID/expected/fixture与未通过事实全部保持。

root直接核源码c2-current.localPlan仍为ChartG2Plot的chart.destroy()/chart:sdk，r008普通map实际mapCleanupFor采用chart:map-refresh:<seq>:sdk和destroy.call(instance)。报告role选择也仅旧chart:sdk/map:resource。当前确有源锚点/职责与新实际入口错配，不能先据57条未通过当生产缺陷数，仍须实际适配后判断。原g2 line/bar与严格map桥的路径继续支持。

本新lane由原资源test作者接续，仅允许c2-current.mjs/resource-harness.mjs/observation-evidence.mjs三测试与新test-c2-r008-adapter-output-r001写入。所有生产r008、正式两G2 runner/三支持文件、maps/check、其它11个S049测试、原cases/fixtures/runner/clock/旧output/Skill/状态只读。原formal lane已经五件交付停写，不再使用旧写域。

让新map fault plan命中同一真实SDK owner cleanup callback，在真实invocation.enterVendor之前注入。保原resource identity、this/参数/返回/throw、原API表达式和逐item最多两次，不给SDK进入后的未知第二次机会。destroy.call(instance)或apply/Reflect形式按实际接收者绑定，不能把局部destroy函数误当目标或把回调内局部const提到作用域外。各源形态仅在真实存在且无歧义时支持，未命中/歧义/未知import继续失败，禁止宽泛noop/fallback success。

report选择同时核实际current/currentPrimary、SDK调用栈/注入记录、CleanupScope/item对象及真实父子scope边。新map owner WeakMap scope要与原组件cleanup/报告实际关联，other_items_attempted须有非空真实其它职责且已尝试，不能只选单SDK scope或从expected填true。原errors()/首错身份、两次before-effect记录及raw exhausted+callEntered=false投影条件保持。旧reported terminal/原scope快照与当前同scope终态按时点分列，不能用后继资源代答。

原89/733/147/51、原50C2与86演进/4summary控制、23helper/10HV/component6主8supplement及全部子情境保留。只修当前输入/观察接线，原expected/条件适用性/运行政策/source约束角色不改。若发现当前contract或生产真实问题先具名报告，不改oracle求绿。

执行固定r008(cf676e...)＋基础003bba＋lifecycle最终14(928bd3...)＋legacy最终六入口(c7487...)＋maps最终r003(d790b6...)＋formal oracle最终5(a71137...)＋新三测试精确snapshot。正式oracle正常入口还读冻结legacy-policy-candidate-r003.json(d4faab...)，原资料按声明摘要复制隔离树。仅现有依赖。

先保全写前14测试/上述归档及旧output/原registry/clock/runner摘要。以C2完整family90与原c2-refresh-disposal入口做实际重点回放，补call接收者/SDK标记前注入/parent-child/错误身份/歧义拒绝的最小控制，再跑受影响资源/U02/harness定向。root最后正常54统一复验，不默认在本lane重复长733。每次source/test/fixture/argv/真实exit与source前后读集/finally清理完整，未通过保留。

交五件handoff/results/baseline-bindings/candidate-files/finding-dispositions、完整当前14测试snapshot/三路径diff/当前C2映射与负控/保护读回/最终bindings。人工中文说明实际差异、复用与边界。完成停写。当前10/24/QAC02及所有Session关闭集合保持，独立窄Delta继续核r008F01与最终两测试修复包及正常54。
