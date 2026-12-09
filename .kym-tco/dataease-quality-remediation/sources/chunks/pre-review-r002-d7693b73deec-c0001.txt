# S049 第二轮集中增量预审

## 双裁决与分阶段准入

**Design Freeze Validity 为 NEEDS_REPAIR。Implementation Entry Readiness 为 NOT_READY。测试harness-only阶段当前也尚未ready。**

本轮有2项阻断发现，均有明确的小范围修复。首轮关于有限adapter、真实退役owner、旧c2 authority与内部资源遗漏的设计方向已得到修订。当前剩余问题为新增冻结fixture与场景条件冲突，以及G-SAVE变化后补偿文档却保留先前clean结果的政策漏洞。未要求新增用户审批或无限恢复保证。

审查者为 `/root/s049_pre_review`，本轮沿同一 `DE-EXEC-S049/design-r001`身份累计第2/3轮，剩余1轮。卡片 `SP007-S049-PRE-REVIEW-r002` SHA为 `9700b7463d02012e4354a12e65063df68d7d4a310f77708c83d639fd85ea5a98`，接收时验证PASS。

| 被审工件 | SHA-256 |
|---|---|
| design-r002.md | 34f833918789f8080a3b012ffedfe73594c66e68ccf115b014ed907c1ff7c8ea |
| cases-r002.json | 02003e36d1ea7a4dbd7e58d75c3b2b1aea31d79249fb20ef5b3d62e3f4d9924f |
| source-trace-r002.json | e12ce7c1a2eb41fbb464410dc71e46e8d0d5a2e3fe67acaa3e93ab5bba1cd704 |

两个问题修正且进行最后一轮集中核验后，可评估测试专用target `repo://dataease/SP-007/S049/test-harness`。该阶段只允许获准的测试harness、fixture、runner及版本路由写域，排除生产源码和冻结oracle。生产修改仍需未修基线上的可信RED、独立核对和另行匹配的准入。本文没有签发任何准入。

## 增量读取与确定性检查

复用首轮未变的原意、完整分母与来源判断。本轮读取r002设计、全部89个case及727条trace的结构与新增条件、637个fixture、147个slot、50条c2演进、新增cleanup源码与受影响owner/save调用链。没有重复展开未变历史整包。

确定性检查结果如下。

- 首轮57条source refs与本轮49条delta refs实际SHA全部匹配。
- 41个候选路径现有摘要或不存在状态匹配。新增6个生产文件限于原声明family的cleanup，另增加c2当前路由和现行入口，条件写域仍为上界。
- 89个case ID与原版顺序相同，727个trace ID唯一。每条trace的case归属、fixture引用和SHA均可解析，全部execution_verdict为not_run。
- 637个fixture的canonical JSON摘要全部重算匹配。摘要正确的fixture仍可能有场景语义冲突，见R2-F01。
- 147个resource slot的source SHA与锚点存在，case/trace引用均可解析。indicator仍保持空外部资源清单。
- 旧c2的50个case均逐ID、fixture、order、case摘要绑定，32个正常case与18个故障case的分类正确。演进表指向86条现行trace，另有owner40、shape7、evolution9与c2-current50四条回归轨迹，合计history组90条。
- 本轮独立重跑owner guard探针4轨迹，执行正常，cleanup均显示描述符恢复、临时目录删除且无cleanup error。新guard和coordinator仍未实现，该探针只证明保存事实可在editGeneration不变时改变。

具体结果在 `pre-review-output-r002/structural-audit-r002.json`、`owner-guard-result-r001.json`。正式727条轨迹执行数为0，本轮没有GREEN裁决。

## 首轮发现的处置复核

| 首轮项 | 本轮判断 |
|---|---|
| F01 有界恢复与状态guard | U01不再为空，G-OWNER/G-SAVE/G-WRITE、opaque token桥和同步外部事件区分已补齐。保存事实不可由editGeneration替代的依据得到独立重跑支持。r002“保存事实变化后保留事件结束时dirty”的补偿规则仍有R2-F02漏洞，因此F01尚未完全消除 |
| F02 adapter完成判定 | 设计层处置接受。绑定当前安装版本/源码/本地lock，区分released、api_returned、partial_unknown、unconfirmed_async。异常后顶层no-op不能消除未知，vendor内部任意故障最终释放未加入合同。实际完成谓词留给正式harness观察 |
| F03 历史authority与retry生命周期 | 设计层处置接受。原无价值retryDispose前置撤回，共享scope的handle/unmount、retireNode、单次final微任务和late-ready成为真实入口。最多两轮、running重入保护、终结后释放强引用均有明确责任。旧50案历史与现行演进分开，未将旧BLOCKED窄合同升为产品authority |
| F04 内部资源全集 | 源码范围与逐slot修订接受。label六项、owned resize、legacy三adapter内部项、slider、carousel、mapTimer和S2三个等待链均已登记。48处fixture绑定冲突影响其中部分整体执行输入，另列R2-F01 |
| N01 最小设计收益 | 接受。预分配缩短采用段，七个新API的必需性撤回，新增一个owner入口与现有snapshot/mark的可选参数桥。无需强制额外cleanup模块。41候选文件依需要使用，未要求用满 |
| N02 轨迹映射 | 唯一ID、argv、fixture SHA与count已展开，但新的具体fixture取值与场景条件存在冲突，R2-F01需修。727这个数字本身没有通过或覆盖含义 |

