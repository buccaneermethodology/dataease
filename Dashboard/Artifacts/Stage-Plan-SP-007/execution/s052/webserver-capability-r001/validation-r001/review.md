# S052 API-only webServer 首轮独立实现与证据验证

**当前实现包的受治理验收阻断：独立 Builder 分工未遵守。固定十案的有限能力测量证据可引用，不因分工偏离被抹除。** 本轮判定 `BLOCKED_FOR_GOVERNED_IMPLEMENTATION_ACCEPTANCE_WITH_VALID_BOUNDED_OBSERVATIONS`，中文含义为“当前实现包不能按既定流程验收；已独立复算的有界观察保留”。当前阻断 1；未发现第二项须返修的源码或报告一致性阻断。raw OS7、KILL、完整组清理和真实启动身份等原缺口仍未闭合，不能写成 CR22 已修复。

独立来源为 `/root/s052_webserver_api_pre_review`。这是继静态预审后的新的实现/证据首轮，并非作者自检。接收端重新 validate/render `validator-card-r001.json`，canonical SHA 为 `bd261cba6fbea2dff1653a660aaad4b27986d135280c246fd3ca26dfa015768d`；全部卡引用摘要相等。使用项目 SGE 验证 recipe，先核原目标和全部声明维度，未在首个阻断处停止审查。只写本 `validation-r001` 三件，没有改作者源码、原报告、准入、台账或另一图片 lane 的报告。

对维护者而言，当前已可依据这组材料判断“标准框架在哪里会可靠失败、哪里仍会把测试跑绿”。例如 ready 前自然退出7，标准 CLI 返回1并报告 Exit code:7；ready 后则只有 toy 自身的 exit_event7，标准 CLI 仍为0。这说明必须补结果见证，不能用测试通过代替应用成功；它尚不是 raw OS7 的独立证明。

## 唯一阻断：原独立 Builder 约定与实际角色不一致

**S052-WEBSERVER-V1-B01，P2，分工/准入对账阻断。** 原 `execution/goal-r001.md`“职责与声明”明确 root 负责 Design 协调/控制与 Closure，生产/测试 Builder 交独立 lane。本轮 `builder-topology.json` 则明确 designer 与 builder 均为 `/root`，`context.json` 也写 root 设计/Builder。`no_previous_builder_takeover:true` 只能说明没有接管既有 Builder，不能替代对原独立分工要求的处理。

`execution_admission.py` 对当前 builder admission 的 action/target/摘要验证确实成功，但它不能证明拓扑语义符合原 Goal，也不能批准 projection 改写 Goal。上一预审已明确本报告不授权 root 取代独立 Builder。追加 operations 授权是“为执行本Goal的必要操作不再单独申请”，原文没有豁免独立 Builder；来源文件也明确不是平台签名 receipt。

本 lane 已向 root 核实既有例外来源。root 明确回复“没有找到适用的既有topology例外，追加必要操作总授权不是独立Builder豁免”，并确认停止直接修改生产/测试实现，保全原型及报告，转交独立 Builder 接续。本报告记载该通信作为纠正方向，不把它写成历史已合规或已实施修复。

解除条件是让独立 Builder 在新卡/有效准入下接续，对完整候选包取得实际所有权，独立核对/修正必要问题并交付实际包，再由独立 Validator 验证；不是让独立 Agent 仅签名背书 root 原型、改个作者名字或补一份倒签例外。原始观察和两轮源码包保持只读，不为此要求无差别重跑全部14变体；独立 Builder 的实际差异和未闭合观察决定后续最小验证。无需请求用户特批绕过既定分工。该发现与行为证据真实性分开，不将其推导为“此前服务没有执行”。

## 源码、依赖与原始证据绑定

当前源码正好四个维护文件：config、标准 spec、有界 toy、README；未新增 manager、第二 runner、任意命令接口或通用结果平台。完整阅读四文件，并将 `complete-source.patch` 从当前四文件逐行重新生成，结果逐字节相等；不是用 git status 的全工作区差异冒充本次 diff。

当前源码包含四维护文件、package.json、npm-shrinkwrap.json 共六个普通文件，逐字节等于当前树。r1 快照含原四维护文件，与 r1 manifest 的 SHA/bytes 全部相等。r1 与当前唯一区别是 descendant 的 `stdio:'inherit'` 改为 `stdio:'ignore'` 及解释注释，config/spec/README 无漂移；受影响的自然 leader0、7 与 parent-error 三变体在 r2 重跑，旧日志未改写。该调整保持原case、同组和4s自限语义，不虚增原分母。

