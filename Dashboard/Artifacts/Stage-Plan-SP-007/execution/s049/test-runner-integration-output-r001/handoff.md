# S049 r005 重放输入整合交接

本轮提交 r005 实际读取依赖与干净候选副本的局部可得性候选。任务卡和准入已复验，89 个 case、733 条 trace、51 个 fixture 已在独立副本实际装载并核对 canonical 摘要。正式业务轨迹执行保持 0，完整当前 C2、真实默认 54 项、733 正式执行及后续生产准入仍由主流程继续核实。既有 CR/QAC/Session/Goal 状态保持，本轮未新增关闭。

## 准入与精确差异

任务卡 SHA 为 `c46f2a28638f8f63f12706740121b6654a9716a9287428eaa863e694b9286e6e`。开始前成功运行 lane_task_card validate，并消费 runner-integration-admission-r001，action 为 builder，target 为 `repo://dataease/SP-007/S049/test-harness/runner`。

原 Runner 八路径的前件保存在 `baseline/`，摘要见 `baseline-bindings.json`。本轮只有 replay-inputs-r001.json、create-replay.py 与 quality README 三文件有差异。run.mjs、check-runner.mjs、inventory-r001.json、C2 bridge 和其 README 保持原字节，原 timeout/buffer 保持。修后八路径摘要见 `candidate-files.json`，完整实际差异见 `candidate.diff`。

主/资源测试文件、生产源码、冻结 cases/物化器、历史包及 RV1/RV2 原件只读。当前完整候选包收录的主/资源源码身份按 `source-verification.json` 中的逐文件 SHA 绑定，后续变化需要新的候选身份。

## 读取链与新增依赖

沿当前 registry 与冻结 r005 物化器读取链核对后，七份固定依赖如下。cases-r005 的实际继承父包为 cases-r002，cases-r004 是 registry 保留核验的旧原件。

| 输入 | 实际作用 | 原清单情况 |
| --- | --- | --- |
| design-r003.md | registry 固定设计原件摘要 | 已有，保留 |
| cases-r004.json | registry 固定保留的上一版数据包摘要 | 已有，保留 |
| cases-r005.json | 当前纯物化输入 | 新增 |
| source-trace-r005.json | 当前来源绑定原件摘要 | 新增 |
| input-rebaseline-output-r001/materialize-r005.py | 当前冻结纯物化器 | 新增 |
| cases-r002.json | r005 parent_ref 的真实继承父包 | 已有，保留 |
| s048-final-count-readback-r001.json | registry 实际读取的 S048 最终计数及逐案 labels | 新增 |

修前用当前 registry 和旧清单已纳入的读取材料建立受控副本，真实 loadRegistry 首先因缺 cases-r005 退出 1，记录在 `old-input-dependency-red.json` 和对应 stderr。这个探针只用于定位旧清单的真实读取缺口。

新 `s049_r005_inputs_r001` 采用 `quality_replay_r005_inputs_v1`，整体规范化 SHA 为 `047c30814c2dbd96c081d040bbc299dd4518aa3458ab5190e9808884a253d54b`，固定于 create-replay.py，每份原件另绑 SHA。新组内部重复路径、未知 schema、遗漏、错误来源路径或声明 hash、实际原件缺失/漂移均明确失败。新旧组共享的设计/父包复用同份候选字节。旧 JSON 字段与输入组逐值保持，79 份旧显式输入相对原 r002 包逐份摘要漂移为 0。来源与错误规则见 `input-dependency-additions.json`。

## 派生 fixture 的生成核对

派生 fixtures-r001.json 由 frontend tests 扫描纳入，继续由主 Owner 维护。create-replay.py 在原树和复制后的候选树分别使用冻结 materialize-r005 执行 read_package、materialize 与 validate，按实际父输入重建派生对象的固定字段、51 份 fixture 值和逐 trace 绑定，再与实际 JSON 逐值比较。两次重建均匹配，派生文件 SHA 为 `57c9a9af95d659180700e6dc3985f83faae035916f7d1cba5a80fe536ca9d49b`。

冻结物化器仍报告 formal_traces_executed 为 0。该过程只核对数据与生成方式，未启动 renderer、业务请求或正式轨迹。

