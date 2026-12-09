# S052 图片小切片首轮独立预审

**依赖准备：已独立核实。整体29案：当前尚未ready，存在1类能力阻断、2个失败案例。部分实现入口：可签严格匹配的partial-candidate Builder准入。** 部分准入只能交付离线比较函数候选及全部29案的真实结果，不能宣称图片切片完成；两个失败必须继续失败并保留未完成，不能skip、todo、放宽oracle或从原分母删除。

这是新的图片切片首轮；原Design第3/3轮和Python实现第3/3轮均保持历史，不重开或重置。接收端validate／render通过，卡canonical SHA为`fcbbc67bd4bc3532f05b946f5133c422bc6f6610d9985f882480af6e7320f89c`。本lane仅写当前pre-review，未改作者、安装包、冻结输入或产品，未安装／联网／浏览器／服务／DB。

## 依赖准备独立核实

实际四包为`@playwright/test1.65.1`、`playwright1.65.1`、`playwright-core1.65.1`和`pngjs7.0.0`，与lockfileVersion3的标准npm-shrinkwrap闭包一致，无新增额外包。独立从现有npm缓存读取四份归档，重新计算SHA-512 SRI，均与标准锁相等；归档全部普通文件与实际安装逐字节一致，无安装额外文件。四包共11／60／116／27个文件得到核对，不只看package.json版本。

三个Playwright包的Apache-2.0 LICENSE／NOTICE与pngjs MIT LICENSE已从安装文件独立读回，其归档副本一致；14个保护文件，包括生产package、默认run入口和Python十二文件，均与安装前SHA相同。标准锁SHA为`6c390d51500e78ef00801e74592447ce6cb852ae0666626128f627b2865c59ac`，与记录相等。此次没有重跑安装；历史一次网络失败及后续成功仍由原记录保留。本结论是安装／SRI／许可／保护字节事实，不证明Playwright／浏览器／webServer／PNG产品行为。

## 29案输入与有限公开API探针

本合同29个case对象与r004的offline_image_contract逐对象相同。23份原PNG fixture与r003原对象完全相等，且其r002来源摘要匹配；没有把r004的wire fixture引用错当图片来源。

独立使用已安装pngjs公开`PNG.sync.read/write`与文件读取，对全部29案做有限离线能力探针，未创建或运行待实现UUT：

| 分组 | 实际结果 | 上限 |
| --- | --- | --- |
| 13有效PNG比较 | 13符合冻结预期 | 各RGB／RGBA filter、像素差、尺寸差、RGB/RGBA转换的解码能力 |
| 10错误输入 | 8拒绝、2未拒绝 | 当前存在格式拒绝缺口，不能宣称坏PNG全部可靠拒绝 |
| 6RGBA语义 | 6符合冻结常量 | 字节异／像素同、透明RGB、部分alpha、隐式255、单级差和尺寸差 |

六语义案由pngjs编码，预期RGBA直接来自冻结case常量；解码结果逐字节对照这些常量，没有用比较UUT或响应反算预期。透明RGB未合成／归一化，部分alpha128/129和RGB单级变化保留差异，RGB隐式alpha等于255。字节相等、严格像素相等与视觉近似没有混用。尺寸差返回不可比较／不相等的设计不依赖视觉matcher或容差。

## 当前阻断：同步pngjs不能拒绝两份冻结损坏输入

**S052-IMAGE-PR1-B01，P2，整体29案阻断。** `PNG.sync.read`在当前Node24.21.0／pngjs7.0.0下成功接受以下原字节输入：

| 原case | after.png SHA256 | 实际 |
| --- | --- | --- |
| S052-PNG-LIB-ERROR/short_scanline | `2621a77accf3afe160d32adb8d1c1360d3f684ad59d8d018f0e16a827a818e5e` | 返回2×3、24字节RGBA，无异常 |
| S052-PNG-LIB-ERROR/trailing_scanline_bytes | `f957c4bae5e4ba86a844cfe1062f38e1ecaad96a1f28c637d0fc6f344c02aedd` | 返回2×3、24字节RGBA，无异常 |

两案冻结oracle均要求read_or_decode_must_reject=true，当前公开同步API不满足。仅检查解码结果width／height／data.length也无法识别，因为两案输出形态均正常。r002原fixture生成源码分别明确少一个scanline字节／附加一个字节；输入不是本lane重造或错配。

只读已装库实现可见非interlaced同步分支以预期imageSize设置maxLength；观察结果说明它不是冻结“inflate长度损坏必须拒绝”的证明。这里没有把库源码分析升级为所有PNG格式的普遍结论。

为避免无效切换API，另以公开`new PNG().parse(buffer,callback)`逐例在独立子进程窄测：short_scanline触发内部未捕获`Unexpected end of input` error并exit1，未正常callback；trailing_scanline_bytes仍成功解码同样2×3／24RGBA。故异步API不是已经证明能闭合两案的替代路线，其异常路径也不宜直接当小函数的受控错误协议。具体stdout／stderr均保留，不把进程异常隐藏成普通成功测试。

当前不能为满足这两案自行补PNG chunk／inflate parser，也不能改原损坏fixture、启用视觉容差或把成功解码当作损坏输入合法。现有27案能力通过不关闭这2案；未来成熟解码方案／具体范围处置须单列证据与决定。

