# S047 独立实现前语义复审 r003

## 双裁决与适用范围

- **Design Freeze Validity：PASS（本次 S047 设计冻结有效）**。r001 的 R1–R3、r002 的 T1/T2 已在当前设计、案例和清单中落实；原 24 项与 11 QAC 分母、历史失败和后续 Session 责任未减少。
- **Implementation Entry Readiness：PASS（可进入匹配 execution admission，尚未授权绕过准入直接写代码）**。Builder 已有可实现的最小入口、固定案例身份和明确写范围，无须重新设计验收口径。
- **Overall Verdict：PASS（仅实现前设计/语义审查通过）**。本报告不代表 S047 修复通过、suite 全绿、产品功能通过或 DE-QUALITY-001 完成；不替代独立实现 Validation 与最终收尾。

审阅者：独立 semantic lane `/root/s047_pre_review`；时间：2026-11-11 01:48:14 UTC；snapshot：`SP007-S047-DESIGN-r003`。r001/r002 报告保持原字节，其失败结论继续描述旧版本的审阅时点。

## 输入绑定与窄复核

r003 卡已使用项目 `lane_task_card.py validate/render` 校验，canonical SHA-256：`21786538a318d2ec16e1e26ce9c30d984ddf07882371bdbb7f324915ca69c771`，结果 pass。沿用上轮完整原目标/源码阅读基线，本轮只扩读卡中的 delta 输入、实际参数解析和新增两文件的写前备份，不重做无变化的完整审查。

| 输入 | SHA-256 |
|---|---|
| design-r003.md | `814c17b48999132c0ba92beba9c4e5b94d49408330e48e2c6c0f6dfa3266bf33` |
| cases-r003.json | `88f17c78da2bf179697902621a44e27de5915b431b839f0a22ec2aff8de1eea4` |
| inventory-r003.json | `4653983a84d18272ee1ed9b26e923bf5f0d06b9ae5ea1517a63d3cc3a430ff66` |
| pre-review-r002.md | `113b1a245c1bc39865753dcb7d607ca9b65b0e0ebda075eb59dc8f54c54c0eb3` |
| baseline-extra-r003.json | `92c3ecda9150ebaa54d58347c4d1d8ce91e102a394a15f9707e709ab3c175dcf` |

只读差异检查确认：65 个生产文件清单与 r002 相同；56 个测试/harness 路径顺序和归属不变；21 个案例身份及预期不变。inventory 的实质入口变更仅为 types 和三个 owner 命令，另细分 historical_modes 并保留旧基线日志来源。新增两 harness 的当前字节、备份字节与 baseline-extra 摘要均一致。

## 阻断解除记录

| 问题 | 当前证据与结论 |
|---|---|
| T1：Node 直接执行类型文件 | types 的 entry_command 已改为 `node tests/quality/check-types.mjs`；r003 明确该入口实际调用 TypeScript 编译器，Node 原生 TS 仅执行运行测试。**已解除设计准入阻断**；该 runner 由 Builder 后续落地，当前不存在新文件不构成行为 RED，也不代表类型检查已经通过 |
| T2：三个 owner 当前入口缺参 | 三个 entry_command 均追加 `--mode`、`green` 两个参数；与三份脚本实际 `process.argv[2]/[3]` 解析一致。**已解除设计准入阻断** |
| T2：历史模式形式混淆 | owner 的历史 argv 为 `--mode red`；source-handler 实际接受 `--mode=red`；`--baseline` 只对明确解析且有冻结来源的脚本适用。已读源码确认两种 mode 形式确实不同，不以错误参数退出冒充可信 RED |
| r001 R1–R3 与 CR20 参数覆盖 | 三类纯 helper 污染负控、固定 49 Node+types 分母、实际干净候选重放、两 harness 并发/import 失败/同进程恢复要求均保留。无回退到 fixture 自断言、仅报可得性或进程退出代清理的替代证据 |

没有因要求“已通过设计”而提前要求 Builder 在设计阶段实现未来 runner，也没有把当前报告变成代码验收。

## 两处新增 harness 写范围

新增文件仅为 `tests/g2-render-ownership/component-check.mjs`、`tests/filter-copy-mvp-maps/check.mjs`。设计将其限定为先核对失败根因、必要时修显式替身/清理基础设施，归于 CR19/20；不允许改生产 src、删用例、修改业务期望、宽容 mock 吞新依赖。两份原字节已在新增 baseline 中保全。

这一范围是已授权可信回归入口任务的必要局部调整，没有扩成产品修复。g2 的未声明模块错误和 maps 的语义失败仍须区分“harness 陈旧”与“真实产品行为”；本预审不替 Builder 先认定其根因。若实际修改要改变业务预期或执行到生产源码，必须停止该分支并按设计 delta 路由，不以“修 harness”为理由实施。

旧参数基线 44/49 零退出、5 非零保持；三个缺参是调用错误，不是产品 RED。另两个失败不得因本次预审 PASS 被清零、漏跑或从当前分母排除。真产品失败继续非零、保留证据与原负责 Session 的独立裁决/修复责任，完整 Goal 最终回归不获豁免。S047 的基础设施判断和真实产品状态须分别记录，不能以忽略非零来制造 suite 全绿。

## 实现入口、顺序与验证交接

最小下一步为生成并验证绑定当前 Goal、完整合同、context、r003 design/pre-review、实际 topology 与精确 action/target 的 admission，再由独立 Builder 从类型入口开始，依次实现：真实 helper 观察/污染负控 → 两主 harness 的清理/并发/故障与未知 import 拒绝 → 两新增 harness 的有依据最小适配 → 固定清单 suite/退出码负控 → 干净候选重放。实现修改不得写回本次冻结输入。

独立 Validation 至少检查：类型正例和两个分别合法的品牌负例、定点品牌 mutation；同一检查对三类污染变体失败、正常失败案例实际观测为零；所有原 assertions 与生产导出/SFC 路径保留；两主 harness 的同进程 descriptor/实例恢复、并发临时目录隔离；49 个当前入口及 types 恰到达一次、遗漏/顺序/子失败可靠非零；重放字节来源与 SHA、显式依赖和必要地图源码/cases 可取得性。失败不得靠改预期消除，后端 jar/classes 不提升为随干净检出自带。

本次通过只解除设计入口阻断，不能据此更新任何 CR 为“已修复/已关闭”。S047 实际验证和收尾后仍按 S048→S049→S050→S051→S052→S053 推进；纯 helper/隔离组件/types/browser/后端/真实权限证据分别保留层级。后续看见单行状态时应读取“**S047 r003 设计预审通过，待匹配准入、实现及独立验证**”，不能压缩为“可信回归已验收”或“Goal 完成”。

本 lane 仅新增本报告；未改代码、测试或冻结输入，未运行产品构建/服务、未安装依赖，也未将任何未来实验写成已执行。
