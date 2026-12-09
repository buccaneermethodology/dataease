# S052 原设计集中修订 r002

第1/3轮完整独立预审交齐并停写，root接受B01–B05及N01为原合同更正，原20/24、24/11/7/DEV49与S041–S046保持。你是原Design作者。只交新r002设计/cases/source-trace和design-output-r002自有材料，不改r001/独立报告/原工具/生产测试/台账/Progress/Skills，不进入Builder。修后是同工件第2/3轮，不重置预算。

B01：逐一核全部56维护计划，不仅修20个标签。按实际最新源码的source/target、baseline/copied/candidate/reopened阈值/字段轴冻结唯一方向；20个missing-columns与另外21个方向不同。旧操作片段、operations、expected和fixture必须一致，不用文件名或AREA注释猜。原case身份保持，声明失效r001预期的具体原源反证，不把无效设计当已验合同。

B02：region只维护实际可达probe-only行为：区域UI树/selector采样、明确预期探针终态、零candidate query/零save；不可达copy/save/reopen不升级新承诺。完整地图链保留已有其他场景及S053原分母，不新增保存副作用。冻结原probe恢复/关闭、失败/未知输出，不能把主动停止含混当未观测成功。

B03：两checker normal/-O四条missing_file维持稳定身份，统一为缺输入input_error/exit2；解析成功但证据不成立为evidence_rejected/exit1，正文/机器表/构造器一致。坏JSON要物化具体输入及结果，区分schema不足/业务不成立的分类。

B04：在Design域交确定性具体fixture/constructor与冻结参数/逐值oracle，不只写synthetic-owned-ui-v1、all_reasonMatched或“错误被识别”。共享输入可复用，不能把schema/expected交Builder裁定。56场景需要显式fixture字段/初态/实际UI动作及后置观察；保护各自关键差异。stock-line四指标顺序/最多二次校准、日期字段与desc各值，field九案各reason含network_abort，numeric真实数值、S2分页/恢复、history/picture/date恢复等按原源冻结。资源8类故障须逐案输入、失败点/exit/classification/主错误与cleanup_errors/资源回读；unknown adapter/import等执行故障不得当业务RED。checker新valid输入要确实满足新HTTP/code/resource/save-load配对/marks语义，然后单字段变异；空查询合法与空观察拒绝分开。补已明示规则的duplicate IHDR/missing IDAT、坏JSON/错resource/非法wireEnd等具体反例，不扩大PNG支持格式。fixture构造器只构数据/受控事件，不实现新维护UUT或把pass返回给它。为关键保护给具体目标敏感负控政策与不可混淆指纹。

B05：冻结管理自建group的终态：自然leader退出也要区分leader_reaped与仍存活的本代同组子孙；有界TERM/KILL及group-empty/未知/失败分类。只管理可证属于这次Popen自建PGID的成员，所有权凭据/探活限制/身份漂移或不可观察时不得冒称清理成功或扫外部进程。需具体自然leader带孙、TERM→KILL、无关sentinel存活、signal handler/umask恢复输入/oracle，真实Python子进程限时并finally兜底。保留原自然0/7/信号/预期stop/TERM/lease/manager error语义。脱离组/父SIGKILL/系统崩溃仍不覆盖，不为RED启动JAR/数据库。

N01：58份MJS中49份有现存counterpart、9份null属历史归档/当前未知；不因归档声称原行为已覆盖，不要求迁移全部快照。

保留r001全部259稳定case身份（可明确修正未通过的oracle并列原源反证），新子案另列不替换原24分母。三件需完整自洽，同时交r001→r002逐项delta、可信反例/正控及安全独立复跑方式；不用重跑无差异23旧观察、180源或长733，仅绑定未变证据并做本轮有意义的新合同/constructor验证。设计探针允许自有隔离tmp/Python子进程并finally清理，不安装、不启动服务/业务库或Git写。输出的所有来源/序列化摘要类型明确，工具canonical card digest与文件raw digest分开。三件齐备停写待第2轮Delta；不先实现工具或关闭CR/Session。
