# S052 最小维护设计 r003：Playwright Test、业务fixture与明确断言

本设计按用户`tooling-steering-source-r001.md`重做技术路线：浏览器使用Playwright Test，PNG解析复用成熟库，进程先验证webServer，只补确有缺口的业务约束。原目标仍是维护者能独立运行所需观察场景，可靠识别应用失败、预期停止、证据不成立与工具错误。原24项/11QAC/7Session、DEV49、56维护家族与20/24前序状态保持。本次未安装、未实现、未运行新框架/产品，下一次是同工件第2/3轮预审。

## 先用一条业务链说明分工

以源500、目标200的场景为例，标准Playwright测试取得本次独立Page和明确归属的DataEase测试资源。`EditorPage.selectChart`选源，正常展开details并读诊断；点击复制后选目标、粘贴并确认。Playwright负责Locator动作和等待，测试自己断言候选请求对应此target、完整条件树为500且只发一次；undo后断言200、redo后断言500。只有原场景要求保存时才正常save，再服务器重开断言保存树及clipboard空。

该例不能套给所有类型：41个missing-columns中20个为target200→source500→candidate/reopen500，另外21个为target500→source200→200。r002已经纠正的方向、源ID/字段轴/股票顺序/region探针等继续作为业务输入。框架不会修正写错的预期，逐源核查与原业务oracle不退役。

Playwright BrowserContext隔离不等于后端库、账号或资源隔离。测试必须持有明确的非生产fixture instance、独占资源和恢复规则，不能对历史固定ID直接保存，也不能用新Page掩盖共享后端污染。

## 新责任划分及不再实现的内容

成熟能力和官方证据逐项见`tool-selection-r001.md`。本设计只留三类项目代码：DataEase页面/业务步骤，纯业务输入与断言，以及成熟工具确实缺少的很小preflight/结果补充。

| 位置（拟新增） | 最小职责 | 不承担的职责 |
| --- | --- | --- |
| `tests/quality/s052-tooling/package.json`、`npm-shrinkwrap.json` | 独立private包，精确锁`@playwright/test`与`pngjs` | 不升级生产依赖、不改全局ignore、不重建前端全锁、不另装直接pixelmatch |
| `playwright.config.mjs` | 标准projects/timeout/retries/workers/report/trace/outputDir；可选受控webServer配置 | 不造runner、scheduler、clock、通用结果协议 |
| `pages/editor-page.mjs` | `selectChart`、`readDiagnostic`、`copyFilter`、`pasteAndConfirm`、`setAxes`、DEV端口、undo/redo、原生日期编辑、save/reopen等少量业务方法 | 不接收任意step、动态adapter、mock Page、eval或跨项目控制协议 |
| `fixtures/dataease-fixture.mjs` | 标准`test.extend`提供业务绑定和自有资源setup/恢复，框架继续管理Page/Context | 不把fixture等同真实数据库隔离，不建立资源注册平台 |
| `specs/missing-columns.spec.mjs`、`editor-flows.spec.mjs` | 标准参数化test/expect，按56家族具体业务断言 | 不执行旧AsyncFunction函数体，不把旧不可达分支转成新保存动作 |
| `specs/pom-contract.spec.mjs` | 真实Chromium合成DOM/网络下验证POM读取和目标断言反控 | 不用fake Page，不宣称DataEase产品E2E通过 |
| `support/png-equality.mjs`、`specs/png-equality.spec.mjs` | pngjs解码+标准Buffer严格比较，尺寸与错误的少量业务规则 | 不写PNG chunk/CRC/filter/parser/encoder，不追求完整PNG语法执法 |
| `business/evidence_check.py`、`tests/test_evidence_check.py` | csv/Decimal业务函数、unittest与thin CLI，normal/-O | 不手写CSV解析，不造异步调度/报告框架，不为统一语言迁移到JS |
| `specs/webserver-capability.spec.mjs` | 锁定版本后有界隔离spike，验证webServer实际覆盖 | 不是完整manager实现，不启动真实JAR/数据库来制造RED |
| 可选`support/jar-preflight.mjs`/极小launcher | 仅在spike证明必要时补JAR摘要、配置权限、固定argv/env或直接应用退出记录 | 不先造PID/PGID成员扫描、nonce通信/回收平台；停止/timeout/process group优先留给框架 |

