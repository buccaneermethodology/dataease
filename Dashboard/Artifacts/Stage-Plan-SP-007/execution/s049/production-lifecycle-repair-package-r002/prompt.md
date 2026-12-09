Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-lifecycle-repair-package-r002/card.json
Card SHA-256: ac5b6713c594dd2fd0b2392543c67b60be5f861a5a068a370968dec3364aff69
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-lifecycle-repair-package-r002/card.json --repo . --expected-card-sha256 ac5b6713c594dd2fd0b2392543c67b60be5f861a5a068a370968dec3364aff69
Lane: builder | Session: DE-EXEC-S049 | Role: builder
Mode: delta
Working directory: .
Execute: 复验本卡和production-lifecycle-repair-r001-admission-r002.json，builder target repo://dataease/SP-007/S049/production。先读原intake再读receiver-addendum，本package-r002将活动生产写域补为五路径上界。保留原四路径自有改动，新增仅receiver registered/off状态一致性与必要局部保护，其它约束/验证/完整r005交付沿原卡。tests/旧证据/其它源码只读，交五件/归档/读回后停写。
