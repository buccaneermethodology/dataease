# 当前可信测试入口

当前主入口为 `run.mjs` 的 `s051-v1`，默认58个子入口：原52项、S048第53项、S049第54项、S050新增3项及S051新增1项。入口数量仅是执行清单；实际通过数以本次 `results.json` 为准。

本目录维护从 S047/CR17–20 延续至 S051 的测试基础设施。结果仅是实际执行的纯 helper、隔离组件、类型及 runner 证据，不等于真实浏览器、真实权限、后端供应商数据库或独立验收。

## S052 独立辅助工具入口

[S052维护说明](s052-tooling/README.md)汇总Python离线检查、严格RGBA模块、固定toy退出见证和标准Chrome两技术case，并链接各自独立有界证据。S052按独立目录/现有命令维护，尚未加入默认58清单；没有`--group s052`或S052 npm script。以下52/53/54/57及原56-source描述保留各历史版本含义，数量不是本轮通过数。原失败/来源与完整产品、DEV49、S053义务不因维护说明同步而改变。

## 当前主入口命令与基础设施

在 `core/core-frontend` 执行，前提为 Node 24 和既有安装的 `node_modules`。本入口不安装依赖、不启动服务。运行：

```sh
npm run test:quality
npm run test:quality:types
npm run test:quality:harness
npm run test:quality:runner
node tests/quality/run.mjs --group unit
node tests/quality/run.mjs --group component --output /private/tmp/quality-component-logs
```

S047 原52项基线逐一运行冻结原清单的 49 个 Node 入口和 1 个 TypeScript 编译入口，再运行新增的 2 个基础设施合同检查，共 52 个子入口；后续扩展组成上述当前58项。清单内原 56 个源码全部保留归属：49 Node、1 types、4 browser、1 support、1 原 S044 deferred。三个 picture revision 文件不带 baseline 时执行当前生产代码，因此都在当前默认分母。三个 saved-owner 使用 `--mode green` 两参数。子检查失败、缺依赖或 fixture、未知选项、清单遗漏/换序/命令改变均非零退出；错误结果不会被最后一个成功入口覆盖。输出目录可保存每项 stdout/stderr 与完整结果。源码/fixture 的 SHA 和可得性另见候选包 manifest。

`inventory-r001.json` 是从冻结 `inventory-r003.json` 建立的维护版本，保留原 56 项与来源摘要，并追加新工具/支持模块。`run.mjs` 固定原路径/分组/命令的有序 fingerprint，以及新增两个检查的 fingerprint。不得用新清单移除原分母。`check-types.mjs` 真正调用 TypeScript compiler API，不使用 Node 原生 TS 的执行代替类型检查；合法正例、仅 snapshot/binding 品牌不同的负例及无关形态负例均编译，并分别在内存去除一个品牌约束，要求只有对应 expect-error 变为 unused。

`pure-observer.mjs` 把实际 helper 构建成 CJS，在 VM 执行真实导出和全部失败 fixtures。输入在 VM 内创建，避免跨 realm 原型影响生产 JSON 检查。正常路径实际观察请求、Store、snapshot 为 0；同一检查必须拒绝三个内存源污染变体。原 fixture.expected 计数仅为 schema 断言，独立保留，不能当实际行为证据。

两个主 harness 的 `runHarness(options)` 可在同进程导入；CLI 失败为非零。唯一临时目录、挂载前登记 app、定时器归属、逐实例卸载、descriptor 恢复和目录删除在统一收尾中执行。主错误与 cleanup 错误分别保留。未知 mock `.vue`/`.svg` 或 observation 未声明 import 拒绝，不能用空对象后备。`check-harness.mjs` 覆盖真实 import 缺失、加载执行错误、挂载中途错误、cleanup 抛错、同进程 descriptor 回读和两进程并发；其中多资源 cleanup probe 另外证明首个卸载错误不跳过后续资源。