上述是规划文件边界，本轮没有创建这些实现文件。测试结果用Playwright标准pass/failed/timedOut/interrupted及report/trace/attachments；不继续r002的通用`execution_ok/classification/primary_error/cleanup_errors`平台协议。Python证据CLI的input_error/evidence_rejected是其窄业务结果，保留明确退出2/1，不扩张为统一协议。

## 依赖与标准命令

独立包目录为`core/core-frontend/tests/quality/s052-tooling/`，`private:true`，JS用mjs，直接依赖仅两个测试包。选标准`npm-shrinkwrap.json`是因为本地package-lock被全局规则忽略，而planned shrinkwrap和package路径未命中忽略。发布包精确版本、license/NOTICE、dist.integrity、体积、Node24/darwin-arm64兼容与Chromium下载来源当前Unknown；不填浮动latest，不将远程截图容器标签当npm版本。

未来安装前先核精确版本并锁该包依赖，取得匹配准入和必要权限后才安装；本轮不安装。之后的标准入口拟为：

```text
npm --prefix core/core-frontend/tests/quality/s052-tooling ci
npm --prefix core/core-frontend/tests/quality/s052-tooling run test:offline
npm --prefix core/core-frontend/tests/quality/s052-tooling run test:pom
npm --prefix core/core-frontend/tests/quality/s052-tooling run test:e2e
npm --prefix core/core-frontend/tests/quality/s052-tooling run test:webserver-capability
python3 -m unittest discover -s core/core-frontend/tests/quality/s052-tooling/business/tests
python3 -O -m unittest discover -s core/core-frontend/tests/quality/s052-tooling/business/tests
```

这些是未来命令合同，不表示已执行。`test:*`只调用本包已安装的Playwright CLI对应project，不通过npx自动下载。Chromium准备是单独安装副作用，必须显式记录版本/来源与权限。缺依赖直接加载失败；缺E2E环境明确setup失败/未运行，不能skip或换合成页面后报告产品通过。

初始E2E `workers=1`、`retries=0`，避免自动重跑带保存的流程；并行仅用于已证明独占后端资源的fixture。`forbidOnly`启用，报告与output使用全新任务目录，路径由标准`testInfo.outputPath`生成。Trace只按明确失败策略最小保留，认证state和真实配置在私密运行目录，不复制到公开重放包。

旧quality默认58入口、argv/顺序/fingerprint及733/290、S04839/184/九拒绝、S051203记录/202id/四图片组子案/两负控保持。r002“自研runner必须增到59”的派生计划不继续成为义务；新S052以明确标准项目命令和现有inventory/README的独立分组登记，不让缺E2E环境伪造默认fast检查通过。未来验收必须分别查看offline、helper与E2E结果，不能只看旧58或合计绿数。

## 数据与三种证据层

1. **真实DataEase E2E**：浏览器访问实际隔离应用，真实API/组件/保存重开，使用明确测试账号、库和独占资源。56家族的产品正链在这一层验证；受控route故障保留其注入事实，不当后端真实权限/持久化故障。
2. **真实浏览器合成页面helper合同**：真实Chromium运行`page.setContent`或受控网络页面，按实际selector/details结构验证POM和业务断言，允许测试metadata/错误树/输出读取反控。它没有DataEase业务实现或真实数据库，不能升为产品E2E。
3. **离线业务数据与图片合同**：Python函数消费冻结CSV/wire、pngjs消费PNG/像素数组，分别证明离线规则。它们不证明真实取数、图表画面或权限。

`business-scenarios-r003.json`复用r002纠正后的56份纯业务数据/expected，去除旧Page adapter、action_effects dispatcher、clock/scheduler和自研结果协议。历史ID只作provenance；E2E实际绑定必须提供fixture_instance_id、baseURL、resourceId、datasetId、source500/source200/target/picture ID和字段ID映射、账号引用、资源owner、原始树读回、恢复动作及其授权来源。字段按originName/deType/轴顺序核对；允许替换技术ID，不允许改变200/500方向、字段语义或业务预期。