package/标准锁与静态预审绑定字节一致，实际 Playwright/Test/Core 1.65.1、pngjs7.0.0、许可/NOTICE 与此前绑定仍一致；未重新联网/SRI安装，不冒称重跑归档来源检查。14项生产/default58/business保护字节对照已有 `dependencies-r001/lock-readback-r001.json` 原 SHA 全部相等；五项图片保护字节对照**已存在的 effective-r002 implementation manifest**全部相等。图片最早四文件 manifest 与 effective-r002 有已知历史变化，不能拿旧版差异误判本轮改图；没有读取另一图片 reviewer 的未完成报告。

独立逐14正式变体解析：command.json、raw-cli-exit.json、完整 stdout/stderr、标准 JSON report、events、有限PID读回、sentinel事件及标准附件。原命令 argv 与标准report.config.argv全部相等；固定本地CLI、cwd、workers1/retries0/forbidOnly、grace150、lease500/其它global3000均一致。标准报告保留原临时路径；附件已复制到对应 durable run 目录，逐项按原root相对路径解析且存在，owned-toy-events附件是最终事件文件的前缀快照，不错误期待 afterEach 附件含后来 teardown。

正式运行按原10身份执行11初始变体，再对2个身份的3变体重跑，总14条运行记录，**不变成14个case**。标准 CLI 退出0共8次、退出1共6次；14条 result、raw exit、顶层索引相互一致，未发现自造总成功覆盖子失败。两次 pilot 单列，不混入正式分母；沙箱试跑 listen EPERM/ps权限失败被保留，raw CLI退出缺失明确为null，宿主重试成功及旧root清理另有记录。

## 十案的独立判断

下表基于既有执行产物的独立解析，不是本 lane 重跑。`run` 表示标准 CLI 的实际退出；“日志7”不改写成 OS wait7。全部10原对象与 safe-next-slice/cases-r003 一致。

| case | 已实际触发和观察的事实 | 能力边界/判定 |
| --- | --- | --- |
| ready_and_expected_shutdown | r1 run0、1 expected；HTTP200/固定kind/case匹配；TERM和exit_event0；toy已知PID消失；独立session sentinel在CLI结束时活，最终自身期限exit0 | 正常关闭与该哨兵未受影响有证据；不证明任意成员全集 |
| natural_seven_before_ready | r1 run1、无test执行；标准global error明确 `Exit code: 7`；toy started→intent7→exit_event7，没有ready | 框架能将ready前非零转为标准运行非零；不是普通测试unexpected计数 |
| natural_seven_after_ready | r1 run0、1 expected；ready→health200→/exit barrier7→exit_event7，顺序成立；stdout为1 passed | 标准测试成功不证明应用成功；post-ready异常结果未绑定到标准gate，原缺口成立；raw OS7仍Unknown |
| lease_global_timeout | r1 run1；ready、health200与/blocked_request均到达；标准globalTimeout500，report.duration=502.169ms；suite及teardown timeout两条global error；stats.skipped1 | 这次不是未ready即超时；取消导致skipped/“did not run”不能误写成测试未进入或人为skip，也不能计绿；与spawn时刻起算的业务租约仍非同一证明 |
| TERM_then_KILL | r1 run0、1 expected；toy接TERM，设计忽略TERM；自限前已知toy PID消失，独立sentinel继续活并最终自身0；配置grace150 | 源码+时序支持框架关闭路径；没有raw SIGKILL见证，不能只凭TERM或“无exit_event”声称KILL已独立观测 |
| natural_leader_descendant | 同一身份leader0/7两分支；r1 inherit与r2 ignore均run0；子孙started/heartbeat、同PGID，leader barrier及对应exit_event0/7；CLI结束后已知leader/child均消失 | 本组没有复现已知子孙残留，不能虚构漏清理；也不能证明框架已在leader close后清空全组。改ignore只移除管道保活因素，未直接观测launcher close或回收机制 |
| env_inheritance | r1 run0；解码标准attachment得HTTP200且sentinel_present=true；父额外key仅自造S052_ENV_SENTINEL | env合并继承已由源码和实测支持；command记录最外层清洁key集合，不等于独立读取整个OS实际env，也不证明真实产品最小env完成 |
| ready403_wrong_identity | r1 run1；只配置URL，无stdout wait；spec实际执行，HTTP403、kind=wrong-fixture附件；assert200在第25行失败 | 框架把403当ready，但该反控未被业务接受，符合本案；kind/case断言在status失败后未执行，不能外推200但身份错已实测拒绝 |
| existing_port | r1 run1/already used、无test执行和目标toy事件；URL为owned sentinel端口；sentinel仍活/最终自身0 | reuse=false拒绝已有可用服务且未停该自有sentinel；未认领用户已有产品端口 |
| parent_error_and_group_unknown | r1、r2均run1/1 unexpected；标准错误为本spec主动throw的intentional parent test error；leader TERM/exit_event0，已知leader/child均消失 | 测试错误如实传播、组全集Unknown；这是原冻结输入中的test error，不证明operator/manager抛错、父OS退出或SIGKILL崩溃恢复 |

