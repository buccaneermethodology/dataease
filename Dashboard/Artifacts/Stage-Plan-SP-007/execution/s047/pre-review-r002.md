# S047 独立实现前语义复审 r002

## 双裁决

- **Design Freeze Validity：PASS WITH FINDINGS（范围、层级和原义务保全有效，仍有执行命令问题）**。r001 的 R1–R3 在设计层已实质修正，未发现删除原 24 项、11 QAC 或把测试证据提升为产品通过；该裁决不代表实现准入通过。
- **Implementation Entry Readiness：FAIL（T1/T2 冻结命令修正前不得进入 Builder）**。inventory 中 types 的执行命令仍绕过类型检查；三个 saved-owner 入口还缺必选的当前模式参数。
- **Overall Verdict：BLOCKED（本报告 T1/T2 实现入口阻断）**。修订清单并重新绑定/复核后可进入匹配的 execution admission，不需要再次请求整个 Goal 启动授权。本报告不判 S047 修复完成。

审阅者：独立 semantic lane `/root/s047_pre_review`；审阅时间：2026-11-11 01:42:55 UTC。上轮报告 `pre-review-r001.md` 保持原字节，原 FAIL 是其当时版本的结论，不被本报告回写。

## 卡、输入与检查范围

已使用 `lane_task_card.py validate/render` 校验 r002 卡，canonical SHA-256 为 `f16a8e9b946671ede504f312a8ee6b1cc55e9478ea3b6304bb6f20f791fcd09b`，结果 pass。沿用上轮完整原意/合同和源码阅读基线，复读 delta recipe，按新卡读取 design-r002、cases-r002、inventory-r002、type-red-r001，并核对原提交差异与当前文件字节。

| 输入 | SHA-256 |
|---|---|
| design-r002.md | `81daf490c63c7bb7502ef847337d153374a098c0cfd2836357ac4a8f9cd6ba3c` |
| cases-r002.json | `17ea9b22780fb470c8dbb9260dc70289c593c31339914b05390ef04e16a1041b` |
| inventory-r002.json | `6c27cf09367d05cbaa587e0720dbb97d535accf514f85c1b4929bb19cd90b2f1` |
| pre-review-r001.md | `6fc0597dbac9857fabbde93f0a65ca1675b404774ea72f85efbacf352e0d2cda` |
| type-red-r001.json | `6417a6169e16a40e89bcef5b4df5630328cf471bf2696032caf12d7e91d3eb53` |

只读核对结果：原提交 `becc2c6ea413157b00243b8bbc5d7b5242e5b96f` 相对父提交的 65 个生产代码、56 个测试代码/harness 路径，与新 inventory 的对应集合完全相同，无遗漏、额外路径或重复；全部列明源字节摘要与当前文件相符。56 项分组为 unit 28、component 21、types 1、browser 4、support 1、deferred 1，因此默认为 49 个 Node 运行入口加 1 个独立类型检查入口。21 个 cases 身份唯一，均有 expected_results。

本轮没有运行 suite、类型编译、产品构建或服务，没有安装依赖，也没有修改代码/测试/冻结输入。`type-red-r001.json` 是父任务提供的虚拟品牌 mutation RED 报告，记录原负例在去掉两个品牌后仍无 diagnostics；本 lane 读取其结果但没有重跑该实验，不把它称为本 lane 独立实现验收。

## 上轮阻断复核

| 上轮问题 | r002 实质修正 | 本轮裁决 |
|---|---|---|
| R1：CR-17 污染检出义务未冻结 | 三种独立污染负控；实际 helper 源编译 CJS 后执行真实导出；请求面计数/拒绝、Store/snapshot 禁止依赖边界；同一检查对正常失败 fixture 观测 0、对内存污染变体检出失败 | **设计缺口已解除**。VM 隔离端口不替换 prepare，不增加产品接口，不提升为真实 Pinia/组件无副作用 |
| R2：CR-19 当前回归分母不明确 | 完整 65/56 路径和摘要、逐入口分组/argv、顺序取冻结清单；49 当前 Node 入口+types；遗漏和顺序违规有独立反例 | **分母缺口已解除**。types 命令冲突另见 T1；不能按含 revision 的名字排除 picture 当前回归 |
| R3：报告替代干净检出验收 | 实际创建干净候选目录，输入限定为交付字节+明确预备依赖；前端 suite/types 必须实际执行；源码/fixture 逐 SHA；后端 ignored Java/runner 原字节进入候选交付并绑定 cases/来源；必要源不可得时不关闭 | **设计缺口已解除**。这些仍是未来验收条件，尚未证明实际可重放 |

“干净候选”明确定义为 HEAD 已跟踪字节加本轮候选新增/修改，验证可在提交前进行，不等于声称 Git 中已交付 ignored 文件。已安装 node_modules 可作为明确声明的预备依赖使用；重放不得由该依赖路径回读原工作区的业务源或 fixture。后端 jar/classes 明示为需准备的构建产物并记录来源/版本/摘要，不能说干净检出自带；本阶段验证源码/cases 可取得及 classpath 输入契约，S053 保留实际后端运行和权限覆盖评估，符合原阶段分工。

line-stage-construction 的唯一 deferred 项有原 S044 通用 Line/Carousel 构造异常及 LSC 未决/预算责任依据，Dashboard/Sessions 对 S044 明确“非当前 MVP 完成前置、原义务未验”。该入口仍可显式执行，不能用默认套件通过改判其通过。这里未新造延期项或重新清零历史预算。