浏览器 4 源文件保留 `browser` 分组。显式 `--group browser` 检查 Playwright 能力后要求独立服务器/driver 流程，不启动环境，也不冒充浏览器已通过。`support` 是模块而非执行入口。`--group deferred` 可运行原 S044 的 line-stage 合同，原延期责任/失败预算保持。历史模式须按每个源码实际解析单独调用；owner 的 RED 是 `--mode red` 两参数，source-handler 为 `--mode=red`；`--baseline` 仅限源码明确支持且有冻结来源的入口。历史结果不混入默认通过数。

## 候选包与干净重放

`replay-inputs-r001.json` 列出实际当前检查读取的合成 fixtures/contracts 和必要后端输入。`trace-inputs.mjs` 仅帮助发现实际文件读取，不改变测试 oracle。`create-replay.py` 把 frontend src/tests/package/tsconfig 的当前交付字节、逐项 fixtures，以及后端已有源码/cases 写入全新目录和源码 tar.gz，逐份记录 SHA、Git 跟踪/ignored 状态；它不复制整个 Dashboard、不复制配置密钥、jar 或 node_modules。候选包记录创建时的实际源码；其中 tracked 源为 HEAD 字节加明确 Builder 候选改动；新/ignored 文件通过候选归档交付，不假称已在 Git 中。

例：在仓库根目录执行，三个输出位置应为新的任务自有路径；node_modules 是显式已安装依赖：

```sh
python3 core/core-frontend/tests/quality/create-replay.py --output /private/tmp/dataease-quality-replay --manifest-output /private/tmp/dataease-quality-package.json --archive-output /private/tmp/dataease-quality-source.tar.gz --node-modules "$PWD/core/core-frontend/node_modules"
cd /private/tmp/dataease-quality-replay/core/core-frontend
node tests/quality/run.mjs --output /private/tmp/dataease-quality-replay-logs
node tests/quality/check-types.mjs
```

从归档恢复时解压到空目录，校验 manifest 中每份 SHA，显式链接兼容的已安装 node_modules，然后执行同样命令。只挂载包依赖；fixtures 与源码必须来自候选包本身，不能通过相对路径偷用原工作区。可先移走候选副本中的所需 fixture，确认实际入口非零，再恢复原 SHA 字节；勿改原冻结 fixtures。

后端输入共 7 个当前生产 Java 源、现有 `SymbolicMapFilterRegression.java`、现有 Python runner 和 11-case JSON。后两源码目前 ignored/untracked，归档必须包含其实际字节，不能只写“本地存在”。runner 使用显式 `--case-file`、`--runtime-jar`、`--support-classes`、`--output-dir`；源码自身给出 javac/java classpath 和临时编译实现。jar 来自后端既有 `target/CoreApplication.jar`，support classes 来自既有 `target/classes`，均为预备构建产物，候选 manifest 列版本/哈希（classes 逐类 SHA），不宣称干净源码自带。在具备隔离开发依赖时，可按仓库 POM 的 standalone 构建流程准备父 POM、SDK、core 产物；完整构建含前端资源处理等副作用，S047 不执行安装或构建。实际后端运行前须核对 jar/classes 与源码版本、Java 21、runner 参数和 manifest 的 jar SHA；候选可得性不替代后端运行，更不替代 S053 的数据库/Provider/真实权限评估。

## S048 生命周期与保存扩展

原 56 个源条目、50 个当前检查及 2 个维护入口保持原顺序与 fingerprint。`extensions_r001` 追加 S048 的 1 个默认 component 入口，因此 `s048-v1` 阶段默认共53个入口（当前主入口为上述 `s051-v1` 的58项）。`node tests/quality/s048-lifecycle-save/check.mjs` 运行冻结的 39 案身份；request 是明确边界，真实生产 API wrapper、Pinia、snapshot、owner、canvasUtils 和从原 template AST 编译的确认按钮执行。它不证明浏览器保存重开、认证 header 的真实发送、数据库持久化或最终独立验收，后续由 S053 负责。

