# S052 成熟工具选型：Playwright Test为主，保留DataEase业务补充

本选型响应`tooling-steering-source-r001.md`中的用户新指令。结论是采用 **Playwright Test + 少量DataEase Page Object/业务fixture/断言**，PNG解码首选pngjs，服务生命周期先用webServer并在锁定版本后验证缺口。r001/r002从零维护observer平台、Page adapter、PNG parser和完整manager的路线不继续实施。原业务义务、56维护家族、41方向及20更正保留；技术派生案例逐项转交、替换或退役，不为保留299数量重新实现平台。

这是选型和设计重基线，未安装、未实现、未运行依赖或产品测试。首轮预审FAIL保留，下一轮是同工件第2/3轮，不重置预算。

## 可直接复用与必须补的最小职责

| 职责 | 成熟方案及官方来源 | 直接复用 | 最小DataEase补充 | 明确不自研 | 依赖/验证/风险 |
| --- | --- | --- | --- | --- | --- |
| 浏览器操作/等待 | [Playwright自动等待](https://playwright.dev/docs/actionability)、[Page Object](https://playwright.dev/docs/pom) | Locator、click/fill/dragTo、可操作性等待、expect重试 | 选图、展开details后读pre、字段轴、复制粘贴、DEV端口、undo/save/reopen | 通用Page适配器、等待循环、独立clock/scheduler | 当前不可解析；锁版本后用真实Chromium+合成页面验证POM，再跑真实DataEase；自动等待不证明业务完成 |
| 测试隔离/清理 | [Test fixtures](https://playwright.dev/docs/test-fixtures) | 每测BrowserContext/Page、fixture setup/teardown | 自有账号/资源ID、后端数据fixture归属与恢复；业务route gate在finally释放 | 资源注册中心、跨run清理平台、伪Page | Context隔离不隔离数据库；初期E2E workers=1、retries=0；共享后端不能因页面独立而并发写 |
| 网络/故障 | [Network](https://playwright.dev/docs/network) | request/response、waitForRequest/Response、route.abort/continue/fulfill | 精确resource/target/type/filter匹配、候选窗口一次、迟到响应不采用、metadata九案 | 通用观察协议、事件总线、HTTP调度器 | route模拟仅归受控故障层；无route正常查询才可引用真实响应。pageerror需项目显式断言，不能假称框架自动判失败 |
| 超时/并行/报告/trace | [TestConfig](https://playwright.dev/docs/api/class-testconfig) | timeout/globalTimeout、workers/retries、HTML/JSON/list报告、trace/testInfo.attach/outputPath | case ID放测试名；附业务wire/树/恢复信息，屏蔽秘密 | 第二套runner、结果schema、重试/并发/报告系统 | 缺环境必须fail setup并列未运行；不能skip或fake Page补成产品通过。Trace可能含凭据，保存范围需控制 |
| PNG文件字节相同 | Node Buffer.equals | 标准文件读取和Buffer比较 | 明确这是字节判定 | 图片格式解析 | 不同压缩/metadata即可能字节不同；不推导像素不同 |
| 解码后严格像素相同 | [pngjs README](https://github.com/pngjs/pngjs#readme) + Buffer.equals | PNG.sync.read、成熟解码与RGBA data | 尺寸不等false；比较width/height和data，必要时很短循环计不同像素；解码错误抛出 | CRC/chunk/filter/色彩解析器 | 最低验证原8bit RGB/RGBA/filter0–4；库可支持更多格式，不继续人为拒绝palette等。完整PNG语法/重复IHDR边界归库与残余风险，不补自研parser |
| 视觉近似/截图稳定 | [Playwright截图断言](https://playwright.dev/docs/test-snapshots) | toHaveScreenshot与差异附件 | 选比较区域/渲染屏障/明确视觉阈值与环境 | 自有截图diff平台；默认再直接装pixelmatch | 截图默认容差不能用于strict像素等同；threshold=0也不能未经AA/alpha/透明RGB例验证就称RGBA严格相同。旧图片不更新，不用--update-snapshots自动接受 |
| 独立离线视觉diff | [pixelmatch](https://github.com/mapbox/pixelmatch#readme) | 如后续确需独立视觉输出，可直接调用 | 仅新增明确阈值的业务需求 | 在现需求下重复直接依赖pixelmatch | 当前不选为直接依赖：Playwright已提供视觉比较，strict用Buffer。其includeAA/感知色差/alpha语义不是字节相等；许可/版本若引入须另核 |
| 服务启动/ready/关闭 | [webServer指南](https://playwright.dev/docs/test-webserver)、[API](https://playwright.dev/docs/api/class-testconfig#test-config-web-server) | command/cwd/url、启动timeout、reuseExistingServer、gracefulShutdown TERM→KILL、进程组管理 | JAR摘要、0700/0600、固定loopback/fixture归属、最小env与应用结果语义 | 先行重建全进程manager、成员扫描/nonce平台 | 当前仅文档证据。HTTP403也能被认为ready，不是JAR/业务身份。锁定版本先做小型隔离spike；自然退出/子孙/环境合并和日志语义尚Unknown |
| CSV/查询业务校验 | Python stdlib csv/Decimal + unittest（[标准库](https://docs.python.org/3/library/unittest.html)） | CSV解析、十进制计算、标准断言/测试运行 | 聚合/代表行、树、HTTP/code、resource配对、marks、合法零行与空观察区分 | 手写CSV parser、统一调度/报告平台、无收益JS移植 | 保留小型Python业务函数及thin CLI；normal/-O下不可依赖assert；Playwright可调用CLI并断言stdout/exit，离线运行不当产品链通过 |
| 包锁和干净检出 | [npm-shrinkwrap](https://docs.npmjs.com/cli/v11/configuring-npm/npm-shrinkwrap-json/) | 标准lock与npm ci | 独立private测试package，只锁该闭包 | 全局注册表、生产依赖升级、全仓锁重建 | 已核planned package/shrinkwrap不被现.gitignore命中，package-lock会命中；精确release/许可/体积待核 |

## 选择独立private测试package

拟在`core/core-frontend/tests/quality/s052-tooling/`创建独立`private:true` package，直接devDependencies仅`@playwright/test`和`pngjs`，版本必须精确锁定；使用标准`npm-shrinkwrap.json`。全部用`.mjs`可避免为本任务引入TypeScript构建或pngjs类型包。不把依赖放入生产bundle，不改前端已有依赖，不重建根锁，不改全局ignore，不强制跟踪package-lock。将来若显式决定引入独立pixelmatch，先给出Playwright截图能力不能覆盖的具体需求。

取舍是多一个小private package与独立安装命令，换取本任务依赖闭包与前端生产构建隔离。`npm-shrinkwrap`是标准锁，npm文档说明与package-lock格式一致且在同目录优先；选择它是适应当前忽略规则，包仍保持private，不发布。实施前通过`git ls-files/check-ignore`确认实际交付，候选重放复制package/shrinkwrap/业务源码/fixture，不依赖原MVP或原node_modules偶然可见。

## 当前事实、Unknown与实施前门槛

本Lane独立复核Node解析：`@playwright/test`、`playwright`、`pngjs`、`pixelmatch`均不可解析。前端package未声明这些依赖，四种候选锁都不存在。安装器的`de-playwright-api:v1.58.2-noble-0828`是远程截图API部署配置并含privileged容器，不是现成Test runner；镜像标签不能推导npm选择版本，本任务不启动该容器。

root的隔离npm元数据读取在纠正初次config setup后遇DNS ENOTFOUND，精确release、发布包LICENSE、dist.integrity、unpackedSize、依赖闭包与浏览器下载体积仍Unknown。官方主仓库许可只能作为候选线索（Playwright仓库Apache-2.0、pixelmatch仓库ISC，pngjs LICENSE可定位），不能当选定发布包核验。当前不执行浮动latest或安装；网络可用且获得匹配安装准入后，核精确版本/完整锁/许可/Node24与darwin-arm64兼容、Chromium获取与digest，再做框架spike。Unknown不阻止完成选型，但阻止声称依赖已就绪或复用已验证。

本Lane重读了官方API及pngjs同步接口：data为RGBA，adjustGamma是独立操作，故strict路径不主动gamma调整、不pack成RGB、不对alpha合成。pngjs README不同段落对旧输入限制和新增支持有版本历史差异，仍需在选定release核对；不能依据当前main文字对未安装版本作保证。

`webServer.env`默认继承process.env，配置对象是否在选定版本中合并继承须核源码/spike；仅写env白名单不自动等于环境替换。`reuseExistingServer:false`作为受控运行默认，已有7070/8100不能被静默认领或关闭。若只连接用户管理的服务，需要明确环境/资源归属和身份读回，且不使用webServer关闭它。

## webServer先行验证，极小补充的准入边界

先锁定release，再用标准Playwright配置与有界Node/Python HTTP子进程验证：正常ready；ready前/后自然7；预期TERM关闭；globalTimeout/lease；TERM忽略后KILL；leader退出后同组子孙；无关sentinel；环境额外哨兵变量；URL403但身份不符；reuse关闭与已有端口；父错误下清理。输出标准报告/trace和能力事实，不能提前填webServer已解决。

若webServer已覆盖生命周期，不建新manager。确有缺口才允许一个很小的preflight/launcher补充：固定JAR argv、摘要与权限校验、最小env、直接应用exit/signal/expectedShutdown记录；停止/超时/进程组回收继续交框架。不得扩成自建Page/进程平台。自然leader同组子孙、身份不可判和父SIGKILL等若框架不能可靠证明，登记风险和原must-have缺口、给安全验证/后续裁定，不以登记冒充关闭，也不为非阻断第三方边界补完整manager。

残余已单列`residual-risks-r001.json`，区分执行依赖、原must-have未闭合和非阻断第三方边界。该记录用于知会用户，不表示已接受延期或已修复。
