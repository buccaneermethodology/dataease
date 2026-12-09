# 旧 C2 桥紧凑输出修复交接

本轮提交旧 C2 桥的极小 I/O 修复候选，源码已停写。真实 executeEntry 使用原 120 秒、16MiB 默认限额完整捕获修后报告，error/signal 均为空，保留 50 映射、86 execution ok、32 pass、54 fail 和真实业务退出 1。独立 findings 与本修复的集中 Delta 核对继续由主流程安排，既有 CR/QAC/Session/Goal 状态保持。

## 准入与修前来源

任务卡 SHA 为 `4df52986b5030a5cd3fc21be4c691ac48435fdfcc351c3519fda7457ef4710a2`。开始前实际复验 card，并消费 runner-bridge-admission-r001，action 为 builder，target 为 `repo://dataease/SP-007/S049/test-harness/runner`。

主 Owner 已完成真实默认 54 的原始执行。首入口 bridge 因 ENOBUFS/SIGTERM 失败，其余旧 52 入口 exit 0，新第 54 完整 733 已结束。原 suite 第一条真实结果及摘要绑定保存在 `before-suite-first-entry.json`，原 suite 及历史结果保持原件。

主 Owner 随后从冻结 pack2 对旧桥直接流式捕获，实际 22.345224124961533 秒、stdout 17600525 字节、stderr 0、exit 1。该完整报告相对旧 16777216 字节上限多 823309 字节。主已诊断同一对象的紧凑输出为 8829885 字节。本 lane 直接复用该已完成的 before 运行，未重跑。来源及摘要见 before-source-bindings.json。

## 唯一源码差异

唯一变化文件为 `core/core-frontend/tests/c2-refresh-disposal/check.mjs`。最后一个 JSON.stringify 调用移除 null 和 2 两个参数，随后局部格式化。源码语义树核对得到恰好一个调用改变，去掉这两个参数后的原 AST 与新 AST 逐值相同。对象字段、字段顺序、退出语义及其余控制流程保持。

原桥 SHA 为 `ccf39045b08b1b3e61f2e7150343b988eb5786155b3888bcb61144df031a459c`，修后停写 SHA 为 `c1a681914932dd023e24b0845fa870d0c96220291b9f3052dd63b50bde6b3b1f`。前后八份摘要见 candidate-files.json，原件在 baseline，实际差异见 candidate.diff。其余七个 Runner 路径字节均保持，包括新 S049 专属限额、指纹、旧默认和 r005 重放依赖。

## 真实原默认捕获

本 lane 只运行一次修后 capture。check-default-capture.mjs 从当前 inventory 读取原首入口，并实际调用 executeEntry(entry, frontend)，没有传入第三参数或改写 entry。验证脚本 handle 37630 已回收，exit 0，桥进程真实 exit 1。

| 实际观察 | 结果 |
| --- | --- |
| argv | node tests/c2-refresh-disposal/check.mjs |
| cwd | /Users/xiaomei/Documents/projects/dataease/core/core-frontend |
| timeout / maxBuffer | 120000ms / 16777216 字节 |
| 耗时 | 23.024393458 秒 |
| stdout / stderr | 8829885 字节 / 0 字节 |
| error / error_code / signal | 均为空 |
| 完整 JSON.parse | 成功 |
| 当前版本与分母 | s049-v1，50 映射、86 轨迹 |
| 行为与执行 | 86 execution ok，32 pass、54 fail |
| 桥进程退出 | 1，保留当前业务失败 |

stdout SHA 为 `7fa4d23ec0152a0534edd7ba2cf1afa84e73f6786e3af7cca745050a3be764b7`。完整 stdout、stderr 保存在 logs/after-default，实际参数、字节、退出和摘要见 after-default-capture.json。本轮没有重复整 54、733、限额 59 控制或清单 84 调用。

## JSON 等价的精确范围

同一次 before 报告对象经过紧凑 JSON.stringify 后，JSON.parse 的全部字段、值和顺序严格相等，字节从 17600525 降为 8829885，没有删字段或删结果。结合仅移除缩进参数的 AST 同构，这是本次序列化修复的主等价证据。

两次独立真实运行的原始 JSON 分别保持原件。它们的 run_id、86 个 cleanup.temp 和 source_refs 数组装载顺序不同，原始对象不逐字相同。原始差异完整记录在 actual-run-differences.json。

仅在独立比较副本中替换 run_id 与每案 cleanup.temp 的运行身份占位，并对每案 source_refs 按完整记录排序后，其他所有字段逐值相等。闭合集合只覆盖这些已列的运行身份和来源排列，行为、资源、业务违例、清理事实及其他序列原样比较。初次比较探针只列 run_id，读回实际差异后补列 86 个 cleanup.temp，这项探针修正已写入 serialization-equivalence.json，未修改原始报告。

## 交付与验证

必需四件为 handoff.md、results.json、baseline-bindings.json 和 candidate-files.json，另附实际 diff、修前来源绑定、原 suite 失败、真实 capture、JSON/AST 等价和跨次运行差异。八路径源码包为 bridge-eight-paths-r001.tar.gz，SHA 为 `df8bee694ffe56f0723d0efdaef04ba4a339aa8e73d2a74a20da2ada84a881e6`。

定向 ESLint 与八路径 git diff --check 通过。2331 份已绑定生产源码和七份 r005 固定输入摘要漂移均为 0，其余七路径逐份与本轮原件相同。主/资源代码、生产、冻结 oracle、物化器、旧包及历史只读。本 lane 没有扩大旧 buffer/timeout，没有改变新限额或其他运行策略。

源码稳定 SHA 和修后真实 capture 结果已经发送 root 与主 Owner，当前无未结束 exec。后续把本修复与完整独立 findings 集中做 Delta 核对，原业务失败和生产准入判断继续保留其独立证据与授权边界。

## 交接材料语言检查

Closeout language verdict: passed（通过，仅记录本交接材料的中文标题、状态解释和固定字段检查。）

完整 Goal 与 Session 继续为 pending，中文含义为等待独立核对、后续修复授权与最终收尾绑定。本字段的检查范围仅为交接材料语言。
