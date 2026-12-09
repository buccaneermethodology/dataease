# S049 筛选粘贴可靠性测试入口

## 冻结来源与执行分母

本入口消费 `Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/design-r003.md`、`cases-r005.json` 及其冻结纯物化器。`registry.mjs` 先核对原件摘要，再执行物化器并核对89个case、733条轨迹、51个fixture的身份与摘要。`fixtures-r001.json` 保存可重建的派生输入和逐轨迹绑定。

`cases-r004.json` 保留为演进谱系和对比输入。r005 的真实物化父输入为 `cases-r002.json`，SHA-256 为 `02003e36d1ea7a4dbd7e58d75c3b2b1aea31d79249fb20ef5b3d62e3f4d9924f`。冻结 r005 的 `parent_ref` 声明此摘要，原物化器在读取父输入时严格校验，正式重放包直接包含该父文件。

147个资源slot及50条历史c2案例的演进由资源子域消费。其中c2的32条正常轨迹与18个故障案例的三种场景形成86条当前轨迹。原回归入口及执行顺序由上层quality runner的版本契约管理。

## 运行方式

在 `core/core-frontend` 中执行以下命令。

```sh
node tests/quality/s049-paste-reliability/check.mjs
node tests/quality/s049-paste-reliability/check.mjs --case S049-ADOPT-W18
node tests/quality/s049-paste-reliability/check.mjs --case S049-ADOPT-W18 --trace S049-ADOPT-W18/after-write --output /tmp/s049-one-trace
```

默认入口按冻结顺序汇总733条轨迹。多轨迹执行为每条启动独立Node进程，汇总端核对返回的trace ID、fixture SHA、registry SHA和实际退出码。单条入口执行对应的真实调用链。`--output`目录包含进度和最终结果，未知、重复或缺少参数的选项会使入口失败。

每条结果分别记录合同、执行、行为和错误指纹。退出码0表示所选观察通过，退出码1表示已观察到业务断言失败或阶段类型结构缺口，退出码2表示装载、fixture、子进程、执行或源码摘要核对失败。完整有效RED的认定交由独立核对完成。

## 真实调用与观察

`harness.mjs` 在同一bundle中装载真实Vue、Pinia、dvMain、snapshot、user、clipboard、receiver、保存入口和原wrapper setup。候选通过真实request、receiver及原wrapper进入原FilterPasteRenderer setup，再由原renderer SFC创建和准备资源。旧renderer和候选使用独立SDK/DOM工厂，Store与Vue实例共享。

API响应、SDK、DOM尺寸、外围UI和身份缓存采用具名边界。SDK输入按封闭缺省字段和已绑定的原UiC234来源补齐。冻结fixture显式给出的值始终用于初态核对。完整实际prepare输入、补充键、来源摘要及输入摘要进入结果。缺字段和错误输入负控可以显式关闭补齐。

真实写入表达式前后的注入保留原表达式及返回值，同时记录生产来源SHA和唯一源码锚点。Store、snapshot和owner操作沿原入口执行。观察同时记录值、自有键、对象引用、当前画布、保存事实、编辑代次和实际清理次数。

初态的 `saveActive` 对应公开状态的 `saveAuthenticated`，`pending_count`、`unknown_count`分别对应pending与outcomeUnknown数量。无owner时的原始公开状态另行保存，规范化的false值用于冻结UNMANAGED行为条件。phase直接核对真实公开phase。错误初态进入fixture_state_gap。

## 定时、清理与故障控制

超时轨迹保存生产入口实际登记的毫秒数。测试使用显式时钟倍率缩短等待，S2保留原lodash debounce的实际调度过程。结果中的 `clock_scale` 与 `wall_clock_timing_claim` 标记该执行环境，定时配置与迟到结果的失活分别观察。

每次运行持有独立临时目录。finally负责卸载已登记组件、清理本次timer、恢复全局描述符、移除本次bundle的CommonJS父引用和缓存，并移除该Vue副本登记的全局setter。Pinia实例身份及清理后的Store集合进入清理报告。

`check-harness.mjs` 的受控子进程覆盖并发、未知import、装载、挂载、断言、清理、报告写入失败、指定退出码、缺fixture和轨迹遗漏、重复、未知。原始错误与清理错误分别保存。请求、Store及snapshot污染负控调用实际观察入口，并要求错误断言在子进程中产生非零退出码。

## 阶段类型与证据边界

`types-check.mjs` 为冻结设计的PasteAdoptionOutcome执行合法阶段、阶段混用及约束移除检查。生产阶段类型尚未存在时，实际TypeScript诊断归为type_structure_gap，行为保留not_observed。该结果独立于已执行的业务RED。

恢复自身异常轨迹先完成本分支前向写入，再注入主错误。当前生产恢复路径的可达性与二次补偿故障命中分别记录。二次故障尚未到达时，结果显式说明可观察到的恢复缺口及尚待执行的恢复行为。

本目录交付测试候选、未修生产基线观察及重放输入。生产准入、CR/QAC/Session状态和Goal结论由后续独立流程依据实际证据处理。
