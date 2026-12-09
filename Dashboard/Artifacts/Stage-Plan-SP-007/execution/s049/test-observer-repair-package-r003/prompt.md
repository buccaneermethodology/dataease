Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-package-r003/card.json
Card SHA-256: bbd96693ccb865d686a9cb12602962a4be35b334cc43d6700eb4d3c607c12c0d
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-package-r003/card.json --repo . --expected-card-sha256 bbd96693ccb865d686a9cb12602962a4be35b334cc43d6700eb4d3c607c12c0d
Lane: builder | Session: DE-EXEC-S049 | Role: builder
Mode: delta
Working directory: .
Execute: 先复验本卡和test-observer-repair-r003-admission，builder target=repo://dataease/SP-007/S049/test-harness。按test-observer-repair-intake-r002.md集中修OD-F01/02/03，原r005/oracle/生产/历史只读。新output-r002，先定向及可信正反例/同类/映射分轴，稳定后冻结精确包，最短一次S049733及原限C2，旧52按实际源码和依赖相同有据复用，若有额外影响则重放。先回稳定SHA，再交最终五件及archive，停写交独立Delta。不要改expected制造通过或为缺未来API造协议。