后端fixture的准备/恢复入口尚未核实，列为执行依赖。没有时只可跑helper/offline，E2E保持未运行；不把框架`storageState`或新context当成数据隔离。纯业务文件在`reusable-fixtures-r003.json`中保留旧PNG/CSV/wire字节，Builder在新包物化所需文件并绑定SHA；不带旧fake Page settings，不依赖原MVP。来源引用均provenance-only，实际重放闭包为新package/锁/源码/新fixture和显式私密环境manifest，不从原树偷读。

迁移时显式剥离r002合成adapter常量：createdAt=100、revision/epoch=1、operationId=1/2、固定canvas占位字节只属于旧helper输入。产品E2E改为同轮copy descriptor、实际baseline session、递增的新operation与实际before/after截图比较。stock首次正确允许一批，只在合法置换时校准第二批，不强迫产品浏览器重复r002合成排列；region三标签/HTML字面量只留合成页面fixture，产品probe捕获实际非空采样。这些更正回到原JS的相对观察规则，不删除其身份/时序/顺序保护，也不以旧fake fixture固定值替代真实浏览器结果。

## 56家族与首轮发现的业务闭合

全部56家族和原源方向保留：41 missing-columns各自axis/type/summary/可选空轴、baseline/copied/candidate/reopen；15其他家族含region、field、DEV role、numeric、S2、history/picture/date、save-failure、switch、empty-target和symbolic-reopen。仍有6家族历史归档，归档不代表其原私有owner/登录现场/恢复义务已等价通过。MJS仍为49有counterpart、9历史或未知。

| 首轮发现 | r003中的责任与验收 |
| --- | --- |
| B01 | 复用逐源41方向/20更正和stock等业务数据；标准参数化spec不统一方向。assert源ID、字段、候选tree和重开tree，框架不承担预期正确性。 |
| B02 | region只操作到区域UI采样，正常完成probe并关闭/丢草稿恢复，候选/copy/paste/save均0；完整map保存由另一个真实场景负责。 |
| B03 | Python小函数/CLI缺文件、坏JSON/schema不足2；可解析但证据不成立1；两模式普通/-O相同字节。 |
| B04 | 复用纯业务fixture与逐值oracle，换标准spec/真实Page/成熟decoder；r002自研adapter/完整parser专属case可退役，不能只把旧fake Page改名Playwright。新用例逐项标证据层。 |
| B05 | webServer优先；锁版spike核before/after-ready7、TERM→KILL、同组子孙、env与sentinel。当前未证明部分保持原must-have缺口，不能称框架自动解决或先造完整manager。 |
| N01 | 49/9表述保留，旧快照不强迁移、不由归档推导覆盖。 |

具体业务保护仍包括：stock open/close/low/high顺序、最多两批drag、日期deType1/groupType d/y_M_d/date_sub/desc；field九案含network_abort及逐项reason/disabled；numeric原wire6761→5093而非猜min/max；S2 page/simple/10、goPage2、canonical300及无save恢复bubble200；DEV角色3×deny/unknown和deny优先/角色隔离；history undo200/redo500；picture120×80及save/reopen；static-date先旧target日期复制给旧source、两次save、只要求语义恢复；t-heatmap canvas故障截图不等于ready；save abort不等于服务端事务失败。这些值均在r003业务数据中可定位。

原299case在`cases-r003.json`逐项映射为保留业务、复用框架、替换输入机制、退役自研派生或待webServer覆盖验证。旧259/299记录只读保留；不把退役数量解释为CR分母减少，也不为凑旧case数重写成熟框架。旧23行为观察仍绑定原字节，未来同业务语义GREEN必须跑新实际实现；来源/结构自检不是独立验收。

## 浏览器业务辅助函数与故障传播

