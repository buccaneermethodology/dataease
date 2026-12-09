Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/runner-limits-package-r001/card.json
Card SHA-256: 5626b29fdec9a9113c2b23da10da25b2e087146357849bcc99f3494b70d1079f
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/runner-limits-package-r001/card.json --repo . --expected-card-sha256 5626b29fdec9a9113c2b23da10da25b2e087146357849bcc99f3494b70d1079f
Lane: builder | Session: DE-EXEC-S049 | Role: builder
Mode: delta
Working directory: .
Execute: 先复验卡与runner-limits-admission-r001，action=builder target=repo://dataease/SP-007/S049/test-harness/runner。按runner-limits-intake-r001及首完整815.252秒/138551982字节实测，仅新S049入口显式20分钟/256MiB配置与最小执行适配/指纹/维护控制，旧52/53的120秒/16MiB及显式helper override兼容保持。实际控制核参数、退出/信号/超时/缓冲与三版本hash/schema拒绝，保留r005重放依赖。只写原8Runner路径及新输出，不跑完整733不改其他Owner/生产/oracle/历史；稳定交主Owner真实默认54，不关闭状态或授生产准入。
