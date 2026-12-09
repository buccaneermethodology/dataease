# S049 Runner 八路径首轮独立验证

## 裁决与任务理解

本轮裁决为 **partial（部分核验成立，候选仍需修复）**。Reviewer 为 `/root/s049_validator`，独立于 Runner Builder。任务卡 SHA 为 `efeeb50f7f915ed3a88e3c138b438476f576cfeecc9c3b1fecc4003e25b1e9f0`，接收时验证通过，初始所有绑定来源摘要一致。

维护者需要保留原测试入口和历史证据，追加 S049 测试，并能从冻结源码包重建同一执行环境。当前 8 路径已经具备可重放候选字节，版本、清单选择、实际子进程失败传播和两种 C2 证据均取得独立观察。发现两项候选阻断，分别涉及旧调用遗漏新扩展核验，以及标准输入模式导入触发文件系统异常。完整测试阶段继续等待统一稳定包、真实默认 54 项和完整 733 轨迹证据。

原目标保留 24 CR、11 QAC、S047–S053 七个 Session，以及 DEV49、保存重开和原延期责任。当前唯一台账仍为累计 10/24，S049 的 CR05/07/11/13 均未关闭。Scope Delta 为零。本轮全部写入位于本验证目录及独立临时探针树。

CG skipped: no CG input provided

## 读取清单与证据完整性

逐文件摘要、读取层次、适用性和缺失项保存在 `read-manifest-r001.json`。任务卡所有来源的初始摘要复算见 `card-source-check-r001.json`，当前 8 文件、Builder 保存的 8 份基线、归档和完整 diff 的独立核对见 `source-audit-r001.json`。

| 证据面 | 本轮核对与边界 |
| --- | --- |
| 用户原意和当前授权 | 阅读 source-request、instruction-assessment-r002、原 Goal、execution Goal/authority/completion-contract，核对全部 24 项处置义务和 11 QAC，保持原始分母 |
| OPCM 与 Scope | completion-contract、24 项 ledger、stage-plan、runner-validation-scope 联合提供原义务映射及当前检查点，未另建第二台账 |
| 当前设计与冻结案例 | 阅读 design-r001/r002/r003、第三轮预审、机械读回和跨 lane 接口，解析 cases-r004 及实际父 cases-r002，独立运行冻结物化器，得到 89 case、733 trace、50 fixture、0 语义冲突 |
| 历史设计和探针 | 保留任务卡绑定的旧审查、来源和探针摘要关系。已被当前设计替代的历史探针主要作来源索引，本轮未重新验收其生产语义或任意 vendor adapter |
| Builder 交接 | 阅读 handoff、results、candidate-files、baseline-bindings、完整 candidate.diff、命令/负控/语言记录，独立复算全差异与 8 源码 |
| 实际源码包 | r002 的 2536 个文件逐份核 SHA，成员集合、唯一性、相对路径与 manifest 一致。r001 的 2535 个文件也逐份核 SHA 后独立执行 |
| Git 来源和依赖 | 独立核对 r002 全部 2536 条 tracked/ignored 元数据，差异 0，含 13 个 ignored、56 个 untracked 文件。Node 为 v24.21.0，依赖版本及 package.json 来源明确。既有 jar/classes 为显式外部依赖 |
| 生产基线 | 独立重新核对 Builder 绑定的 2331 份生产源码，漂移 0，记录于 production-readback-r001.json |
| Dashboard | 已读当前 Sessions/Big Ideas/README/Artifacts/execution README 和台账。Current_State.md、Stage_Plans.md 真实缺失，沿项目既有四分面与 stage-plan 读取，未声称有 Session registry 校验 |
| KB | 检查当前 kb/data 的职责及相关关键词，未发现本轮 Runner 需要晋升的新稳定产品知识。本轮执行证据保留在 Dashboard Artifacts |
| 交接语言 | Builder 实际 handoff 的语言 gate 独立重跑，结果见 language-check-r001.json。本验证报告也单独执行语言检查 |

初轮覆盖包括原目标、现行继承设计、当前 8 源码、完整 diff、冻结包、旧输入、父包、维护接口、命令与全部预声明 Runner 维度。完整 733 的每条生产行为 oracle、真实默认 54 项、当前仍在修改的主/资源新包及 Session 最终状态属于后续完整独立 RED 和收尾验证。本轮在这些维度保留待证状态。

## 阻断发现

### S049-RV1-F01 旧调用跳过已存在新扩展的核验

