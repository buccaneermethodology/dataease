# S049 资源子域集成契约

## 冻结输入与分派

主入口 check.mjs 使用 registry.mjs 纯读取设计物化器，提供已校验的完整 trace、fixture、registry。资源 lane 处理 resource-trace-ids.json 中的377条轨迹，逐ID执行。c2-current.mjs 处理冻结 c2_case_evolution 的50条演进映射。资源lane不改case/fixture/expected、主runner、harness或生产源码。

## 精确写域

- core/core-frontend/tests/quality/s049-paste-reliability/resource-harness.mjs
- core/core-frontend/tests/quality/s049-paste-reliability/resource-traces.mjs
- core/core-frontend/tests/quality/s049-paste-reliability/c2-current.mjs
- Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-resource-builder-output-r001/

主lane负责 registry.mjs、harness.mjs、wrapper-traces.mjs、notification-traces.mjs、check.mjs、check-harness.mjs、类型与runner/重放接入、c2旧入口桥和总体test-builder-output-r001。资源lane可只读这些文件，接口变更由消息协调。

## 模块接口

resource-traces.mjs 导出 async runResourceTrace(trace, fixture, registry)，每条返回 observations、violations、injection、cleanup、source_refs。violations 为 { predicate, expected, actual } 数组。业务谓词失败进入 violations，loader/import/fixture/未命中注入错误抛出 Error 并交主入口归 execution_error。injection 含 planned、hit_count、sites，须反映真实调用。cleanup 含 registered、unmount_attempts、descriptors_restored、temp_removed、cleanup_errors，所有资源在 finally 内关闭。source_refs 为 path/sha256/锚点记录。

c2-current.mjs 导出 async runC2Trace(mapping, registry)，返回同上结构，并支持冻结 --case historical-id --scenario scenario 入口。32正常及18故障逐条按当前政策执行并记录historical原件来源。主入口根据当前child_argv调度该CLI，不能以API缺失冒充业务RED。

主lane提供 async createStoreHarness(fixture, options={})，从 harness.mjs 导出，返回 api、dv、snapshot、user、scope、port、source_refs、cleanup(primary)。api来自同一真实Vue/Pinia bundle，含Vue方法及clipboard/receiver/真实Store。它只依据fixture初始化并校验saveActive/dirty/dataPrepareState，资源lane如使用自有VM renderer时必须明确其SDK/DOM边界与Pinia连接。禁止把shim Store当真实Store。任何未实现轨迹保留execution_error并明确上报，禁止复制冻结expected成为actual。

## 完成与错误边界

资源先真实创建并登记，再在对应147slot实际入口注入，记录命中和后续释放。两轮预算、late-ready、parent/child双顺序、部分vendor状态与首次错误分别观察。已成立正例可pass。终态released/api_returned/exhausted/partial_unknown/unconfirmed_async按冻结oracle分别断言。不能用destroyed标志、二次无异常或测试者知道未delegate推导释放。

资源支持lane交候选，主lane仅聚合总分母，不签独立验证。实际源码/frozen零漂移、377结果、50c2映射、负控/清理、真实argv及源SHA一并进入资源交接。
