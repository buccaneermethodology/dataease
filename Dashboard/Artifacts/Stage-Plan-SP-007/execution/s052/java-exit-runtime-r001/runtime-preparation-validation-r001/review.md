# Java真实3＋1准备包：独立静态核验未准入

本轮结论为 **FAIL_RUNTIME_ADMISSION（真实运行暂不可准入）**。四个case的准备绑定、源/工具/Jar身份、私有目录及保护来源已核合；固定collector还存在两项当前合同阻断。此结论只审当前准备与静态采集接口，不是真实Java退出验证，也不覆盖前端caller兼容或产品验收。源码r002独立PASS与首轮FAIL历史均保留。

## 两项阻断

**B01：J-EARLY未核完整“before-ready且spec未运行”组合。** collector第215–218行只核CLI1、raw1/null、拒绝reason/accepted、expected0及一个缺配置诊断。它没有排除unexpected/skipped/flaky非零、实际test已执行，也没有核setup错误及Gate failed/original failed。因而其余字段符合而report为expected0/unexpected1时，当前分支仍可能匹配早退。这是静态路径推导，未构造或执行反例。Python的布尔值还可与0/1相等：四case的计数及EARLY raw code均未在比较前严格排除bool。

已读成熟JSONReporter序列化逻辑：四计数先置0，再按test outcome递增。既有真实toy的原始 runs-r001/D/playwright-report.json 是suites空、四计数0、单列webServer setup error。它用于确定本轮case的有限形状，不把旧toy code7改成新Java预期，也不假设任意skipped数量。Builder应绑定严格整型计数、无测试执行的标准报告与匹配setup错误、Gate失败状态，再与冻结raw1/null、CLI1、缺配置诊断共同判断。其它三case的标准1 pass/其余0也应拒绝布尔计数。

**B02：异常路径丢弃已读有限EOF证据，EARLY没有保证两条宿主输出的EOF。** 第194–205行只把窗口留在内存，直到225才写host-eof-observations。terminal.exit=1、report.stats=[]/null等合法JSON坏嵌套shape会在207/214抛错；单文件读取、UTF8或稳定性错误也会中断后面的窗口。228–238仅写host-cli-result，已读的窗口没有落盘。当前异常默认collector1，属于fail closed；但不满足卡上“坏类型仍保留有限EOF”的承诺。EARLY还允许某一条宿主输出缺失、另一条文本有marker就满足比较。

Builder应在当前固定四文件范围内逐项保留成功/缺失/失败及未读原因，并在记录shape或比较失败后仍持久化已经取得的有限窗口；不能补造raw或改成功。EARLY必须有stdout/stderr两稳定EOF，但应用info/error尚未创建仍可合法，预期配置错误也不能套用正常环境零ERROR规则。本轮未发现需要新增通用日志框架、改变退出码或调整oracle的理由。

## 已检查的全部维度

- 四case分别绑定normal-r001/18357、missing-required-config-r001/18358、controlled-term-before-intent-r001/18359、sensitivity-private-copy-r001/18360。请求35/35/35/36项非秘密input refs摘要/bytes均核合；8源、Java/Node/CLI/Jar、5项成熟来源、规范化绝对工具路径、target JSON摘要和run/case/root/binding identity一致。相对路径工具按源码resolve语义核为相同身份，不视为漂移。
- host CLI固定repo cwd、java-exit config、workers1/retries0、一次调用、无继承、精确五键env。框架marker留由真实CLI派生。NORMAL/EARLY选择原private-startup，fault/sensitivity选择boundary spec。EARLY唯一Java行为变更是必需且不存在的required-missing.yml；其它固定Java/Jar/home/tmp保持。
- 四policy的28键与合法recovery-r002 corrected policy仅reroot，planned paths亦精确reroot；metadata保留jdbc:h2:file:/abs，engine保留jdbc:h2:/abs。原prepare源码是26实际键加2省略策略，随机凭据只进入私有配置。四份单次prepare执行记录exit0、stdout/stderr摘要可核；它们是执行记录，不等于本Validator重新执行。
- 四库存28/28/28/29项实际lstat的kind/mode均符，目录0700、普通文件0600且无symlink；metadata/engine/cache/logs/work-null实际为空，各17个未来结果路径缺失。实际配置、凭据与DB仅stat，没有读内容或算单项摘要。双配置相等、随机凭据形状和credentials {}属于作者准备报告及固定prepare逻辑支持；运行前collector将内存复核，不能写成独立内容观察。
- 5074项保护引用事前先核排除实际secret/config/DB、与138项旧runtime路径无重叠及无symlink，再逐项重算407299042 bytes，SHA/bytes零漂移，前后manifest相同。旧138项仅实际lstat比对mode/dev/ino/size/mtime_ns，零漂移；这不证明旧内容全字节相同。
- 私有敏感副本与before/after逐字节重算：默认源等于before，唯一一次return gate.status替换成result.status后恰等于after和私有variant，SHA 8491510366c7bea7335005dba062b284673fae2c113a9d24c8fb93d8e61fc143。只有SENSITIVITY允许它；默认源保持。补丁完整对应此单点。
- collector244行完整阅读且ast.parse通过，只做静态语法分析。固定四case及外部request摘要，无任意runner；正常owner仍为标准webServer。stdout/stderr采用O_EXCL/O_NOFOLLOW/0600；Popen一次标准CLI。故障逻辑在同collector有限240秒等barrier，核实际CLI PID、init/start/barrier identity、角色及OS三节点父链/完整argv、无terminal与无已见framework stop后，只对Java PID唯一一次SIGTERM并写actor/UTC/run/PID回执；无组信号、重试或forward。核验失败后仍由标准生命周期结束，finally不接管manager。PID查询到发送的竞态/内核sender保持Unknown。
- EOF正常路径核读取前/opened/ended/after dev/ino/size/mtime一致，且不输出日志内容摘要；正常/fault四文件、固定日志库存及环境指纹分开。CLI实返与collector比较退出码分列。Design语义标签与实际reason枚举映射明确：NORMAL expected_java_stop_observed；EARLY JAVA_PAIR_REJECTED；fault两例允许TERM_OBSERVATION_NOT_UNIQUE或NO_VALID_PRIOR_FRAMEWORK_INTENT，未要求虚构literal。

## 未核与准入边界

本轮没有执行collector、prepare、Java、Playwright CLI、浏览器、网络或信号，实际3＋1全部not_run。准备前lsof记录仅有限快照，不是端口预留，也没有被本轮新查询升级为当前无listener。全组/子孙、OS sender、全部未来IO仍Unknown；前端caller不在本卡范围。

四case当前均不可准入。修复B01/B02后，可保留已经核合的准备根及冻结历史；应重新固定collector与四request摘要，完成独立delta核验，再由root分别给精确action/target/admission。运行前重核每case新结果缺失、空目录/权限、摘要和端口，各case一次，无自动重prepare、重试或改期望。NORMAL仍须标准1 pass、正常环境、有效先行intent与真实143/null或null/SIGTERM及exit-close一致、Gate pass、CLI0；EARLY须完整before-ready/spec未运行、raw1/null、Gate失败、CLI1；故障须绑定的一次TERM、标准1 pass、正常环境、无先行intent拒绝、CLI1；敏感例仍Gate失败/标准pass但CLI0。修复并不自动证明这些轨迹真实成立。

原24CR／11QAC／7Sessions、20/24、CR22 open、S052 doing、S053 todo保持。没有关闭Session或Goal，没有修改Builder写域。完整findings、逐case条件与绑定见同目录JSON；本lane输出仅三件。