**P2，当前八路径候选阻断。** `run.mjs` 第 46 行在 `version === 's048-v1'` 时直接返回，schema、hash 和跨组重复路径检查位于其后。无参调用因此能接受已经存在但损坏的 `extensions_r002`。

继承设计的原要求十分具体。design-r002 第 103 行要求旧调用继续核验存在的新扩展，同时维持 57 个源条目返回值。design-r003 明确保留 r002 的 Runner 兼容设计。当前接口文档保留旧 57 返回值，也没有记录撤回此核验要求。上述要求可以同时满足。

独立负控分别把当前新扩展改成未知 schema、改变命令导致 hash 漂移、追加原清单的重复路径。三个无参调用均正常返回 57，相同输入在显式 s049-v1 调用中全部被正确拒绝。证据为 `legacy-extension-negative-r001.json`。这会让旧调用方的清单核验对坏的新扩展给出成功结果。正常新版 `runSuite()` 仍有其显式新版本校验。

Builder 应在旧返回分支之前核验已存在的 r002 扩展，并维持真实旧输入未含 r002 时的兼容性。无参返回仍为原 57 条，顺序和末项保持。新增维护负控同时调用无参/显式路径，覆盖 schema、hash、重复原清单/维护项、遗漏、未知版本，保留原 S048 冻结断言。两个公开版本返回分支构成本轮同类检查全集。

源码位置为 [run.mjs](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/run.mjs:46)，合同依据为 [design-r002.md](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/design-r002.md:103)。

### S049-RV1-F02 标准输入模式导入会执行错误的入口路径求值

**P2，当前八路径候选阻断。** 两个可导入模块在求值顶层 guard 时，对调用者的 `process.argv[1]` 直接执行 `realpathSync()`。Node 的标准输入入口 `node --input-type=module -` 会把该值设置为 `-`，导入模块立刻得到 `ENOENT`，实际导出无法使用。

独立从 `/private/tmp` 用标准 Node stdin 入口导入 `run.mjs`、导入 `check-runner.mjs`，两次均 exit 1，错误路径为 `/private/tmp/-`。文件导入及 `-e` 导入成功且未运行自检。为检查第二处同类残余，独立副本仅关闭 run.mjs 的直接执行 guard，再导入原字节 check-runner，仍在 check-runner 第 236 行得到同一错误。该隔离变异只用于暴露第二个 guard，原候选字节保持。

8 路径内完整穷举得到两个同型 guard。create-replay.py 使用标准 `__name__` 入口，C2 check 为 CLI-only 且没有模块导出，另外四个 JSON/README 路径没有执行 guard。当前主测试 `s049-paste-reliability/check.mjs` 第 183 行也存在同型表达式，属于主 lane 的具体提示，后续由其当前版本承担核对。该文件仍在变化，本轮没有替换冻结包。

run.mjs 的 guard 来自既有基线，本轮新增 check-runner 可导入导出用途并复制了同型 guard。Builder 应修复本轮两个可导入模块的入口判定，保证 stdin、eval、普通文件与符号链接直接执行按各自预期工作。增加实际 stdin 导入负控，观测正常退出、未启动 suite、未创建临时自检目录。现有文件模式自检继续运行。

证据为 `import-modes-r001.json`、`entry-guard-family-r001.json` 和对应完整日志。源码位置为 [run.mjs](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/run.mjs:184)、[check-runner.mjs](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/check-runner.mjs:236)。

## 完整阶段的已知缺口

### S049-RV1-G01 冻结 r002 当前 C2 的 86 个装载错误

独立复现 r002 当前 C2，50 个映射、86 条轨迹，全部 execution_verdict=error、behavior_verdict=not_observed，进程 exit 1。首个错误为资源 harness 的 `TypeError: (0 , pinia_1.createPinia) is not a function`。桥接器实际把该失败向上传播。

该项属于完整测试阶段的资源集成阻断。Runner 8 路径中的清单和子进程传播已分别取得观察。本轮没有因资源装载失败把所有 Runner 行为判成错误。修复责任在主/资源 lane，须使用新的稳定包重新执行并独立核对。

### S049-RV1-G02 真实默认 54 项与完整 733 的统一证据待补

本轮真实 `--group quality` 为 2/2，主版本 case 与四个清单负控分别为 1/1，均无 execution_error。另用真实 Runner 和冻结 inventory 驱动验证者自有的 54 个子进程探针，实际选中 54、顺序一致，第一项 exit 7、第二项 SIGTERM、其余 52 项正常，聚合退出为 1。

