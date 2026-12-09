# S049 Runner 八路径集中修复的独立增量复验

## 裁决和原始目标

**pass-with-findings（八路径修复候选有界通过，保留非阻断事项和完整阶段待证范围）。** 原独立发现 S049-RV1-F01、S049-RV1-F02 已通过相同反例和同类检查的独立复验，本轮八路径内未发现剩余阻断。Reviewer 为 `/root/s049_validator`，保持原独立来源。

本次任务卡 SHA 为 `8ce181766a75d77af1eebe52a9cdd68b9b1b999df1fca2dd3ae3823e2551a14e`，接收时实际验证通过。全部 37 份绑定来源摘要匹配。沿用首轮完整基线、原反例和原目标，当前检查对象为旧 r002 完整包加精确八路径覆盖层。原 24 CR、11 QAC、七 Session 和 S049 全部 733 轨迹责任保留，Scope Delta 为零，当前关闭集合仍为 10/24。

维护者现在可以继续消费修后的两个可导入模块和清单核验入口。现有新扩展在旧调用方式下也会受到核验，stdin 导入能取得导出并保持导入阶段无自检行为。本轮裁决覆盖这些实际修复及其维护入口。完整当前 C2、真实默认 54 项、完整 733、生产准入和 Session 最终收尾继续等待原流程的实际证据。

CG skipped: no CG input provided

## 读取清单和增量适用性

本轮读取原 review/findings/read-manifest、F01/F02 实际反例、原最终读回、修复 intake、handoff、dispositions、完整 candidate.diff、八路径前后记录、overlay manifest/archive 和 rebuild helper。现行源码三个改动文件的完整差异已核，另外五文件摘要相同。全部读取及摘要见 `read-manifest-r002.json`。

原用户意图、authority、completion-contract、当前 design-r003/cases-r004/source-trace-r004、治理规则和原独立报告的绑定摘要保持。本次变化集中在输入核验、模块入口判断和维护负控，没有新增产品 oracle、清理政策、生产写域或 Scope Delta。当前批准范围适用集中 Delta Review。仍在变化的主/资源测试包按后续实际范围重新建立其独立基线。

本轮独立编写解包与核对逻辑，先验证旧 r002 的全部 2536 份归档成员，再叠加八路径归档。逐文件确认八份修前 SHA、修后 SHA、Builder 保存基线、当前工作区字节，以及修后全部 2536 份文件。其余 2528 份字节属于原 r002。独立重建的完整 diff 与 Builder candidate.diff 字节相同。另实际调用 Builder 的 rebuild-overlay.py 重建第二份树，并用独立计算的预期摘要再次核验 2536 文件。

| 冻结来源 | SHA-256 |
| --- | --- |
| 旧 r002 完整归档，2536 文件 | `63abc4134b254dbb5d6d22ea2741ec8bae860ff96b7744f0f51b1e71e9f68615` |
| 旧 r002 manifest | `59f054b05fefb5230c97f35e78cadd31a4b59f75c935299ab4cda189728363d6` |
| 修后八路径归档 | `e8a89c11f6998e85cf6d15e1e631f2fb0dab1f8ed33d35d49df46049f5ff3276` |
| 修后 run.mjs | `061c8fbf8ee5b3cd6733cbfffa5f11a2b3a1ca64679c5cede2cbaf1499d8dbbd` |
| 修后 check-runner.mjs | `d1ba86804e9a09f368eed8eed2ee83fea3cbb8af6e729fed414129d44c33e4e0` |
| 修后 quality README | `9a15d5c66ecbbeb73530b6d5cf41b79651122a008fe57840096bfa2b4e8ffe30` |

来源、八文件明细与所有匹配结果见 source-audit-r002.json。2331 份当前生产源码独立读回漂移为零，记录于 production-readback-r002.json。

## 两项原发现的实际处置

### F01 已存在新扩展的旧调用核验

