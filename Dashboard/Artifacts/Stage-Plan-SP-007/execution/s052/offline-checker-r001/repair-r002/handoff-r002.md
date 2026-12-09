# 离线checker三项独立发现的集中修复

本轮是实现第二轮候选，原Design第三轮不重开，r004全部冻结输入保持。首轮独立FAIL及原六文件源码包/manifest/日志原样保留，本轮九文件包和delta另存，不覆盖旧证据。

B01：same_json对JSON布尔与数值分开，数字1/1.0保留数值等价，字典忽略键序，数组保序；save/load与mark/query两处都使用。B02：金额/shop必须item，中间分支必须tree；额外叶子subTree及未知type不能被静默忽略，仍不建通用过滤解释器。B03：先解析所有必要wire/request/body与成功响应的必要结构，再处理HTTP/code/身份；结构不足2不被前面的业务错误1掩盖。CSV缺必需列为输入不足2，重复行ID仍是业务证据拒绝1。

N01顺便做窄字段类型检查：字段原名/编码名不是字符串时明确FIELD_MAPPING_INVALID，而非未结构化TypeError；没有用宽catch吞异常或改成成功。

从首轮独立boundary-probes重建五组输入（四触发+正控），每份events/csv/fixture SHA逐项相等；tests/test_boundaries.py已在未改UUT下复现8个预期失败，再用相同输入GREEN。原r004 94调用、10选择守卫不改，新增10独立边界调用及16同类边界调用。普通宿主、优化宿主、源码包隔离重放均exit0，每轮130调用；重复不累计产品场景。

implementation-manifest-r002、business-source-r002.tar.gz、delta-r002.patch、before三个文本原件与首轮独立绑定提供完整前后差异。tests与checker均独立TemporaryDirectory，无服务、安装、数据库或旧MVP挂载。作者GREEN不替代独立第二轮判断；原20/24、CR24/S052/Goal仍未由作者关闭。