S048 历史原字节基线不随默认测试修改；`--baseline` 仅供治理工作区读取明确备份回放，不在干净候选包中充当隐藏依赖。默认及干净候选运行只读取已列出的四份冻结输入和合成 carrier fixture。新 harness 复用 `harness-scope.mjs`，未知导入 fail closed，临时目录和 mount/global/timer 按作用域清理。

S048 首轮独立复验后的维护矩阵继续使用原 39 个 case ID：先检查每个条件的公共 displayType/deType 类型，再做窄/普通分流；普通形态的额外字段保持兼容，窄 carrier 的未知字段仍拒绝。保存错误按实际 request/local 阶段报告，scope 的旧 pending/unknown/ACK 与当前应用状态分开，覆盖五轴跨范围及同范围 ABA/乱序保护。

当前报告中 `RED` 仅表示断言失败。只有携带显式原按钮/实际保存终态证据的 `business_oracle_failure` 才作为本轮业务反例；结构缺项、未分类 witness 断言和执行错误分开，不能从 ctx 存在或 ERR_ASSERTION 推导全部历史案例均有可信业务 RED。历史报告和归档不重写。

## S049 runner 与重放增量

S049 阶段的 `runSuite()` 显式选择 `s049-v1`；当前主入口已显式选择 `s051-v1`。原 56-source 有序 fingerprint、maintenance hash 和 `extensions_r001` hash 保持冻结值，无参 `validateInventory(inventory)` 继续返回旧 56 加 S048 的 57 个源条目。`validateInventory(inventory, { version: 's049-v1' })` 校验 `extensions_r002` 的 schema、固定 hash、遗漏与跨原清单及维护项的重复路径，返回 58 个源条目。`s049-v1` 选中原52项、S048第53项和S049第54项，原路径、argv 与顺序保持。

`node tests/quality/check-runner.mjs` 独立验证上述规则，并实际创建非零、signal、timeout、缺可执行文件、缺依赖、缺 fixture 的子进程。`executeEntry` 保持原 120 秒默认 timeout，第三参数可显式传入 `{ timeoutMs }`，结果保留 exit、signal、error 和 error_code。`runRunnerTrace()` 是主 S049 入口调用的清单观察接口，四个清单负控逐个返回其实际对应谓词。S049 主入口的装载错误属于 execution_error，只有实际业务断言失败才能作为业务 RED。

新增重放输入包含 S049 冻结 design/cases/source-trace、父 cases、物化器、主入口源绑定和 S048 首版 cases，以及显式绑定的历史 C2 源码归档。frontend tests 的实际字节包含 ignored/untracked 新测试，逐文件记录 SHA 与 Git 归属。候选包同时列出显式 node_modules 的包版本与实际 package.json 来源路径。Python 检查通过明确异常失败，优化模式 `python3 -O` 保持同样检查。每次重放前重新生成候选包，以纳入当前测试源码。

在包根目录运行以下命令可先检查纯 runner 和冻结 registry，再按主测试包的就绪状态执行指定 case。实际全包结果应单独记录，入口数量只表示执行清单。

```sh
node core/core-frontend/tests/quality/check-runner.mjs
cd core/core-frontend
node tests/quality/s049-paste-reliability/check.mjs --case S049-RUNNER-VERSION
node tests/c2-refresh-disposal/check.mjs --version historical-r003
```

## Runner 兼容与导入维护检查

旧无参调用和显式 `s048-v1` 调用遇到已存在的 `extensions_r002` 时，使用与 `s049-v1` 相同的 schema、ID、hash、遗漏及跨原清单/维护项重复路径检查，成功返回仍为原 57 个源条目。真实旧输入未包含 `extensions_r002` 时，旧调用继续返回 57，新版调用明确拒绝缺少新扩展。维护检查对三个调用方式分别执行 28 类清单变异，同时核对原 52/53 顺序与旧冻结摘要。

`run.mjs` 导出 `isDirectExecution(moduleUrl, argv)`，两个可导入 runner 模块复用该入口判断。标准输入 `-`、eval 的空入口和不存在的调用者路径均作为导入处理，普通文件及符号链接直接执行保留原 CLI 行为。`check-runner.mjs` 实际从两个 cwd 使用 stdin、eval 与文件包装器导入两个模块，共 12 种组合。每次观测导出可用、唯一导入标记、0 次临时目录创建和 0 次子进程调用，并核对隔离临时目录无新增文件。文件/符号链接 CLI 的真实维护组执行另见本轮修复交接证据。