本轮从原 r002 真实模块重现首轮三个反例。未知 schema、命令/hash 漂移、追加原清单重复路径时，原无参调用均返回 57。相同三个变异进入修后的无参、显式 s048-v1、显式 s049-v1，九次调用全部以对应 fingerprint 拒绝。

随后独立构造 15 类变异，覆盖三种调用，共 45 次实际拒绝。检查包括顶层 schema、原分母遗漏/重排、旧扩展遗漏/缺失、maintenance 遗漏、新扩展 schema/hash/entries/ID/空集合，以及与原清单和 maintenance 的跨组重复路径。每次均核验真实异常及对应错误指纹。

修后实际控制流只在真实旧输入未包含 r002 时保留旧返回，存在 r002 时先统一核验，再返回相应版本视图。独立验证旧输入的无参和显式 s048-v1 均返回 57，新版缺新扩展拒绝，未知版本拒绝，合法当前输入无参返回 57、显式新版返回 58。旧 57 条返回内容和顺序与原 r002 相同。

维护入口另外再次执行其 15×3 负控。原 S048 `--case S048-QUALITY-EXTENSION` 在冻结树中单独实跑，实际 exit 0。该实际调用方继续观测 57 个源条目、末项为 S048，并执行原遗漏和子进程错误检查。其 stderr 含有该用例主动触发的 UNKNOWN_IMPORT 负控诊断，整体用例通过。

**F01 的本轮结论为 resolved_by_independent_delta（已由独立增量复验确认修复）。** 两个版本返回分支和现有实际调用方构成本轮同类核对范围，未发现同类遗漏。证据为 independent-observations-r002.json、logs/runner-file.stdout 及 s048-caller-result-r002.json。

### F02 标准输入和其他导入方式

本轮在原 r002 的两个模块上重新执行标准 stdin 导入，均实际 exit 1 并得到 ENOENT。修后两个模块使用同一个 isDirectExecution helper。独立检查空入口、stdin 占位、ENOENT 路径、ENOTDIR 路径、普通文件和符号链接六种情况，结果符合其当前接口用途。

独立执行两个模块×两个 cwd×stdin/eval/file 包装器的 12 种实际导入组合。每次核验唯一 JSON 标记和可用导出，并独立观测 mkdtemp、mkdir、writeFile、rm、spawn 调用均为 0，隔离 TMPDIR 中无新增文件。普通文件与符号链接直接 CLI 也分别执行成功，quality 组两次均实际 2/2。

八路径内同类入口完整核对得到 run.mjs 和 check-runner.mjs 两个共享 helper 的可导入入口，Python 标准主入口、C2 CLI-only 入口，以及四个 JSON/README 路径。首轮两个同型 guard 的残余已消除。当前主 lane 的 check.mjs 已静态观察到导入并使用同一 helper，其当时源码 SHA 单列于 family-and-followups-r002.json。本轮冻结树仍使用原 r002 主文件，当前主文件的实际集成行为继续由其所属包承担。

**F02 的本轮结论为 resolved_by_independent_delta（已由独立增量复验确认修复）。** 证据为 independent-observations-r002.json、文件/符号链接实际 CLI 日志和 family-and-followups-r002.json。

## 测试和维护入口执行

策略沿首轮原反例保持身份，先在旧包重现，再核修后行为，继续扩查同类调用和导入范围。测试设计将 source count、默认入口数量、实际维护组和业务分母分开观测。实际 argv、cwd、exit、耗时和完整 stdout/stderr 位于 command-results-r002.json、s048-caller-result-r002.json、独立探针及 logs。

