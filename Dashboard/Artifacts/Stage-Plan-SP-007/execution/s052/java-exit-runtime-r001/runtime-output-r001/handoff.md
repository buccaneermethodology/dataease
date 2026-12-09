# 四条真实Java轨迹：原始终态与CLI传播候选交接

当前为**四条真实case均符合冻结预期的作者证据候选，待原Reviewer独立实际核验**。root分别按准确case准入唯一执行session59321／93475／9399／14942；四次工具collector和collector比较结果均0，无重跑。collector0只说明符合该case预期，不等于Java0或应用成功。本lane只读取现有安全记录与绑定来源组六件，没有运行、prepare、信号、源/variant/run/配置/DB/raw修改。

| Case | 真实Java exit/close | 原标准测试 | Gate实际结果 | 真正CLI | 工具/collector |
|---|---|---|---|---:|---:|
| J-NORMAL | 143/null，两次原始对一致 | 1 expected，其余0 | accepted=true，passed→passed | 0 | 0/0 |
| J-EARLY | 真int1/null，两次原始对一致 | 四计数0，suites[]，setup early-exit错误 | JAVA_PAIR_REJECTED，failed→failed | 1 | 0/0 |
| J-UNEXPECTED-TERM | 143/null，两次原始对一致 | 1 expected，其余0 | TERM_OBSERVATION_NOT_UNIQUE，passed→failed | 1 | 0/0 |
| J-SENSITIVITY | 143/null，两次原始对一致 | 1 expected，其余0 | 同上，仍passed→failed | 0 | 0/0 |

这里的raw是直接Java child的ChildProcess实际exit/close记录；observer自己的planned_exit_code均0，始终另列，不能替代Java。实际只观察到三次143/null和一次1/null，没有观察null/SIGTERM这个允许分支，不能用source/合成测试补成真实已覆盖。

## NORMAL：先行框架意图、API与正常有限环境

真实CLI30751、observer30753、Java直接child30754，init/start/terminal/Gate与当前run/binding/八源/工具/Jar/target身份一致。实际spawn seq1；observer SIGTERM seq2在07:58:19.973Z，exit seq3与close seq4均在07:58:24.122Z，但monotonic_ns和seq严格递增，不能用同毫秒壁钟否定或替代callback顺序。

TERM handler当时child_exit_seen=false，看到同一私有stderr collector dev/ino中的3921字节前缀；valid=true，恰一个目标launch、Process started、available、Terminating且尚无Terminated。按已批准原协议例外，本lane只重新读取这3921字节核原hash0a07a2ae05dff2cf615d238fc810d1e40e2bd4ad1f217ae566d67ac004de1d94，最终文件同一前缀相同；没有算完整3984字节stderr的hash。这证明已绑定框架诊断来源与observer观察顺序，不独立证明内核signal sender或全部OS时序。

原private-startup真实request观察为model HTTP200/desktop true、userinfo HTTP200且符合当前community stub、engine HTTP200/H2 id非空与业务成功。它是本case的新私有环境API前置，不是真实权限或独立业务身份。其browserUsed/csvImported/businessSaveRequests等预设范围字段单列为**源码范围常量**，不当运行时业务写/OS行为的仪表计数。Spring启动可合法写自己的新元库/cache，不能据常量0说无写入。

有限四EOF均存在且读窗稳定，初始化指纹与ERROR计数0，host比较normal_environment_observed=true。source Gate另核同run Hikari shutdown旁证后accepted/passed，真正CLI0。全组/子孙和所有资源清理仍Unknown，不据child close签完整清理。

## EARLY：受控无效输入下的真实自然非零

唯一Java输入变更是必需且不存在的required-missing.yml。真实CLI33048、observer33050、Java33053；spawn seq1，真实exit1/null seq2、close同对seq3，observer TERM记录0。report为suites空、四计数真int0，唯一global setup错误“Process from config.webServer exited early.”；observer返回0导致成熟webServer用该文本，不能把它误读为Java0。Java raw1来自独立child记录。

