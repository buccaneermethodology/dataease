# S052 辅助工具维护入口

本目录维护离线证据检查、受控截图严格比较、固定Node toy退出见证及标准Chrome能力入口。它们各有独立有界证据，原24CR/11QAC/7Sessions、累计20/24及S052/S053未完责任保持。唯一阶段进展入口为[SP-007 Progress](../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/Progress.md)；这里是维护说明，不改实现、oracle或执行状态。

当前主质量runner为`s051-v1`默认58入口，见[quality README](../README.md)。本S052目录不在该inventory内，按下列独立命令维护；没有`--group s052`或新增S052 npm script，不把各层数量相加成为产品验收数。

## 四个子入口与证据层

| 入口 | 实际能力与已存在证据 | 当前上限 |
| --- | --- | --- |
| [Python离线业务检查](business/README.md) | [第三轮独立验证](../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/offline-checker-r001/repair-r003/validation/review-r003.md)：工作区普通/-O及源码包隔离普通/-O四轮，每轮158次CLI，固定输入、分类与具体拒绝原因有界通过 | 检查已记录wire/marks/CSV；不证明真实UI选择、后端身份或保存重开 |
| [PNG严格比较](image/README.md) | [有效合同实现独立验证](../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/image-comparison-r001/effective-r002/validation-r001/review.md)：27项继承断言+3项边界=30项标准测试；另2项库宽容观察单列 | 严格解码RGBA/尺寸比较；不是通用PNG格式/不可信上传验证或产品视觉验收 |
| [固定toy与退出见证](webserver/README.md) | [独立退出候选验证](../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/builder-recovery-r001/exit-witness-contract-r001/validation-r001/review.md)：27文件候选、23记录反控；实际8轨迹+1 RED+1敏感副本共10次固定运行，3次CLI0/7次CLI1 | 固定SHA Node toy及直接child见证；不证明完整组清空、raw SIGKILL、真实JAR或通用进程管理 |
| [标准Chrome两技术case](runtime-smoke/README.md) | [独立Chrome验证](../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-browser-r001/validation-r001/review.md)：标准fixtures、实际Chrome158.0.8127.38、SM01/SM02共2技术case有界通过 | 自有HTTP页真实点击0→1/PNG640×360/错误身份拒绝；不是DataEase业务或CR21验收 |

子README保留各自生成阶段：Python的94+10、130到158演进不删除；webserver原测量“尚未独立验收”表述属于旧spike阶段，其末尾接续候选及上表独立报告提供后续来源。原失败、root原型/角色偏差和旧结果不回写。Chrome保护统计采用**3786条保护记录/3785个不同路径**，不改冻结清单。

## 依赖与现有命令

工具包[package.json](package.json)声明Node>=20，固定`@playwright/test 1.65.1`与`pngjs 7.0.0`，依赖身份由[npm-shrinkwrap.json](npm-shrinkwrap.json)约束；当前quality主runner另要求Node>=24。本说明不安装、升级或下载。所有执行先确认对应输入/环境和自有资源准入，不把命令存在当本轮已执行。

以下五条在仓库根目录运行，用于已有离线维护入口：

```sh
python3 -m unittest discover -s core/core-frontend/tests/quality/s052-tooling/business/tests
python3 -O -m unittest discover -s core/core-frontend/tests/quality/s052-tooling/business/tests
node --test --test-reporter=tap core/core-frontend/tests/quality/s052-tooling/image/compare-png.test.mjs
node core/core-frontend/tests/quality/s052-tooling/image/observe-decoder-tolerance.mjs
node --test core/core-frontend/tests/quality/s052-tooling/webserver/application-exit-reporter.test.mjs
```

Python真实数据CLI为`business/evidence_check.py`，需显式`--mode symbolic-csv`或`--mode map-stable`及`--events`、`--csv`、`--fixture`三个实际输入路径；选择表是`s052_evidence_selection_v1`。详细输入与退出规则见business子入口。退出0是离线成立、1是可读证据拒绝、2是输入缺失/坏形状等；普通与-O应保持具体结果一致，输入错误优先于业务拒绝。

PNG的`image/compare-png.mjs`导出`comparePngFiles(beforePath, afterPath)`与`comparePngBuffers(beforeBytes, afterBytes)`，**没有直接CLI**。上层须显式import调用，不用`node compare-png.mjs A B`冒充已比较。尺寸不等返回same_dimensions/comparable/equal均false、different_pixels=null；同尺寸严格比较RGBA，透明RGB也参加，单像素多通道差只计1，读取/解码错误传播。

固定toy标准CLI在本工具包目录使用本地`node node_modules/@playwright/test/cli.js test --config webserver/playwright.application-exit.config.mjs`。运行前必须新建0700自有S052_RUN_ROOT并指定源码支持的S052_CASE_ID；外层环境仅给PATH/LANG/TZ/TMPDIR及明确任务变量，不输出值。它只接受固定case/目标，不接受任意JAR或外部命令。原测量config与新退出见证config分开，使用原测量config获得CLI0不能替代新gate成功；不要为了“全绿”把预期CLI1改为0。具体固定轨迹和限制见webserver子入口及独立报告。

Chrome的精确首次命令和三控制键规则见runtime-smoke子入口。当前配置只接受合同固定的run-r001根，且该次原始结果已存在；它不是任意目录的重跑接口。保留原证据，不复制首次命令覆盖已有结果；新的执行需先固化新revision的精确根/匹配配置与准入。标准browser/context/page管理临时会话，项目只关闭自有HTTP资源，不读取用户profile/旧窗口/CDP，不绕过TCO file策略，不自动换浏览器。

## 判读与未完工作

Python每轮158是离线CLI调用；图片30是标准断言，2是已被库接受的宽容观察，不能计为拒绝guard pass；23是合成记录反控，不是23次真实进程运行；toy10条包括RED和敏感副本，CLI1可以是正确的失败传播，CLI0也可能只是旧框架或断开传播的不足；Chrome2是技术能力case。以上不与默认58、原56映射或DEV49混算。

当前工具没有提供真实JAR/POM/CSV业务通过结论。当前源码构建、私有H2/JCache和身份/字段fixture、真实组件/保存重开、业务维护POM/spec、QAC08、DEV49/已有SymbolicMap覆盖评估及S053完整包仍按Progress推进；不从旧Jar/静态CSV计算或这些小入口补记通过。[S052 BDD阅读卡](../../../../../tests/bdd/readable_cards/de-quality-s052-tooling.md)只投影现有行为与边界，不是自动BDD runner或最终验收。
