# S049 冻结输入与补偿文档状态修订

## 本版效力与审查身份

本版仅修订第二轮的 `S049-PR2-F01` 与 `S049-PR2-F02`，原89个case身份及顺序保持。r001/r002设计、cases、来源、审查、探针和有效失败原件保留。本版替代r002的fixture构造规则、dataPrepareState关闭轨迹和“保存事实改变后无条件保留event_after dirty”的政策。r002已接受的有限adapter、两轮生产清理生命周期、147资源slot、50条c2演进、接口桥与runner兼容设计继续适用，其来源摘要在r003 source-trace复核。

当前沿同一 `DE-EXEC-S049/design-r001` 身份累计已用2/3轮，下一轮是最后第3轮集中核验。原24CR、11QAC、S04839案例/184轨迹、53入口与52前缀、40owner/7shape/9演进、4负控、DEV49和延期责任保持。正式harness的执行结果仍待后续证据，设计不签发准入。

## F01的唯一fixture解析规则

冻结输入由 `cases-r003.json` 中的共享模板与每个fixture的 `overrides`重建。对象按键递归合并，数组、标量与null整体替换。模板按声明顺序合并，再应用overrides。解析器没有case名称推断、运行环境默认值或隐含harness覆盖。每个fixture的SHA绑定完整物化对象，trace同时绑定fixture ID与该SHA。`design-repair-output-r002/materialize-r003.py`提供纯解析与语义检查，`--trace <id>`输出完整物化trace及fixture，方便独立核对。

设计端在生成r003时解析各场景已有要求。case的明确library/起点是冻结来源，trace中已有参数须与它一致。出现矛盾时生成过程报错或显式记录演进，不把多个互相矛盾的值留给harness选择。物化完成后，trace/case只作约束和观察依据，harness依据实际fixture初始化。初态断言失败归为execution_error，不得偷偷换renderer、dirty或saveActive再声称使用原SHA。

物化对象明确给出selector、entry_kind、library、renderer、查询分支、metadata分支、publishOrigin/publishPure、saveActive、initial_owner、dataPrepareState。root saveActive与initial_owner.saveActive来自同一值并由检查器核对。dirty只以initial_owner.dirty为初态真源。资源selector沿原已冻结的fixture族保留，其真实DOM/SDK创建与slot登记仍需正式harness命中断言，本版一致性检查只证明可重建输入及其声明条件一致。

| 场景 | 实际物化规则与观察 |
|---|---|
| ADOPT-W01–W07、W12、W16–W17、W21–W22 | 使用其case明确声明的g2路径，W12准备metadata.publishOrigin=true、无drill/无linkage，确保origin写入可达 |
| ADOPT-W08–W10 | rich-text queried路径，fields/innerType/render metadata齐备，实际命中相应三个持久字段 |
| ADOPT-W11 | queried picture-group，threshold启用，metadata.queried=true及fields齐备 |
| ADOPT-W13–W15、W18–W20 | s2 queried路径，publishPure=true、pageInfo与instance具备；managed且dataPrepareState=true |
| OWNER-DIRTY | initial_owner.dirty=true，其他共同前提保持 |
| OWNER-UNMANAGED | saveActive与initial_owner.saveActive均false。原after-W18变为mark调用返回false且editGeneration/dirty写计数0的no-op观察，W19/W20仍由真实snapshot执行并可单独故障 |
| OWNER-PREPARE-OFF | dataPrepareState=false。合并原三个不存在的after-write注入为一条snapshot-noop轨迹，W18/W19/W20写计数均0，owner/cache计数不变，采用的其他既有行为继续观察 |
| 八条POSITIVE | 七library及picture静态/查询细分各用对应selector，静态picture查询0次，其余query/metadata沿原合同 |
| capability/query/timeout及resource | 明确的library、picture/rich/s2变体和既有fixture_selector逐一进入物化对象，参数与物化值相等，不再统一退回wrapper-s2 |

第二轮列出的48条冲突全部逐ID记录新旧fixture/trace映射。PREPARE-OFF允许三对一演进，原89个case分母保留。新增的同类检查遍历全部trace，核对case/trace/fixture的library、selector、dirty、saveActive、dataPrepareState和写点可达前提。scene/plot/editor方法级probe通过entry_kind=method明确其观察层，不伪装为renderer挂载场景。

共享模板不包含每条故障事件，事件步骤、故障点和观察参数归trace。相同初态的轨迹复用同一fixture。重复的steps与expected也以不可变共享表引用，物化registry SHA绑定完整重建结果。727/637只保存在历史统计中，当前计数由实际registry求得，不能作为固定任务量。

## F02的补偿文档变化规则

r002将保存事实与可恢复画布状态分轴的方向继续适用。需要更正的是，保存事件已经观察或确认过临时北京文档后，再补偿成上海形成一次新的当前文档变化，不能仅保留ACK北京时的clean状态。

