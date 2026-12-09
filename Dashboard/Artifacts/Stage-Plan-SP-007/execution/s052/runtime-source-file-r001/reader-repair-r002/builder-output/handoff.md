# 来源reader坐标修复交接

修复原collector的关联错误：最近Resolving日志不唯一对应随后批量传输目标。本revision将507条全部按实际私有tracking目标的Maven2布局推导坐标，支持extension/classifier/version；498条coordinate保持，9条精确修正且与独立finding逐项相符。corrections.json保留原坐标、新坐标、路径、事件行与全507推导结果。坐标是路径派生，不冒充字面传输坐标。

新file-access-and-source-bindings.json覆盖旧reader的有效消费引用。除9个coordinate值和新增coordinate_derivation追溯说明外，所有原字段结构值完全一致；path/行号/tracking/SHA/URL/前像统计及其它聚合均保持。原reader和原result仍是冻结历史partial，不覆写、不通过旧result的file_source.ref误继承错误标签。新result显式列effective reader覆盖和原候选继承边界。

原独立报告已通过的当前SDK编译与安装来源事实按摘要继承：12reactor SUCCESS、722当前源、12POM＋8JAR共20安装链，当前40个源/安装引用SHA再次读回。该SDK有界PASS不等于整个原候选包PASS；本次来源reader修正候选仍待同一Reviewer短Delta，Builder不自签独立通过。

原完整Builder输出、原始stdout/stderr、生成清单、当前私有m2/SDK安装物、1169源/559seed/63候选/32保护、旧五轮及旧root引用均重新核SHA且保持。本轮只读取并新写本目录五件，没有SDK/backend/测试/服务/安装执行。未变更原合同、metadata、源码、产品范围。HTTP/literal transfer/503事后源前像/范围未触达等原未知不补结论；backend保持未运行。

原24CR/11QAC/7Sessions、20/24、CR21–24开放、S052 doing、S053 todo及N01/延期保持。完成字节交回root后停写，等待原Reviewer短Delta。
