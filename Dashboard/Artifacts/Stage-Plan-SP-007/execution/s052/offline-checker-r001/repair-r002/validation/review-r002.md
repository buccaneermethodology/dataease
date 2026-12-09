# S052 离线 checker 实现第二轮 Delta 验证

**结论：FAIL_CURRENT_SLICE，当前剩余 1 项实质阻断。** B01、B02和N01已按首轮实际反例修复；B03对HTTP／code／身份组合已修复，但仍有同根因的capture错误分支抢先返回。此处不新增设计轮次，也不把当前130调用全绿当成边界已全部成立。

本轮是实现第2轮，最多3轮；原Design第3/3轮和独立实现r001证据保持。接收端validate／render通过，卡canonical SHA为 `5b65bdb0537ef427fcb889ddce7a0158d291269f4b338907fd01109067cb573f`。所有写入仅本目录，未改作者／UUT／冻结r004／首轮validation，未安装或启动服务。

## 实际重放与字节绑定

独立工作区普通宿主、优化宿主，以及九文件源码包隔离普通／优化重放，四轮均exit0。**每轮实际94冻结CLI＋10原选择守卫＋10同字节首轮边界＋16同类边界＝130调用**，重复不计新产品场景。普通／优化输出相同，原test_evidence_check.py与三份r004 fixture字节保持；具体组、代表、原拒绝原因和保存读取位置仍实际验证。

首轮自身probe脚本按原字节复制到本validation，仅其`__file__`导致输出位置变化，没有改脚本或回写首轮。12次probe的events／CSV／fixture SHA与首轮逐项相同：原四个阻断触发条件普通／`-O`均得到正确新结果；metadata对象名现为明确FIELD_MAPPING_INVALID。

新增boundary ZIP中正控＋四触发的全部15文件与首轮独立probe输入SHA完全相等。独立把r001精确UUT字节放入本目录临时重放包，运行新10项边界测试，实际exit1、**8个失败**；同输入在r002通过。不是只接受作者RED自报。

九文件工作区／manifest／源码包相等，归档均为安全相对路径普通文件，无外部挂载。before三个文本与r001绑定相等；完整delta patch与实际before→after差异精确相等。原六文件源码包及独立首轮证据未被覆盖。业务源码Assert AST＝0。源码包和测试临时目录均已清理；见`bindings-r002.json`与`independent-replay-r002.json`。

## 首轮发现处置

| 发现 | 本轮独立判断 | 实际依据 |
| --- | --- | --- |
| B01 完整树bool／number混同 | **已修复** | same_json用于save/load和mark/query；原0／false反例拒绝，新增mark差异拒绝、键序不同通过、数组换序拒绝、0／0.0数值等价通过 |
| B02 未支持节点类型被接受 | **已修复** | 金额／shop必须item、中间branch必须tree，叶子额外subTree拒绝；原两个未知叶type及新增branch type／额外子树均命中FILTER_UNSUPPORTED |
| B03 结构错误被业务错误遮住 | **部分修复，仍阻断** | HTTP／code／错误resource＋后续缺body或坏JSON现在2；pageErrors/errors＋同样结构缺陷仍先返回1 |
| N01 metadata对象类型产生TypeError | **已修复原例及必要同类** | originName／dataeaseName非空对象均以FIELD_MAPPING_INVALID明确拒绝1，没有宽catch或成功回退 |

本轮CSV缺必需列改为输入不足2，独立移除amount列得到INPUT_CSV_FIELDS_MISSING；原“响应字段映射缺失”仍按原94矩阵得到证据拒绝1。两者是不同输入层，没有冲突或放松业务规则。CSV重复ID检查移到wire必要结构之后，没有删除该业务拒绝。

## 唯一当前阻断：B03的capture错误分支尚未完成同类修复

**沿用S052-OFFLINE-V1-B03，P2。** `check_evidence()`在调用`decode_wires()`前执行pageErrors/errors的CAPTURE_ERRORS_PRESENT拒绝。虽然wire内部已拆成“全部必要结构读取→HTTP/code/身份”，外层的这个业务判断仍早于必要结构。

两个最小同类反例都以绑定的boundary baseline为正控：

- `page_error_then_missing_response`：只令pageErrors非空、删除query2.body。按冻结合同“结构错误先于业务检查”应exit2／INPUT_RESPONSE_MISSING；实际普通与`-O`均exit1／CAPTURE_ERRORS_PRESENT。
- `capture_error_then_bad_json`：只令errors非空、将query2.body改坏JSON。应exit2／INPUT_JSON_INVALID；实际两模式仍exit1／CAPTURE_ERRORS_PRESENT。

这不是新增通用格式或安全扫描要求，是首轮B03同一优先级谓词在已有capture字段上的残余；也没有误报成功，但0／1／2业务入口的既定分类仍未成立。冻结wire合同59行没有将capture错误排除在结构优先规则之外。

修复只需让CAPTURE_ERRORS_PRESENT在必要输入结构解析之后进入业务拒绝顺序；保持capture错误单独出现时exit1，不能吞掉错误，也不能因把它登记成风险便关闭B03。需注意“必要结构→所有业务拒绝”的边界，而不是只移动到HTTP/code/身份之后再猜顺序。其余已修复面和原94＋10＋26输入保持不变。

可重放脚本：`priority-probes-r002.py`。12次普通／`-O`调用只覆盖B03必要同类、当前CSV缺列和metadata编码类型；其中code／resource＋缺响应、CSV和metadata均正确，只有上述两组×两模式失败。每份输入SHA和实际结果在`priority-probes-r002.json`。没有扩展任意JSON／CSV／URL格式穷尽。

## AC、限制及安全下一步

O01维持首轮固定原shape观察通过；O02的完整树缺陷已修；O03的固定过滤节点边界已修；O04的原94＋10及新增26实际通过；O05临时隔离／干净闭包通过，但错误优先级因B03仍失败；O06本轮独立验证已执行，当前候选仍不能签通过。原旧脚本优化断言丢失的有界RED及新wrong_amount拒绝证据继续保留，不升级CR24最终关闭。

无新增非阻断发现。未重验未变的15业务家族／41方向等设计面；依r004及首轮绑定复用，未据此扩大全面等价声明。产品／UI／硬刷新／真实DB与权限、PNG、Playwright／Chromium、webServer／env、完整56／DEV49和S053均未运行，仍在本切片外；不能声明CR24／S052／Session／Goal完成。

安全下一步为Builder集中完成B03外层capture分支，使用本轮两个最小反例同字节RED→GREEN；保留r004与r001/r002审查，重打实际源码包及delta。在实现第3轮只核B03修复、capture单独拒绝及结构优先同类、原固定矩阵和最终源码包／README／handoff绑定，不重开Design第3轮，也不再扩大无变化域。
