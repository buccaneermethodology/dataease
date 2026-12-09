# 原始网络记录的窄业务检查合同

本合同修正S052第二轮B01。调用方是维护离线回归的开发者：给一份CSV、原始网络记录和明确的业务选择表，检查“查到的数据是否符合过滤条件、保存后读回的完整过滤树是否一致”。本合同不证明页面实际选中了哪个图表、不证明真实硬刷新动作或权限，也不把历史输入当作本轮产品运行。

## 输入原样读取，不补造网络字段

输入为三个显式路径：`events.json`、`fixture.csv`、`fixture.json`。前两类格式分别复用标准json和csv/Decimal；不增加通用normalizer或schema平台。`fixture.json`是测试方声明的资源、数据集、图表选择和所需mark清单，不是服务器载荷。

实际两种记录均有`wire`和`marks`数组；每条wire记录内，`request`和`body`是JSON字符串，来自同一响应及其request。Symbolic捕获使用`original` URL键，Map捕获使用`url`键；按URL解析后的完整pathname匹配`/api/chartData/getData`、`/api/dataVisualization/updateCanvas`、`/api/dataVisualization/findById`。不以任意子串或另一个请求的最后响应代替。两URL键同时存在且路径冲突时拒绝，不选一个掩盖冲突。

不要求原记录具有顶层`schema_version/resource_id/save_load_pairs`、`wire.request_id`、查询`resourceId`或`marks.resource_id`。本轮不把事后生成的序号装成网络request_id。`wire_index`只是这份附件中的本地位置，用于定位成对的原request/body；它表示已记录响应的观察顺序，不能推广成请求发出顺序。

所需身份的来源固定如下：

| 对象 | 直接来源 | 如何核对 |
| --- | --- | --- |
| 查询资源 | 解析后`request.sceneId` | 与选择表resource_id相等；响应`data.sceneId`与请求相等 |
| 查询图表 | `request.id`和响应`data.id` | 与该mark选择表的chart_id相等，类型与dataset/tableId也核对 |
| 保存资源 | updateCanvas的`request.id` | 与选择表资源相等；HTTP成功、code=0 |
| 读取资源 | findById的`request.id`和响应`data.id` | 两者与选择表资源相等；HTTP成功、code=0 |
| 完整过滤树 | 保存request.canvasViewInfo及读取body.data.canvasViewInfo | 后者允许原JSON字符串或对象；逐声明component_id核完整customFilter，不仅比较第一个阈值 |
| mark截止位置 | mark.wireEnd | 必须为非bool整数且在0..len(wire)；是排他的前缀上界，不夹紧、不猜测 |
| mark所指图表 | fixture选择表的`marks[].chart_id/type` | 这是测试方的明确预期，原diagnostic没有chart/resource身份字段，不能宣称其是网络来源 |

既有updateCanvas响应的`data.id`为null、canvasViewInfo为空；更新成功不要求它返回创建ID。读取端必须核返回ID及完整树。这个更新端合同不替代产品创建保存的ID验收，也不允许缺HTTP/code成功时继续报成功。

## 保存、读取和mark按有限观察窗口配对

选择表所需mark必须唯一，按wireEnd严格递增。第一个窗口从0开始，后续窗口从前一个所需mark的wireEnd开始。每个窗口中必须有且仅有一个本资源成功updateCanvas，并有一个在其后的本资源成功findById；选保存之后最近的匹配读取，不把保存之前的初始load当读回。多个待配保存、复用同一读取、缺保存/读取、资源不符、顺序颠倒均拒绝。保存后到mark之间再次保存导致归属不明确也拒绝。

每个mark的查询必须在对应load之后、mark.wireEnd之前，按选择表chart_id、type、dataset和resource匹配；多个匹配查询时使用窗口内最后一条完成记录，同时逐条检查该目标身份的HTTP/code与资源一致性，不能用后来成功掩盖同窗口失败。mark.diagnostic.source.tree必须与该查询完整customFilter相同；声明重开点的clipboard必须为null。最后的恢复symbolic mark也有身份、读回和树约束，只有其`check_aggregate=false`，不因此跳过保存/读取。

例子：数组0是最初打开页面的load，7是save，8是读回load，12是本图表query，mark.wireEnd=13。只能使用7→8→12，不能拿0代替8。若把7、8交换，仍有相同请求和相同树，检查也必须拒绝，因为它没有证明保存后读回。

