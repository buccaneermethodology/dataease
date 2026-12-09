# S047 独立实现前语义预审 r001

## 双裁决与证据时点

- **Design Freeze Validity：FAIL（当前 r001 不宜完成设计冻结）**。授权、24 项原分母、生产/测试分层和声明上限基本清楚，但 CR-17 的污染检出义务、CR-19 的完整入口及干净检出义务没有完整进入本 Session 的可判定验收条件。
- **Implementation Entry Readiness：FAIL（先修设计/案例，再签发 Builder 准入）**。不能让 Builder 自选“当前检查”分母或自行决定哪些无副作用证明足够。本报告不授权代码写入。
- **Overall Verdict：BLOCKED（本设计版本实现准入阻断，可由设计修订解除）**。不是用户授权缺失，不需要重新征求启动整个 Goal 的许可；也不是修复 Goal 的最终验收结论。
- 审阅者：独立 semantic lane `/root/s047_pre_review`；审阅时间：2026-11-11 01:34:56 UTC；基线 HEAD：`b7edf94903f4b26d5124294ee51febb5ca1135a5`。
- 卡 `SP007-S047-PRE-REVIEW-r001` 已按父任务固定的 canonical SHA-256 `50ef41859340c2f00000c4e07feedcec4c2d75d132828a82bbbd0dfc05d7b3d1` 执行 validate 和 render，均成功。设计摘要为 `dfb7be97114e248a3ff5f8f7cfb3be4bc89604a549a21602f393bfc8d273572a`，cases 摘要为 `42bbe6b9c009b0e877cdbd0ca9b553bef0e12083066cddb96e740b18008cbf6e`。

本报告是实现前静态审查；尚无 Builder 交付、GREEN、独立实现 Validation 或最终 Gate。登记阶段的独立审阅不能替代本次实现准入。本 lane 仅新增本报告；未改产品、测试、历史 fixture、设计、cases 或其他冻结输入，未构建、启动服务或安装依赖。

## 读取与当前事实

已读取根 AGENTS、项目 SGE kernel、semantic-review recipe、写前保全规则及语义协议；execution Goal、authority、完整 completion-contract、context；原 goal、stage-plan、24 项 findings-ledger、instruction-assessment-r002；S047 design、cases、baseline；对应纯 helper、运行测试、类型文件、两个组件 harness、前端 tsconfig/package、picture 入口与 README、后端 SymbolicMap runner。24 项仍各有唯一负责 Session、均未关闭，执行 Goal 已明确覆盖原登记文件的旧 todo/暂不启动时点。

只读核实的环境：Node `v24.21.0`，前端可解析 esbuild `0.25.12`、Vue `3.5.35`、Pinia `2.3.1`、TypeScript `4.9.5`、compiler-sfc `3.5.44`；前端解析 `playwright` 返回 `MODULE_NOT_FOUND`。Node 原生 TS 可以作为方案基础；它不执行类型检查，也不自动解决所有扩展名/模块解析问题。无需新增测试框架。

纯 helper `query-text-single-select-value-state.ts` 当前没有 import，品牌是非导出的 unique symbol 属性，prepare 接受两个 Verified 身份和窄 valueState；它没有 Store/HTTP 注入接口。当前测试 165–174 行的 queryCount/storeWriteCount/snapshotWriteCount 的确读取 `fixture.expected`，这只证明 fixture 的预期内容。不能为补测试给产品虚造接口。

两个主前端 fixture 均已跟踪；不能把所有 Dashboard fixtures 一概称为不可检出。地图 Java 和 Python runner 则被 `.gitignore:43` 忽略且 `git ls-files` 无记录。后端 runner 28–40、57–59 行还依赖既有 jar、support classes、七个生产源文件和显式 cases；仅报告 Java/runner 存在不能证明可重建。

## 必须先修正的设计缺口

### R1：CR-17 的污染检出义务被较弱的结果观察替换（P1，阻断）

定位：completion-contract 189–194 行；design 第 9、19 行；cases 第 35 行。

完整合同要求“注入意外请求/Store/snapshot 写入时测试必须失败；正常路径实际观测为 0”。r001 只冻结“实际 prepare 失败输出、输入不变、证明范围明确”。getter/Proxy 可以观察访问或输入写入，但无法单独证明没有请求和其他写入；metafile 没有依赖也不能排除直接调用 `globalThis.fetch`，更不能把任意“无 external”解释为“依赖没有副作用”。后者可能已被 bundle 内联。