## 与原CR23尺寸问题的关系及RED资格

原CR23触发是**两图尺寸不同，旧脚本跳过像素循环，却输出different_pixels=0**。独立把原compare_png-r001.py精确字节复制到本目录临时位置，使用冻结different_dimensions同一对图运行，实际exit0，sizes为`[[2,3],[3,3]]`，different_pixels=0，且没有same_dimensions／equal字段。该含混输出RED已复现；没有证据证明历史消费者已据此误判，不能扩成产品误判证明。

short_scanline／trailing_scanline_bytes属于新路线在r003／r004中仍冻结保留的具体损坏拒绝案例，**与原尺寸触发不是同一问题**。它们阻断当前29案图片合同，不等于原尺寸逻辑没有可独立修复的路径。是否以后依据用户成熟复用及风险知会授权提出具体派生要求的Scope Delta，由root作可审查处置；本报告没有降级、删除或关闭这两个must-reject，也不替root预签CR23最终处置。

义务来源须进一步分列，不能反向把Agent生成案例称为原用户点名要求：

| 来源层 | 本轮实际读到的要求 | 两个具体scanline案例的地位 |
| --- | --- | --- |
| 原findings-ledger CR23 | 尺寸不同、同尺寸相同／不同及错误图片输入；原问题是尺寸差的0差异数含混 | 没有点名短scanline或多余scanline字节，也没有承诺完整PNG语法执法 |
| 父goal QAC09／stage-plan:40 | PNG尺寸不等、固定尺寸反例及Python -O可靠识别 | 没有点名这两个具体inflate长度例 |
| Agent设计生成链 | design-output-r001/freeze_contract.py:62–64已把两例列入自研PNG错误矩阵，r002物化，r003／r004继承为10条错误案例之一 | 是比原尺寸义务更具体的Agent派生格式拒绝承诺，并非由原用户／父QAC直接点名产生 |
| 成熟复用设计design-r003.md:99 | 完整语法执法派生退役，保留代表性签名／CRC／截断／zlib错误，非典型宽容性列风险 | 与继续无条件要求这两个具体长度错误必须拒绝之间存在需要显式处置的派生承诺边界 |

因此，本轮没有证据把两例认定为原用户／父QAC不可变的**具体点名must-have**；但它们仍是**当前冻结29案的must-reject**，本预审不得自行删除。root可基于此来源区分提出Contract Patch，显式记录派生要求的继承／退役、原错误输入保障仍如何覆盖及风险知会；在该修正未成立前，当前29案整体未ready的结论不变。本报告不是该Patch，也没有预批其结论。

## 匹配的最小Builder准入

**整体29案完成准入：NOT_READY。部分候选实现准入：READY_FOR_PARTIAL_CANDIDATE_ONLY。** 可独立实现原尺寸及RGBA小比较函数、标准node:test测试和文档，利用已证明的19个有效／语义案与8个已拒绝输入能力；这项可逆局部工作无需先解决浏览器／进程／产品环境，也不要求重建通用基础设施。

匹配admission必须同时固定以下边界：

- 范围仍保留全部29案、原case身份和原输入；**全量29必须运行**，short_scanline和trailing_scanline_bytes必须按原断言真实失败，不可skip／todo／替换预期或计通过。测试入口应保留真实非零结果。
- 最大声明为“部分离线候选实现，19有效／语义＋8拒绝能力有证据、2损坏拒绝未完成”；不能称图片切片GREEN／I03通过或CR23／S052完成。若测试出现其它失败，应按实际新增结果报告，不能预填27通过。
- API只做文件读取、公开库解码、基本形态、尺寸和RGBA逐像素判断；不补PNG parser、不重编码输入后掩盖损坏、不中和alpha、不用视觉容差。所有读取／解码异常传播。
- 不接默认58入口或产品／历史维护消费方，不将尚不能拒绝两案的候选当作可信通用PNG验证器；README明确当前两个解码容忍缺口。仅写image与匹配证据域，business／依赖／锁和旧冻结证据原样。
- 后续独立实现验证分别给已实现能力和未完成2案结果；保留当前整体阻断。风险登记是知会和后续工作输入，不是must-have自动验收或延期批准。

该部分准入允许推进可独立交付的代码和可执行失败证据，不减少原分母；若admission写成“29案全部通过／坏PNG可靠拒绝已满足”，本预审不支持签发。

## 准则与未验域

I01／I02／I04的设计和当前能力证据可用；I03整体未满足，以上两案保持缺口；I05只有旧含混RED资格和可实现方向，没有新UUT GREEN；I06限定部分实现入口成立。没有其它当前实质或非阻断发现。

未实现新comparePngBuffers／comparePngFiles，未验其错误左右对称、多通道同像素计数、打包接线或最终源码包；这些是下一实现验证。未运行浏览器／截图渲染、webServer／JAR／进程组／env、DB／权限、56维护家族／DEV49或S053；也没有穷尽候选解码器、任意PNG语法、性能／内存或跨平台兼容。

可继续严格部分候选实现，或另做成熟解码能力评估／有据范围处置；不能将这份预审当新实现验收、依赖安装自动证明框架能力，或CR／Session／Goal收口。
