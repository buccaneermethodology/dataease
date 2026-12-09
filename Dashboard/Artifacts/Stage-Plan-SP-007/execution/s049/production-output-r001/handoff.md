# S049 生产候选交接

## 当前交付与后续入口

本轮依据 `SP007-S049-PRODUCTION-BUILDER-r001` 卡、匹配的生产准入及 `design-r002.md`、`design-r003.md` 形成原 S049 生产修复候选，当前已停写冻结。原任务分母为24 CR、11 QAC和七Session。本轮候选涉及CR05、CR07、CR11、CR13及QAC04，贡献QAC06、QAC08，仍待集中修复与独立验证。

root的固定核心矩阵已给出一项有真实联合证据的生产问题。`S049-OWNER-FOREIGN-EDIT/style-edit/external-first` 与 `external-last` 中，外部无参mark只产生一次editGeneration，本次已写持久字段补偿完毕，`residualSlots=[]`、`saveFactsChanged=false`，owner尾部仍再mark一次，代次从1变2。当前条件将“补偿改变过字段”误作“本次残余编辑”。该问题登记为 `S049-PROD-r001-F01`，等待root汇总187trace矩阵、集中修复输入和匹配repair卡。本轮五件及归档保留为r001原件。

## 精确候选

- 归档为 `production-candidate-source-r001.tar.gz`，SHA-256为 `ddac9fa8f4d8bb89dc69f6f888c2188d8ba1fd699f6f0c09e5f32a6d3c1a2053`。
- 归档含2334份生产源码，为原2331份加三个局部模块。完整指纹为 `ea61e7468811a2a277570f68e74e1973ae22778b792c2d33f13dc5f29fc9ff07`，逐文件摘要见 `production-source-manifest-r001.json`。
- 28条生产写域实际修改22条，其中19条为既有文件、3条为新增模块。另六条工作树字节与写前基线匹配。28条Git index记录与写前基线逐项匹配。
- `candidate-r001.diff` 记录写前工作树原件到本候选的完整2935行统一diff。写前原件、既有S047/S048修改及Git状态来自 `production-baseline-r001.json` 与可靠归档，核对见 `baseline-bindings.json`。
- `candidate-files.json` 为28条候选路径、before/after摘要、模式、归档和源指纹的当前绑定。`results.json` 记录真实验证层、命令、结果与限制。`finding-dispositions.json` 逐项记录CR/QAC及候选发现。

## 已落实的调用链

能力纯函数集中现有library到五renderer family的规则。FilterPasteRenderer继续拥有真实组件映射。wrapper沿原请求、查询、response身份验证、renderer.prepare和metadata校验进入局部coordinator。

coordinator在准备阶段预分配候选字段与每一步同步投影，采用阶段执行窄journal。journal逐键记录旧引用、自有键存在性及拟写后值。同步局部descriptor记录直接赋值与ABA，浅层Vue watcher补充逐键观察，wrapper原deep投影继续观察文档及context变化。每项实际前向完成均核键与值，失败后逆序尝试仍属本次的项，同键外写保留其真实终态。补偿的持久字段实际前后差异在finally中观察，覆盖setter已写入再throw。

owner通过实例私有token登记一次ownEditDelta，使用独立saveFactsVersion保护capture、sent、settle、ACK、unknown与scope事实。snapshot通过真实action传递可选第三参和预分配calc队列。节点插入前的数组根与候选数组根由operation持有，失败退役恢复原数组身份。成功结算后，旧资源和事件通知独立处理。

cleanup scope按资源职责登记有限项，同一项每轮至多一次、总计至多两次，running重入返回当前报告。first-party成功项随后只读。vendor明确进入后抛错记为partial_unknown，后续本地资源继续。候选handle与组件卸载共享相同scope，prepare失败和迟到资源也沿原scope退役。终态释放release callback，报告读取在终态转成标量快照。

G2 owned/legacy、地图ready桥与label、S2、picture-group及richtext均已连接相应局部scope。carousel按实际图实例捕获退役对象，resize timer与队列取消闭包按真实任务身份持有，slider按每次drag捕获独立监听回调，legend navigator恢复使用原patch身份比较，label保留本次退役RAF ID。

## 公共与内部接口兼容

| 接口 | 当前调用形式与读取入口 |
| --- | --- |
| requestMvpFilterPaste | 原 `{ok:true}` 或 `{ok:false,reason}` 结果与一次结算继续有效 |
| PreparedFilterPaste.dispose | 可返回CleanupReport，原忽略返回值的调用方继续有效 |
| G2RenderScope.dispose | 继续返回Error数组，报告通过同scope的 `cleanupReport()` 读取 |
| 组件与legacy cleanup callback | 支持返回报告，带 `cleanupReport()` 的callback供同owner读取子项 |
| owner / dvMain.withFilterPasteDocumentEdit | callback接收opaque token与 `isOwnerCurrent()`，返回value及同步采用/补偿事实，入口返回owner恢复判定 |
| markDocumentEdited / markQuerySingleSelectDocumentEdited | 无参调用登记外部编辑，可选token只服务本次内部own mark |
| snapshot.recordSnapshotCache | 原两参调用继续有效，第三可选参仅供当前内部token链 |
| Clipboard与receiver通知 | 本次开始时快照有界迭代，新增订阅下一次收到，本次快照中的退订者仍收到本次通知，按已审NOTIFY-SNAPSHOT案例执行 |
| Carousel.enqueueResize | 原调用方可忽略新增返回值，当前G2 owner使用返回的任务身份取消闭包 |