具体误用例：临时变体在返回失败前调用全局请求入口，同时维持原返回值和输入不变；按当前 cases 字面预期仍可能通过。这是对测试方案的反例，不声称生产代码已经这样做。

最小修正：保留现有 fixture schema 检查另命名；冻结真实导出的全部失败案例观察；给出有限、明确的生产依赖允许集合和实际存在的全局请求观察面，加载前安装、finally 恢复；将 Store/snapshot 的禁止依赖边界写成可验证规则。增加内存/临时副本的三类污染反例，分别证明请求调用、Store 依赖/写入、snapshot 依赖/写入会被同一检查拒绝。变体不是生产接口，也不伪称真实组件副作用；禁止通过测试 stub 替换 prepare。不能用“证明范围明确”删除原检出义务。

### R2：CR-19 没有冻结“当前检查全部到达”的分母（P1，阻断）

定位：design 第 11 行；cases 第 43–44 行；原 stage-plan 的 QAC-08。

当前目录有 picture `check.mjs`、`check-resource-ready.mjs` 与 r003/r004/r005，也有 maps 的 dot-loaded、guard-witness r002、query 的 saved-owner/rebind 等独立入口。按文件后缀或“多 revision 一律历史”选取，会漏掉仍维护的独有场景；按所有目录递归执行又可能把历史 RED 混进当前 suite。r001 没有给逐入口归属或固定判定依据，Builder 仍须自行设计验收分母。

最小修正：在新的设计/清单版本冻结本 Goal 相关入口的完整 inventory，逐项指定 current unit/component/types/browser 或 historical，以及 argv、依赖/fixture、运行顺序和排除/替代依据。不同 revision 的归档必须有场景覆盖依据，不能由名称推断。无需把不相关的整个仓库测试纳入。suite 用同一清单生成执行日志并核对每个必须入口恰好到达；补“遗漏入口/顺序违规明确失败”的反例，保留子进程自然非零与执行错误的区别。未来 S048 后新增用例以版本化清单追加，不缩原分母。

### R3：CR-19 的可得性报告不能代替干净检出验收（P1，阻断）

定位：completion-contract 207–213 行；design 第 13、19 行；cases 第 45 行。

“报告 tracked/ignored 和干净检出限制”是必要且诚实的诊断，但原合同还要求按文档执行干净检出、必要本地文件可取得。本设计把验收写成“报告+要求说明”，没有明确成功所需的交付/重建路径和验证方式。尤其 ignored 地图 Java/runner、jar/classes 不能因为前端默认组不运行它们，就视为已解决可得性要求。

最小修正：明确区分前端默认 suite 的干净目录运行证据与后端地图的源码/cases/依赖来源及可重建路径。干净目录须只由交付 inventory 的字节加显式预备依赖组成，不能借用现工作区未交付文件；不要求本审或 Builder擅自安装、连接真实库或强制 git add。若必要文件无法在授权写范围内形成完整可得路径，则该项报告为 unresolved，CR-19/S047 不得关闭，也不得据此宣布 S047 通过并跳入 S048。可以先形成可审查候选，但不能把诊断报告升级为合同完成。已有地图 H2 回归存在、其权限/Provider 边界及 S053 缺口评估责任继续保留。

## 实现时必须落到可观察证据的细节

这些是既有合同的具体化，不要求额外治理系统或扩大产品范围。