## S049-PR2-F01 冻结fixture取值与被声明的case条件冲突

这是本轮新生成的具体trace/fixture包引入的问题。首轮只有case级抽象要求，尚无带 `selector` 和 `initial_owner` 的637个独立冻结fixture，首轮无法对这一新增数据做实际字段比对。

独立检查得到48条trace的绑定冲突，完整列表在structural audit。

| 冲突类别 | 数量与实例 |
|---|---|
| ADOPT声明library与fixture selector不同 | 32条。所有相应fixture均为wrapper-s2，但case.when指定g2、rich-text或picture-group-queried。W08–W10的rich metadata、W11的queried picture、W12的g2 origin共10条before/after轨迹具有实际分支不可达问题；其他共享写点仍有声明library与输入不一致 |
| dirty起点 | OWNER-DIRTY三条trace的fixture.initial_owner.dirty仍为false |
| unmanaged起点 | OWNER-UNMANAGED三条trace的fixture.saveActive及initial_owner.saveActive仍为true |
| dataPrepareState关闭起点 | OWNER-PREPARE-OFF三条trace的fixture.dataPrepareState仍为true |
| 正向renderer连接 | 7条非S2正例的fixture.selector仍为wrapper-s2，case.given则要求g2/l7/l7plot/indicator/rich-text/picture静态或查询分支 |

例如 `S049-ADOPT-W08/before-write`声明rich.canonical.curFields且libraries为rich-text，fixture `F-32014dff2c6825162d17`却选择wrapper-s2。`S049-OWNER-DIRTY/after-W18`要求dirty=true，而冻结输入实际为false。`S049-POSITIVE-PICTURE-GROUP-STATIC/default`预期query_calls=0，但fixture选择S2。

这里检查的是冻结输入自身冲突，没有执行正式业务RED。若harness遵循fixture，就可能进错入口或无法命中注入点。若harness悄悄按case覆盖selector、dirty或saveActive，则实际执行输入与冻结fixture SHA所绑定的值不同。两种做法均无法支持可信RED身份。

最小修复为在设计端明确case/trace参数、selector和初态的唯一解析规则，将必要值实际物化到fixture。逐case为W08–W10选rich-text、W11选queried picture、W12选实际publishOrigin的g2路径，其余按声明library或明确的共享写点规则绑定。物化dirty、saveActive和dataPrepareState对应初态，重算受影响fixture摘要并更新trace引用。dataPrepareState=false时真实snapshot action不执行W18–W20，相关轨迹应观察该no-op分支和写计数0，不要求命中不存在的内部写点。补一条确定性一致性检查，防止以后再把所有case默认化为同一S2/clean起点。

同类检查已覆盖全部727条trace、637个fixture、89个case及参数中的fixture_selector/initial_owner。当前列出的48条为本轮全部确定性冲突。资源selector的具体DOM/renderer构造仍由测试阶段实现，并在真实创建/登记命中断言中验证，不能只生成名称或注入一个虚构slot。

此项阻断完整设计冻结，也阻断当前冻结包的harness-only准入。修复无需改变用户验收语义，无需新用户审批。剩余规模控制建议为复用共享fixture模板并只物化真实差异，避免让4.27MB重复JSON成为第二份手工维护的事实源。

## S049-PR2-F02 先ACK临时文档再补偿时，保留ACK后的clean状态会失真

设计第49行规定，W18后发生capture/sent/settle/ACK等变化时仍按G-WRITE补偿画布，但不回写owner editGeneration/dirty，保留事件结束时的dirty，可为false。相应 `S049-U01/settle-success-clean/after-W18` 轨迹把owner_dirty冻结为equals_event_after_owner_dirty。

这一具体政策为r002新增。首轮要求有界guard与正确的保存事实边界，没有这条“补偿文档后仍保留ACK时dirty”的明确规则。它在r002为F01提供修法时引入，属于本轮集中核验可以合理发现的新缺口。

本轮做了两个证据层的有限核对。

1. 用真实Pinia/dvMain/snapshot/owner/canvasSaveWithCompletion与deferred请求回放两种事件顺序。保存捕获的临时文档为北京，补偿后当前文档为上海。
2. 按r002已声明的同步owner事件范围，在同一同步调用栈执行真实capture、markSent、settle success动作，再按候选政策只恢复本次文档字段并保留当前owner状态。该轨迹没有在采用段插入await。

结果如下。

| 时序 | 实际观察与判断 |
|---|---|
| 补偿完成后才ACK | 真实canvasUtils在结算前重算currentIntentDigest，发现上海与保存的北京不同，application=none、dirty=true。root提示的该时钟风险没有被确认，此保护有效 |
| ACK北京时仍是北京，随后按r002政策补偿成上海 | 真实owner先给application=clean、dirty=false。补偿字段而保留ACK后的generation/dirty后，当前为上海，ACK对应捕获文档为北京，dirty仍为false。候选政策的“恢复后状态保持事件后owner”不再代表当前文档的保存状态 |

