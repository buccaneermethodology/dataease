# S047：可信测试入口与harness修复设计

## 授权、目标与非目标

当前Goal DE-QUALITY-001已启动；本Session只处理CR17–20及全部24项基线，生产行为修复留S048后。scope为test源、quality工具、package scripts及本执行证据。禁止改生产src、冻结Dashboard fixtures/RED runner/原测试结果、依赖锁文件、历史快照或其他任务。基线已保存。

## 具体设计

1. CR17：现有fixture.expected自断言仅属于fixture schema检查；将命名/声明纠正，新增真正执行prepare的失败路径观察及纯模块无副作用依赖面的可验证约束。由于生产helper本为纯函数，不虚造Store/HTTP注入端口；使用实际输入getter/Proxy或受控全局观察的测试必须真正执行生产导出。可用esbuild metafile验证生产依赖图无外部/副作用端口，并用运行前后状态及调用计数证明范围；不能声称覆盖组件副作用。
2. CR18：建立独立最小类型tsconfig；合法正例使用声明的Verified接口类型；未品牌输入除了品牌外完全合法，字面量不widen；分别断言snapshot和binding。加入非品牌错误反例以区分类型规则。通过去掉目标品牌的临时mutation验证（不改生产）确认预期错误只来自目标约束；类型入口必须实际编译该文件，正例无类型错。
3. CR19：新增tests/quality作为当前回归入口；明确unit/component/types/browser/historical分组，package.json提供test:quality/test:quality:types及可选group参数。复用现有Node24原生TS和已安装依赖（若采用esbuild仅内存/独立tmp），不得安装新框架。默认覆盖原Goal当前维护的unit/component checks及types；历史baseline/多revision脚本列明归档不混入默认suite。运行缺依赖/fixture、未知选项或子进程失败必须非零；记录实际文件与环境，不将执行结果汇总冒充产品验收。
4. CR20：observation组件bundle使用唯一临时目录，放在可解析已安装包的位置并finally清理；未知mock import立即报错。两个harness统一保存、恢复实际改写的全局property descriptors并在finally卸载全部已挂实例；即使中途抛错也恢复。保持现有assertions和模拟端口边界；不将mock扩宽来求绿。禁止顶层process.exit使finally失效；baseline若需要退出用返回/exitCode封装保持清理。
5. 测试入口的fixtures必须记录可得性：扫描当前维护清单所读fixtures、源文件和必要local依赖，区分tracked与ignored。已有SymbolicMapFilterRegression/runner不属于前端默认suite，但需提供后端已有回归运行前提/源码/cases/jar/classes的可得性报告；本Session不改.gitignore、不自动git add，也不声称干净检出可运行尚未交付的本地文件。

## 反例、验证与验收

按cases-r001.json冻结身份执行可信RED（测试质量变更可验证旧入口对隔离/类型/退出码合同不满足，不用缺新文件当业务RED）；不存在可运行旧入口的新增基础设施先用契约反例验证再GREEN，不编造历史RED。当前Node为24.21，esbuild/Vue/Pinia/TS已装，Playwright前端本地缺失。浏览器组显式preflight并报告不可用，不能混为当前unit通过。

验收：实际生产helper失败输入输出且无修改；类型正反例+品牌mutation；两个harness各自通过并发执行及强制中途失败后的清理；现有assertions不删；suite失败传递和未知选项非零；默认当前检查+types有真实退出码日志；fixture/依赖跟踪报告+干净路径要求说明。保留其他Session失败为已发现未修复，不跳序在S047修生产。

## SGC与交接

claim最多test_bound，纯模块/隔离组件/类型证据各自分层，不能升真实权限/后端/浏览器或Goal完成。root作Design和Closure，独立Builder实现，独立Validation复核原目标与实际diff。修复不得修改本设计/cases/准入输入，发现需改由root新版本并重审。

## r002对独立预审R1–R3的修订（优先于r001技术举例）