这项探针证明选择和聚合失败传播。完整真实默认 54 项和全部 733 轨迹执行仍待整合。旧 120 秒默认 timeout 被保留，正式重型入口需要由实际完整运行判断是否足够。当前原 S048 39/184、40 owner/7 shape/9 演进和原四负控保留完整回归责任。本轮没有单独重跑全部这些业务路径。

## 非阻断发现与残余

### S049-RV1-N01 台账摘要仍停留在设计时点

findings-ledger.json 的 delivery_state 仍含“当前 S049 设计，尚无 Builder 准入”，当前 Dashboard 与 test-entry-readiness 已进入正式测试实现。本轮未发现 CR/QAC 被提前关闭。建议 Orchestrator 在本阶段真实状态更新时修正这段摘要，保留原状态时间和审查记录。该项为执行索引新鲜度问题，当前两个代码阻断独立成立。

### S049-RV1-N02 冻结包内定向 ESLint 缺配置

在原样冻结包执行定向 ESLint 实际 exit 2，原包没有带入 ESLint 配置。随后在原工作区对已核 SHA 相同的三个 JS 源文件定向执行，实际 exit 0。现有重放文档要求测试重放，未承诺包内独立 lint，因此记为可得性边界。若后续把“包内 lint 可复现”写入验收声明，再补所需配置及依赖。失败日志与原树成功日志均保留。

### 残余来源与阶段风险

显式 node_modules、jar/classes 仍需预备且版本匹配。本轮未安装依赖或运行后端。SDK/DOM/editor doubles 的边界沿冻结设计保留。后续新主/资源源码、子进程策略或完整测试范围发生变化时，重新建立相应完整基线。当前两个修复若只影响输入核验和模块直接执行判定，可按真实变更做 Delta Review，并核对同类残余。未来实际准入继续取决于修复后的字节、完整证据和独立复验。

## 测试策略、设计与实际执行

策略按原目标、固定清单、真实进程、源码包和历史来源建立证据链。分析先分清源条目 57/58、默认执行入口 54、原 52 前缀、S048 第 53 项、50 个 C2 历史身份和 86 条当前轨迹。设计包括有效输入、缺失/未知/重复/漂移负控、非零/信号/超时/缺依赖、不同 cwd、普通/优化 Python、当前和历史两种 C2 来源。执行记录于 command-results-r001.json、replay-results-r001.json、runner-observations-r001.json 和完整 logs。

| 核对维度 | 实际结果 |
| --- | --- |
| 8 当前字节与基线/diff | 8/8 与 candidate-files 及 r002 对应记录相同，独立重建完整 diff 与 Builder candidate.diff 字节相同 |
| 清单版本和固定摘要 | 无参 57，显式 58，独立计算默认 54。maintenance、extensions_r001、extensions_r002 摘要匹配，旧 52/53 path/group/argv/顺序精确保留 |
| 新版清单负控 | 独立 10 类 schema/id/缺失/hash/重复/重排变异均拒绝，未知 version 拒绝。旧路径的新扩展三类变异形成 F01 |
| 子进程 | 实际 exit 7、SIGTERM、ETIMEDOUT、ENOENT 可执行文件、缺 esbuild、缺 fixture 均被维护自检观察，真实聚合探针继续运行全部 54 项并退出 1 |
| 导入与 cwd | 文件和 eval 导入未启动自检，包根与 /private/tmp 调用自检均 exit 0。stdin 导入形成 F02 |
| Python 普通及 -O | 有效输入分别成功重建 2536 文件，两个包与 r002 的全体源 SHA 相同，归档逐成员摘要核对通过。未知 schema 和缺历史输入在两种模式均非零，输出目录未生成 |
| 父包与历史输入 | 真正父包 cases-r002 缺失时主入口 exit 2，缺历史归档时历史入口 exit 2。每次恢复原字节并核 SHA |
| 历史 C2 | 绑定 S048 原归档，50/50，0 语义失败，0 执行错误，使用真实旧 runner/源码。唯一历史临时目录运行前后集合无新增残留 |
| 当前 C2 | 两份冻结包独立结果分列如下，失败完整日志均保留 |
| 语言和格式 | 原树定向 ESLint exit 0，8 路径 git diff --check exit 0。纯结构检查与实际运行记录分开保留 |

### 两份当前 C2 和历史源码身份

