# S048 Builder 实施交接

当前r002设计已独立预审具备实施入口，不是实现验收。严格保留39case、24CR、11QAC以及S053真实浏览器/保存重开责任。先落正式真实链witness并在改生产前取得待修路径的execution-ok/contract-valid RED；保护性项保留GREEN，不假填全RED。五条旧基线可复用但API seam和setupState边界不可替代正式链。

消费pre-review-r003的两项强解释约束：query-only退出/失败latch不撤销同文档保存application；lease仅对实际取得路径断言，按managed/legacy可达时序断言。普通配置在create保存中确认后仍须允许同文档ACK采纳身份，不因退出窄query能力造成重复create。

原始旧session测试及现有源码均有写前字节。写范围23条外不得改；新增模块/测试路径已确认不存在；其他任务的.codex build-kym/build-tco、观察任务记录不可触及。若当前字节漂移或合同不能实现，报告具体差异，不静默接管/改oracle。

完整类型入口已由root在生产修改前执行：npm run ts:check退出2，三个TS6504虚拟Vue JS输入；这些路径不在磁盘。原日志/result在baseline-final-r001。仅诊断的vue-tsc --noEmit --allowJs又在约4GB Node heap OOM退出134，未得到类型裁决，不代标准命令通过。不要安装/升级/改tsconfig或反复扩大资源。实现后提供有意义的受影响生产TS/组件类型证据，明确完整入口基线限制；test:quality:types只验证品牌测试，不可冒充生产源类型检查。可在允许新harness中实现聚焦编译检查，不扩写域。

错误反馈兼顾原Axios已展示路径，避免同一执行重复提示；本地throw/async reject不得改写remote结果，旧wrapper也不能漏未处理reject。用真实API wrapper到request边界，严mock未知导入拒绝，唯一tmpdir/finally清理，不能复制控制流或mock主Store/owner。

实现后交付实际diff清单与摘要、逐39case结果/反例负控、定向lint/类型、原52+S048新入口全套、干净候选归档重放和依赖/fixture来源。冻结case/设计/RED不改，原56/52有序分母不减。无需无理由重跑S047全部故障取证，但当前suite必须纳入新增入口，维护入口变动需相应负控。主实现由Builder独立完成，root后续Closure，另独立Validator验收；Builder不关闭CR或自报独立通过。不安装/启动服务/连业务库/暂存/提交/推送。