## r005 重放输入

`s049_r005_inputs_r001` 追加当前 registry 实际读取的七份固定输入，包括 design-r003、保留的 cases-r004、cases-r005、source-trace-r005、冻结 materialize-r005、实际继承父包 cases-r002 和 S048 最终计数读回。旧输入组与历史归档继续保留。新组使用 `quality_replay_r005_inputs_v1`，整体规范化 SHA 固定于 create-replay.py，每份原件另有固定 SHA。新组内部重复路径、未知 schema、遗漏或组内容变化、实际原件缺失或摘要变化均明确失败。新组与旧组重叠的 design/父包依赖会复用同份候选字节。

派生 `fixtures-r001.json` 继续由 tests 扫描纳入。create-replay.py 在原树与复制后的候选树中分别执行冻结 r005 纯物化器，读取其真实父包，核对 89 个 case、733 条 trace、51 个 fixture 以及两个 canonical SHA，再按固定字段重建派生对象并与实际 JSON 逐值比较。该检查覆盖生成方式、值和逐 trace 绑定，物化器的 `formal_traces_executed` 保持 0。manifest 的 `r005_dependency_validation` 分别保存原树与副本结果。

S048 使用固定 `s048-final-count-readback-r001.json`，其 SHA 为 `c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a`。真实 registry 从这份小文件核对两个最终记录的 39 案、184 个顶层 subtrace 与逐案 labels，不复制两个巨大 stdout。完整 733、默认 54 项和当前 C2 的执行、耗时和输出大小继续由主整合测量，本次输入整合保持原 timeout/buffer。


## 新 S049 入口的运行限额

首个完整 733 实测耗时 815.2524809160968 秒，stdout 为 138551982 字节。新 S049 extension 条目因此显式声明 `execution_limits`，timeout_ms 为 1200000，max_buffer_bytes 为 268435456，即 20 分钟与 256MiB。扩展指纹包含该元数据，schema、值类型、缺项、额外字段或篡改均进入三种清单调用的拒绝检查。原 52 项和 S048 第 53 项继续使用 120000ms 与 16777216 字节，向旧入口注入该元数据也会被拒绝。

`executeEntry` 的显式第三参数具有最高优先级，`timeoutMs` 保持兼容，`maxBufferBytes` 可显式覆盖缓冲大小。结果记录实际采用的 execution_limits。维护检查观察真正传给 spawnSync 的参数，并执行 59 个合成子进程控制。旧 53 项逐一核对旧默认，新配置成功收齐 17MiB stdout，旧默认触发 ENOBUFS。显式 30ms 和 1KiB 分别验证 timeout/buffer 覆盖与失败传播，同时保留 exit 7 和 SIGTERM 检查。这些合成控制核对 Runner 机制，完整默认 54 项和新包 733 由主 Owner 实际执行。


## S050 阶段入口、证据与重放（历史 s050-v1）

S050 新版本 `s050-v1` 在旧54项后追加三个入口，默认选择57项；`s048-v1`/`s049-v1`、原56源清单、52/53/54顺序与S049执行限额保留。`validateInventory` 的历史默认仍为 `s048-v1`，S050阶段主runner显式选择 `s050-v1`；当前主runner为 `s051-v1`。新增 `s050-query-types` 只参与新版本。runner自检覆盖追加组的遗漏、换序、命令篡改和三个入口的子失败传播。