Page Object持有真实Playwright Page/Locator。`readDiagnostic`先确认唯一details，若未open则正常点击summary，再`expect(pre).toBeVisible`、读取JSON；选择图表后等待fieldsReady也必须先展开。无需自建轮询或调用私有hook/Store。业务完成使用公开诊断的新operationId/target/outcome、请求/响应和实际DOM，不以Locator可点击当成paste成功。

候选监听使用框架waitForRequest/Response并在动作前注册，以实际request引用及resource/target/type/完整filter对应，而非“最后响应”。有序wire仅是本测试的小型业务附件，不做通用observer。metadata route九案、save单abort和inflight暂挂都直接用page.route；gate在该fixture/测试的finally释放，route按框架API移除，所有待读响应await并传播失败。未处理的body读取错误不能仅写附件后吞掉。

框架负责Page/Context关闭、超时、失败报告与资源fixture顺序。项目只释放自己增加的gate/listener/自建辅助页，保留业务原始错误与清理失败的标准报告附件；不清空外部listeners、不关闭用户服务。pageerror不是Playwright自动失败保证，项目的窄自动fixture收集本测试unexpected pageerror并显式expect/附带错误；既有已知残余需具体allowlist与来源，不能全吞或因本轮没错误关闭旧ubo。

原八资源情境按责任替换：A/B body乱序仍检查业务request匹配；body拒绝、timeout用框架失败传播；pageerror显式断言；gate cleanup错误用标准fixture teardown并保留失败，不写自建cleanup registry；重复/并发用标准Context/fixture，后端仍须独占；unknown adapter/import专属case退役，实际缺依赖标准失败，不提供空mock后备。真实浏览器合成页面可检POM错误读取，不能当产品持久化或业务状态机验收。

## 图片：三种相等各用合适能力

**字节相等**直接Buffer.equals。**严格像素相等**用锁定pngjs解码，先确认正整数width/height和data.length=width×height×4，再比较尺寸与RGBA data；RGB隐式alpha按库输出核对，不主动adjustGamma、不pack去alpha、不预乘或背景合成。小函数只判断解码结果基本形态、尺寸、Buffer相等和可选差异像素计数，不解析格式。尺寸不等必须显式不相等，different_pixels可为null。坏/缺输入必须抛错，不能返回equal=true；测试对预期错误捕获抛错并验证，而不是将错误当图相同。

**视觉近似**才使用Playwright `toHaveScreenshot`，比较区域和threshold/maxDiffPixels须具体、经审查。严格既有检查不采用其默认容差；threshold0也不是RGBA等同证明，因为AA/感知差异/alpha处理有语义差异。新增库语义案明确透明RGB不同、alpha128/129、RGB与RGBA255、单级边缘差异、字节异但像素同、尺寸不同。现阶段均未运行；如果选版decoder改变隐藏RGB等语义，strict must-have保持缺口，不偷偷改成视觉相等。

pngjs接管解析/CRC/filter等。r002强制拒绝palette/16bit/interlaced及完整duplicate IHDR/missing IDAT语法执法等派生承诺退役，不继续实现parser；选版库可能支持更多合法格式。仍保留原尺寸/相等与代表性损坏拒绝（如坏签名/CRC/截断/zlib）验证；非典型语法宽容性列风险，不因此承诺完整PNG标准验证。pixelmatch暂不直接引入，Playwright已有视觉能力；若另有独立离线视觉需求再核版本和阈值。旧PNG原图/报告不改，禁止自动接受新snapshot。

## 进程：webServer覆盖先测，业务缺口不冒充解决

官方当前文档覆盖command/cwd/url、启动timeout、reuseExistingServer、进程组gracefulShutdown TERM后超时KILL。url允许HTTP403等作为ready，不能证明JAR身份、业务健康或数据隔离；env默认继承，配置对象是否merge须选版源码/spike核对。当前没有可用安装或选定release，因此这些是文档能力，不是本地验证。

受控运行默认reuseExistingServer=false；现有7070/8100不能静默认领或停止。已有用户管理服务只在明确环境归属及身份读回后连接，配置中不让webServer关闭它。受控JAR运行必须仍核JAR SHA、0700 root/0600配置、固定loopback、显式fixture、最小env、日志私密性。优先标准配置/global setup做fs/hash校验；若env合并，使用标准净化外层环境或极小固定preflight，不输出secret值。