| 输入 | 完整归档 SHA-256 | 独立实际结果 |
| --- | --- | --- |
| r001，2535 文件 | `8a8137ef8862cc46d562deb664156b38103efc28d7c12669bb4200a391be6019` | 86 execution ok，32 pass，54 业务失败，exit 1 |
| r002，2536 文件 | `63abc4134b254dbb5d6d22ea2741ec8bae860ff96b7744f0f51b1e71e9f68615` | 86 execution error，86 not observed，exit 1 |
| historical-r003 所用 S048 原归档 | `2209f742d2b711d533483935e84e52d4813aba877fbe96c6c9a9d9f824e9629d` | 50/50，exit 0 |

r001 的 resource-harness SHA 为 `78ebd98d7e1c9f9dcf98d814c0afb5bb0b4d3652f1df284d44c969c216287ce8`，r002 为 `dc1cfb2bb36ab9b9d582b877b7c276fab0f7c4c31388513f7c51b34c44d2f016`。两者主 harness、registry 等也有各自版本，详细来源分列于 replay-integrity-r001.json。较早原树 stdout 自身 SHA 为 `10ee820d7d612480e03efdd47728a29010507eb2b8591d1d143a202072c1ad2d`，其中 35 个源码引用在两包中均匹配。本轮另外从原 r001 整包实际重现 54 条业务失败，保留了独立可重放的输入身份。

historical-r003 的旧 runner SHA 为 `1f4f0663d4a5a4028a25068fcf9bed4ad2609ccf5aa4e480f0af0b9dd2edfb44`，真实旧 ChartComponentG2Plot.vue SHA 为 `9d2f6852f1d419064f9d9b434ddefb72dce6919f24f14fe0f1f858fb775bd71a`，运行前后相同。新工作区资源文件没有进入这次历史执行。

### 验证者探针的两次修正

首次合成 54 子进程探针只按 source path 写入脚本，遗漏 types 条目的实际 argv 目标 check-types.mjs，得到额外一个缺入口失败。修正为按实际 argv 创建探针后，实际结果为 2 个受控失败、52 个成功，原失败 stdout 保留。首次 Python 负控的验证者仓库路径多取了一层 parents，先在 node_modules 路径检查处失败。修正为真实仓库根后，普通和 -O 全部正负控执行完成，原始 stderr 保留。这两次问题来自验证者探针，未归因于 Builder 候选。

## 原目标、知识与执行状态审查

未观察到缩小原始分母或提前关闭 S049/Goal。原 Scope Delta 仍为空。Builder handoff 已保留 r002 C2 错误、完整 54/733 待证，以及主/资源所有者继续修复的事实。独立重放支持其中的有界执行陈述，两个 F 项需补充到下一轮交接。

本轮没有修改 KB 或当前 Dashboard 状态。Implementation Delta、BDD 当前正式测试变更和 Session 最终 closeout 均由主流程在完整测试包稳定后落实。本轮提前核对保存在独立证据目录，原 Goal/Session 的终态证据与 Stop Gate 继续由 Orchestrator 绑定。

当前发现涉及固定输入核验与模块加载出口，未发现需要新增产品政策或原 oracle 决策的变化。现行设计语义审查记录继续保留。若后续变更扩大到业务 oracle、清理政策、生产写域或范围，则按实际变化触发对应 Review。

## Builder 修复与下一次核对

1. 修 F01，保留无参 57 和显式 58 的返回契约，并对已存在的新扩展做统一核验。旧输入没有新扩展时保留旧兼容路径。增加两版本的实际变异负控。
2. 修 F02 的两个同型入口 guard，保留文件/符号链接 CLI 执行，并把 stdin/eval 导入、输出/临时目录观察纳入维护检查。主 lane 的 check.mjs 同型位置单独交其所有者核对。
3. 重新冻结修复后的 8 路径、完整 diff 和新候选包，保留 r001/r002 与本轮失败证据。提交 finding disposition、同类残余清单及真实命令，进入相应 Delta Review。
4. 主/资源 lane 继续 G01/G02 的原范围工作，完整稳定包按范围和依赖变化重新基线，取得可信 RED 与独立核对后评估生产准入。

本轮所有预声明 Runner 维度均已完成检查或明确记录阶段边界。当前不能声明完成；缺失证据为 F01/F02 修复后独立复验、稳定新包的当前 C2、真实默认 54 项和完整 733 的统一证据，以及后续 Session 收尾绑定；可选收束状态只能是 blocked/partial，不能是 pass/done。

Closeout language verdict: passed（通过，仅指本验证报告语言检查）。实际独立裁决保持 partial（部分核验）。
