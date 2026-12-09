# 四条真实Java轨迹：固定单Java caller有界独立通过

结论为 **PASS_FOR_FIXED_SINGLE_JAVA_FOUR_REAL_CASES_WITH_BOUNDS（当前固定单Java caller的四条真实轨迹均符合冻结预期）**。本轮直接核原始记录、来源身份、时序、实际CLI与有限EOF，没有仅用producer的candidate=true或再次调用其evaluator裁定。没有发现当前合同阻断。这里“通过”的是四条轨迹各自的冻结预期，包含两个预期失败和一个敏感性漏报反例，不能解释成四次应用成功。

| Case | Java真实exit/close | 标准报告 | Gate | 实际CLI | collector/工具 |
|---|---|---|---|---:|---:|
| J-NORMAL | 143/null，两对一致 | 1 expected，单test实际passed、无retry | accepted，passed→passed | 0 | 0/0 |
| J-EARLY | 真int1/null，两对一致 | suites空、四计数真int0、setup错误 | JAVA_PAIR_REJECTED，failed→failed | 1 | 0/0 |
| J-UNEXPECTED-TERM | 143/null，两对一致 | 1 expected，单test实际passed、无retry | TERM_OBSERVATION_NOT_UNIQUE，passed→failed | 1 | 0/0 |
| J-SENSITIVITY | 143/null，两对一致 | 1 expected，单test实际passed、无retry | 同上，Gate仍failed | 0 | 0/0 |

四个工具来源session分别为59321、93475、9399、14942，由root单次固定操作receipt绑定。它们支持各一次运行的来源链，不是Validator在场内核采样。observer自己的planned_exit_code均0，与Java原始pair及Playwright CLI分别列出；collector0只是本case符合预期。

## NORMAL：先行框架意图与真实终态

init/start/terminal/Gate的run/case/root/binding/八源/五成熟来源/工具/Jar/target身份完全一致。实际CLI30751、observer30753、Java30754，角色不同且记录父链相符，collector私有stderr dev/ino与init一致。spawn seq1；TERM观察seq2在07:58:19.973Z；exit seq3与close seq4在07:58:24.122Z。seq与字符串monotonic_ns严格递增、ISO格式合法，壁钟允许同毫秒，不能用相同at推断回调没有顺序。

按原批准协议例外，我仅对NORMAL原3921字节前缀重算SHA，得到0a07a2ae05dff2cf615d238fc810d1e40e2bd4ad1f217ae566d67ac004de1d94，与TERM当时记录相同；没有计算完整3984字节stderr摘要。前缀精确匹配唯一绑定observer launch、Process started、HTTP GET当前URL、available及Terminating的顺序，尚无Terminated。TERM时child_exit_seen=false，prefix的collector dev/ino与init相同；因此该见证不是在exit之后用最终teardown补填。

最终diagnostic恰一个launch/start/available/Terminating/Terminated且stop完成在意图之后；独立有限stdout读取确认Hikari shutdown completed旁证。真实Java143/null只有与本组证据及原标准passed合取才被协议接受，不能单凭143断言成功。Gate accepted/passed与CLI0相符。正常四EOF实际读窗稳定，初始化指纹及ERROR计数均0，与原host读回一致。

原request观察和实际passed test还支持model HTTP200/desktop true、userinfo HTTP200且匹配当前community stub、engine HTTP200/JSON成功/H2非空id。它们只是本私有环境API前置，未证明真实权限或业务身份。源码browserUsed/csvImported/businessSaveRequests等是预设范围常量，不能当运行时业务总量；Spring的新私有元库/cache正常初始化写入也没有被常量0否认。

## EARLY：必需配置缺失下的自然非零

实际CLI33048、observer33050、Java33053。spawn seq1 < exit seq2 < close seq3，单调时钟严格增加；exit/close均为真正整数1与signal null，observer.term为空。冻结Java argv仅此case改为必需且不存在的required-missing.yml，当前该路径仍不存在；有限stdout有对应缺配置路径及does not exist诊断。