Gate accepted=false、JAVA_PAIR_REJECTED，原failed保持failed，真实CLI1。host stdout1092与stderr2214字节都存在/稳定；应用info/error未创建，允许作为before-ready，不伪装正常环境。stdout有受控缺必需配置诊断，collector完整组合比较true；ERROR1属于预期无效配置，不能套正常环境零ERROR规则。该case是人为固定无效输入导致Java自然退出，不是生产业务缺陷RED，也不是发送TERM的故障例。

## TERM：受控外部单PID信号与失败传播

CLI33472、observer33475、Java33479。ready barrier之后，固定host collector actor33469在08:13:24.472667Z核当前run/binding、init/start角色、CLI→observer→Java父链/完整argv、无terminal和无先行framework stop；成功receipt记录仅向Java33479一次SIGTERM、无组信号，send_returned_at为08:13:24.472966Z。该PS/发送证据来自已审固定操作的成功回执和源，不是本lane事后独立live OS采样；没有补造lsof或内核sender证明，PID查询到发送竞态仍Unknown。

实际Java exit143/null seq2、close同对seq3；**observer.term=[]，数量0**，不把后来的正常teardown文本回填先行意图。source literal TERM_OBSERVATION_NOT_UNIQUE在本case指缺少观察而非多个TERM；Design语义标签仍是unaccepted_exit_without_prior_framework_intent，二者分列。标准case仍1 pass、四EOF环境正常；Gate把original passed收紧failed，真正CLI1。这是明确受控外部Java PID TERM，不是Java自然非零或框架预期停止。

## SENSITIVITY：只移除状态返回的漏报反例

CLI34089、observer34090、Java34091；actor34086完成同一有限父链/argv核验并单次TERM Java34091，08:14:46.664485Z发送返回。真实Java仍143/null，observer.term仍0；标准case1 pass，Gate仍accepted=false、TERM_OBSERVATION_NOT_UNIQUE、passed→failed，四EOF正常。

私有variant SHA8491510366c7bea7335005dba062b284673fae2c113a9d24c8fb93d8e61fc143与默认源相比唯一替换return gate.status为return result.status；默认八源未变，精确patch/before/after/运行binding都在来源链。实际CLI此时为0，说明只保留failed记录而遗漏最终状态传播，会在这条受控轨迹中漏报。它是敏感性反例，不是产品成功或建议部署variant。对照两case根/端口等按已审计划分别隔离，不声称它们所有随机秘密字节相同。

## 来源、保全和证据上限

runtime-observations.json绑定每case原始init/start/terminal/Gate/标准JSON/host/EOF/故障receipt/正常API及精确CLI argv/env/cwd；root四份操作receipt和逐case准入单列。source-manifest.json继承当前完整源码累计diff、source r002修复diff、collector r002修复diff、variant单点完整patch，当前八源/五成熟来源/工具/Jar/collector/request/非秘密controls共46个唯一运行引用SHA/bytes0漂移，包装窗口源未变。原source首轮FAIL、collector首轮FAIL和后续独立PASS各自保留，不回写旧失败。

preservation.json含48项卡内安全JSON来源前后SHA和补充fault/barrier/API安全记录，四根仅stat前后相同；实际配置/凭据/DB和完整raw日志没有读取内容或算摘要。唯一raw hash例外仅原批准NORMAL intent prefix。四root已被运行正常初始化，不能把当前stat窗口保持说成运行前后DB不变。历史5074保护清单作为原阶段引用保留，不冒充本轮再次全仓扫描。

原源码296合成、collector1007合成与本次4条真实轨迹分层，不相加成同类验收分母。源/回执/作者组包都不是独立实际Validation；下一步由原Reviewer核本六件和实际来源。本片只支持当前固定单Java薄接线caller，不为FI私有前端caller自动供给raw/兼容/身份验收。FI首次partial仍保留其失败和JavaUnknown边界，3条业务oracle及S053等原义务未完成。

全进程组/子孙、独立内核sender、PID原子身份、全部未来IO/网络保持Unknown；原24CR/11QAC/7Sessions、20/24、CR22 open、S052 doing、S053 todo、全部延期/业务义务保持，不关闭CR/Session/Goal。交六件后停写。
