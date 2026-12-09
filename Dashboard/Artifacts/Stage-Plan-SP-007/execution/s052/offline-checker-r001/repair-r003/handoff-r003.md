# B03结构优先级的完整阶段修复

本轮是实现第3轮候选，不重开Design第三轮。r004、实现r001/r002独立报告和源码包均保留；只修同一B03及必要错误分类。原130矩阵不改，新增28次离线调用，不新增UI/服务/库/安装。

上一版仍在decode_wires之前检查pageErrors/errors，独立r002两反例actual1而expected2，接受这项部分修复结论。本版将decode_wires限定为输入结构解析，先完成所有必要record/request/body/信封ID/序列化canvas及成功响应结构，再进行capture、HTTP/code/关联与CSV等业务判断。validate_wire_business单独承载业务拒绝。保存请求canvas结构无论响应成功与否都属于必要输入；错误响应不强求成功响应data。

显式InputError入口逐项复核：文件/JSON、选择表信封、CSV读取/必需列、必要wire结构；全部在业务拒绝前。可读字段映射/过滤fieldId/代表ID的业务值不足使用valid_identity+require拒绝1，不再延迟调用结构身份解析而抛2。后续使用已解析/核类型的私有记录，不重复解析可能改变错误类别；没有宽catch、吞异常或把业务失败改成功。

priority-fixtures.zip中的六组输入逐个SHA与独立r002 probe相同，保留code/资源+缺响应两已通过组合及pageErrors/errors两个实际失败组合。新test_priority在未改r002上已RED，当前same inputs GREEN；另外16次同类检查保证capture单独仍1、其它必要结构仍优先2、可读业务字段ID拒绝1。原r00494、选择10、独立边界10、同类16保持；新增独立优先级12和同类16，合计158次CLI/轮。

普通宿主、优化宿主和十二文件源码包独立目录重放均exit0。源码包仅本business目录，不读MVP/挂依赖；当前为Builder候选，独立实现第3轮另验。所有计数是离线CLI调用，不是产品场景/原Goal分母；原20/24、CR24/整个S052/Goal未由作者关闭。
