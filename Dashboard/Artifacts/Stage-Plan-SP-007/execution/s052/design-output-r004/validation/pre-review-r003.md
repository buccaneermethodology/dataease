# S052 独立语义预审：第 3/3 轮

设计冻结有效性：**PASS_WITH_MINOR_FIX（设计可冻结，附一项非阻断说明）**。

实施入口就绪性：**READY_FOR_BOUNDED_OFFLINE_SLICE（标准库离线业务 checker 可建立匹配的最小准入）**。这不等于已发出 Builder admission，也不批准全量 S052、依赖安装、浏览器、真实服务或产品场景运行。原 CR21–24、QAC09、Session 和父 Goal 保持未完成。

当前实质阻断为 **0**，非阻断说明为 **1**。原第二轮 B01、B02 在本次设计／输入边界内已修正；没有用未来 GREEN 尚不存在作为设计失败理由，也没有用风险登记关闭原 must-have。

## 输入身份、轮次和独立性

本审查者为 `/root/s052_pre_review_r003`，不是前两轮 `/root/s052_pre_review` 的旧 source。沿用同一工件最多三轮的预算，本轮为 3/3，没有因 revision、card 或替换 handle 重置。

先复验原卡 canonical SHA `b82f7596912a64d13961346b37cc0bd6d8f748d3cca216950f6cd50f5a7007ef`，随后作者在裁决前显式通知 Symbolic 全查询范围补明及关联输入漂移。本审查暂停最终绑定，复验并消费最终卡 `pre-review-card-r003b.json`，canonical SHA `6a4d0fde55ae686dfa8bd47ecf3e13c667de07619b6fde3521fb9364d02f69ee`，validate 通过且完整执行 renderer 的 Execution 范围。原卡保留为历史，不是本裁决的当前绑定。

最终 handoff 的 24 项作者／前序引用全部重新计算 SHA 并匹配；见 `input-bindings.json`。作者自检只作为索引，没有被当作独立通过依据。独立探针只读取 ZIP、CSV、JSON 与来源脚本，输出只写本 validation 目录；没有运行作者 `freeze-fixtures.py`、旧 JS、旧 CSV checker、新 UUT、产品、浏览器、服务、数据库或安装命令。父线程另做的旧脚本探索性 normal／-O 探针没有被计入本 lane 的执行结果或可信 RED。

## B01：原始 wire 与离线 oracle

**设计修正成立。** 当前窄合同直接读取实际 `wire`／`marks`、原 request/body 字符串和 `original`／`url` 完整 pathname，不再要求历史载荷不存在的顶层 schema/resource/pairs 或网络 request_id。资源来自 query.sceneId、save.request.id、load.request.id／response.data.id；图表和数据集来自实际 request／response，mark 图表身份明确属于测试选择声明，不能冒充网络原字段。更新响应 data.id=null 不被错当创建失败。

保存／读取按所需 mark 的排他前缀窗口配对，保存必须在读取之前，不能拿初始 load 或别的资源补配；读取完整过滤树检查两个声明组件。mark query 必须在对应 load 后，诊断完整树与 request 相等，重开 clipboard 为 null。离线 checker 明确不能证明 UI 选择、真实 reload、权限或产品持久化完整链。

独立核验结果：

- ZIP 摘要、所有条目 bytes／SHA、唯一条目名及安全相对路径均一致；无可执行脚本条目。86 个定义保留原 78 身份，另加 8 个离线 shape 定义，无新增 Web UI 场景。
- 两个 captured 正控 events 与历史 SymbolicFreshUi、RuntimeMapStable 原文件逐字节相等。39 组普通／-O 指向同条目同 SHA，退出码、分类和规则族一致。
- 六个正控均由审查者从 CSV 以 Decimal 独立复算，配对窗口／资源／完整保存树／mark 树一致。Symbolic 500 合计 5093、200 合计 6761；heat／flow／corrected 为 5093；合法空 CSV 对应实际成功 query 的零组，不是零观察。
- 最终补充保留旧 Symbolic checker 的逐 query 范围。captured 四条匹配 query 的 wire 4／5／6／12 分别为 5093／6761／5093／5093，逐组代表 ID、店、坐标和代表聚合额均与冻结 oracle 相等。`wrong_amount` 只改变 wire4，最后 wire12 与 captured 原字节相同，能约束“前面错误、最后正确”不得漏检。
- 六个新反控中 wrong_order 只交换 save/load 两条；missing_response 只移除目标 query body；wrong_load_resource 只改 load request.id。mark、CSV 和其它记录未被无关损坏，可分别触达顺序、输入缺响应和读取归属规则。

