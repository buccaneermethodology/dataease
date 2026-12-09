# S047 实现候选交接

当前交付为 **Builder candidate（实现候选）**，不是独立验收，也没有关闭 CR17–20 或 DE-QUALITY-001。原 Goal 的 24 项、11 QAC、7 Sessions 与既有延期责任保持。最终源码候选快照为 `SP007-S047-BUILDER-CANDIDATE-r003`；结果和 21 个案例逐项证据见 [results.json](results.json)，源码变更的逐份 SHA 见 [delivery-files-r003.json](delivery-files-r003.json)。

## 已落地修改与原因

| 范围 | 结果与当前证据上限 |
|---|---|
| CR17：纯 helper 副作用观察 | 原 fixture.expected 断言更名为 fixture schema 检查并原样保留。新增 `pure-observer.mjs` 把实际生产 helper 构建成 CJS，在 VM 调用真实导出；13 个失败输入实际请求/Store/snapshot 计数均为 0，并核对失败输出及输入不变。三个独立内存源变体在真实函数入口分别调用请求、Store、snapshot 端口，同一检查均检出禁止副作用。只证明该纯 helper 边界 |
| CR18：类型入口 | 重写类型见证，合法正例使用声明的 Verified 接口；两个负例分别只有 snapshot 或 binding 品牌不满足，valueState 有明确类型；另保留无关形态错误反例。`check-types.mjs` 使用 TypeScript 4.9.5 compiler API 实际编译该文件。分别在 compiler host 内去除单个品牌时，只有相应指令产生 TS2578，避免无关类型错遮掩 |
| CR19：完整当前回归入口 | 维护清单保留冻结原 56 源归属和顺序，49 Node + 1 types 默认运行；picture 三个 revision 的当前入口均在默认分母；三个 owner 显式 `--mode green`。追加两个当前基础设施合同检查，合计 52 个子入口。未知选项/分组、清单遗漏或换序、缺依赖、缺真实 fixture、子进程失败均可靠非零，失败后仍继续记录其余所选子项 |
| CR20：两主 harness | observation 固定 bundle 改成唯一目录；paste 也在自己的唯一目录加载 bundle。两者都提供可同进程导入的 `runHarness`，在 try/catch/finally 中保留主错误、逐实例卸载、恢复原全局 descriptor/删除原不存在属性、取消本轮 timeout/interval 并移除目录。实例在 mount 前登记。未知 mock 明确拒绝，不使用 `.vue`/`.svg` 通配或空后备 |
| G2 陈旧端口 | 原 `UNDECLARED_MODULE_DOUBLE` 源于当前 SFC 新增真实 `filter-paste-ready` 模块。现在编译实际该模块，并只提供明确 map-store 端口；未换成空模块或复制 ready 控制流，原组件断言保留 |
| 地图陈旧端口 | 原 `addHadListeners` 同时要求 synthetic `add` + `loaded`，与当前生产的 `loaded` + `error` ready 订阅不同。核对已安装 L7Plot `core/plot/index.js`：`onLayersLoaded()` 设置 loaded 并 emit loaded；`addToScene()` 调 attach，没有该 synthetic add。保留原 true 断言，把这个历史字段的测量改为调用 addToScene 前实际 loaded/error 均已登记。原默认地图检查从 308 pass/9 semantic failures 成为 317 pass/0 failures/0 execution errors，无生产或业务期望变化 |

两主 witness 函数用定点 `prettier-ignore` 保持既有断言主体的原排版，避免为嵌套异常边界重排上千行。新增工具和局部新增块按现有格式整理；最终定向 ESLint 零退出。

## 实际验证

