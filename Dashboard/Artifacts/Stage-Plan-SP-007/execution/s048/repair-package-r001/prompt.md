Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/repair-package-r001/card.json
Card SHA-256: 7c618d3032abee291dbf0508fe87f07afd872e0ebf9be1303eccdded434f94f1
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/repair-package-r001/card.json --repo . --expected-card-sha256 7c618d3032abee291dbf0508fe87f07afd872e0ebf9be1303eccdded434f94f1
Lane: builder | Session: DE-EXEC-S048 | Role: builder
Mode: delta
ERBE: contract=Dashboard/Artifacts/Stage-Plan-SP-007/execution/completion-contract.json | cases=1 | frozen_inputs=10 | RED=SP007-S048-r001-five-baseline-cases-preserved-in-r002
Working directory: .
Execute: 先复验本卡和匹配admission，按repair-intake-r001及首轮独立report修复B01/B02/B03。主实现仍由你完成；root不接管。先补对应原39案的实际子轨迹并记录旧候选业务失败，再最小修改和GREEN。B01只修公共displayType/deType类型分流，ordinary额外字段没有全局拒绝authority，必须保持兼容；窄managed未知字段仍按原carrier拒绝。B02覆盖managed/legacy同步/异步本地string、response外形对象和timeout文案Error，按来源/阶段提示不误改remote success。B03覆盖五scope轴，当前应用状态隔离而原pending/unknown/ACK保持；真正同scope两ACK顺序及第三保存、ABA、可变pid/名称、同来源重入和迟到unknown保护必须保留。冻结39cases、历史报告/旧归档/旧builder-output不改，当前输出仅新builder-repair-r001目录。保持原24路径；若需额外路径先提出真实调用方和理由，不自行写。按原根因穷举可达组合，不能只修独立脚本字面量。N01不要求重造历史RED，当前维护分类如调整必须不夸大。新交付给repair增量和从S048写前原件至最终完整diff、24路径SHA清单、新候选归档及manifest/显式依赖、39案与默认53入口/四负控/旧40+7shape+演进保护、适当类型lint与局限。若未触及范围无需重复全仓验证；不得重跑allowJs OOM/安装/启动服务/连业务库/Git发布。不自报独立验收/关闭CR或Goal。