锁版后先跑`S052-WEBSERVER-SPIKE/*`：正常ready与预期关闭；ready前/后自然7；globalTimeout/lease；忽略TERM后KILL；leader0/7带同组限时子孙；无关sentinel；env哨兵；403但身份错；已有端口拒绝reuse；父错误/组不可观察。每项使用有界Node/Python toy HTTP进程，不连接JAR或业务库。标准报告是否足以区分应用失败/预期停止、能否观测raw exit与组清空由源码+spike决定，不能把未知写成pass。

只有实测确有业务缺口时才补最小launcher/preflight：一个固定JAR入口做摘要/权限/固定argv/env，并在确需时记录直接child自然exit/signal/expectedShutdown；不重复接管框架停止、超时、PGID扫描和全生命周期。退出语义原must-have为自然失败不算应用成功、预期停止单独表达；若webServer不能闭合，R-APPLICATION-EXIT继续open，不因标准测试返回0关闭CR22。

同组子孙清理、unknown/身份漂移和最小env亦保持待验证。框架仅证明leader退出时不能宣称group_empty；不能扫外部进程或向无法证明归属的旧PID发信号。父SIGKILL/系统崩溃/逃逸组继续明确非目标，作为非阻断残余知会，不为它们重建完整manager。记录风险不是接受延期；如必要原must-have无法由最小复用方案满足，主Agent提交具体环境/范围裁定。

## CSV/查询证据：小业务函数和成熟断言

保留Python csv.DictReader、Decimal、json与unittest，业务函数用明确if/异常，不使用会被-O删除的assert；thin CLI缺输入/坏JSON/schema不足2、可解析证据不成立1、成功0。unittest普通/-O消费同一冻结bytes，并验证合法查询零行与无观察不同。

symbolic核HTTP/code、字段映射、CSV坐标聚合、唯一代表ID/店/坐标与聚合额，拒绝dict覆盖重复组；map保留heat/flow/corrected标记、合法wireEnd、type、tree/clipboard；两者核同resource/request ID的成功save/load配对、完整树、hard reload/空clipboard，至少一个匹配样本/配对。合法空结果必须有成功query且CSV独立算空，不能空wire全绿。新valid fixture已具备HTTP/code/resource与pairing，之后才单字段变异。

合成fixture不写死真实backend PID/JAR或flow视觉true，来源不足保持Unknown。Python离线检查不证明运行Spring Bean、Provider数据库、真实权限或图形可见；Playwright调用CLI只复用业务结果，不把语言统一作为移植理由。

## 实施顺序、验收与残余知会

最小顺序为：核版本/许可/锁与安装准入→标准Playwright smoke及webServer隔离spike→少量POM/details真实浏览器helper→pngjs严格相等与Python业务函数→持有隔离后端fixture的56场景E2E→现有inventory/README与干净包重放。每步保留其层级和未完成依赖，不以smoke或helper绿替代产品。

独立Validator需同时核原CR/QAC和实际包：56源映射与业务差异、成熟能力是否真被复用、有没有偷偷造新adapter/parser/manager、标准失败是否传播、实际依赖/锁/fixture闭包、普通/-O及目标敏感反控、实际E2E环境/保存恢复证据。缺环境/版本不阻止本次规划完成，但限制后续运行/验收声明。

`residual-risks-r001.json`当前列12项：2项执行依赖、5项原must-have未闭合、5项非阻断残余，均有证据/Unknown、触发/影响、owner及验证动作。近期最关键的是依赖版本/浏览器尚未具备、后端fixture隔离未知、webServer退出/同组清理/env仍待测、strict RGBA库语义和CSV新实现未验。用户允许先记录并知会，未授予这些缺口自动延期或关闭。

本Lane交六件后停写待第2/3轮新路线影响面预审；不改r001/r002、旧报告/源码/测试/台账/Progress/Skills，不安装、不实现、不启动服务或数据库。source/static、规划自检、框架/合成层、产品E2E与独立验收各自保持边界。
