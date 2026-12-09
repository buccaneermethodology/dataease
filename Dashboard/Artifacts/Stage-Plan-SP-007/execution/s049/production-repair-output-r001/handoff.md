# S049 补偿标记最小修复交接

## 当前候选与下一步

本轮消费 `SP007-S049-PRODUCTION-REPAIR-r001` 卡及匹配admission，修复对象为 `S049-PROD-r001-F01`。卡canonical SHA为 `077b9f0a50a4745219e7147bc50ac5547072c27e02239d37089bc8968921332f`。当前生产候选已停写冻结，模块前后对照及局部检查已完成，实际wrapper和资源集成正在由root的独立固定树运行。

原24 CR、11 QAC与七Session继续由root核对。F01当前为有自验支持的修复候选，仍待匹配运行与独立验证。原r001完整归档、五件、矩阵、失败与排版恢复记录均保留原件。

## 新候选的精确绑定

- `production-candidate-source-r002.tar.gz`含2334份生产源码，SHA-256为 `45c73318c43dfcd57afe5e9ff97ba3f1807b8821213510732b896174d4c2d3dc`。
- 完整生产指纹为 `9af5cd87f5dc6a2ffff14580c6b38f70f53fb304babeef9bbcef918bcc04d9a4`，逐文件摘要见 `production-source-manifest-r002.json`。
- 相对生产r001仅owner与coordinator两条路径变化，另2332份生产源码逐字节匹配。wrapper仍通过既有展开表达式传递结果，其字节与repair写前基线一致。
- `repair-r001.diff`为相对r001的85行最小统一diff，`candidate-full-r002.diff`为相对Goal生产写前工作树的2967行完整统一diff。
- `baseline-bindings.json`记录本轮写前三路径、2334份源码归档与原五件摘要核对。`candidate-files.json`记录本轮三路径写域、实际两路径修改、完整归档、两种diff与源指纹。

## 问题与最小实现

原style轨迹中，外部无参mark产生了一次真实编辑。随后本次已经写入的持久字段恢复完毕，保存事实也未变化。旧owner尾部分支仅看到 `documentChanged=true` 和 `ownDelta=0`，又将代次从1增加到2。

`documentChanged`继续表达补偿过程中实际改过当前持久文档的事实，供r003的保存补偿政策使用。coordinator另在全部有界补偿与descriptor回收结束后检查终态，生成 `residualOwnDocumentState`。

| 值 | 真实依据与owner处理 |
| --- | --- |
| `none` | 同root下仍属本次的持久项已与原引用、值及own-key存在性相符，或该项已有外写/新root归属，尾部无需为本次残余增加mark |
| `changed` | 同root、无该键外写记录的已登记持久项在终态仍偏离原值/引用或own-key状态，ownDelta为0时登记一次编辑 |
| `unobservable` | 同root、无该键外写记录的终态读取实际抛错，原Error identity及slot进入结果，保持restored=false，ownDelta为0时保守登记dirty |

有确定自有残余时，state为changed。仅有读取未知时保留unobservable，当前报告继续承认恢复未证实。外部同键值和新owner/root的事实仍由原guard保护。

owner尾部现在分别检查两种原义条件。

- 保存事实变化，且补偿实际改变了同owner当前持久文档时，恰一次登记compensationEdit。
- 终态仍有本次自有残余或读取未知，且本次尚未登记own mark时，登记一次编辑。

因此，外部style编辑与已恢复的自有项产生 `none`，保留外部真实代次。已有own mark和外部mark共同存在时，保留当前事件真实代次。保存ACK、pending、unknown、seq、scope与确认资源ID继续沿既有保存入口独立推进。

## 实际调用方与兼容

coordinator导出三值类型 `ResidualOwnDocumentState`。owner内部同步callback签名新增该结果字段，沿现有token和 `isOwnerCurrent()` 两参callback接收。唯一生产消费者仍是wrapper，经dvMain泛型入口转发。wrapper现有 `{ ...result, value: result.outcome }` 自动携带新字段，三路径上界实际只需两路径修改。

公共粘贴request继续返回原ok/reason结果，owner入口的外层value、ownerRestored、saveFactsChanged、ownerChanged返回形状继续有效。保存capture/sent/settle、create身份回填及事件接口沿真实既有调用链执行。新增type import在运行时擦除。

本轮局部Prettier任务使用唯一tmp目录，进程实际完成后才消费输出，并逐输入SHA校验。检查结果为两个文件均已符合排版，格式化hunk数为0。

## 真实前后对照与自验

`core-selfcheck-r003.mjs`为本轮独立输出目录内的模块自验脚本。它直接bundle真实Vue、Pinia、owner、coordinator与captureSave模块。相同脚本在r001完整冻结源私有树中实际exit1，命中 `STYLE_COMPENSATION_ADDS_EXTRA_EDIT external-first`，实际代次2、预期1。相同脚本在当前r002生产源实际exit0，共29项检查通过。临时旧源树已删除，脚本、argv、源码摘要和结果见 `selfcheck-before-after-r002.json`。

本轮29项模块检查覆盖以下事实。

- style外部watcher先注册与后注册两种顺序，ownDelta为0时各保留一次外部编辑。
- 外部mark与own token mark共同存在时保留实际代次。
- 补偿before-effect失败造成的真实自有残余登记dirty，已有own mark时保留其代次。
- 补偿after-effect虽抛错但值已恢复时，残余状态为none，错误事实仍保留。
- 终态getter真实抛错时保留原Error与slot，state为unobservable、restored为false，并保守dirty。
- 外部同键值及新owner/root的真实值与代次保持。
- update和create两种ACK顺序分别观察一次补偿新编辑。create的迟到ACK实际返回identity_only，update为none，确认资源ID、lastAckSeq、pending及dirty逐项核对。
- unknown保存事实在补偿后保留原未知条目、pending、ACK与代次关系。
- 没有持久文档补偿变化时，保存事实变化本身保留其实际clean状态。

原14项模块检查也在同一脚本中继续运行，覆盖正常撤代、原引用、own undefined、较早watcher ABA、未来键外写、真实Pinia及保存capture等。29为模块检查数量，原case/trace分母继续按冻结合同计算。

## 其它实际检查与证据上限

| 检查 | 当前实际结果 |
| --- | --- |
| 22条完整生产修改路径SFC/TS语法 | exit0，见syntax-r001.json |
| 22条定向ESLint | exit0、0 error、0 warning，见eslint-r001及command |
| 四入口精确严格类型 | exit0，见core-only-r001与type-check-r001.json |
| 包含owner的精确严格类型 | exit2，只有CryptoJS声明及既有delete operand两项，新增type import使原行号增加1 |
| 原owner类型基线 | 原r001的冻结owner与完整纯依赖图已有相同两项，见production-output-r001/owner-before-types-r003 |
| root当前匹配运行 | 完整生产r002与observer r004已固定，187trace核心及U02/reentrancy由root分树执行，最终结果由root读回 |

本轮模块自验尚未覆盖完整wrapper调用栈。root的运行结果应按实际固定版本单独绑定。原整前端TS6504与探索性OOM日志继续保存在r001，当前精确图结果具有各自来源。

完整733同身份GREEN、原回归、147slot运行观测、完整SFC类型、最终DEV源约束source/diff/接线复核与独立Validation仍待root推进。S053真实浏览器、保存重开、真实权限及数据库责任继续保留。

## 交接文件

五件为handoff、results、baseline-bindings、candidate-files与finding-dispositions。原F01处置现记录为候选修复并待匹配运行和独立复核。root可消费本轮归档、最小与完整diff、实际前后对照，继续集中集成与后续验证。