## 候选副本与真实装载

完整本轮归档为 `candidate-source-r001.tar.gz`，SHA 为 `124c545ed0389d906641827b50c2086998faec83fd7d822a5137dac7e031e11c`。归档含 2543 份唯一普通文件，成员集合、相对路径及每份 SHA 均与 `candidate-package-r001.json` 一致。副本中的同一批 2543 文件也已逐份核 SHA，只有显式 node_modules 依赖链接。

独立副本根为 `/private/tmp/dataease-s049-r005-replay-r001`。实际 registry 的 root 与该副本根一致，七份固定输入都是包内普通文件。Node 及明确已安装 node_modules 的版本/来源在 manifest 中明示，未安装依赖或启动服务。既有后端源码、case 与外部 jar/classes 说明沿原交付保留。

| 真实读取结果 | 数值或摘要 |
| --- | --- |
| case / trace / fixture | 89 / 733 / 51 |
| registry canonical SHA | `fc6397e94f7987168b47a1a628a69f403168cb48e91bd868dca99d30196d72c3` |
| fixtures canonical SHA | `24cdb97ce552b8e63df24b1a3f7350585cb85e16ed673ad521d699450b4f5e5e` |
| 正式业务轨迹执行 | 0 |
| S048 小文件最终读取 | 39 case / 184 顶层 subtrace / 184 labels |
| S048 小文件 SHA | `c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a` |

S048 registry 实际核对两个 39/184 最终记录的逐案 labels 一致性。本轮另核对 labels 汇总、subtrace 汇总及其声明的测试源码 SHA。使用的是固定读回材料，本轮未重跑 S048 全部业务案例，也未复制两个巨大 stdout。完整读取回证见 `registry-readback.json`。

## 已执行检查与清理

- 原树普通 Python、原树 -O、副本普通 Python和副本 -O 各执行同一组 19 类输入负控，全部拒绝。覆盖新组缺失/schema/重复/遗漏/hash、错误来源、实际父包/数据包/S048 读回缺失或漂移，以及派生 schema、值和 trace 绑定错误。完整记录见四份 input-validation/replay-input 报告与 verify-r005-inputs.py。
- 副本实际 runner 检查通过，quality 维护组 2/2 通过，符号链接 check-runner CLI 通过。既有返回 57/58、默认选择 54、原 52/53 顺序及冻结 hash、15 类清单变异与 12 种导入组合继续通过。完整默认 54 项没有执行。
- 原工作区三个 JS 文件定向 ESLint 通过，八路径 git diff --check 通过，八份候选行尾空白为 0。新 Python 检查通过显式 RuntimeError 失败，优化模式不会跳过这些检查。
- 2331 份已绑定生产源码与七份当前固定读取输入摘要漂移均为 0。源码及其固定输入回证保存在 source-verification.json。

负控临时树、受控旧清单副本与符号链接 CLI 临时目录均已清理，明确候选副本保留供下一次核对。首次模块检查产生的一份自有 Python cache 已清理，后续使用 -B，冻结物化器和原源码未被改写。

本轮不宣称包内 ESLint 配置已补齐，RV1 N02 的配置可得性边界保持。命令的 argv、cwd、退出状态、实际耗时和完整输出见 `command-results.json`、`results.json` 与 `logs/`。

## 主流程后续

Runner 源码已经稳定，主 Owner 可绑定本轮八路径与其正式测试树身份，冻结首个完整测量候选。完整 733 的真实耗时和输出大小应由实际运行得到，当前 120 秒默认及 buffer 保持。主/资源内存与 driver 缺口、完整当前 C2、真实默认 54 项、正式 733 的可信 RED 和独立验证继续保留原责任。本轮没有用局部 registry 装载或维护组通过替代这些执行。

## 交接材料语言检查

Closeout language verdict: passed（通过，仅记录本交接材料的中文标题、状态解释和固定字段检查。）

完整 Goal 与 Session 继续为 pending，中文含义为等待稳定整合包、完整执行、独立验证和最终收尾绑定。本字段的检查范围仅为交接材料语言。
