# S051原Design集中修订输入

第1/3轮完整独立预审已交齐并停写。root已阅读并核实三项具体冲突/见证，接受原义务澄清，原19/24、24/11/7与前置/延期责任保持。你是原Design作者，当前只修设计与冻结案例/source-trace，新产物r002；不进入Builder，不改原r001三件/probe/报告或其他冻结证据。

## 集中修正

B01按原case身份区分稳定hook/session/target缓存上下文的同观测修订复用，与target/session切换清空后的首次重建。明确大observation防御快照/重型序列化与完整轻量输出的计数范围。至少用稳定A关闭重开、A→B→A且原observation未变、同A权限/字段/busy轻量变动三条具体轨迹闭合oracle。保留原公共getter的目标匹配和JSON语义，避免从“清缓存”引入新的观察记录过滤政策。不要让Builder决定相互冲突的expected；普通内部API命名/排版仍由实现选择。

B02保留实际readIdentity的必需uid/oid/token/time truthy及严格一致规则，代理字段分别用Boolean与??null规范化。将规范化相等（false/missing、null/undefined、整对象缺失但三值等价）与真正值变化/不一致分开，给允许正控和拒绝反控的明确原始输入/规范化结果/expected。inactive proxy字段若实际非空仍参与原比较，不能另造“proxy=false忽略所有字段”的政策。保留cache单侧轮询、Store/route/resource/editMode同步watch与主动sync，不收紧原身份策略。

B03补最小状态转移与具体子案，覆盖成功接纳、旧token/settled拒绝、reusePending、query getter在计数/plan已写后抛错、response clone赋值前抛错和订阅者抛错。明确版本推进条件/增量、通知发生与版本先于通知可见的顺序、公开字段值、展开后受控Vue任务的新鲜结果、关闭仅失效。保留原query部分计数/plan，不回滚来求整齐；metadata字段不响应式时必须有实际刷新信号。对metadata空/失效/读取异常声明缓存复用/清空/降级政策及业务不被诊断失败改变的oracle。不要只写“finally version++”或“与基线一致”。普通metadata名称/TypeScript形状可具体化但不是新增业务语义或外部契约。

N01追加安全复跑方式。原probe/controls会同目录写固定报告，请保留原件，新说明/adapter使用独立输出或原字节同层副本；不得为了修说明回写旧脚本。N02在C10明确observation/capture/serialize各自计数正控、断开计数为execution_failure及RED固定指纹强制核验。原当前RED已独立成立，补这些控制可在维护Builder落实，不要求现在实现完整C02–C12 GREEN。若你追加小probe/adapter仅写design-output-r002，记录对原件的最小差异/actual source refs、执行/业务分类及清理。

## 原范围与交付

本轮是第1轮发现的集中Design修正，后续独立第2轮Delta，总预算3。保留C01–C12稳定身份及原C01合成4096x8/1000ms/计数分类/零目标oracle，原失败和探索保全；在需澄清处增加具体轨迹/状态表，列清r001→r002变化。没有实际热点证据的字段索引评估可继续按原结论，别引入新的产品支持/权限/性能比例。其他已核清楚的领域按摘要不变复用，不重做无差异长733或全部业务环境。

只写design-r002.md、cases-r002.json、source-trace-r002.json和design-output-r002/自有probe/tmp，保护源码/当前测试/台账/Dashboard/Progress/Skill/旧设计与独立报告。三件应完整自洽供同身份Delta，source-trace保留新旧差异与原意映射、当前实际源码/runner/必要依赖/安全复跑证据，不能只写“见旧版”。未来GREEN是后续实现验证，当前交齐后停写待第2轮预审。
