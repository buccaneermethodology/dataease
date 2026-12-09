# S050 已授权S048维护源的精确版本绑定设计

本设计处理独立实现审查的 S050-V-B01。原S049 readback把S048检查源绑定到 `77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09`。获准在隔离复制Set加入query-json-data.ts后，当前源为 `e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc`。两个摘要均按raw_bytes计算，旧、新字节已实际核对，差异精确为在carrier路径之后插入一个helper路径行。

当前完整运行的独立事实为57入口中56通过，S049原733中732通过、1个执行错误，业务RED为0。唯一错误发生在 `S049-REGRESSION-S048/default` 的 `S048_SOURCE_DRIFT`。原S048自身39案已通过。独立Validation的五件来源已绑定，B01与本次设计一致。其N01重复关联残余沿非阻断后续候选保留，当前设计只处理维护源身份。

当前委派卡canonical_json摘要为 `e3564c10a6b185de910b79a765cafd4126d691122c45179b5eec8ef6cb88b876`，卡和workflow执行包均复验通过。本件沿同一DE-EXEC-S050设计身份进入第3/3轮窄Delta预审。原290身份、24 CR、11 QAC、七Session及业务oracle均沿其原版本承担验收责任。当前22现态前像与原设计包逐摘要保全，索引见source-binding-source-trace-r001.json。

真实消费链需要同时处理源检查和结果引用。registry.mjs严格读取固定的s048-final-count-readback-r001.json，校验其c48d10…摘要，从两个39案/184子轨迹结果建立原s048_regression对象。checkChild先执行真实S048子入口，再核39案、源SHA、case SHA、184子轨迹及逐案label。它目前把原registry.source放进source_refs，run随后重新读取这些路径的当前字节。只识别新SHA而继续返回旧source引用，仍会在最终读集核验中失败。

建议新增一个局部解析器 `tests/quality/s049-paste-reliability/s048-source-binding.mjs` 和一个相邻固定记录 `s048-source-evolution-r001.json`。记录只表达这一次演进，包含唯一S048路径、旧SHA、新SHA、固定readback、原字节、before manifest、一行patch、原Goal/启动authority及已存在的复制修复admission。记录完整raw_bytes SHA固定为 `2f99a7d1ff4efe971594d5298e5e7df4e8f492b2be425dcdfa71ec0e00e6bee1`。原件及授权出处均复用已存在文件。解析器核对固定来源关系，授权判断继续由原Goal和匹配准入承担。

解析器接口为 `resolveS048SourceBinding(root, registry.s048_regression)`。它保持父对象只读，返回实际source引用、source_refs和可解释的identity。输入source必须仍为唯一原路径及旧77f257…，readback路径和摘要必须仍为固定原件。原registry、materializer、derived fixture、readback及业务expected沿原字节消费。

| 实际源字节 | 处理规则与输出 |
| --- | --- |
| 原77f257… | 接受原身份s048-original，实际source仍为原路径及77f257…，返回原readback引用。解析器旧分支可独立于新演进记录识别原源 |
| 获准e15344… | 校验固定记录raw SHA及各原件raw SHA，从77f257…原字节中唯一carrier行之后插入固定helper行，要求重建字节与当前源完全相同，重建SHA为e15344…。返回实际e15344…source和全部来源引用 |
| 其它字节或父身份 | 以S048_SOURCE_DRIFT前缀拒绝。未知额外修改、错父SHA/路径、错record old/new/path、额外未登记mapping、缺记录、原件或授权出处漂移及符号链接均有冻结反例 |

返回identity保留parent_source与executed_source两个明确字段，parent_source继续描述旧77f257…，executed_source描述本次实际字节。新路径的source_refs只放实际e15344…，旧原件使用其自身Dashboard快照路径，避免同一路径出现旧、新两个SHA。记录和所有文件引用均按raw_bytes核算，source_refs可由现有run末段逐项回读。原失败指纹S048_SOURCE_DRIFT继续保留，细节后缀帮助定位拒绝原因。

建议在check.mjs原源断言位置调用解析器，原39案、case SHA、184子轨迹、逐案labels、失败数和case id检查保持其调用顺序。函数作用域保存解析结果，return.source_refs使用解析器返回的实际引用，observations追加s048_source_binding身份说明。其它trace返回分支保持现有接口。原CLI参数、trace id、child_argv、失败退出和89/733/147/51分母按原版本执行。

readTestSources的维护清单追加解析器、固定记录和负控入口三个文件，使正常worker的test_source_fingerprint覆盖实际新资产。解析器旧分支的源身份兼容与完整维护CLI的资产可得性分别适用。正式维护包继续交付完整清单。SB-002验证旧分支自身的记录独立性，原版完整检查及其历史输入沿原归档保留。

维护调用方扩散已核对如下。