在前端目录执行 `node tests/quality/s050-query-rebuild/check.mjs`、`node tests/quality/s050-query-observation/check.mjs`、`node tests/quality/s050-query-types/check.mjs`。第一入口覆盖冻结159函数、55兼容、7工具和4组合案，并重跑5个原fixture入口。第二入口直接消费60个冻结轨迹及5控制身份（含8次控制见证）：真实完整Select SFC隔离挂载，组件适配域、交集域及模型独立域分别判定，不能把组件事件适配等同模型全部identity。SDK/Store/UI/平台工具为显式mock，cascade-utils/componentUtils及新增内部helper按真实路径解析，未知import立即失败。每次挂载finally卸载、恢复descriptor、取消计时器并删除专属tmp。第三入口用TypeScript compiler API验证合法类型及只有目标契约非法的六个反例。stdout含argv、源码/fixture摘要、逐case结果及清理信息；不代表独立验收、浏览器视觉或服务器持久化。

重放输入新增独立 `s050_frozen_inputs_r001`，绑定r002 Design/cases/source-trace和两份fixture的原始字节及全部290稳定身份。create-replay在源树及空候选树分别复算，失败非零；不重写冻结expected，不从原工作区挂载fixture。原S049 r005物化、依赖前提及后端预备字节边界继续适用。新增正式入口可在空重放树使用相同argv执行。


## S050 S048精确源绑定及默认维护控制（历史阶段）

本S050阶段默认为57入口（当前s051-v1为58）；S049原733轨迹里的 `S049-REGRESSION-S048/default` 会先实际执行23个源绑定维护控制，成功后继续原S04839案、184子轨迹及九演进拒绝。单独定向执行 `node tests/quality/s049-paste-reliability/check.mjs --case S049-REGRESSION-S048 --trace S049-REGRESSION-S048/default`；手工控制入口为 `node tests/quality/s049-paste-reliability/check-s048-source-binding.mjs`。控制模块导入本身不执行；原inventory、CLI、案例ID、argv、限额和290/733/57分母不变。23控制及两路由集成见证另行计数。

实际维护解析器只识别唯一S048入口的原77f257…和获准e15344…两个raw字节版本。后一版本必须由固定演进record、原件、before manifest、patch和原授权出处核定，并从旧字节唯一插入helper行逐字节重建。record原始SHA固定，不允许通过重新格式化和改expected接受新字节。父registry/readback保持旧身份，observations分别记录parent_source和executed_source；source_refs只返回实际源码及其持久来源，临时变异目录不进入持久引用。

控制读取相邻实际维护helper字节作为UUT；3正例和20反例直接消费冻结source-binding-cases。合法new输入从旧原件及固定record重建。其默认执行结果放入observations.s048_source_binding_controls；失败为维护execution_error并沿原run可靠退出2，不当作业务RED。持久输入读取先于临时目录取得，mkdtemp之后的realpath和初始化都受finally保护；缺helper仍ENOENT且零目录残留。

重放独立组 `s050_s048_source_binding_inputs_r001` 固定13份原始字节和canonical组摘要。create-replay在源树及空候选树调用实际维护解析器、核实际source_refs与父对象不变；原r005及S050290组保留。源码读集包括新helper、固定record及控制入口。完整57/733、独立Validation及最终状态绑定仍须另外执行；上述定向证据不替代产品浏览器、持久化、权限或发布验证。

## S051 诊断成本维护（s051-v1）

当前默认 runner 在 `s050-v1` 的 57 个可执行入口之后追加一个 component 入口，共 58 个：

```sh
node tests/quality/s051-diagnostic-cost/check.mjs
node tests/quality/s051-diagnostic-cost/check.mjs --report=/tmp/s051-report.json
node tests/quality/check-runner.mjs
```

新增 `extensions_r004` 单独固定摘要、argv 和 240000ms/33554432byte 限额；旧 `s048-v1`、`s049-v1`、`s050-v1` 的选择、顺序、限额和 fingerprint 均保持。57/58 是版本化维护选择；原 56 来源、S049 的 733 traces、S050 的 290 以及 S048 的 39/184/九拒绝各有原分母，不以本次 12 个案例族或具体维护断言数代替。