标准report是suites空、四计数真正int0、唯一global setup错误“Process from config.webServer exited early.”，确认spec未运行。observer计划返回0导致成熟webServer采用该setup文本，不能把它倒填为Java0。Gate以JAVA_PAIR_REJECTED保持failed，实际CLI1。两个宿主EOF1092/2214字节均独立核稳定；info/error未创建且日志目录空，符合before-ready。stdout的ERROR1属于预期无效配置，不套正常环境零ERROR规则。此为受控无效输入导致Java自然退出，不是TERM故障或生产业务缺陷RED。

## TERM与敏感性：失败传播及漏报对照

TERM的CLI33472、observer33475、Java33479与ready barrier、init/start/terminal及actor receipt一致。actor33469记录在08:13:24.472667Z校验当前身份/父链/argv/无terminal/无先行framework stop，08:13:24.472966Z发送返回；receipt与intent的原字段一致，单次SIGTERM只指Java33479，无组信号。ready_at先于验证/发送，发送先于Java exit。实际exit/close143/null，observer.term=[]；后来的标准teardown文本没有被回填成先行TERM观察。原标准test实际passed，Gate以TERM_OBSERVATION_NOT_UNIQUE将original passed收紧failed，CLI1。这里literal说明TERM观察数量为0，不是观察到多个；Design语义标签另列。

SENSITIVITY的CLI34089、observer34090、Java34091，actor34086同样在ready之后单次TERM Java34091，08:14:46.664485Z发送返回；exit/close143/null，term同样为空。四EOF环境和单test passed均核合，Gate仍拒绝并passed→failed，但CLI实际0。当前私有variant的SHA8491510366c7bea7335005dba062b284673fae2c113a9d24c8fb93d8e61fc143及运行identity绑定一致，与默认源逐字节只有唯一return gate.status→result.status替换。它支持“漏掉最终收紧返回，会在该受控轨迹漏报”的有限敏感性结论，不是应用成功，也不建议部署variant；两根随机秘密没有被假定相同。

两个fault的OS父链/argv校验及发送成功来自已审collector源码和绑定actor成功receipt。我没有独立采样当时OS，也没有将PS成功记录提升成内核sender或PID原子身份保证。

## 来源保全、核验覆盖与剩余边界

本轮132项必要安全引用SHA/bytes读回零漂移，含当前8源/variant/Jar/五成熟来源/collector/请求/controls及源码累计diff、source r002/collector r002修复diff和单点patch。源码与collector的已有独立静态基线复用，未重跑296/1007；46项唯一运行引用当前身份核合。48项卡内来源和7项补充安全记录的包装前后引用一致。四root共313项包装后stat与当前lstat零漂移；实际配置/凭据/DB只stat，没有读其内容或单项摘要。这只证明有限包装窗口，不是运行前后DB不变或全内容相同。

我独立读取必要raw的完整有限EOF并只输出计数/布尔/窗口元信息，不dump内容、不计算完整raw摘要。正常与两fault四文件均存在、实际dev/ino/bytes与host记录一致、读前/opened/ended/读后size/mtime稳定；EARLY双host存在，应用log缺失合法。唯一内容hash例外仍是原NORMAL3921字节prefix。稳定窗口不证明全部未来IO。

四轨迹真实只覆盖3次143/null和1次1/null；允许的null/SIGTERM未在本轮出现，不由合成补成真实覆盖。全进程组/子孙清理、独立内核sender、PID查询至发送原子性、全部未来IO/网络继续Unknown。这套固定单Java caller不为FI私有前端caller自动供给兼容或身份验收；FI首次partial、真实登录失败及Java Unknown保留，原3业务oracle和S053等义务未完成。

原24CR／11QAC／7Sessions、20/24、CR22 open、S052 doing、S053 todo及全部延期/业务义务保持。本独立结论不关闭CR、Session或Goal，也不把4真实轨迹与296/1007合成分母相加。完整逐case独立检查、EOF窗口和来源绑定在同目录JSON；本lane只写三件。