| 入口或文件 | 当前职责和建议增量 |
| --- | --- |
| s049 registry.mjs | 固定readback、原source与39/184/labels父身份，保留原件 |
| s049 check.mjs 的checkChild | 使用固定解析器识别旧/新源，输出实际source_refs和独立父身份 |
| s049 check.mjs 的readTestSources及run | 清单纳入三份新维护文件，原source读集汇总和逐字节漂移拒绝继续执行 |
| s048 check.mjs | 保留已授权单行复制依赖，原39/184、九演进负控、历史RED继续由其原入口执行 |
| run.mjs、inventory及check-runner | 原路径/argv/顺序/版本及57默认入口，当前没有新的入口身份变更需求 |
| create-replay.py及replay-inputs | 追加独立source-binding输入组，源树和空复制树分别核固定输入与实际解析器；原S049 r005组和原S050290组保留 |
| quality README | 追加精确演进、负控命令及重放输入说明，保留原历史结果和来源 |

重放新增组建议为 `s050_s048_source_binding_inputs_r001`，schema为 `quality_replay_s050_s048_source_binding_v1`。组内容由本交付的replay-additions.json精确给出，沿现有工具模式固定组canonical SHA，组内每份文件固定raw SHA。必须交付旧source快照、before manifest、原patch、readback、authority/Goal/admission、冻结演进记录、当前三设计文件与intake，以及实际维护目录中的记录。前端tests扫描继续交付解析器和负控入口。

create-replay在源树和复制后树各调用实际解析器做短验证，核父身份、已登记版本及返回引用的实际SHA。该解析器只依赖Node内置库，因此复制后检查可放在现有node_modules链接之前。缺输入组、错误组身份、未知/重复路径、文件缺失、摘要漂移或实际维护记录缺失均非零退出。当前create-replay已有r005及S050独立组验证，可沿其文件集合及前后校验调用方式追加局部函数。

建议新增维护负控命令 `node tests/quality/s049-paste-reliability/check-s048-source-binding.mjs`，按冻结23个维护案例执行。三个正例为原版本、原版本无新记录、获准新版本。二十个定向拒绝案覆盖未知字节、第二处未登记修改、缺记录、错old/new/path、额外mapping、错父源SHA/路径、错readback SHA/路径、readback/原件/before manifest/patch/authority/Goal/admission字节漂移和源/原件符号链接。每个反例在唯一临时树修改自己的副本，匹配S048_SOURCE_DRIFT及具体细节，finally清理。

本轮的23案已实际执行，23/23满足冻结预期。输入及预期来自固定原件、单行diff与父合同，原registry和S048输入均未被修改。旧源、获准新源和每项坏变异均在自有临时树读取真实文件。所有拒绝均由目标断言产生，临时树已删除。

本轮还读取当前S049源断言的精确原文，在真实e15344…输入上观察到原S048_SOURCE_DRIFT，绑定了已有完整运行的独立失败来源。随后在自有候选模块中只替换该绑定消费、返回实际source引用及身份观察，使用外部真实模块URL保留当前registry和依赖模块的根目录，执行原 `executeTrace → checkChild → S048子进程`。子进程按原argv在当前frontend读取原输入，运行临时资源由原harness收尾。

候选函数链实际结果为contract=valid、execution=ok、behavior=pass，39案、184子轨迹及九演进负控均满足原检查；内部40案、creation regression和历史RED映射也由原QUALITY-EXTENSION路径核定。原registry仍冻结在77f257…且对象未变，实际source_refs中唯一S048路径为e15344…，全部返回引用逐项回读无漂移。完整row以actual-child-row.json.gz保存，同时给出压缩和未压缩raw SHA。

该最小证据覆盖自有候选函数链、固定解析器及真实子入口。常规CLI的完整source清单、实际维护目录的文件位置、新重放组整合和完整57/733，继续在匹配准入后的Builder及独立Validation运行。源码清单中的原22现态、原290包、原registry/fixtures/readback与历史运行已做交付末检。当前源码中的B01仍由下一阶段正式实现处理。

建议的实际写域共七个维护路径，分别为s049/check.mjs、三个新增s048-source-binding.mjs/s048-source-evolution-r001.json/check-s048-source-binding.mjs，以及quality/create-replay.py、replay-inputs-r001.json、README.md。生产七路径、S048已授权单行、原registry/fixtures/expected、原290、历史RED和状态文件为保护域。本轮写入仅三设计文件和source-binding-output-r001。后续Builder消费本件及独立第3轮预审，并由root冻结新准入后进入维护实现。

独立预审需要核对单行重建的唯一性、原readback父身份、新source_refs及末段回读的衔接、23个目标拒绝、真实39/184/9子入口和新重放组的可得性。N01及其它原义务沿既有责任继续。交齐本三件、probe索引、前像和交付清单后本lane停写。