结构错误 2 优先于业务拒绝 1，HTTP/code 与身份先于窗口／树、CSV 的顺序明确；原 78 的退出码／分类均保留。原 1300／1pair 合成实例已从当前执行 oracle 移除，仅保留追溯，不与当前 5093／6761 实例并用。

`data-probe-r003.json` 是冻结输入与具体预期的独立数据一致性证据，**不是新 checker GREEN，也不是反控已经由 UUT 拒绝的证据**。

## B02：15 个特殊家族与唯一动作／恢复

**设计修正成立。** 56 场景身份及顺序保持；41 个 missing-columns 对象与 r003 解析 JSON 精确相等；299 迁移精确相等。15 个特殊家族的 source SHA 均与原件相等，逐源核可达动作和必要分支；通用 adapter 派生字段移入递归禁止 runtime 读取的 non_normative_provenance。整合表全部 OBS business_oracle 与当前场景 expected 一致，没有绕回旧字段的第二套执行入口。

| 家族 | 本轮核到的唯一动作与恢复边界 |
| --- | --- |
| empty target | 实际 copy500 一次，清空 target 后直接 paste；0 save；退出拒绝草稿后比动作前服务器基线 |
| field compatibility | 一次 copy500、九种字段状态；仅 unreferenced_removed paste；每案释放 route；0 save；服务器基线恢复 |
| inflight target switch | copy500 后暂挂原 target area500，正常选别的目标，原响应继续；旧 descriptor／clip／session／实际 canvas 保持；无新增重开 oracle |
| region probe | 到原 234 行采样后终止；copy／paste／candidate／save 均 0；不可达正常保存分支不提升；重开比实际基线 |
| numeric gauge | target200→copy500→paste500；6761→5093 与 series 原 oracle 保留；正常 save 一次，重开保存500 |
| numeric liquid | 独立 liquid fixture 与同类数值 oracle 保留；正常 save 一次，重开保存500，不借用 gauge 类型前置 |
| history | target 编辑200，copy／paste500，undo200、redo500；0 save；不把编辑200当已保存值 |
| picture | 独立 picture 目标、可见 complete 120×80 图像；save HTTP200/code0 一次，重开500／空 clip |
| repeated paste | 一次 copy、严格两次 paste；每次 operation 大于自己的实际 previous；0 save；服务器基线恢复 |
| role inflight | 六案各自 allow／copy500、target area200；仅暂挂后单角色 deny／unknown；真实响应成功但拒绝 adoption；0 save；原源明确重开200／空 clip |
| role controls | reload 后 unknown；六案角色隔离、reason／按钮、deny 优先、all-allow copy 可用、总0query；无 copy／paste／save，不强制 target200／clip500／session 常量 |
| S2 pagination | target 临时500、copy source200、paste200，page2、canonical300；0 save；正常恢复 saved bubble-map200／空 clip；不启用未调用 openSaved 分支 |
| save failure | copy／paste500 后只尝试一次 save，浏览器请求发送前 abort；成功保存0、不重试；服务器完整树不变并重开 bubble200／空 clip |
| static date | 原 target 编辑日期后复制到原 source；日期保存及语义恢复各一次，共2次；date field／2024/03/15／dateValue 保留，恢复仅按原语义字段 |
| symbolic panel reopen | 自有 context/page 只 copy 不 paste/save；重开保存500／空 clip；关闭自有 context/page，不能关闭借用 browser；upstream 身份仍 Unknown |

empty／field／history／repeated／region 新增的“动作前只读绑定服务器 last_saved，重开后比较同资源／target 的 type 与完整 customFilter”符合父 stage-plan:40 全局恢复、goal:34 清理和 completion-contract CR21 干净 fixture 义务。它没有新增保存或产品能力，也没有撤掉旧已断言的恢复值；明确标 `old_script_asserted_comparison=false`，不会冒充旧 JS 已有 assert。基线缺失先 setup failure，恢复失败保留主错误并使整体失败；不是只记日志。额外环境 owner cleanup 与场景产品断言区分合理。

## 全部当前发现与同类残余