先在进入补偿时记录当前owner身份与实际持久字段前像。journal按原G-WRITE进行各项有界补偿，并记录哪些当前文档持久字段实际变化。包括customFilter、calParams、curFields、element持久属性和pageInfo。data/origin/pure缓存、renderer指针、busy、operation、snapshot队列计数本身不单独触发“文档发生新变化”。同键外部值与新owner根继续受原guard保护。

补偿结束时再次核对owner与当前画布根。

- G-SAVE及外部owner guard未变且本次写入全部正常恢复时，仍按r002精确撤销本次ownEditDelta并恢复原dirty，保持正常失败无残余的oracle。
- 同一owner、G-SAVE在本次采用/补偿区间确有变化，且补偿实际改变了该owner当前文档的持久字段时，调用现有无参markDocumentEdited恰一次登记compensationEdit。该调用发生在补偿结束的同步尾部，增加editGeneration并置dirty。它是补偿造成的新编辑，不能作为旧ownEditDelta回退。实际额外外部mark另计，不由这一次标记抹掉。
- 如果补偿没有改变当前持久文档，compensationEdit次数为0，不因仅有ACK/pending变化强制dirty。
- 如果owner或当前根已经替换，不向新owner登记旧文档补偿。旧target的有界释放与错误报告继续，新的generation/dirty及新画布值保持当时真实状态。
- pending、unknown、sent、saveSeq、ACK、scope、overlap等保存事实继续独立，补偿及compensationEdit均不修改它们。发生补偿错误时沿r002残余政策记录事实，不能以mark代替字段恢复完成。

实现可用journal已知持久字段的实际前后差异加G-SAVE变化作为这次标记的充分条件，无需新增全量ACK历史或持久化字段。正式oracle从真实保存capture的payload/intentDigest与补偿后的当前文档作独立比较，并观察真实owner代次和保存事实。既有pure capture工具可用于只读比较，不能调用会登记pending的captureSaveIntent来假装只读digest检查。

## 明确时序与预期

| 顺序 | 当前owner及文档 | 补偿终态 |
|---|---|---|
| 先ACK北京，后补偿上海 | 同一owner，真实settle先给clean，ACK捕获北京，补偿后上海与该捕获不同 | compensationEdit=1，editGeneration相对补偿前+1，dirty=true，ACK/seq等于补偿前，pending不凭补偿新增或清除 |
| 先补偿上海，后ACK北京 | 同一owner，保存尚pending时文档已变化 | 真实canvasUtils在ACK结算前重算currentIntentDigest，application=none且dirty=true。保存事实变化后的补偿标记也保护新文档代次 |
| 同步capture→markSent→ACK→补偿 | 设计已经支持的同步owner事件，所有动作在同一调用栈 | 与先ACK一行相同。政策回放不证明真实HTTP自然同步插入，也不证明候选coordinator已执行 |
| owner已替换后处理旧补偿 | 新owner与新根均已建立，旧ACK仍按原scope记录 | compensationEdit在新owner为0，新owner状态和值不被旧补偿改写，旧保存事实不丢失 |
| 当前仍有pending或unknown | 补偿改变当前文档，G-SAVE事实仍有效 | 按实际条件登记一次新编辑，pending/unknown保留原ID、sent、scope及ACK状态；旧token后续按真实实时digest与代次继续判定 |
| 实际持久字段未改变 | 同一owner或保存事实变化，无文档差异 | 不新增compensationEdit，沿当前owner事实保留dirty，不从ACK单方面推导新成功 |

第二轮关于“补偿后ACK”的有效反证继续绑定。真实canvasUtils的currentIntentDigest已经阻止该顺序误清dirty。r003只修先ACK后补偿的候选政策，不把这个已存在的保护描述为生产缺陷。新增隔离政策回放使用真实Pinia/dvMain/snapshot/owner与保存API seam，明确只执行“旧字段补偿+现有mark”的拟定尾部政策，候选guard/coordinator尚未实现。

## 来源、语义自检与交接

`cases-r003.json`保留原89个case身份、147slot、50条c2演进、有限adapter及版本信息。未变的大表引用r002绑定摘要，解析器重建完整对象并核摘要。新增与修订轨迹分别覆盖两种ACK顺序、同步事件、当前/替换owner、pending/unknown与no-document-change。受影响旧trace的错误event_after dirty预期全部显式替换，旧版原件保留。

可复现检查执行 `python3 design-repair-output-r002/materialize-r003.py --check`。它重算全部物化fixture与registry摘要、检查89case身份、trace唯一性与argv、48条冲突逐项处置、所有library/初态条件和W18–W20 no-op规则。变异负控分别把rich fixture改S2、dirty改false、saveActive改true及dataPrepareState改true，语义检查必须拒绝。

本轮只交两项处置和必要影响链，等待同身份第3轮核验。之后若获得test-harness-only匹配准入，先落实测试入口并在未修生产基线取得可信RED和独立核对，再评估生产准入。原回归、真实浏览器/DEV49/保存重开及延期责任保持。正式轨迹当前执行数为0。
