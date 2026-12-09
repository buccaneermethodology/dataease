# S052 离线 checker 首轮独立实现验证

**结论：FAIL_CURRENT_SLICE（当前实现切片未通过）。** 已完整执行本轮声明的验证范围，集中发现 **3 类实质阻断、1 项非阻断诊断整理项**。冻结矩阵通过不能覆盖这些已经复现的误判。

本对象是新离线 checker 的实现首轮验证；原设计第三轮已完成且不重开、不重置。当前失败针对落地实现，没有推翻冻结 r004 合同。安全下一步是按以下三个反例集中修实现，并进行实现第二轮 Delta 验证；不改冻 r004 输入／预期，不启动产品或安装依赖。

## 绑定、范围和执行结果

接收端 validate／render 当前卡通过，canonical SHA 为 `9384f9b83daaba32bf4a05a6d9c3daa47b14011494b07051e0d5008829e69aa2`。重新核 Goal、CR24／QAC09、O01–O06、scope、context、admission、RED资格、r004 输入和交接；admission 工具复验通过。完整文本 diff 可精确还原三个新增文本文件；另三份 fixture 副本与冻结 r004 逐字节相同。源码包只有六个普通文件，无外部链接，逐文件与工作区／manifest 相同；业务源码 Assert AST 数为 0。详见 `bindings-r001.json`。

| 独立执行 | 实际结果 | 声明上限 |
| --- | --- | --- |
| 工作区 unittest，普通宿主 | exit0；94冻结CLI＋10选择守卫 | 固定离线输入矩阵通过 |
| 工作区 unittest，`-O`宿主 | exit0；94冻结CLI＋10选择守卫 | 相同输入在优化模式通过相同矩阵 |
| 六文件源码包隔离重放，普通宿主 | exit0；94＋10 | 仅该离线源码包的闭包可重放 |
| 同源码包隔离重放，`-O`宿主 | exit0；94＋10 | 不依赖旧MVP／Node／服务 |
| 原旧 checker，精确源／wrong_amount 输入，普通模式 | exit1、AssertionError，无成功报告 | 旧普通模式识别错误 |
| 同源同输入，`-O`模式 | exit0，旧报告四条all_checks=true | 独立复现原优化断言丢失的有界RED |
| 必要边界probe，普通／`-O` | 三类当前实现缺陷均复现 | 见下述阻断，不能被固定矩阵绿覆盖 |

四次矩阵运行是相同94＋10输入的重复环境验证，不是416个独立产品场景。每轮矩阵实际检查退出码、分类、相关拒绝原因、正控保存读取位置、所有指定查询的具体CSV组和代表；不是只读作者绿色JSON。普通与优化模式输出相同。独立原源RED与新UUT在相同 `wrong_amount` 输入的拒绝行为已复验，旧报告硬编码PID／JAR不被当作当前身份。

测试和probe只在本 validation 的独立 TemporaryDirectory 内物化输入；源码包隔离目录及测试临时目录均已清理。业务源码只读显式输入并输出结果，无网络／产品／数据库操作。本 lane 没有写作者、源码或冻结r004。

## B01：完整树比较将 JSON 布尔值与数字混同

**P2／阻断 O02。** `evidence_check.py:250` 使用 Python 字典相等比较保存／读取的完整 customFilter；Python 会把 `0 == False` 判为真。

最小反例 `persist_bool_number` 从已冻 symbolic valid 正控出发，只将保存树首叶 `dynamicTimeSetting.relativeToCurrent` 改为数字0，读取树同位置改为布尔false；其它输入不变。它们不是同一完整 JSON 树，按合同应 exit1／PERSISTED_TREE_MISMATCH，实际普通与`-O`均 exit0／pass。

影响是错误的保存读回证据可被接受；CSV和mark本身正确不能补足此保护。同类残余位于258行 mark／query完整树的同一原生相等操作，须一起检查。修复应保留 JSON bool／number 区别、字典键序无关及数组保序；不引入通用schema平台或改 frozen oracle。

## B02：不支持的过滤节点类型被当成已有固定树执行

**P2／阻断 O03。** `eligible_rows()` 128–145行只检查若干logic／term／filterType及子树形态，没有核金额／shop叶的`type=item`和分支的`type=tree`，因而把未知节点类型按已知叶解释。

最小反例 `unknown_amount_node_type`／`unknown_shop_node_type` 分别只将 query 对应叶与配套 mark 树的 type 改为 `S052-UNKNOWN-NODE`，保证 mark／query完整树仍匹配；其它数据、HTTP、资源、CSV保持正控。冻结合同只支持已有固定两层树，应明确拒绝该不支持结构，实际两Python模式均 exit0／pass。

这是把未支持的过滤结构静默按已知结构求值，不是要求实现任意过滤解释器。修复应检查当前两层固定结构所需的节点角色／子树并拒绝未知类型；保留合法正控和原值／字段保护。该族的branch类型和非空错误子树也需同类检查，不能只对字符串`S052-UNKNOWN-NODE`打补丁。

## B03：缺响应的结构错误被前面的HTTP业务错误抢先返回

**P2／阻断 O05及错误优先级。** `decode_wires()` 67–96行逐条混合结构读取与HTTP／code／身份检查：前一条业务错误会在后续必需响应的结构解析前返回。

