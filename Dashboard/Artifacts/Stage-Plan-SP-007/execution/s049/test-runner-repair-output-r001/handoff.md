# S049 Runner 两项发现修复交接

本轮按独立 RV1 的 F01/F02 两项 P2 发现提交 Builder 修复候选，等待原 Validator 集中 Delta 复验。原 24 CR、11 QAC、S047–S053 七个 Session 及完整 733 轨迹义务继续保留。Scope Delta 为零，完整当前 C2、真实默认 54 项和正式 733 的统一新包证据继续等待主整合。

## 任务准入与精确写域

任务卡 SHA 为 `a17d843d4626e90ebc07fa6493058414ca1391e584e338cc526013497a5a2faf`，开始前实际复验通过，并消费 `runner-repair-admission-r001.json`，action 为 builder，target 为 `repo://dataease/SP-007/S049/test-harness/runner`。

8 路径修前原件保存于 `baseline/`，其逐份 SHA 见 `baseline-bindings.json`。本轮仅 run.mjs、check-runner.mjs、quality README 三文件有差异，其余五文件原字节保留。修后 8 SHA 及 changed 标记见 `candidate-files.json`，全部实际差异见 `candidate.diff`。

生产源码、冻结 oracle、S048 资产、旧 r001/r002 包和 RV1 独立证据均保持。本轮核验 2331 个生产源及 18 份冻结/独立证据引用，摘要漂移均为 0，具体输入见 `source-frozen-verification.json`。

## F01 旧调用统一核验已存在新扩展

修前按独立原反例实际修改新扩展的 schema、命令 hash 和与原清单重复的路径，无参调用三次均返回 57，新版调用三次均拒绝。原始观察保存在 `red-results.json` 和 `logs/red-legacy.stdout`。

修复将旧返回条件收窄到真实旧输入未包含 extensions_r002 的情形。已存在新扩展的无参、显式 s048-v1 和显式 s049-v1 都先经过同一 schema、ID、entries、重复路径和固定 hash 校验，再按版本返回原 57 或当前 58 个源条目。相同原反例修后在旧/新调用中全部被拒绝。

维护检查逐一执行 15 类清单变异，覆盖无参、显式 s048-v1、显式 s049-v1 三种调用，共 45 次拒绝断言。范围包含顶层与扩展 schema、hash、原清单与 maintenance 跨组重复、遗漏、未知 ID 等。另实测无 r002 旧输入的两种旧调用均返回 57、新版缺新扩展被拒绝、未知 version 被拒绝。原 56-source、maintenance、extensions_r001 与现有 extensions_r002 冻结 hash 均保持，原 52/53 顺序和 argv 精确一致，默认选择仍为 54 项。

## F02 可导入模块的安全入口判定

修前从 /private/tmp 使用标准 stdin 导入 run.mjs 和 check-runner.mjs，两次均因读取 `/private/tmp/-` 得到 ENOENT。另在临时副本仅关闭 run 的 guard，独立暴露 check-runner 自身同型 guard，仍得到相同错误。原候选源码未随探针修改，记录见 `red-results.json` 与对应 stderr。

run.mjs 新增导出 `isDirectExecution(moduleUrl, argv = process.argv)`，两个可导入模块共享该 helper。空入口、标准输入占位 `-` 和 ENOENT/ENOTDIR 的调用者路径返回 false，文件与符号链接直接执行继续按真实路径判定，其他文件系统异常保留原异常。

维护检查实际执行两个模块、两个 cwd 与 stdin/eval/file 包装器，共 12 种导入组合。子进程实际读回导出、唯一导入标记，并观察临时目录创建调用 0、子进程调用 0，隔离临时目录没有新增文件。普通文件与符号链接直接 CLI 已另行实跑。

| 实际入口 | 工作目录 | 实际结果 |
| --- | --- | --- |
| run 普通文件 CLI，group quality | frontend | 2/2 通过，exit 0 |
| run 符号链接 CLI，group quality | 独立 /private/tmp 子目录 | 2/2 通过，exit 0 |
| check-runner 普通文件 CLI | 仓库根 | 通过，exit 0 |
| check-runner 符号链接 CLI | 独立 /private/tmp 子目录 | 通过，exit 0 |
| 原 stdin 反例的两个模块 | /private/tmp | 仅 IMPORT_OK，exit 0 |
| helper 空入口/stdin/缺路径/file/symlink | 独立 /private/tmp 子目录 | 前三种 false，file/symlink 为 true |

