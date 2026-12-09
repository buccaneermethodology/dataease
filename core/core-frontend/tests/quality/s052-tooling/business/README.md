# 地图CSV与保存读回的离线检查

本目录只用Python标准库，不安装包、不启动DataEase或数据库。它检查已记录的请求、响应、诊断与CSV之间是否相符；不证明UI选择、真实硬刷新、当前后端身份或真实权限。

从任意工作目录运行，路径按实际位置替换：

```sh
python3 evidence_check.py --mode symbolic-csv --events events.json --csv fixture.csv --fixture fixture.json
python3 -m unittest discover -s tests
python3 -O -m unittest discover -s tests
```

前两条测试命令须从本business目录执行，也可以把tests换成其绝对路径。CLI的三个输入路径均显式提供，不从历史MVP目录自动寻找文件。fixture.json是测试方的资源/数据集/图表/mark选择声明，使用s052_evidence_selection_v1；它不冒充网络载荷中的字段。

CLI直接读原shape：request/body为JSON字符串，URL字段为original或url；资源身份来自sceneId及保存/读取的id。保存和读取在每个所需mark的排他wireEnd窗口中配对，完整树比较，mark查询必须在load之后。Symbolic逐条检查所有匹配查询，包括前面200/500与最终重开；Heat/Flow按指定mark检查。CSV用Decimal独立计算，重复组不能被字典覆盖；合法零行仍必须有成功query及保存读取证据。

退出0表示离线检查通过；1表示可读但证据不成立；2表示输入缺失/坏JSON/形状不足或必需响应缺失。失败通过明确异常传播，业务代码不使用assert，所以python -O不能删除判断。未知程序错误也不会转为成功。当前只支持冻结的amount大于阈值且shop属于集合的两层过滤树，不是通用过滤解释器；模式要求完整的Symbolic重开或Heat/Flow/corrected/恢复mark清单，选择表不能删掉必查分支来缩小检查。

代表明细按真实投影读取id/shop/聚合额，代表坐标通过同ID的独立CSV行与返回分组核对。原两份捕获的driverFailures记录已恢复的操作说明，输出只保留其capture_notes_count，不将其冒称新运行成功证据；pageErrors/errors和缺响应仍按合同拒绝。

fixtures中的ZIP、manifest和oracle来自已独立预审的r004冻结输入，保留78个原离线case并增加8个shape定义，合计94次普通/-O CLI调用；另有10次选择范围守卫调用，防止删除分支、关闭聚合检查、少配组件或坏形状缩小检查范围。每次使用独立TemporaryDirectory，文件从已核SHA的ZIP按明确条目读取，结束自动清理；不依赖原工作区的MVP/服务/账号。普通与优化模式读取相同字节，测试比较具体CSV组、代表、保存读取位置和错误原因。unmatched_mark按预审PR3-N01只允许同一窗口缺load/query的相关原因，不能用任意非零替代。

ZIP有两份原字节历史捕获正控，其余是明确的合成摘录/单项变异；这些都不是本轮产品运行。不要自动更新manifest/预期来消除失败。默认58个前端入口未在本切片改动；本目录为显式独立离线入口，S052完整维护登记和独立验收仍需后续完成。

## 独立首轮发现的边界回归

原94+10矩阵全绿后，独立验证仍发现三类误判，现有实现及test_boundaries.py分别修复并约束：完整JSON树比较区分0/false，字典忽略键序、数组保序；固定amount/shop叶与中间tree节点必须为支持的类型，额外子树不能被忽略；所有必需wire结构先解析，缺响应/坏JSON等输入不足不会被前面的HTTP/code业务错误遮住。

boundary-fixtures.zip及其SHA清单保留独立首轮四个触发条件和正控的精确输入，普通/-O共10次；另有16次同类边界调用，覆盖mark/query的类型差、键序/数组序、数值表示、三个节点位置、额外子树及未知字段映射的明确拒绝。每轮合计130次CLI调用属于离线数据保护，重复运行不增加产品场景。原r004 fixture及94次调用不改，未知metadata形状不再以未结构化TypeError退出。

第二轮独立复核还发现capture错误会遮住结构错误。当前已明确分成“全部必要结构解析”和“业务证据判断”两个阶段：捕获错误单独仍拒绝1，遇到后续坏JSON/缺响应则先报2；HTTP/code/身份也遵守这个顺序。请求信封必需身份不足为2，可读响应中的字段映射/过滤字段值/代表ID不足为证据拒绝1，业务阶段不会再调用会抛输入错误的身份解析。

priority-fixtures.zip与清单保留第二轮六组原字节探针，普通/-O共12次；另16次同类验证覆盖capture单独拒绝、其它必要结构和可读业务身份字段。当前每轮共158次CLI调用（原130＋28），标准输入/旧反例未改，也未新增产品/UI运行。