最小反例 `missing_response_before_http` 仅将 save0.status 改为500、删除 query2.body。冻结 wire合同59行要求结构错误先于业务检查，必需响应缺失应 exit2／input_error。实际普通与`-O`均先返回 exit1／evidence_rejected／HTTP_FAILURE。

修复应先完成所有本合同相关wire/request/body的必要结构读取，再做HTTP／code与身份、窗口／树、CSV检查。该反例不是单独missing_response失败，恰恰保护多缺陷同时出现时不能错类；不能改退出码约定或冻结反例来消除失败。同类code／身份先出现、后续缺响应也应按相同顺序处理。

## N01：未知metadata形状出现未结构化TypeError

**P3／非阻断诊断整理。** `malformed_mapping_name` 将一项 originName 改为非空对象，field_mapping在哈希查找时抛未捕获TypeError。两模式都非零且没有成功输出，因而没有形成第四类误报通过；这类未冻形状的细致错误协议未在本切片逐项承诺，不能借它扩成通用schema验证工程。

建议在现有窄字段边界作类型判断并给可理解的业务拒绝；不要用宽泛catch吞掉程序异常或返回成功。其输入、实际stderr及上限留在probe报告，未来是否一并修复由Builder按当前范围处理。

## 已核无新阻断的维度

- 实际 request/body 字符串、original/url 完整路径、sceneId及保存读取id直接消费；未补造网络request_id／resourceId。
- HTTP/code、资源／图表／dataset、mark唯一性及wireEnd范围／顺序、每mark保存读取窗口、读回完整组件树、load后query、空clipboard的原冻结正反例均实际执行；duplicate_save_pair、wrong_order、missing_response、wrong_load_resource命中相关原因，unmatched_mark只接受同窗口缺load／query。
- Symbolic包含保存前和重开共四条匹配query；“前错后对”的wrong_amount被新实现两模式拒绝。CSV Decimal聚合、唯一代表id／shop／由CSV核坐标／代表聚合额和重复组均由固定反例实际约束。合法零行保留成功query与配对；空观察不能绿。
- detail真实投影只含id／shop／聚合额，不包含组坐标；当前由代表id定位独立CSV行核坐标，与原checker和捕获一致，没有偷删坐标保护。driverFailures原两条确为已恢复的glob／hash导航说明；作为notes计数，没有冒充当前采集成功；pageErrors/errors及缺响应仍按现有冻结反例拒绝。
- 五种选择范围守卫各普通／`-O`实际运行，删除flow mark／关闭聚合／少配组件／坏mark／非字符串shop均exit2；选择表不能删掉完整模式义务。
- 源码依赖均为标准库，六文件源码包含全部fixtures；未从原MVP偷读；完整diff和manifest相符，生产package、默认58入口、旧源码与冻结输入均未在本切片改动。
- 作者两项首次过度假设的确切失败次数／时点没有完整原日志，交接明确保留未知，没有用推测补证。本次独立实际重放证据单独保留。

## O01–O06与原义务判定

| 准则 | 本轮状态 |
| --- | --- |
| O01 直接原shape读取 | 已观察通过当前固定输入；不证明任意DataEase载荷 |
| O02 HTTP／身份／窗口／完整树 | 原矩阵通过，但B01使完整树保证失败 |
| O03 CSV／代表／全Symbolic | 原矩阵通过，但B02使不支持过滤结构可误报通过 |
| O04 固定94及普通／`-O` | 已观察94＋10按预期通过；不能替代补充反例保护 |
| O05 临时隔离／错误2与1／干净闭包 | 临时隔离和闭包通过；B03错误优先级失败 |
| O06 独立核实际交付／声明边界 | 首轮验证已执行并绑定；候选当前失败，不签CR最终关闭 |

CR24“显式异常、非空预期、普通及优化失败可靠传播”的旧断言丢失反例已得到有界新实现改善，但三个当前缺陷未修复，不能由这一改善推导CR24关闭。24CR／11QAC／7Sessions、20/24前序状态及其它S052义务保持；本报告不替root更新执行Dashboard，也不把尚未reconcile的旧索引当当前UUT真相。

## 未验域、安全修复及下一轮

没有运行产品／UI／真实硬刷新、数据库／Provider／权限、图片、Playwright／Chromium、webServer进程／env、完整56／DEV49或S053集成；均在当前离线切片之外，不能据此声明通过或要求为本切片补全产品环境。也未做任意JSON／CSV／URL格式的穷尽安全扫描或跨平台认证。

可安全进行集中Builder修复：将B01／B02／B03最小反例稳定纳入当前离线测试，在原实现上明确RED，再实现GREEN；保留当前94＋10同身份矩阵、冻结r004及旧历史原件。下一轮只需实施Delta、这三族同类残余、受影响固定矩阵和重打包字节／干净重放，不重启设计第三轮或扩大通用基础设施。

可重放命令为本目录 `boundary-probes-r001.py`；它从已绑定valid case只在本目录临时副本变异，输出`boundary-probes-r001.json`含每一实际输入SHA及普通／`-O`结果。`independent-replay-r001.json`、四组stdout/stderr和`independent-red-r001.json`记录独立实际执行。临时输入已经清理，来源、变异代码、命令和字节摘要可重建同一反例身份。