证据在 `save-compensation-result-r002.json` 与 `sync-owner-ack-result-r002.json`。后者严格对应设计已声明的同步owner事件，不证明真实HTTP响应会在无await的采用栈中自然插入。前者是采用/ACK/补偿政策顺序的受控回放，也没有执行尚不存在的candidate coordinator。不能把这些输出写成新生产实现已复现故障或真实服务器已写入。

尽管自然HTTP响应的同步插入未被证明，当前设计与cases已经把该同步owner变化纳入支持并要求保留dirty=false。因此它必须有一致的工程oracle，不能让正式测试照着错误政策求绿。无需将此扩为任意时钟或任意外部代码保证。

最小修复为保留G-SAVE的pending/unknown/ACK等事实，并单独处理补偿形成的文档变化。当前仍属于同一owner时，若已确认的保存对应补偿前文档，补偿改变当前文档应登记为新的文档变化，保持dirty并推进恰当代次。owner已替换时不得污染新画布。相应oracle比较当前文档与保存捕获的意图，不能要求补偿后整个owner状态无条件等于event_after。补充本次两个有限顺序的正式轨迹，保留“补偿后ACK受实时digest保护”的正向反证。

也可对没有当前产品调用依据的同步外部owner事件明确收窄其测试适用前提，但需要统一设计、trace和声明，不能一面把该轨迹记为支持，一面保留错误clean预期。本报告优先建议修复上述文档变化规则，不要求扩大原Goal范围。

同根因核查范围为已声明的capture/sent/settle-success/unknown/late-ACK、当前owner与替换owner、补偿前/后ACK两个时钟。unknown与pending不能被清掉，旧保存token不能被补偿伪造成功。该项阻断U01合同冻结及当前harness-only准入。

## 其他变化与回归兼容

G-OWNER的opaque token通过snapshot第三个可选参数、dvMain与owner显式传递，只有精确token的一次mark算own，Pinia before/after和外部watcher无参mark算外部。现有两参数snapshot和无参mark语义保留，token不序列化。G-SAVE覆盖capture、sent、pending/unknown/ACK/overlap的真实写点，方向正确。G-WRITE采用目标/键/前后像及外部slot版本，保护不同目标与同键外部改写。per-write permit撤回整operation豁免，两个wrapper watcher、UI targetGeneration和两种外部注册顺序进入正式轨迹。这些新guard的正确执行仍待测试阶段通过真实原入口观察。

adapter表的版本与源码摘要现场匹配，S2/TinyMCE/G2/L7Plot/L7的partial策略与当前源码一致。L7延迟renderer部分保持unconfirmed_async，单微任务不得证明GPU释放。first-party复合callback中的vendor调用也必须消费callEntered语义。slider.onDragEnd等位置虽在本地adapter内，进入vendor后不能按普通可重试off处理。设计第63行已经给出该规则，正式harness应实际观察，不需再造通用vendor框架。

有限清理的第二轮由实际dispose或唯一final微任务触发，parent/child两种顺序共享预算，late-ready持有operation退休函数，终结后只留脱敏不可变报告。两轮是当前授权内可逆工程选择。未完成/partial_unknown可以如实终结为清理未完成，不能升级为全部资源释放。

历史c2原件、原失败和预算保持。现行32正常/18失败演进有CR05/07依据，原方法入口throw与本地before-invoke故障分开，保留首sentinel身份。历史模式要绑定归档源码，当前模式要绑定现行contract manifest。原52前缀及S048第53项path/argv/顺序保留只证明入口身份，实际版本必须在执行报告显式给出。没有通过改旧expected求绿。

r002识别了S048的无参 `validateInventory(inventory)`依赖，继续返回原56来源加S048扩展的57项，新增显式s049-v1选项供runSuite执行新扩展。该方案保留现有调用合同，旧extensions_r001字节及hash不变，新extensions_r002单独验证。原39/184、40owner/7shape/9演进、53入口、52前缀和4负控均保留。正式runner实现后仍需实际验证遗漏、重复path、未知schema、child非零及新旧调用两路。

本轮对727规模不提出额外数量要求。147slot覆盖先前遗漏的复合first-party内部项具有收益，89原case ID和新增参数轨迹仍能追溯。修R2-F01时以能够实际到达并观察原义务的最小fixture为准，不能为保住727/637而虚造入口，也不能因数量大删掉原义务。

## 收束与下一步

本轮只需要Designer集中修R2-F01的全部fixture同类冲突和R2-F02的补偿文档保存状态规则，保留有效反证及旧版原件。最后第3轮只核这两项修订、相应trace/fixture/hash和必要受影响调用方，不能重新发起全量架构审查或重置预算。

本轮未发现新增用户authority需求，原24CR/11QAC、10/24关闭集合、唯一QAC02、DEV49与原延期边界均保持。全部正式轨迹执行0。环境、缺新API或loader错误仍是execution_error，不能充当业务RED。生产源码、现有测试、冻结cases与台账未修改。当前没有运行中的工具handle。