8 路径同类穷举见 `entry-guard-family.json`。两个模块均复用安全 helper，create-replay.py 为标准 Python 入口，C2 为 CLI-only，JSON/README 没有模块入口。主 check 同型问题已交主 Owner，helper 精确导出名已直接发送，主文件未纳入本轮写域。

## 八路径修复包与隔离重建

本轮包明确限定为 8 个 Runner 路径，供独立 Delta 复验叠加到旧完整 r002。当前仍变化的主/资源源码没有混入此包。

- 旧完整 r002 归档 SHA 为 `63abc4134b254dbb5d6d22ea2741ec8bae860ff96b7744f0f51b1e71e9f68615`，2536 文件。
- 新 `runner-eight-paths-r001.tar.gz` SHA 为 `e8a89c11f6998e85cf6d15e1e631f2fb0dab1f8ed33d35d49df46049f5ff3276`，精确 8 文件。
- `overlay-manifest.json` 绑定旧完整归档、旧 manifest、修前 8 SHA、修后 8 SHA 和重建 helper SHA。
- `rebuild-overlay.py` 验证所有输入摘要、归档成员/路径和修前关系，叠加后逐份验证 2536 文件。实际重建目录为 `/private/tmp/dataease-s049-runner-overlay-r001`，其余 2528 份 r002 文件字节保持。
- 唯一依赖链接为显式既有 frontend/node_modules。未安装依赖，Node、包版本与来源沿旧 r002 manifest 保留。包内 ESLint 配置可得性仍沿 RV1 N02，实际定向 lint 在原工作区执行。

从仓库根执行重建时，output 应选原先不存在的独立目录。

```sh
python3 Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-runner-repair-output-r001/rebuild-overlay.py \
  --base-archive Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-runner-builder-output-r001/candidate-source-r002.tar.gz \
  --base-manifest Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-runner-builder-output-r001/candidate-package-r002.json \
  --overlay-archive Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-runner-repair-output-r001/runner-eight-paths-r001.tar.gz \
  --overlay-manifest Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-runner-repair-output-r001/overlay-manifest.json \
  --output /private/tmp/dataease-s049-runner-overlay-review \
  --node-modules "$PWD/core/core-frontend/node_modules"
```

重建 helper 的新检查使用明确 RuntimeError。`python3 -O` 的未知 schema 负控明确 exit 1，输出目录未生成，完整日志和 argv 见 `overlay-python-O-negative.json`。

## 已执行验证与剩余责任

重建副本已实际执行 runner 检查、quality 维护组 2/2、既有 TypeScript helper 检查和主入口版本 case 1/1，全部 exit 0。TypeScript compiler 为 4.9.5，合法/非法输入有效，两项单品牌变异均被检测。命令、cwd、原始输出和解析报告见 `green-command-results.json`、`overlay-command-results.json` 与 `logs/`。

原工作区三个相关 JS 文件的定向 ESLint 通过，8 路径 git diff --check 通过，8 个候选行尾空白为 0。本轮准备命令两次误用了与 frontend cwd 不匹配的仓库相对路径，均在写入前失败，随后在仓库根重跑。最终摘要和测试绑定的是实际修后字节。

旧 r001/r002 与独立 RV1 的当前 C2 结果继续原样保留。完整当前 C2、真实默认 54 项、正式 733、主/资源内存与 driver 缺口仍由主整合继续核实。本轮没有运行这些完整分母，也没有把较早原树结果套到新的修复包。原 120 秒默认 timeout 保持，重型入口时限继续等待完整实测。

逐项处置见 `finding-dispositions.json`。原 Validator 下一步按相同原反例、45 次清单拒绝断言、12 种导入组合、文件/符号链接 CLI、旧完整包叠加关系及源码冻结摘要做集中 Delta 复验。各 CR/QAC/Session/Goal 的既有状态保持，本轮未新增关闭。

## 交接材料语言检查

Closeout language verdict: passed（通过，仅记录本交接材料的中文标题、状态解释和固定字段检查。）

完整 Goal 与 Session 继续为 pending，中文含义为等待稳定整合包、完整执行、独立验证和最终收尾绑定。本字段的检查范围仅为交接材料语言。