- [最终干净重放结果](clean-replay-r003/results.json)：目录 `/private/tmp/dataease-s047-candidate-r003`，Node `v24.21.0`，52/52 子入口零退出；其中冻结原 49 Node + 1 types 各恰到达一次，再执行新增 2 个合同入口。逐项 stdout/stderr 均在同目录。r001/r002 重放记录保留，最终判读以 r003 为准。
- [类型聚焦结果](typecheck-r003.log)：实际 compiler 4.9.5；合法正例、两单独品牌负例、无关形态负例与两个单品牌 mutation 检出。
- 最终重放的 `query-text-single-select-value-state.test.ts.stdout` 保存实际 helper 的 13 输入、三个污染负控、实际计数 0，以及原 fixture 业务断言结果；不是单读 metafile 或 expected 值。
- 最终重放的 `tests_quality_check-harness.mjs.stdout` 保存两 harness 的 import 缺失、加载执行错误、mount 中途错误、cleanup 错误、未知 import 拒绝、同进程 descriptor 回读和各两进程并发。正常 observation 登记/卸载 8 个 app，paste 登记/卸载 66 个；所有临时目录清除。另有多资源 probe 证明第一个卸载错误不会跳过其余资源和 descriptor 恢复。
- [真实负控与恢复](replay-negative-results.json)：在 r002 独立副本移除真实 QueryText fixture，原 helper runner `ENOENT` 非零退出；在原 unit 入口断言之后添加退出码 7，总入口返回 1，全部 28 个 unit 仍到达，其他 27 项零退出。恢复后逐份核对 2,497 个文件 SHA。所涉 fixture 和 unit 入口在 r002/r003 字节相同，r003 随后完整重跑通过；没有改原工作区冻结字节。
- 最终 `check-runner.mjs` 还实际调用 CLI 验证 omission/order 清单非零，并验证缺包、未知 group/参数和子进程退出码传递。
- [原断言保留核对](assertion-preservation.json)：对修改前备份与实际候选提取 `assert.*` AST 多重集，原所有这类断言保留；G2 原有自定义断言由 diff 人工核对，没有删除或改期望。该 AST 检查只是 Builder 保全辅助，不替代独立语义复核。
- [源码边界核对](source-boundary-check.json)：原绑定 65 个生产源 SHA 全部未变；`git diff --check` 零退出；[最终 ESLint 日志](eslint-r003.log) 零退出。
- 卡片接收端先 validate/render，固定 SHA `b0f8fcb83deb619fdfb3e27f3b31f5d4ec14922da54ba7c2668f0ef7d611bc17`，准入 action `builder` / target `repo://dataease/SP-007/S047` 匹配；交接前再次 validate 仍 pass。未改变绑定 design/cases/inventory/admission 字节。

开发过程中确实出现过白名单漏声明、timer 所有权、formatter 改变类型指令行及样式检查失败，处理与证据限制见 [development-failures.json](development-failures.json)。原 `baseline-runs`、既有类型 RED、历史失败与冻结资料没有改写。

## 可取得的候选包与依赖

[候选源归档](candidate-source-r003.tar.gz) SHA-256：`76878636e8c7471646b28eedd821108cd33b75e1979c679631b0dda6bbacabf4`。

[候选完整 manifest](candidate-package-r003.json) 逐份绑定 2,497 个源码/fixture 字节、Git 跟踪/ignored 状态以及预备依赖。内容为 frontend src/tests/package/tsconfig 的候选字节、明确列出的实际读取 fixtures/contracts，以及 10 个必要后端源/case 输入；没有整包复制 Dashboard、业务配置、依赖二进制或生成产物。12 个新 quality 文件均在交付清单内。

独立目录只显式链接已安装 `node_modules` 作为包依赖。所有源码和 fixtures 来自候选字节本身；没有把原工作区作为 fixture 后备。重放命令、源码选择规则、archive 恢复和分组说明见 `core/core-frontend/tests/quality/README.md`。候选与主工作区的交付文件 SHA 已再次逐项核对。

后端包中保留 7 个实际生产 Java 源、现有 `SymbolicMapFilterRegression.java`、现有 Python runner 与 11-case JSON。Java/runner 当前 ignored/untracked 的事实被保留，归档提供其实际字节，没有改忽略规则或强制 Git 添加。既有 `CoreApplication.jar` 和 support classes 是明确预备构建产物，未塞进源码包，也未声称随干净 checkout 自带；manifest 给出 jar SHA 和逐类 support SHA，README 给出既有构建前提、runner 参数和 classpath 来源。

root 的 `../backend-baseline/summary-r001.json` 已记录另一路当前真实 Handler + 合成 H2 的 11/11 结果；本 lane 仅复核候选内所需源码/cases 可取得及依赖契约，没有把它升级为 S053 的数据库/Provider/真实权限验收。

## 独立验证与后续责任

请独立 Validation 以原 Goal、完整合同、r003 design/cases/inventory、实际 diff、候选源归档及最终 r003 日志为准，逐项检查 21 案例和原断言；尤其核对地图 ready 替身的最小适配、类型定点 mutation、清单完整性、同进程失败恢复以及候选包无原 fixture 后备。Builder 不提供任何独立 verdict，不回填 CR closed。

原 4 个 browser 源、1 个 support、原 S044 deferred 入口继续保留归属和明示执行边界；当前默认绿测不替代这些层级。没有安装依赖、连接现有业务服务、启动应用、提交、暂存或推送，没有改生产 src、冻结 cases/历史 fixtures、忽略规则或锁文件。

项目 Skill 的 maintained non-unit gate 变更要求 BDD Sync；本 Builder 卡没有 `tests/bdd/readable_cards/` 写范围，因此未越界写入。已向 root 明确交接该适用性/同步路由，供独立 Validation 和 Closure 处理。此文和 results 仅交付候选；Goal 的最终收尾、独立 review 与 Stop Gate 由 root 按全 24 项原顺序继续，不因本 lane 交接而终止。
