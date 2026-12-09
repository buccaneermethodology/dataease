# S048 创建回归依赖演进的独立窄审

审查者：`/root/s048_pre_review`；受审快照：`SP007-S048-DEPENDENCY-DELTA-r001`。本轮只审 `implementation-delta-r001.md/json` 所提出的测试依赖演进维护方案、navigation同轨迹映射及第24条写路径，不重做原r002生产设计审查，不签发生产实现通过或S048关闭结论。

## 双裁决与准入建议

| 裁决 | 结果 | 中文解释 |
|---|---|---|
| Design Freeze Validity | **PASS** | GREEN精确单项演进记录保留旧锁及原字节来源；历史RED/合同/40案不被重写，39案与原Goal分母保持。 |
| Implementation Entry Readiness | **PASS** | 已有具体新增路径、字节基线、固定映射边界、严格拒绝条件、正反验证与候选重放义务，Builder可按此做最小维护。 |
| Overall Verdict | **PASS** | 可生成绑定本delta与本报告的24路径准入。通过的是维护设计；演进resolver、负控、40案和完整suite本轮均未运行。 |

建议root为既有Builder生成新的匹配card/admission，绑定原design-r002/cases-r002、本delta、本报告及实际topology，写域只能是原23条加一个具体维护harness。原23路径准入不能自动覆盖新增文件。无需用户重新批准原Goal已授权的受影响测试维护；这里依据的是原Goal修复范围和实际调用依赖，不是仅因JSON自报`human_scope_change_required=false`就取得authority。

## 接收与确定性一致性预检

接收端validate/render均通过，卡为 `dependency-review-package-r001/card.json`，canonical SHA为 `f0f27472bbfbe8297e19dcf7752a7ea8db33ba02e2a65d314616c491d05bacb3`。已读取当前项目kernel及semantic recipe的增量要求；本轮是首次审新增维护harness的依赖演进基线，不是借新卡重置原r002设计的审查轮次。

正式语义裁决前已核对以下全部预声明面；没有遇首项即提前终止：

| 检查面 | 当前独立结果 |
|---|---|
| 卡绑定输入、当前上下文 | 通过接收端工具摘要校验；任务为原Goal内依赖维护delta，未改24项/11QAC或真实权限边界。 |
| 新增写路径与备份 | saved-canvas-owner.test.mjs当前SHA为 `5539326540d67c8c352e91bee1611d7783e6f02bd961b7030510f877b600dfc4`，与baseline-dependency-r001原字节相同。 |
| resolved scope | 24个唯一路径；前23条与原cases-r002逐项同序一致，仅末尾新增该harness。 |
| S048原案例 | delta列出的39个ID与cases-r002全部逐项同序一致；原design/cases SHA仍匹配绑定。 |
| 旧dependency tuple | 原合同四项依赖中，session测试的旧锁和旧备份SHA一致；另三项fixture实际字节仍匹配原锁。 |
| 当前session测试 | 当前SHA恰为delta拟允许的新SHA；与旧完整备份比较，只改变navigationSave同一事件轨迹的相互关联断言及说明。 |
| saved-owner fixture | 当前40个ID均存在且顺序符合原SCPO2/SCPO3/SCPO4身份序列；未拟修改其预期。 |

原合同实际SHA为 `268225f040bc1062e9e62dc071bcd43fa75542c6943300e5f49fd07fc0926d82`；原40案fixture实际SHA为 `f209c9552d2807e628c8334d5e2164114837ec9af2a4592b1332d89715d9a822`。它们作为本次只读输入绑定，不列入Builder可写域。

## 旧锁的用途与当前失配含义

已读旧harness全部778行及 `QuerySingleSelectSavedCanvasOwnerImplementationContract-r003.json`。该合同给detached saved-canvas-owner helper冻结40个行为身份，并要求真实执行另一份创建型owner回归，证明helper没有替换或破坏原创建回归。

旧harness第41–51行 `creationRegressionDependencies` 将四项依赖实际字节逐一与合同旧SHA比较；setup第67行在40案前调用它，identity与runGreen又复用同一resolver。故仅一项获准session测试演进也会在执行40案之前被拒。这个拒绝准确表示“当前依赖字节不再等于旧执行身份”，不能被解释为40个saved-owner行为已失败，更不能当作已运行40案。

旧contract的创建回归条款同时要求“执行现有创建型owner正常实现路径”；纯粹把SHA检查删除会丢失身份保护，纯粹把旧contract SHA改为当前SHA又会改写历史。当前delta选择保留原合同和旧锁，通过维护harness显式承认一个获准演进版本，符合这两层不同义务。

根lane投影记载当前suite 52/53、唯一SHA identity失败；本lane没有运行suite或复核整份suite日志，不把该聚合数作为本次独立运行结论。本次能独立确认的是当前resolver与四项实际SHA足以定位这个确定性前置失配。

## navigation映射没有删除真正unknown保护

旧完整测试备份SHA为 `2c58be150c8575636b55627fc1949f1beaf943cd5c562ad0e7be7c72825c6f03`；当前获准测试SHA为 `bf7ccfc72d1f6aed19f734d6f7e62c80c377bc6a10d446d3b138c2bf45c23ce8`。实际diff只在同一 `markSent→invalidate→特定请求明确success` 轨迹中：

- 原INVALID_TOKEN改为接受原ACK但application=none；不应用当前画布。
- 原强行unknown=[3]改为pending/unknown为空，原ACK归档，目标身份与dirty保守保持。
- 没有其他unknown时允许合法begin继续，不再凭已经确定的旧ACK制造OUTCOME_UNKNOWN_PRESERVED。