14份正式记录的事件中出现的每个已知 PID 均进入最终有限读回；after-self-limit读回均是ps_exit1/空输出。三个独立sentinel的PID=PGID，和对应toy组不同；事件有约4000ms自限与exit_event0，CLI结束时ps仍活。所有正式临时根的删除记录为true，本轮只读文件存在性复核也确认已不存在。PID状态来自原执行期读回，本lane没有重跑ps；不能将当前已知PID子集或临时目录消失当作完整group_empty，也不能证明未知/逃逸成员。

## 非阻断观察与未闭合义务

以下不是新的测量合同失败，不要求先实现平台才能引用本阶段结果；它们限制原能力与后续验收。

- **N01：post-ready退出缺少可靠结束见证/失败传播。** 当前标准run0与toy日志7并存已确认，原 `R-APPLICATION-EXIT` 继续open。toy exit handler日志可信度限于该固定受控fixture；没有直接child的OS code/signal回读，不能写observed raw OS7。当前spec捕获/exit请求断连并附报，是固定退出barrier测量；不应复制成产品通用吞错误策略。
- **N02：TERM→KILL与全组清理仍有观察上限。** 实际TERM及已知对象消失有证据；SIGKILL、leader实际close先后与成员全集未直接见证。r2没有复现残留，不因源码存在边界就写已复现bug。parent-error这里只覆盖标准测试抛错，父manager级失败和崩溃不在本测量里，尤其不能新增任意OS故障矩阵。
- **N03：403反控拒绝点及env证据层需保留。** 403状态断言已经拒绝，不能声称kind断言也已执行；HTTP200错身份、真实JAR SHA/config权限未验。env合并已实测，外层白名单是operator记录/固定代码路径证据，非对所有真实进程环境逐项验收。
- **N04：标准报告退出与计数必须联合读取。** before-ready7、existing_port属于global setup失败，没有test failed计数；lease是global errors+skipped1，不能凭spec.ok=true、unexpected0或某个总绿数改判。r2仅有三次记录，不应覆盖或重新解释r1原11次。

W01：10身份/14正式记录完整，有限观察和缺口如实可引用；W02：API-only标准框架实现和实际命令相符，没有browser依赖/下载路径；W03：固定loopback/0700检查/明确自有对象/4s定时器/grace150/lease500及已知对象清理有相应证据，raw signal/group证明仍Unknown；W04：当前源码/交接未关闭原CR/Session/Goal，后续仅极小补充方向。**这些技术观察不解除B01的实现验收阻断，也不证明全部原能力已经通过。**

## 下一必要的最小方向

先由独立 Builder 接续完整包并交付，不将本lane转为作者修复。针对已确定缺口，可冻结一个固定启动入口的很小“结束见证”：仅记录实际直接child的OS code/signal、是否已宣布预期关闭以及同一run身份，使用标准fixture/global teardown等现有失败传播，让非预期自然非零进入标准失败报告。先核现有公开框架fixture/teardown能消费哪些信息，不另建runner、scheduler、watchdog、PGID扫描或任意命令平台。

该补充若需要固定wrapper，应有明确单一命令/目标和最小env；webServer继续负责启动等待、整体timeout、TERM/KILL，不重复接管生命周期。退出0、退出7、预期TERM/lease停止与父测试错误按原固定情境及修复影响做最小反控；缺raw见证时输出Unknown/明确未成功，不能从“有日志/测试0/清理了leader”造应用成功。若要进一步判断自然leader close后的已知子孙行为，只补有限直接结束时点与该已知child观察，不先承诺组扫描能力；本轮不要求再跑14次。

真实启动前另做必要JAR SHA/私密配置权限/loopback/清洁最外层env检查；它与toy能力测量分开。产品/browser、56维护家族、CR21/23/24和S053原义务继续按原路线，不将本报告当作缩减或延期批准。

## 本轮未执行与返回条件

未启动server/Playwright/浏览器/产品/JAR/DB，未联网/安装，未产生新的进程行为样本；没有对另一图片lane作验收。完整14变体及两pilot的重新执行不在本卡授权内，本lane使用已有原始证据独立解析。未验证OS raw7/KILL、完整组成员、真实配置/账号/数据、跨平台、生产和完整safe-slice。

本轮三个报告产物返回后，root可按其已确认的纠正方向安排独立Builder接续，并保留全部旧记录。B01不能用一次机械admission重验或作者声明关闭；新独立包与原目标/实际差异需再次独立验证。CR22/S052/Goal不关闭，24CR/11QAC/7Sessions、DEV49及延期边界均保持。
