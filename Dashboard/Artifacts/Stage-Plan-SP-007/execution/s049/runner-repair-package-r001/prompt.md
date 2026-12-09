Lane Task Card: Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/runner-repair-package-r001/card.json
Card SHA-256: a17d843d4626e90ebc07fa6493058414ca1391e584e338cc526013497a5a2faf
Verify: python3 .codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py validate Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/runner-repair-package-r001/card.json --repo . --expected-card-sha256 a17d843d4626e90ebc07fa6493058414ca1391e584e338cc526013497a5a2faf
Lane: builder | Session: DE-EXEC-S049 | Role: builder
Mode: delta
Working directory: .
Execute: 先复验card及runner-repair-admission-r001，action=builder、target=repo://dataease/SP-007/S049/test-harness/runner，按runner-repair-intake及独立RV1仅修F01/F02和必要测试/文档。旧无参/显式s048-v1核存在的新扩展且仍返回57，真实旧输入缺r002兼容；新显式返回58/默认54及所有冻结旧hash/顺序保持，维护两版本schema/hash/跨组重复/遗漏/未知version正负控。修run/check-runner stdin/eval import安全及file/symlink CLI，8路径同类穷举，主check同型由主Owner修；可复用小helper在现有8路径内导出。先跑独立原反例，再同身份修后验证，实际观察输出/临时目录/进程出口，别用原树结果替换别的归档。新diff/8SHA/原件/源码与冻结零漂移/结果/处置/handoff/语言检查写test-runner-repair-output-r001，旧r001/r002及RV1错误保持。完整当前C2/54/733与主资源内存/driver缺口继续pending，候选包若主资源仍变标其实际身份，不预报整体可运行；默认120sec待完整实测，当前不凭猜测改所有timeout。不改src/冻结oracle/S048/历史/其他Builder文件，不安装服务业务库或Git状态变更，只读Git允许，不关闭任何CR/QAC/Session/Goal。修后交独立Delta复验，不重开设计语义轮或自行授生产准入。
