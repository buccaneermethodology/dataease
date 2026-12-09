Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-resource-package-r001/card.json
Card SHA-256: cd0f61799be5d4d0425acad7df1f4d401a2320c686964e061fc0a92e6fe1d78d
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-resource-package-r001/card.json --repo . --expected-card-sha256 cd0f61799be5d4d0425acad7df1f4d401a2320c686964e061fc0a92e6fe1d78d
Lane: builder | Session: DE-EXEC-S049 | Role: builder
Mode: delta
Working directory: .
Execute: 先复验card及test-resource-r001-admission，action=builder、target=repo://dataease/SP-007/S049/test-harness/resources。按冻结integration-contract/resource-trace-ids处理377资源/U02轨迹与50c2演进（86现行轨迹），只写resource-harness/resource-traces/c2-current和独立输出目录。实现runResourceTrace/runC2Trace约定，真实SFC/资源创建登记/147slot实际注入及观察，保留API入口/体/完成与unknown分轴、两轮/late-ready/父子顺序、finally隔离和有效负控。主Builder负责registry/真实Pinia loader/主入口/runner，双方无交叉写；共享接口冻结只读，loader实现尚在主lane进行，缺失时反馈并继续可独立子域，不能将缺API/loader当业务RED。所有src生产、design-r003/cases-r004/物化器/历史/S048只读，不复制expected当actual，不shim生产状态机。未修生产取得逐trace contract/execution/behavior/业务指纹，已有正例可pass；execution_error持续修harness，不改oracle。source SHA/原件零漂移、377及c2结果/命中/清理/负控/定向检查/候选清单/handoff写test-resource-builder-output-r001，交主lane集成及独立RED核对。测试支持不授权生产或关闭CR/QAC/Goal；不安装服务业务库Git，不扩大写域，需额外文件/接口先找root。
