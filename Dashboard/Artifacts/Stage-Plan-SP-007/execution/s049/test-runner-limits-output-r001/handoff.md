# S049 新入口运行限额交接

本轮按首完整实测和匹配准入，为新增 S049 入口提交显式限额候选。八路径已停写并通知主 Owner 冻结最终默认 54 包。主 Owner 后续真实默认 54、完整 RED 独立核对及生产准入判断继续待证，既有 CR/QAC/Session/Goal 状态保持。

## 任务与实测来源

任务卡 SHA 为 `5626b29fdec9a9113c2b23da10da25b2e087146357849bcc99f3494b70d1079f`。开始前实际复验 card，并消费 runner-limits-admission-r001，action 为 builder，target 为 `repo://dataease/SP-007/S049/test-harness/runner`。

首完整 733 由主 Owner 在独立 bd83 候选执行，实测耗时 815.2524809160968 秒，stdout 为 138551982 字节，stderr 为 0，实际 exit 2。root 已另行重新统计 stdout 字节和 SHA，并核对 2543 文件前后稳定。本轮读取并核对其绑定元数据一致性，未重跑该完整执行。

来源为 runtime-measurement-r001、full-733-r001/command.json 和 full-measurement-root-readback-r001。三份原件的路径、摘要、实际 argv/cwd、测量与配置依据见 `measurement-basis.json`。旧 timeout 120000ms 与 buffer 16777216 字节均小于该新入口的已观测需要。

## 配置与兼容

仅 inventory 的新 S049 扩展项新增 execution_limits，timeout_ms 为 1200000，max_buffer_bytes 为 268435456，即 20 分钟与 256MiB。值来自本轮授权的实测加明确余量，不把该配置表述为任意源码/环境的固定充分上限。

S049 扩展 fingerprint 更新为 `916a5ca69077ac9c51561bafc9bb0c98bf6c1b6ee2c3e2f7c72c72c85bc81bb9`。元数据必须具有明确对象形态、精确两字段及正 safe integer，缺项、额外字段、错误类型或合法形态中的数值篡改均被拒绝。原 entries、maintenance、extensions_r001 冻结 hash 和路径/分组/argv/顺序保持。向旧 entries 注入该执行元数据也被拒绝，防止从原 fingerprint 的命令投影之外改变旧默认。

无参调用与显式 s048-v1 继续在核验已存在新扩展后返回 57，真实旧输入缺 r002 的兼容分支保留。显式 s049-v1 返回 58，默认选择仍为 54，原 52 前缀及 S048 第 53 项保持。r005 重放输入、固定组 hash 和派生重建逻辑原字节保持。

executeEntry 使用显式第三参数优先，其次为条目配置，最后为原 120000ms/16777216 默认。现有 timeoutMs override 继续兼容，maxBufferBytes 提供对应显式 buffer override。结果记录有效 execution_limits。

## 已执行机制控制

控制在真实 executeEntry 路径执行，观察实际传给 spawnSync 的参数，并调用原 spawnSync 创建真实子进程。观察器在 finally 中恢复。限额专属控制共 59 个合成子进程，完整 stdout 读回保存在 `logs/limits-maintenance-initial.stdout`。

| 控制 | 实际观察 |
| --- | --- |
| 原 53 项逐一使用受控 argv | 53 次均传入 120000ms/16777216，输出 LEGACY_OK，exit 0 |
| 原默认输出边界 | 17MiB 输出触发 ENOBUFS |
| S049 配置的大输出 | 真正传入 1200000ms/268435456，完整收齐 17825792 字节，exit 0 |
| 新配置下非零与信号 | exit 7 和 SIGTERM 原样保留 |
| 显式 timeoutMs 为 30 | 实际传入 30ms，保留 256MiB buffer，触发 ETIMEDOUT |
| 显式 maxBufferBytes 为 1024 | 实际传入 1KiB，保留 1200000ms timeout，触发 ENOBUFS |

上述子进程使用合成 Node 命令，证明 Runner 参数和传播机制。它们没有执行业务版原 53 项或新完整 733。实际 argv、cwd、对应退出/错误、参数观察与汇总见 results.json 的 synthetic_child_commands 与 controls。

同一次维护检查对 28 类清单变异分别使用无参、显式 s048-v1、显式 s049-v1 调用，全部拒绝。包含限额 schema、缺项、错误类型、数值篡改与旧条目注入。原 12 种 stdin/eval/file 导入组合、缺依赖、缺 fixture、原错误传播与旧输入兼容继续通过，源码中的这些检查均保留。

## 执行终态与源码冻结

该维护命令为 `node core/core-frontend/tests/quality/check-runner.mjs`，从仓库根执行。exec handle 79398 已实际回收，exit 0。期间仅用显式小限额控制超时，没有等待完整 120 秒或 1200 秒时限，没有启动另一份完整 733。恢复后未重跑已完成 controls。

控制运行后仅对 run/check-runner 做定向 Prettier 格式化并补充 README。控制时的两个源码 SHA 与格式化后最终八路径 SHA 分别记录在 results.json 和 candidate-files.json。最终字节通过定向 ESLint，并已停写交主 Owner 的新冻结包实际验证。

当前四份变更为 inventory、run、check-runner 和 quality README，另外四路径原字节保持。修前原件位于 baseline，前后摘要见 baseline-bindings/candidate-files，完整实际差异见 candidate.diff。八路径源码包为 runner-limits-eight-paths-r001.tar.gz，SHA 为 `3385a969831e35a70a4832de1c1b8f190a60c9029a64b92bbf20acf0dd661dc9`。

主/资源源码、生产、冻结 oracle、物化器、旧归档及历史结果均保持本 lane 只读。2331 份已绑定生产源码和七份 r005 固定输入摘要漂移均为 0。r005 重放 JSON 与脚本原字节保持。来源清单与定向 lint/diff 结果见 source-verification.json、results.json 与 logs。

## 后续与声明边界

八路径稳定信号已发送 root 和主 Owner。后续从其新冻结包真实运行默认 54，记录实际源码身份、参数、退出、输出和耗时，并继续完整 RED 独立核对。首 bd83 测量原件保持其独立身份，本限额候选不覆盖其四个 driver 执行 gap 或其他既有结果。

当前无未结束 exec，本 lane 只在输出目录补交接材料，不再修改八路径源码。任何新的运行限额或其他入口变更继续依实际来源与授权处理。

## 交接材料语言检查

Closeout language verdict: passed（通过，仅记录本交接材料的中文标题、状态解释和固定字段检查。）

完整 Goal 与 Session 继续为 pending，中文含义为等待真实新包执行、独立验证和最终收尾绑定。本字段的检查范围仅为交接材料语言。
