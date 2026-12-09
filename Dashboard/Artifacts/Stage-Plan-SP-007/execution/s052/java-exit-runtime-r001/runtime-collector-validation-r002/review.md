# Java collector第2轮独立Delta：修复通过，真实运行未执行

结论为 **PASS_FOR_COLLECTOR_REPAIR_WITH_RUNTIME_NOT_RUN（当前collector修复及四request绑定独立通过，真实3＋1尚未运行）**。原B01/B02在当前合同范围均已解决，没有新增blocking或需要追踪的非阻断项。此结论解除静态准备阶段的两项阻断；它不替代逐case runtime admission，也不证明真实Java退出或CR22完成。原首轮FAIL及源码r002独立PASS都保留。

## 两个问题家族的处置

**B01已解决。** 新compare_case先守卫terminal/gate/report及exit/close/pair/stats/errors/suites的消费层形状，四计数、CLI、raw code用真正int并排除bool。EARLY合取四计数0、suites空、非空且逐项匹配成熟webServer setup错误、Gate failed/original failed/accepted false、raw真int1/null和CLI真int1、必需缺配置诊断；普通三case保留标准1pass/其余0及原reason与状态组合。成熟runner第968行证实非零用“was not able to start. Exit code: …”，零码提前退出用“exited early.”；当前允许两种setup文本，没有把observer退出码当Java raw。错误setup、实际测试执行、局部计数和坏类型均有当前family控制，没有改冻结oracle或重实现source Gate。

**B02已解决。** 新collect_case_evidence在读记录和比较之前，逐项尝试stdout/stderr/info/error四固定路径。单项缺失、权限、symlink、decode、read/stability失败只记录该项并继续；记录shape不符或compare抛异常仍以matches=false落盘四窗口及失败类。EARLY要求两host稳定EOF，应用日志未创建仍合法；已存在但坏EOF、不可读库存/额外日志不冒充“未创建”。其它三case仍要求四稳定EOF、固定info/error库存和环境指纹规则。文件本身无法写入时仍失败，不能声称凭空保存；有限窗口也不证明未来无写或全IO。

## 本轮独立实跑与差异核验

我先全文阅读294行候选、完整repair-diff.patch及record-checks.py，再把候选、驱动和四非秘密请求原字节复制到本Reviewer临时镜像。候选SHA为a1cafb595a74d479ca4b2936086cbd27b8c57308760175fadf865543595962ed，驱动SHA为cdacc9f07fe743ec9af399609df0fd7e0a1834c0499545eb5fab83362fe983d4，镜像逐字节相等。以/usr/bin/python3独立运行镜像驱动，只有明确选定的10个pure/file helper AST进入namespace，没有collector main/inject_once/subprocess/BASE；全部合成根在自有镜像内。

独立结果为 **1007/1007通过、0失败，含12个合法正控**：NORMAL247、EARLY262、UNEXPECTED249、SENSITIVITY249。每条都断言四raw尝试、EOF结果落盘及0600；覆盖原两问题family的计数/CLI/raw/Gate/record/errors/suites坏形状、实际test执行/setup错误/缺诊断，以及逐raw缺失/decode/mode/symlink/read/stability、库存与comparison失败。EARLY未生成应用log和允许TERM pair等正例保留。完整逐例结果内嵌bindings.json；其语义结果逐项与作者相等，但本次是Reviewer镜像实际复跑，不只引用作者1007自报。驱动finally清除合成目录，Reviewer镜像也已清理，输出目录只保留三件。

完整diff精确等于旧collector到新revision的unified diff。原require/utc/private/record/optional_record/write_once/eof/inject_once全文保持；OUTPUT只改到新output。故障barrier/实际CLI PID/三节点OS父链和argv/无terminal无先行intent/唯一Java PID TERM、标准webServer owner与CLI/collector退出分离没有改变。本轮没有调用故障或manager相关函数。

四request逐对象恢复collector及input_refs[19]后均精确等于原请求，列表长度保持；没有其它差异。新collector path/SHA/bytes与唯一inputref一致，新future host argv绑定各新request SHA，旧binding/policy/root/port/expected_identity/CLI/env/expected/fault字段都保持。受影响29项保护refs前后相同，并从当前非秘密来源逐SHA/bytes读回零漂移。卡/context及全部当前引用核合。

## 基线复用与下一入口

本轮按短Delta复用上一轮4case准备、5074 refs／138 stat与源码独立基线，没有重扫全量、没有stat或读取真实四根配置/凭据/DB、没有重prepare。不能把这些复用项写成本轮新观察。准备根当前状态、端口无listener、真实ready/EOF/raw/TERM/Gate/CLI仍待运行前固定preflight和真实采集。全组/子孙、OS sender、PID查询到发送原子性和全部未来IO继续Unknown；未介入前端FI另线。

四case均已具备请求root分别给精确runtime admission的静态条件，但本报告本身不授权执行。root应绑定本collector与各新request SHA、case action/target/admission，运行前重核固定preflight，每case一次，不自动重prepare、重试或改期望。NORMAL保持标准pass/正常环境/Gate pass/CLI0与真实允许stop；EARLY保持before-ready/spec未运行、raw1/null/Gate失败/CLI1；UNEXPECTED保持一次绑定TERM、标准pass/正常环境/Gate拒绝/CLI1；SENSITIVITY保持Gate拒绝/标准pass但CLI0。真实结果仍须独立验收，不从本1007合成控制倒填。

原24CR／11QAC／7Sessions、20/24、CR22 open、S052 doing、S053 todo保持。没有关闭Session或Goal。详细处置、逐case新摘要与准入条件见findings.json，完整绑定及独立实跑记录见bindings.json。