CR20 也已补足两 harness 并发、import/load 失败和同进程恢复的独立身份；mount 前登记、逐实例尽力清理、恢复 descriptor/删除原不存在属性、保留主失败并记录清理失败、拒绝未知 `.vue/.svg` mock 的规则充分。具体清理执行质量由后续 Builder/Validation 验证，不再为本次设计准入增设其他治理附件。

## T1：类型条目的冻结命令仍然绕过编译检查（P1，阻断）

定位：`inventory-r002.json` 中 `tests/filter-copy-query-reference/query-text-single-select-value-state.typecheck.ts` 条目。

该条目的 disposition_reason 明确“必须经 tsc 执行编译时断言，不以 Node 跳过替代”，但 entry_command 为：

```json
["node", "tests/filter-copy-query-reference/query-text-single-select-value-state.typecheck.ts"]
```

设计同时要求冻结入口 argv 并核对每项恰执行一次。直接执行 Node 的原生 TS 路径不进行类型检查，无法证明正例合法、品牌负例有效、`@ts-expect-error` 在定点品牌弱化后失效；还可能先因模块解析失败而退出。两种情况都不能算该 types 条目到达并通过，原 CR-18 恰好要求避免这个替代。

最小修正只需新清单版本：将该条目命令指向明确的独立类型 runner，例如 `node tests/quality/check-types.mjs`，并要求其实际使用本地 TypeScript 编译器及最小 tsconfig/Compiler API 编译指定 typecheck 文件，执行合法正例、分离 snapshot/binding 的品牌负例及定点 mutation；或直接绑定正确的 tsc 命令。该入口可以由 Builder 在授权 tests/quality 下落地，不要求设计阶段先实现，也不要求修改生产接口。禁止把原 typecheck 文件直接交给 Node 后以零退出计作 types 通过。

root 已确认这是清单生成遗漏，准备新版本修正；口头修正不改变当前受审 r002 字节，因此本报告仍保留 FAIL。

## T2：三个当前入口缺必选模式参数，冻结命令到不了当前用例（P1，阻断）

父任务在本报告成稿期间补充 `baseline-runs/results.json` 及日志，本 lane 只读核对了结果和三个脚本的参数解析。49 个入口有 44 个零退出、5 个非零。其中以下三个入口的 r002 entry_command 没有参数，而源码明确从 `process.argv[2] === '--mode'` 读取下一项，并在缺省时拒绝执行：

- `tests/filter-copy-query-saved-canvas-owner-producer/saved-owner-producer-repair.test.mjs`，第 29、364 行；基线 stderr 为 `usage: --mode red|green`，退出 2。
- `tests/filter-copy-query-saved-canvas-owner-producer/saved-owner-producer.test.mjs`，第 29、322 行；同样 usage 错误，退出 2。
- `tests/filter-copy-query-saved-canvas-owner/saved-canvas-owner.test.mjs`，第 26、751 行；基线 stderr 为 `mode must be explicit: red or green`，退出 2。

最小修正：新 inventory 中这三个当前入口逐项追加两个独立 argv `--mode`、`green`，历史分组使用它们实际支持的 `--mode red` 形式。不能写成 `--mode=green`，不能把缺参退出 2 当可信 RED，也不需修改三份测试源码。历史模式说明中的 `--mode=red` 同样应改为实际参数序列。

另两个基线非零分别是 maps/check 的语义失败和 g2/component-check 的 `UNDECLARED_MODULE_DOUBLE: @/views/chart/components/js/panel/charts/map/filter-paste-ready`。日志说明需要继续核实，不在本审据此判定产品缺陷已复现、或自行把两入口排除当前分母。若 r003 为修复陈旧 harness 增加写范围，应版本化限定具体端口、原 assertions 保留、真实路径仍执行、禁止改生产；实际属于产品问题的失败继续非零并由后续负责 Session 独立处理。不得用宽容空 mock、放宽断言或删入口消除红灯。该补充是既有基线的执行发现，不是本 lane 重跑或新增实现验收。

## 实现阶梯与下游必须保留的边界

1. root 一次修正 T1/T2，生成新 inventory/design/cases 引用与卡摘要；独立窄复核通过后再生成匹配 admission。r001/r002 失败报告不覆盖。
2. Builder 从独立类型入口开始，继而落地实际 helper 的观察/污染负控、两 harness 的资源清理及故障验证、完整当前清单、干净候选重放和退出码负控。新 quality 工具追加版本化清单，不减少原 56 项。
3. 独立 Validation 核对实际交付、同身份 21 案例、原 assertions 保留、源/fixture 可得性与干净重放。设计中承诺执行不等于这些实验已通过；原案例尚未运行时状态仍为未验证。
4. S047 合法通过后才按原顺序进入 S048→S049→S050→S051→S052→S053。纯 helper 的污染防线不替代组件/Pinia；harness finally 不等于业务 cleanup 修复；当前组通过不等于 browser、后端 runtime、真实权限或全部 24 项通过。

本轮剩下 T1/T2 两类已定位的入口命令问题；R1–R3 的设计修复无须在本次预审中提前实现和验收。当前安全的压缩状态是“**S047 r002 范围及证据边界复核有效；类型命令及三个入口参数待修，Builder 准入未通过**”，不得写“测试修复完成”“S047通过”或“Goal完成”。