入口绑定 S051 冻结 r003 Design/Cases/source-trace，C01 逐值保留原 fixture 与 4096×8/1000ms，同一真实 hook、Vue/Pinia 和当前 editor details 原片段由 compiler-dom 编译后执行。toggle 通过该真实模板事件进入 hook。平台 cache/route/字段目录/单调timer仍是显式测试 seam，custom renderer 不证明浏览器 details 原生事件兼容或生产性能。

维护覆盖 C01–C12：折叠/展开/close→open与关闭时 A→B→A；TTL截止及旧回调；全部冻结身份行及单侧扩散；U01–U17、12类成功同值、部分写异常；权限/source深层/字段/busy/receiver；防御副本；metadata失败/坏revision/恢复/两次重采样；DEV组合；卸载及资源会话；计数正负控；S049通知、positive、生命周期及query/发布后错误定向链；57→58入口。C11输出逐条旧 trace identity 和 fixture SHA，完整733交由全量维护统一执行。

`harness.mjs` 复用 S049 的真实模块 loader 及其 S048/Pinia/store/wrapper闭包。每条注入要求实际源锚点唯一，报告原 source SHA 与替换文本。observation getter读取克隆、producer成功capture、任何完整observation序列化、无payload小投影序列化、JSON片段组合、clipboard getter克隆分别计数。测试仅额外暴露 hook 内实际字段 refs；不 mock metadata 能力，也不改变业务 expected。DEV组合的 define 和 metadata故障均作为显式源码观测端口记录。

C10可分别执行 `--control=disconnect-observation_read_clone`、`--control=disconnect-response_capture_clone`、`--control=disconnect-diagnostic_serialize`、`--control=unknown-import`、`--control=load`、`--control=anchor`、`--control=cleanup`。每个受控故障必须退出2且 `execution_ok=false/classification=execution_failure`；主维护入口验证这些预期故障后恢复正常。原RED要求精确指纹 `FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION`，当前GREEN按相同输入与零oracle判定，不要求GREEN产生RED指纹。

`create-replay.py` 追加 `s051_frozen_inputs_r001` 的原字节与12族identity验证，在原源码/测试/真实静态loader依赖闭包外复制所需r003合同、r002同身份追溯与原RED结果。已有历史组不改摘要。重放只显式复用预先安装的node_modules；缺输入、摘要错、子进程非零和清理故障必须明确失败。

### S051 图片组实际调用方补齐

首轮独立验证的 `S051-V1-B01` 揭示图片组 `Attr.vue` 仍在关闭时无条件读取诊断。当前维护在同一个58入口版本内补齐该调用方，原 r003、203次结果记录（202个不同id）及48条原S049定向轨迹保持，新增四个图片组子案和两个负控分别输出为 `repair_results` 与 `repair_controls`。

harness 从两个实际 Vue SFC 的 script setup AST 提取 `useChartFilterCopyMvp` 调用、实际解构和别名，并执行该段解构后编译对应原 details 模板；图片组额外执行真实 `pictureView` computed，读取真实 Pinia `canvasViewInfo/curComponent` refs。测试不手工提供预设正确的open/toggle别名来绕过脚本接线。此观察仍是模板片段、真实hook及custom renderer，并非完整Attr SFC或浏览器。

图片组关闭接纳response后才开始受控Vue drain与1000ms窗口的判定，重型读取/序列化必须0/0，必要capture必须1，且pre不存在；窗口后的显式public getter验证完整4096×8响应仍可读。展开/修订/关闭修订/重开/稳定重开、卸载与会话clipboard所有权均单列结果。`--control=picture-gate` 和 `--control=picture-toggle` 每次仅断开当前实际模板的一项接线，必须以有效执行的目标断言失败拒绝，分类 `bounded_negative_control_assertion`、退出1；它们不替代首轮独立真实1/1反例，不把loader故障当业务RED。

重放新增独立 `s051_repair_frozen_inputs_r001` 分组，固定repair-cases、Attr原字节前像、原203/48独立结果及原图片组反例；既有S051五输入和所有更早历史组保持摘要。当前Attr源码由现有frontend源码闭包复制，来源和两套真实模板摘要由完整 `--report` 保存。仍不重复完整733长矩阵或宣称生产性能结果。
