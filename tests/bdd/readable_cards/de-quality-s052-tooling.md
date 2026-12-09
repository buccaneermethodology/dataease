# S052 辅助检查、退出见证与浏览器能力

关联CR21–24/QAC09，以及后续QAC08/11维护责任。入口为[S052维护说明](../../../core/core-frontend/tests/quality/s052-tooling/README.md)，阶段进展只看[SP-007 Progress](../../../Dashboard/Artifacts/Stage-Plan-SP-007/Progress.md)。当前quality主runner是s051-v1默认58，S052独立工具未加入该inventory。原24CR/11QAC/7Sessions、20/24不变；本卡不关闭CR、S052、S053或父Goal。

## 已采集证据的普通与优化检查

**给定**维护者提供同一份实际events、CSV和明确资源/组件/mark选择表，文件格式与必要响应齐全。

**当**用Python普通模式和-O检查请求/响应身份、完整保存读回树、mark窗口及CSV全部所需分组。

**那么**合法固定证据退出0；可读但不成立的证据退出1；缺输入、坏JSON/必要结构或必需响应缺失退出2。capture错误与后续坏结构同时存在时先报输入2，不能被前面的业务失败遮住，也不能因-O删除assert而误报成功。具体业务判断不使用assert，拒绝原因须对应实际规则，任意非零不是保护通过。

证据：[离线实现第三轮独立验证](../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/offline-checker-r001/repair-r003/validation/review-r003.md)，工作区普通/-O与源码包隔离普通/-O四轮，每轮158次CLI。158不是新增158个产品场景；它只检查载荷与CSV，不证明真实UI、当前后端/数据库/权限。实际入口和输入选项见business子README。

## 不同尺寸与严格RGBA

**给定**两份受控截图输入，可能尺寸不同、同像素多通道变化、透明RGB或alpha变化。

**当**上层显式调用comparePngFiles或comparePngBuffers。

**那么**尺寸不同明确不可比较且不相等，different_pixels为null；同尺寸逐像素严格RGBA，透明RGB参与，多通道差在一个像素只计1；文件/解码异常可靠传播。该模块没有直接CLI，不因运行一个无main的模块就认为图片比较完成。

证据：[图片有效合同独立验证](../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/image-comparison-r001/effective-r002/validation-r001/review.md)，27项继承+3项边界=30项标准断言，另2项short_scanline/trailing_scanline_bytes只观察解码宽容，实际被库接受，不能计为已拒绝或guard pass。原29+3的30过2失败历史不回写。此处不证明任意坏PNG可拒绝、不可信上传安全或产品视觉正确。

## ready之后自然7不能被外层绿色掩盖

**给定**标准webServer已等到固定toy ready，实际请求成功，而同一个直接child随后自然退出7。

**当**固定观察器记录同run/case/child的exit与close，应用gate和标准reporter读取该终态。

**那么**ready只说明一度可服务；actual exit7仍为应用失败，gate将原passed收紧failed，最终CLI必须非零。只写gate文件但不向reporter返回收紧状态仍会外层绿，故敏感副本需检出这一传播缺口。旧标准Playwright CLI0表示旧spec断言通过，但缺少应用退出终态gate；它不代表应用成功，也不应与外层collector的采集完成退出0混称。

证据：[独立退出候选验证](../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/builder-recovery-r001/exit-witness-contract-r001/validation-r001/review.md)。23/23记录反控属于合成记录判定；实际8条必要影响轨迹+1同A缺gate RED+1同A敏感副本共10次固定运行，3次CLI0/7次CLI1。不能把7个预期非零称成全体基础设施失败，也不能把3个零称成应用全通过。

## Unknown与有界正常停止

**给定**标准test可能failed/timedout/interrupted，或缺终态、组成员证据不足、观察器与组一起受到KILL影响。

**当**gate读取实际可取得的记录并判定停止结果。

**那么**缺/坏/错记录保留Unknown；原failed/timedout/interrupted保持；非零优先于TERM观察。正常无额外子孙的固定C案在直接child0、close及TERM观察后可有界成功，但full_group仍Unknown；leader0却组清理Unknown也不能提升为完整成功。不要从日志、PID消失或自限4秒退出补造raw SIGKILL、TERM发送者身份或group_empty。

这仍是固定SHA Node toy维护合同。真实Java可能有不同TERM退出形态，当前候选不是任意命令管理器或真实JAR维护接入完成；后续Java策略/身份/停止观察另按匹配准入处理，不回改本toy原件。

## 标准Chrome正控与具体错误身份反控

**给定**标准browser/context/page fixtures、公开Chrome channel和任务自有HTTP页，正常身份及HTTP200错误身份页分开。

**当**正常页真实点击0→1并截图，错误页由同一身份函数核验。

**那么**正常页需精确marker、实际非空browser.version和可解码640×360 PNG原件/摘要；错误页实际marker=wrong-runtime-fixture，并由同函数拒绝为S052-SMOKE-IDENTITY_MISMATCH。缺浏览器/超时/断连不能冒充该负控。自有HTTP两案均关闭，标准框架执行结果不升级为全部OS后代/profile删除证明。

证据：[Chrome两技术case独立验证](../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-browser-r001/validation-r001/review.md)，实际Chrome158.0.8127.38/Playwright1.65.1，两case各一次passed，无重试/skip/全局错误；不是DataEase保存重开或CR21通过。保护口径为3786条记录/3785个不同路径，旧清单/报告不修改。

## 原未完责任

本卡没有新增或执行测试，没有创造npm script/runner分组，不重跑无变化矩阵。原56场景映射、真实业务维护入口/POM/spec、当前源码SDK/backend构建与私有H2/CSV字段映射、DEV49/已有SymbolicMap的数据库/Provider/权限缺口、S053完整diff与最终独立对账仍保留。仓库暂无统一自动BDD runner；这张卡是可追溯阅读投影，不能替代实际实现或验收。