- **类型检查方案可行。** 正例可以使用 `declare const snapshot: VerifiedDesignValueSnapshot` 等编译期声明，不必虚造可运行认证工厂；普通 valueState 用显式类型或 `satisfies` 保持字面量窄类型。两个反例应各只去掉一个品牌，另一身份保持合法品牌；仅去掉目标 interface 的品牌成员做临时 mutation，不能连带删除 valueState 检查、改成 any 或直接删 `@ts-expect-error`。无关非法 valueState 反例在品牌弱化后仍应报错；正常编译需确实纳入该文件且正例无错。该设计不改变产品 opaque 边界。
- **cleanup 必须可在失败的同一 JS 进程内验证。** 子进程退出不能证明 descriptor 已恢复。记录原先不存在的属性，并删除新增 `window/document/__qobs*`；已有属性恢复完整 descriptor。observation 的 app 在 mount 后还等待 350ms，必须在 mount 前登记 app，使等待或初次 mounted 钩子抛错时也能收回。paste 的测试 app/fixture、closed 编译变体实例均需登记；卸载单个实例抛错时继续其余清理，最后保留原失败并报告 cleanup 失败。
- **并发与失败至少参数覆盖两套 harness。** 冻结 cases 目前只有 OBS-CONCURRENT 的显式名称，补 paste 对应参数或身份；错误点分别覆盖 bundle 写入后 import/load 失败、mount/中途断言失败、卸载失败。全局快照应在同进程 finally 完成后比对，临时目录可由外层进程核查。进程间并发证明文件隔离；不要求把固定全局 hook 的两个 harness 强行同进程并行执行。
- **未知 mock import 拒绝要覆盖两套 harness。** observation 48–53 行目前对未知 import 返回兜底 mock；paste 211、229 行按任意 `.vue/.svg` 返回通用替身同样可能吞掉新组件。按现有边界列明确允许集合，未知命名/default import 均应失败；不能为求绿将更多真实模块改成 mock。测试保留原 assertions 与真实 SFC/导出执行路径。
- 浏览器组可以显式 preflight 并非零报告缺能力；默认 unit/components/types 成功不等于浏览器通过。后续 Session 已知产品失败应真实记录，不能删用例求全绿；S047 自身测试基础设施准入与产品修复结果分别裁决，不能用全 suite 任意红/绿代替逐项判断。

## 最小安全切片、推进阶梯与后续归属

当前可做的最小动作是 root 创建 design/cases 的新版本并修 R1–R3，不改本次冻结字节；新卡重新绑定，独立复核差异，再生成匹配 admission。通过后，Builder 的最小实现切片是独立类型入口与两个合法品牌负例/定点 mutation，随后是纯 helper 观察与污染反例、两个 harness 资源包围、固定清单 suite、干净目录和负向退出码检查；每步保持旧 assertions 和失败记录。

| 缺口 | 当前设计作用 | 下一责任入口 | 所需证据 | 不得声明 |
|---|---|---|---|---|
| CR-17–20 测试可信度 | 目标有界，r001 验收不完整 | S047 新设计/独立 Builder/Validation | 同身份案例、污染/品牌 mutation、并发/故障/可得性 | 产品状态或浏览器已修复 |
| 快照/保存/确认 | 仅保留原分母 | S047 合法通过后 S048 | 实际 Pinia/组件/保存时序 | 纯 helper 已替代真实链路 |
| 粘贴与资源 | S047 仅修测试 harness | S049 | 真实生产发布/回滚/销毁观察 | harness finally 等于业务 cleanup 已修 |
| 重建、诊断、工具、集成 | 本次不实现 | 按原顺序 S050→S051→S052→S053 | 各自合同、完整 24/QAC 对账 | 本预审等于全 Goal 验收 |

## 压缩误读与使用边界

1. 未来只看到“可信测试入口已建立”便把默认 suite 通过当全部产品通过：状态必须写明“测试基础设施候选/有界验证”，保留浏览器、真实后端与后续 Session 的单独状态。
2. 看到“fixture 可得性已报告”便关闭 CR-19：必须分别记录“报告已交付”与“干净目录运行/必要材料可取得”，后者未满足时保持未关闭。
3. 看到“设计冻结通过/已有独立审阅”便立即运行 Builder：本 r001 两裁决均 FAIL；规划登记审阅无实现准入效力，新版本需重绑卡与 admission。
4. 看到“品牌 mutation 绿”便声称 provenance 真实认证：这里只验证编译器不接受缺品牌值，不能提升为运行认证或真实权限。

以上主要属于验收语义漂移/不可验证（S2/S5，位于 L5 验证面），修正应落在版本化设计、cases 与真实测试 gate；无需写入产品 canonical KB，也无需新增 Goal、注册表或治理 DSL。当前不能声明 S047 或 DE-QUALITY-001 完成；缺失的是上述合同补全及后续实现/独立验证证据。
