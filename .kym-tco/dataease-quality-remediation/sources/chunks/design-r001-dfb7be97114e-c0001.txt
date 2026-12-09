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