R1：冻结S047-PURE-REQUEST-POLLUTION、STORE-POLLUTION、SNAPSHOT-POLLUTION三类独立负控。用实际helper源码构建CJS并在VM中执行实际导出；实际全局请求面计数/拒绝，Store/snapshot禁止依赖在受控require或esbuild解析边界计数/拒绝。VM只隔离副作用端口，不替换prepare，基线执行全部失败fixtures并实际观测为0。对同一源在内存加入请求、Store、snapshot调用（各自独立）作为负控，同一个检查必须检出并失败；不以metafile/输入不变单独代替。无实际import时也不新增产品接口；范围只到该纯helper，不冒充Pinia或组件验证。

R2：inventory-r002.json冻结原提交65生产+56测试/harness分母。当前49个Node入口逐一运行，加1个types；4个browser文件、1个support模块另列，line-stage唯一deferred入口保持原S044合同/预算并可显式执行。picture带revision的三个文件其无baseline参数仍执行当前生产，因此均纳入当前component，不靠文件名推定历史。historical指各入口的--baseline/--mode=red等冻结旧源变体，需单独显式调用，不混入当前成功统计。清单冻结入口argv/顺序和归类依据；Builder为新的quality工具追加版本化维护清单，不删除这56项；suite日志与必选清单对账每项恰执行一次。未知分组、遗漏入口、顺序违规、子进程失败/执行错误必须可靠失败。

R3：必须实际建立干净候选重放目录，输入仅允许交付inventory中字节及明确预备依赖（当前Node/已安装node_modules挂载，记录版本）；不通过相对路径偷用原工作区fixture。候选＝HEAD已跟踪源+本轮实际新增修改字节，不要求为验证擅自提交。frontend维护suite和types必须在该目录按文档执行，缺必要源/fixture则S047不关闭。用于重放的源码/fixtures列表和每份SHA必须记录，排除业务配置、证据wire或无关秘密，不能整包复制Dashboard。

后端已有地图Java/runner作为明确的ignored新增候选文件，在交付文件清单/干净重放包保留实际原字节（不改.gitignore、不git add），cases与生产依赖来源逐项绑定；jar/support-classes是明确预备构建产物，文档给现有构建/参数来源与版本哈希核对要求，不能称其随干净检出自带。S047验证前端执行和后端所需源码/cases可取得及classpath输入契约，不要求此阶段运行地图或生产数据库；S053仍评估实际后端运行和权限覆盖。必要源码无法通过完整候选交付可得时CR19/S047保持未关闭。

CR20：补PASTE-CONCURRENT、OBS-IMPORT-FAILURE、PASTE-IMPORT-FAILURE与两套同进程RESTORE独立身份。先保存descriptor、mount前登记所有app，finally尽力卸载每个实例且恢复原descriptor/删除原不存在属性、清理唯一临时目录；保持主失败并记录清理失败。验证需在失败后的同一JS进程读取恢复结果，不以进程退出当恢复证据；进程间并发证明临时文件隔离。两harness未知mock都必须显式拒绝，不泛化.vue/.svg路径。

## r003入口参数与基线修正

当前以inventory-r003.json为唯一冻结入口清单：types必须通过node tests/quality/check-types.mjs实际调用TypeScript编译器；三个saved-owner*.mjs入口显式--mode green。Node24原生TS仅用于执行运行测试，不算类型检查。baseline-runs保留旧参数44/49通过、5非零，3项为调用参数缺失，不解释为产品RED。

额外核对并允许修改tests/g2-render-ownership/component-check.mjs与tests/filter-copy-mvp-maps/check.mjs的显式替身/清理基础设施（归CR19/20），须先判断当前失败根因。不得删用例、改业务期望或用宽容mock吞新依赖；若是真实产品失败，不在S047修改生产，保留非零并由相应Session裁决/修复。S047的基础设施验证不以掩盖这些失败为通过条件；后续全Goal最终回归仍必须处理并完整对账。

历史argv按入口实际解析：三个saved-owner的RED为--mode red（两个参数），source-handler单独支持--mode=red；--baseline只用于源码明确解析且有冻结来源的入口。不能将错误参数导致的非零算可信RED。