历史捕获的mark没有独立chart身份或可证明reload动作的原字段。因此离线输出只能说“声明选择对应的载荷、保存读取和诊断树通过检查”。当前产品UI验收仍必须由正常页面选择、等待对应请求、保存离开重开/真实reload的测试动作及实际证据完成；不能以本checker通过代替。新采集需要关联时，只在项目业务附件中明确记录实际选中chart/resource和动作来源，标为采集元数据，不篡改HTTP载荷。

## CSV与查询结果的原业务规则保持

本输入族只支持已有固定树：amount大于该请求阈值、shop属于声明集合及原树的and/or结构；字段身份由已绑定的amount/shop等字段明确核对。不推广成任意过滤解释器，不静默忽略额外条件。用csv.DictReader与Decimal从CSV独立计算合格行和坐标聚合，禁止用响应反算期望。

Symbolic检查本资源、声明图表及数据集的所有symbolic-map查询，包含保存前500/200及保存重开查询；不能因最后hard_reopen查询正确而跳过前面错误的聚合或代表。每条均按自己的完整customFilter及阈值独立算CSV、检查经度、纬度、聚合额，以及每组唯一代表：代表ID在合格CSV中、shop和坐标相符，组与代表聚合额均正确。mark仍另外要求匹配对应load之后的查询，不能拿前面的正确查询代替重开查询。这个全查询范围保留原check-ui-csv-r001.py逐query循环，不新增产品能力。Heat检查三个指定mark的起点坐标聚合；Flow检查起终点坐标聚合及原corrected分支。字段从sourceFields/fields/detailFields取得；同名同映射可以合并，冲突映射、缺所需字段、重复坐标组不能被dict覆盖。数组顺序不伪装成集合语义。

合法空数据必须仍有成功的匹配query，且CSV独立计算也为空；零观察、缺query、缺配对、缺mark不能当作合法零行。普通Python与`python -O`读取完全相同的输入字节，业务判断使用显式异常，不使用会消失的assert。

## 冻结的输入和反例

[输入清单](fixture-manifest.json)保留原78个离线case身份及normal/-O对应关系，另有8个原shape兼容性/配对反控。两份captured_compatibility events与历史原文件逐字节一致。其余输入是明确标注的合成摘录：保留原request/body字节及原shape、按原数组顺序选择保存、读取和查询，重算摘录数组的wireEnd；不冒充新运行。CSV使用原合成数据，错误金额/代表等反例在独立副本中只改变目标证据。

[ZIP](wire-fixtures.zip)只是标准fixture容器，未来测试用zipfile解压到独立临时目录；普通/-O指向同一条目及SHA。ZIP没有可执行脚本、不读原MVP运行目录；未来交付包必须包含本ZIP或等价的已绑定解压输入。

原r003里1300金额、1个save/load等属于另一份合成实例，旧observed值由本清单替代；规则与原case身份不减。有效实例的具体聚合与树从绑定CSV/请求中冻结，不能套用旧实例数值。新增wrong_order、missing_response、wrong_load_resource反例分别验证顺序、响应缺失和读取资源归属。

| 结果 | 退出码 | 含义 |
| --- | --- | --- |
| pass | 0 | 在本合同的数据/载荷边界内所有检查通过；不扩大为产品通过 |
| evidence_rejected | 1 | JSON可读且形状足够，但HTTP/code、身份、配对、mark、字段、CSV或树不成立 |
| input_error | 2 | 路径/文件缺失、坏JSON、wire不是数组、必需响应体缺失等，无法进入业务判断 |

`fixture-manifest`的expected_rejection_family指定反例应触达的业务规则族；它是测试的目标敏感性要求，不强迫再造统一错误协议。结构错误先于业务检查；业务检查按HTTP/code和身份→每mark窗口/保存读取/树→CSV执行。wrong_order与duplicate_save_pair必须分别证明颠倒和多待配保存被拒绝，不能只因无关输入损坏得到非零。缺字段映射属于可读证据不足（1），并非JSON无法读取（2）。

## 当前状态

这是Design及输入冻结，不是已实现checker或GREEN。未安装依赖、未启动产品/浏览器/数据库；CR21–24、QAC09及整个S052仍未关闭。旧r003/78用例及前两轮审查原样保留，本合同交独立第3/3轮核对。
