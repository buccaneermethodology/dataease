# S049 runner 与重放支持交接

本 lane 的 8 个 runner 路径已形成可整合候选。当前 r002 包中的 runner、quality 维护组和主入口版本 case 已在干净目录执行通过。该包的现行 C2 全部 86 条轨迹遇到资源 harness 装载错误，资源所有者已接手修复。完整包、默认 54 项、正式 733 条分母仍待主整合执行与独立核对。

## 写入与来源

任务卡 SHA 为 `b0467850cafdc3a2bda07a4cb5bca22488c9b8a2581d3b91a326630ad2b8e86c`。开始前成功复验 card，并消费 `test-runner-r001-admission.json`，action 为 builder，target 为 `repo://dataease/SP-007/S049/test-harness/runner`。语义来源为冻结 design-r003、cases-r004 和 test-runner-interface-r001。

改动仅覆盖 quality 的 inventory、run、check-runner、replay-inputs、create-replay、README，及旧 C2 check 和 README。原字节保存在 `baseline/`，逐文件前后 SHA 见 `baseline-bindings.json`，完整实际差异见 `candidate.diff`。8 个候选的精确摘要和归档归属见 `candidate-files.json`。主、资源、Store、类型和生产源码保持本 lane 只读。另对主 Builder 冻结的 2331 个生产源逐份核验，漂移为 0，记录在 `production-source-verification.json`。

主 Orchestrator 明确澄清卡中的 Git 禁项针对状态变更，允许保留只读 status、ls-files、check-ignore、rev-parse 和 diff metadata。create-replay 继续记录真实 tracked/ignored 状态和 HEAD。此 lane 使用了上述只读追溯。

## 已实现的 runner 行为

- 原 56-source projection fingerprint、maintenance hash、extensions_r001 hash 保持冻结值。无参 `validateInventory(inventory)` 实际返回 57。显式 `{ version: 's049-v1' }` 校验并返回 58 个源条目。
- `runSuite()` 显式选择新版本。默认选择顺序实际为 54 项，旧 52 项前缀与 S048 第 53 项路径、argv、顺序一致。完整默认 54 项尚未在本 lane 执行。
- 新 extension 固定 schema 和 SHA，遗漏、未知 schema、未知 version、重复路径均明确失败。`check-runner.mjs` 可安全导入，并导出主 lane 请求的 `runRunnerTrace()`。版本 trace 返回实际版本谓词，四个清单负控分别返回其实际检测谓词。
- 子进程保留 exit、signal、error 和 error_code。非零、SIGTERM、ETIMEDOUT、缺可执行文件、缺依赖与缺 fixture 均实际触发并验证。旧默认 timeout 维持 120 秒，测试可通过 executeEntry 第三参数显式传入 timeoutMs。整个 733 主入口的时长仍需实测，若超过旧默认，由整合阶段根据实测决定新入口 metadata。

## C2 版本与真实结果

旧 C2 默认入口直接执行资源 `c2-current.mjs` 全包，报告版本 `s049-v1`、50 映射和 86 条现行轨迹。该路径避免通过主历史保护 case 回到旧入口形成递归。

`--version historical-r003` 强绑定 S048 最终 `candidate-r002.tar.gz` 和 manifest 摘要，逐文件校验后在唯一临时目录运行归档内的旧源码、runner 与 harness，结束删除临时树。缺归档、缺源或摘要变化明确失败。

| 实际运行 | 执行数量 | 通过 | 业务 RED | 执行错误 | 退出 |
| --- | --- | --- | --- | --- | --- |
| 较早原树当前 C2 | 86 | 32 | 54 | 0 | 1 |
| r002 干净包当前 C2 | 86 | 0 | 0 | 86 | 1 |
| 原树 historical-r003 | 50 | 50 | 0 | 0 | 0 |
| r001 干净树 historical-r003 | 50 | 50 | 0 | 0 | 0 |

两次当前 C2 运行绑定各自实际源码。r002 的首个错误为 `TypeError: pinia_1.createPinia is not a function`，发生在 resource-harness 的 VM import/moduleAt 链。资源所有者确认其源文件仍在变化，并报告正在修复 assist 相对 util 导入的契约边界。r002 失败 stdout、源码包和 manifest 均保留，不能用较早原树结果替代。资源稳定后由主整合统一重新打包并重放。

## 干净重放与依赖

replay-inputs 保留旧输入，新增 S049 cases、真实父 cases-r002、补充父链文件、design/source-trace、物化器、主入口生产源绑定和 S048 cases-r001。frontend src/tests 的实际 ignored/untracked 字节全部按既有选择规则打包。历史 C2 归档与 manifest 明确列为输入。所有候选路径均使用仓库相对路径，外部依赖位置另行明示。

r002 归档 SHA 为 `63abc4134b254dbb5d6d22ea2741ec8bae860ff96b7744f0f51b1e71e9f68615`，包含 2536 份文件。全部文件已按 manifest 校验一致。重放根为 `/private/tmp/dataease-s049-runner-replay-r002`，唯一符号链接为显式依赖 `core/core-frontend/node_modules`。实际依赖源为原环境已安装的 node_modules，Node 为 v24.21.0，包版本及 package.json 实际解析来源保存在候选 manifest。此包保留 backend 已有源码、case、baseline manifest，以及显式 jar/classes 依赖说明。

Python 新检查均通过明确 RuntimeError 失败。优化模式 `python3 -O` 下，未知 schema 和缺输入仍非零退出且未产生 output。干净树移走实际父 cases-r002 或历史归档后，真实入口均 exit 2，随后恢复原字节并核验 SHA。首次负控误移走补充 cases-r003 后仍成功，核对 parent_ref 后改为真实父 cases-r002，这项实验修正已原样记录。

## 执行证据与后续

`results.json` 聚合 argv、cwd、退出状态、摘要、时间与剩余缺口。`command-results.json`、`final-command-results.json`、`negative-results.json` 和 `logs/` 保留完整输出。

- 原树与干净树 runner 独立检查通过，含 6 个 manifest 负控和子进程错误传播。
- 干净 r001 主版本 case 及四个清单负控共 5 条通过，0 execution_error。
- 干净 r002 runner 检查通过，`run.mjs --group quality` 实际 2/2 通过，主版本 case 1/1 通过。
- 三个 JS 交付文件定向 ESLint 通过。首次 run.mjs 有三处新增行格式问题，按本文件范围格式化后重验通过。8 个候选行尾空白为 0，定向 git diff --check 通过。

主整合继续等待资源测试源稳定，重新生成完整候选包后执行当前 C2、默认 54 项及正式 733 条入口，保留失败分类、源 SHA、实际 argv 和独立 RED 核对。本交接提供 runner/重放/C2 桥支持候选，CR/QAC/S049/Goal 状态均由主治理流程继续处理。

## 交接材料语言检查

Closeout language verdict: passed（通过，本字段仅记录本交接材料的中文标题、状态解释和固定字段检查。）

完整 Goal 与 Session 仍为 pending，中文含义为继续等待整合、正式分母执行和独立验证。本次语言检查范围仅为交接材料，实际执行结果和证据上限沿用上文。