**S052-PR3-N01，非阻断：unmatched_mark 的规则族覆盖重叠。** 两种模式都把首 mark.wireEnd 设为 1。排他窗口只含 save0，同时缺 load1 与 query2。因此它证明该 mark 窗口证据不足，不能单凭它证明一个只剩“load 已齐但 query 缺失”的孤立指纹。manifest 的 MARK_QUERY_MISSING 应按合同所说规则族理解，不要求小 checker 建统一错误码平台；原退出1／evidence_rejected 不变，窗口内部并未规定 save缺失与query缺失的精确先后返回文本。这个说明不改变 allow/deny、原错误优先级、数据写入或原验收分母，故不阻断设计和离线切片。

Builder 不得拿缺文件、坏 JSON 或其它无关损坏造成的任意非零冒充这个保护；要检查实际 mark 窗口失败原因。新 wrong_order、missing_response、wrong_load_resource 及 duplicate_save_pair 的目标敏感性仍必须由实际实现独立验证。本报告不要求改 frozen ZIP，不把这一整理项扩成第4轮设计审查。

同类检查未发现其它当前业务合同阻断：controls 两处六角色数组均已清除无源 tree／session 常量；其它15家族通用字段均被非规范隔离；股票顺序、日期、field九案、numeric、图片、S2等独有 oracle 没被统一模板抹掉。未来实现应验证 runtime 从不消费 non_normative_provenance，不能因设计禁止读取便声称实现已做到。

## R401–R404 与范围控制

| 准则 | 本轮判断与上限 |
| --- | --- |
| R401 | 通过设计／冻结输入审查；实际 checker 未运行，可信 RED／GREEN 另验 |
| R402 | 通过设计审查；15动作与恢复已消歧，41对象／299迁移不变 |
| R403 | 通过设计审查；当前整合表优先，旧 observed 非当前 oracle，规范与非规范边界明确 |
| R404 | 通过设计审查；Playwright Test／pngjs／标准库小业务函数分工保持；非平凡能力缺口仍待各自实证 |

依赖 addendum 的精确候选 @playwright/test1.65.1／pngjs7.0.0 与 env merge 已被当前设计吸收；锁版 webServer 明确合并 process.env，白名单对象不删除父变量。安装、归档 LICENSE／NOTICE、Chromium、自然退出／进程组清理、最小 env 和后端 fixture 隔离都仍未闭合。没有以“登记风险”替代其履行。

新增8项是廉价离线 shape 定义；267 项是派生规划清单，不能当新增267项产品义务或原 Goal 完成分母。56／DEV49 仍保留完整映射，实际重跑／有依据复用／未验证按父 QAC10 逐项决定，不能借克制验证删除原义务。

## 安全下一片与未查域

可立即为 **Python 标准库离线业务 checker／thin CLI／unittest** 建立匹配的最小执行准入。输入绑定为最终 r003b 整合 cases、manifest／ZIP／oracle／wire 合同；只落最小业务函数、标准测试与必要 reader／入口；普通／-O 用同 bytes，明确异常、不用业务 assert。应先建立原行为的可信 RED 资格，再让同 frozen identity 的新实现 GREEN，独立验证输入错误2／证据拒绝1、正控、代表／完整树、全 Symbolic query、配对与目标敏感反控。不要运行或改写历史来源文件。

这片不需要 Playwright、pngjs、Chromium、JAR、数据库或现有7070／8100服务；不需等待未来产品 GREEN 才能开始。实际 Builder 仍须消费匹配 admission；本报告不是 admission。

以下未执行，不能声明通过：

- 包安装、归档许可／完整性、Chromium 和本机成熟工具能力；本轮禁止安装。
- 新 checker／PNG／webServer UUT、故障传播、自然退出、同组清理与 env 实测；尚未实施，本轮只审设计。
- 56个产品场景、DEV49、真实账号／数据库／权限、保存恢复与跨入口回归；没有已证明的环境归属和独占 fixture。
- 全部外部消费者、旧180历史原件逐行重审与全量历史等价；本轮按有 SHA 的前序基线复用未变面，集中核 B01／B02 和必要影响。

后续实际实现 Validator 必须独立读取落地包与原义务，不可把本报告、输入自洽、标准库测试合计绿数或父线程探索性 probe 当产品验收。当前可以继续最小离线切片，不能宣布 S052／CR／Goal 完成。
