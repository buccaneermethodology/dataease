Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-builder-package-r001/card.json
Card SHA-256: c58eb13d76608057ac1ab3566ceeb7d7032a2505ff4adfea32a408c2f66aa1a3
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-builder-package-r001/card.json --repo . --expected-card-sha256 c58eb13d76608057ac1ab3566ceeb7d7032a2505ff4adfea32a408c2f66aa1a3
Lane: builder | Session: DE-EXEC-S049 | Role: builder
Mode: delta
Working directory: .
Execute: 复验卡、production-builder-r001-admission和production-baseline-r001，再按production-intake-r001.md实施原S049生产修复。先沿真实入口与全部调用方核实，按design-r002/r003最小切片推进，不重开架构review。测试/Runner/oracle全只读，需要适配先给root具体shape与影响并继续独立实现部分。独立验收前不关闭状态。当前能运行的同身份定向/原回归保留真实argv/source/结果，生产28路径上界，新output五件及完整diff和兼容说明后停写交独立复核。
