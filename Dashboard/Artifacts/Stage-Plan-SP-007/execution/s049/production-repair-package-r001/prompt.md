Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-repair-package-r001/card.json
Card SHA-256: 077b9f0a50a4745219e7147bc50ac5547072c27e02239d37089bc8968921332f
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-repair-package-r001/card.json --repo . --expected-card-sha256 077b9f0a50a4745219e7147bc50ac5547072c27e02239d37089bc8968921332f
Lane: builder | Session: DE-EXEC-S049 | Role: builder
Mode: delta
Working directory: .
Execute: 复验卡与production-repair-r001-admission，builder target=repo://dataease/SP-007/S049/production。按production-repair-r001-intake.md只修S049-PROD-r001-F01，owner/coordinator/wrapper三路径，原r001归档/五件/测试/ERBE冻结。先报准确最小方案即继续，不等待再审批。区分补偿变化与真正残余，保留ACK补偿新编辑和外部代次事实。自验后生成新production-repair-output-r001五件/完整候选/最小及全diff，停写交root继续集成和独立验证。