通知当前两个真实订阅者均位于 `useChartFilterCopyMvp.ts`，回调增加局部changed ref。snapshot两参调用、无参mark与现有G2 Error数组调用方的查阅均沿真实源码完成，后续独立验证需复核完整接线。

## 同步descriptor的具体范围

真实journal字段包括canonical view的customFilter、calParams、curFields、pageInfo，element.propValue的innerType与render，Store各图表ID下的request/data/origin/pure/instance值，binding/current、chartExtRequest、active key、component与nodes的Ref.value，snapshot calc队列和times，以及局部operation accessor。

Pinia顶层字段通过公开 `$state` 定位实际写入。可配置data键保留原enumerable和读值，自定义get/set转调原函数并透传throw，Ref.value转调原prototype setter及其dep语义，临时own accessor最终删除。缺键仅临近所属step安装，前向再核旧存在性与原值，终态保留缺键和own undefined区别。原descriptor及最终实际值在finally逐项恢复。外部delete或redefine保留外部形态。

同步采用期间，缺键临时accessor会短时使hasOwn为true。root已依据原JSON/Pinia持久字段族及原终态要求确认该局部实现选择。non-configurable writable属性沿原写行为和浅watch路径，较早watcher合并ABA的额外记录保证限于上述可配置实际键族。是否有正常产品入口生成额外descriptor形态仍归最终独立source复核。

真实保存入口canvasUtils先JSON roundTrip后调用captureSave。自验已直接运行真实captureSave，确认采用中的临时文档可被该路径正常捕获，补偿后原descriptor恢复。该模块对照尚未代替完整wrapper保存重开。

## 实际验证

| 验证 | 结果与证据层 |
| --- | --- |
| 写前28路径、HEAD、原件归档核对 | 全部匹配，见baseline-bindings.json |
| 恢复后14项核心自验 | 实际exit0，见core-selfcheck-r011.stdout.log，使用真实Vue、Pinia、owner及captureSave模块 |
| 22路径SFC与TS语法 | 实际exit0，见syntax-r003.json，层级为compileScript与esbuild语法 |
| 22路径定向ESLint | 实际exit0、0 error、0 warning，见eslint-r003.json及对应command |
| cleanup/capability/coordinator/G2 attempt精确入口严格类型 | 最终绑定实际exit0，见core-only-r004和type-check-final-r001.json |
| 连owner的精确入口严格类型 | 实际exit2，只有CryptoJS声明及既有delete operand两项，冻结原owner与完整纯依赖图复现相同两项，见owner-before-types-r003 |
| 原项目npm run ts:check | 实际exit2，被三个既有无lang=ts的SFC虚拟.vue.js触发TS6504阻断 |
| 探索性完整依赖图诊断 | 两次实际OOM/exit134，原日志保留在diagnostic-history，诊断输入复用过程仅作历史记录 |
| root固定核心六条原轨迹 | 6条execution ok、运行pass、exit0，见production-focused-execution-r003，来源为固定slice-r003核心加旧renderer基底 |
| root核心187trace矩阵 | 当前有75/76的owner额外mark真实问题。其余过程结果待root集中分源核对 |

完整新资源候选的733同身份GREEN、原回归、147slot运行观测、完整SFC语义类型、最终独立源约束审查及独立Validation继续待办。S053真实浏览器、保存重开、真实权限和数据库责任沿原合同保留。

## 排版失误与恢复

第二轮排版时，格式化子进程已yield但尚未结束，依赖步骤误读旧tmp格式输出，局部覆盖晚近修改。原旧输出、恢复脚本、已知来源及记录时点保存在 `format-recovery-r001`。核心从root已固定的slice-r003逐字节重建后补显式this类型，family通过已保全精确补丁恢复。随后使用唯一tmp目录和输入SHA校验串行应用定向排版，重新执行14自验、22路径语法与ESLint并生成完整候选归档。当前归档来源于该次恢复后重核字节。

## 后续交接

root消费这五件、完整diff及固定归档，完成核心矩阵分源核对，签发匹配的集中repair卡。下一Builder修复已确认owner额外mark后，须生成新候选与新绑定，保留本r001原件。测试Builder继续在独立14测试路径将真实API与147职责slot接线，并在稳定生产源上绑定实际执行。原三轮架构审查历史与全量验收分母继续由root维护。