| 检查 | 实际结果 |
| --- | --- |
| 旧 F01 三个反例 | 原 r002 无参调用均接受并返回 57，修后三种调用全部拒绝 |
| 独立清单负控 | 15 类×3 调用，45 次对应指纹拒绝 |
| 兼容与选择 | 旧输入 57、合法无参 57、显式新版 58，原 52 前缀及第 53 项精确，默认选择 54 |
| 独立导入观察 | 12/12，实际导出可用，五类自检副作用调用均为 0，隔离目录无残留 |
| helper 输入 | 六情境符合预期，含 ENOENT、ENOTDIR 和 symlink |
| check-runner 文件/符号链接 CLI | 两次 exit 0，维护自检报告 15 类变异、三调用和 12 导入组合 |
| quality 文件/符号链接 CLI | 两次实际 selected=2、passed=2，exit 0 |
| 子进程契约 | 维护入口实际观测 exit 7、SIGTERM、ETIMEDOUT、ENOENT、缺 esbuild 与缺 fixture，exit/signal/error 保留 |
| 类型入口 | compiler 4.9.5，合法正例/非法反例有效，两项单品牌变异被检测，exit 0 |
| 主版本 case | selected=1、executed=1、passed=1，execution_errors=0 |
| 主入口四个原清单负控 | 每次 1/1，通过对应实际谓词，均 exit 0 |
| 原 S048 实际调用方 | 单选 QUALITY-EXTENSION 用例 exit 0，保留原冻结断言 |
| Builder rebuild helper | 第二份重建 2536 文件独立 SHA 全匹配 |
| 新 helper 普通与 -O 负控 | 未知 schema 均 exit 1，输出目录不存在 |
| 定向 ESLint 与 diff | 原工作区相同 JS 字节 lint exit 0，八路径 diff 检查 exit 0 |

验证者首次 helper 单元探针以 `/var` 形式自行拼接 module URL，预期直接执行值与 Node 真实规范化的 `/private/var` import.meta.url 不一致，导致一次探针断言失败。随后按实际模块接口使用规范化 module URL，完整原反例、45 拒绝断言、12 导入组合和六个 helper 情境全部重跑通过。该修正只涉及验证者自有探针。

## 非阻断事项和完整阶段残余

**N01 继续由 root 在下一全包基线刷新台账摘要。** 当前 delivery_state 仍停留在“S049 设计、尚无 Builder 准入”的历史描述，repair-intake 已明确 owner 和下一动作。原 24 项分母、10 项关闭集合和当前 Session 边界一致，本轮没有新增状态晋升。

**N02 保留包内 ESLint 配置可得性说明。** 八路径 overlay 没有添加配置，交接明确在原工作区执行 lint。当前声明与实际执行一致。若后续声明包内独立 lint 可复现，再将必要配置和依赖纳入相应交付范围。

**G01/G02 继续属于完整 S049 阶段。** 首轮绑定旧 r001 的 54 个业务失败和旧 r002 的 86 个 C2 执行错误均保留各自原始来源。本轮八路径修复没有改变对应资源与主 harness 字节，当前窄 Delta 按授权复用其已审证据。统一当前 C2、真实默认 54 项、完整 733 和主/资源后续测试源的稳定新包继续待证。原 120 秒默认 timeout 保持，重型入口按后续完整实测处理。

完整浏览器、保存离开重开、DEV49、真实权限、数据库与原延期责任继续沿原 Goal 和 S053/S041–S046。它们保留原验收分母和 owner。Session 实际最终 closeout、BDD/Implementation Delta 和最新 Stop Gate 绑定由主流程继续完成。

## 范围、状态和知识边界

本轮未观察到原目标缩减、oracle 改写、旧历史覆盖或完成声明越界。八路径修复、源码包重建与执行记录均保留在执行证据目录。KB 无本轮新稳定产品知识晋升，当前 Dashboard 状态与原独立报告保持其实际时点。本轮输出只追加到 validation-runner-r002 及自有临时树。

所有预声明 Delta 维度均已执行或按原范围明确继承，当前八路径候选没有剩余 Builder 必修项。后续完整主/资源包和正式分母变化按实际依赖重新基线。本裁决可供主流程登记 F01/F02 的独立修复支持，完整测试阶段继续等待 G01/G02 和实际最终状态证据。

Closeout language verdict: passed（通过，仅记录本报告的语言检查）。
