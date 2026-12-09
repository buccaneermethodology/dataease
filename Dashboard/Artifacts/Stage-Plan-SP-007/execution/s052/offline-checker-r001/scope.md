# S052先实现离线证据检查器

归属CR-24/QAC09，继续原24/11/7；本切片不关闭S052或父Goal。复用Python标准json/csv/Decimal/unittest/zipfile和已冻结r004输入，不安装依赖、不启服务/浏览器/数据库，不写通用normalizer/runner/平台。

实现小业务函数及thin CLI，明确输入错误2、业务证据拒绝1、成功0；普通/-O使用同bytes，禁止业务assert。schema、HTTP/code、资源/图表/dataset、保存读取窗口、完整树、mark和CSV/代表均按r004。Symbolic所有匹配query都检查；Map三个mark聚合及恢复mark身份/配对都检查。旧脚本与证据只读保留。

代码限新core/core-frontend/tests/quality/s052-tooling/business/evidence_check.py及business/tests/test_evidence_check.py和该business README；测试fixture ZIP/manifest/oracle原字节放本新目录fixtures便于干净检出，不从MVP偷读。测试用unittest，subTest逐冻case、显式94次normal/O CLI行为；测试失败传播、独立TemporaryDirectory、finally清理，不改默认58入口或生产package。fixture反例的unmatched_mark因wireEnd=1同时缺load/query，按独立review非阻断说明不以特定错误字符串代替业务退出与目标状态。

Builder前必须有落盘预审、有效准入和冻结反例；当前仅准备入口。不得将源码存在、自检或旧-O反例当新GREEN。后续独立验证同时检查实现、实际CLI输出、原源/新fixture、失败目标敏感性与干净重放。