这与r002“查账退役和当前应用资格分开”的已批准设计一致。失活本身不是已终结unknown；明确成功ACK与已先迁入unknown后的普通迟到ACK也不是同一轨迹。完整diff没有改动真正transport unknown、缺ID、BUSY_CREATE或overlap/乱序断言。`implementation-clarification-r001.md`要求对应真实链观察并保持真正unknown保护；当前方案不允许删除这些断言来让依赖通过。

上述判断只覆盖导航测试映射的语义兼容性，不声称当前生产owner、39案或新页callback实际通过。

## 精确演进机制的实施约束

当前维护方案已足够具体，可按下列同一边界实施，不需要另造注册表、通用策略DSL或读取宿主用户配置：

1. **仅GREEN且实际SHA偏离原锁时启用一个固定映射。** CLI必须仍是明确的`--mode green`；不能由环境开关或任意传入allowlist放行。唯一可演进path为session测试，old/new必须是上文精确二元组；其他三个fixture继续严格旧值。未知第二映射、错path、错old/new、缺来源均非零。
2. **维护harness内钉住独立记录身份。** 记录可放在已允许S048 fixtures-r001的独立字段，但应由harness固定canonical摘要或等价完整tuple，不能以“记录里写了新SHA”自证许可。沿革记录不得覆盖原40案fixture或原contract。缺记录拒绝；修改依赖一个字节后即使schema合法也拒绝。
3. **原字节与scope来源真实可读。** 旧测试备份路径/旧SHA、原合同SHA、Goal/clarification/匹配新card等精确来源逐一读取核对。card和scope引用是本任务执行授权的投影及绑定证据，不冒充用户签发批准或独立验收。不得只检查文件存在，不能重新计算“预期SHA”来迎合当前内容。
4. **同一dependency resolver覆盖setup、identity与runGreen。** 不留前置setup仍旧拒绝或输出身份与实际执行版本不一致的分叉。合法映射下返回/输出应同时保留original locked SHA、actual SHA、evolution identity及来源，不把两者装成相同字节。
5. **真正的行为回归继续执行。** 40案完整ID/顺序、runCase逐步断言、静态API边界、7项API-shape guard self-tests、helper原生产源码及执行命令均不变；GREEN仍运行实际当前创建回归并断言子进程零退出，同时删除M0_FORCE_UNIMPLEMENTED和QSSDH_LIFECYCLE_FORCE_UNIMPLEMENTED。不能把接受新SHA等同于创建回归已通过，不能只返回一个绿状态。
6. **历史RED与维护GREEN分开声明。** RED仍严格原依赖身份和source-absent前提，不走演进映射；历史runner完整字节已保全。新增维护代码必然改变runner SHA，故当前维护GREEN不得继续宣称与历史RED runner byte-identical，或把旧RED重签为新runner的同身份RED。应报告“基于旧冻结行为oracle的当前维护GREEN”，绑定新runner和演进记录，旧历史报告保持原样。
7. **独立候选必须带齐真正读取的原字节/来源。** 已允许的create-replay.py和replay-inputs-r001可最小补列这些直接输入；不得把Dashboard整体打包，也不得从候选目录回读主工作区fixture、绝对路径或用隐藏软链代替来源副本。node_modules依旧只是显式预备依赖，不承担fixture回路。

上列第6项是必要声明边界，而非新增阻断或要求重做历史RED。旧合同中“runner与RED/GREEN字节相同”描述的是原冻结执行包；当前Goal允许新维护入口演进，不能因此篡改原包或冒认同一执行身份。

## 最小验证、残余与下一步

Builder应在匹配的新24路径准入后只实现dependency resolver及已允许fixture/候选接线的最小变化。正常映射需实际到达40案与当前创建回归；缺记录、改依赖一字节、错old/new、错scope来源/原字节、未知第二映射逐类在副本或内存负控，均可靠非零。保留本次identity失败及后续原输出、stderr、退出码、新旧SHA与record identity，不能覆盖冻结失败。

单个harness正常/负控通过后，继续既有S048有意义验证和完整默认入口，保留原56源码/52维护入口有序fingerprint及其完整前缀，S048扩展位于其后。独立候选读取实际演进来源并通过重放，才能证明维护入口可交付；本报告不提前签发这些运行结果。原40案、S04839案、默认52前缀加扩展及Goal24项是不同分母，不能相互替代。

未检查面及原因：没有运行当前生产/39案/40案/full suite、没有重审无变化r002设计、没有验收最终候选或closeout，因为本卡仅授权窄审维护设计。修复后如仅依约实现固定resolver与沿革记录，可做定向实现验证及确定性绑定，无需再开完整语义审查。若Builder扩大到第二个依赖、修改40案oracle/helper、改历史contract/fixture，或候选仍依赖主工作区来源，则超出本PASS，须回报具体delta。

本次没有新增阻断finding；已检查无问题面与尚未执行面如上全列。同类残余限于尚待实现的resolver/来源复制和负控，不转化为额外产品范围。root继续Builder→独立Validator→原S048收尾；本报告不关闭CR、不更新最终Dashboard状态、不写KB产品truth、不签发Goal终态或Stop Gate。

允许的一行摘要为：“**S048创建回归依赖的精确单项GREEN演进维护设计通过，可申请24路径准入；行为执行与独立验收尚未完成。**”禁止压缩为“40案已通过”“旧合同原身份不变”或“S048完成”。
