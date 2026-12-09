# S052 最小浏览器与隔离产品运行设计候选

下一步只申请并实施一片：**用已安装Playwright Test和系统Chrome公开channel，在任务自有HTTP页面验证身份、真实点击、截图及正常清理。** 这片不需要DataEase、JAR、H2、Redis或Vite产品服务，不安装下载，不接触现有Chrome窗口。后续产品路线另有明确前置，不把浏览器烟测说成CR21或产品通过。

本轮仅设计：所有新用例与运行结果均为not_run。当前原24CR/11QAC/7Sessions与20/24保持，图片/离线Python已完成轮次不重开。原执行Goal规定root协调、独立Builder写生产/测试、另一个独立Validator核验；本候选仍须独立预审和匹配admission，不能自行作为准入。已有必要操作业务授权持续有效，无须重复业务确认。

## 首片：RUNTIME-SMOKE

未来独立Builder只新增以下4个文件，不动锁文件、产品src或正在实施的webServer/退出见证写面：

- `core/core-frontend/tests/quality/s052-tooling/runtime-smoke/playwright.config.mjs`
- 同目录 `runtime-smoke.fixture.mjs`
- 同目录 `runtime-smoke.spec.mjs`
- 同目录 `README.md`

当前这4路径均不存在。唯一执行证据目录拟定为`Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-browser-r001/run-r001`。由匹配准入创建全新0700目录，已有目录则失败并分配新revision，不删除旧证据来复跑。固定argv、工作目录、单一任务env、2个技术用例、清理与禁止事项完整定义在completion-contract.json的first_builder_slice；不要从本文推导额外实现文件或平台。

使用标准test.extend fixture在worker内建立Node http server，绑定127.0.0.1:0。只有正常`/smoke`与反控`/wrong-identity`两条固定页面：正常页面身份`s052-runtime-smoke-v1`，有可访问按钮“加一”及output；反控返回HTTP200但身份`wrong-runtime-fixture`。同进程server不派生进程，不需要通用manager、shell wrapper或改旧4秒toy服务。

通过公开`chromium.launchPersistentContext`，以owned证据目录内mkdtemp新profile启动`channel: chrome`、headless、640×360、deviceScaleFactor1；用公开context.browser().version()回读实际版本，若取不到就Unknown并使身份条件不满足，不发明browser.process等API。不得使用CDP、已有profile或既有窗口。context.close结束该任务browser；finally逐项关闭自有HTTP连接/server，删除自己新建profile与临时目录，保留截图/报告。清理错误必须使本次失败并保留主错误，不把断连事件扩大成任意操作系统后代进程都已清理的证明。

操作者的可观察结果：正常页初始0，真实点击后1；页面身份严格匹配；标准PNG截图能以已安装pngjs解码为640×360并保存原件和SHA。截图证明捕获能力，不做PNG自比较来宣称视觉正确，也不使用产品golden。反控必须在真实打开HTTP200错误身份页后，由与正控同一身份核验函数拒绝，标准expect(...).rejects匹配明确`S052-SMOKE-IDENTITY_MISMATCH`指纹，并先记录实际错误marker。缺浏览器、断连、超时、缺文件等无关失败不能冒充反控成功。

Playwright配置限定2技术用例、workers1/retries0/forbidOnly、单测20秒、全局60秒、list+JSON、输出到owned目录。页面请求只允许这个任务HTTP入口，其它page请求拒绝并记录；不宣称阻断Chrome全部后台流量。正常与异常收尾使用成熟fixture生命周期，不写自制重试/进程管理器。

固定未来命令（**本轮未运行**）：

```text
cwd: /Users/xiaomei/Documents/projects/dataease
env: S052_SMOKE_ARTIFACT_ROOT=/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-browser-r001/run-r001
argv:
  /Users/xiaomei/.nvm/versions/node/v24.21.0/bin/node
  core/core-frontend/tests/quality/s052-tooling/node_modules/@playwright/test/cli.js
  test
  --config
  core/core-frontend/tests/quality/s052-tooling/runtime-smoke/playwright.config.mjs
  --workers=1
  --retries=0
```

保持正常父进程环境，不打印env。源输入、Node binary、214个已安装JS依赖文件与Chrome Info.plist SHA已绑定；实际执行前重核Chrome元数据并记录browser.version。Chrome当前158.0.8127.38与锁版159存在版本差异，烟测失败先保留真实指纹；只有确认不兼容或确需锁版时，另以本包CLI准备159/revision1255与ffmpeg1013，禁止自动下载、运行install chrome替换系统版本或更改全局工具。新浏览器渲染条件不静默复用旧截图。

未来RED资格只有错误身份的实际拒绝指纹，当前状态为not_run；它是能力反控，不是历史DataEase缺陷RED。GREEN只表示正常页面、反控和清理在上述边界成立。独立Validator应绑定实际4文件/完整差异/CLI结果/PNG及清理证据，不以作者报告或标准CLI零退出单独代验收。

## 当前源码：S047七源不能代替完整应用来源

已读S047现有runner：显式javac仅编译SymbolicMapHandler、SQLProvider、Field2SQLObj、Table2SQLObj、Dimension2SQLObj、Quota2SQLObj、ChartDataBuild及测试类，运行的是SymbolicMapFilterRegression的合成H2 main。其它类与库来自旧Jar和target/classes。这个成熟入口可保留为相应Handler有界回归，但没有覆盖Spring全控制器、当前SDK、实体、迁移、配置及应用启动；直接把七源放classpath首位启动CoreApplication不能证明整个保存API是当前源码。不能手改旧Jar、覆盖二进制或只用同名class宣称来源闭合。

最省风险路线是新`runtime-source-r001`独立card，在私有source树按现有Maven入口构建当前SDK及core-backend，不聚合core前端，不clean原工作区。source-and-runtime-inputs.json以摘要列出3570个当前frontend/backend/SDK主源码、资源和构建输入（排除target/dist/生成static）；这是静态源快照，尚不是完整依赖build closure。应复制到新任务树，拒绝原工作区fallback，前后重核实际输入。

未来先在私有m2以现有artifact/POM白名单种子尝试离线root SDK install，再直接backend package -Pdesktop；命令模板见合同，实际card必须把私有m2/root路径绑定成固定绝对路径后才能执行。禁止复制用户settings、真实.env或凭据，禁止安装到用户全局m2。缓存缺项则记录精确坐标、版本、来源、目标目录及标准依赖准入，不升级或自行联网。本轮没有测offline依赖是否齐全。

后端Maven desktop会move前端dist。因为当前前端拟由Vite DEV提供，可在隔离source树建明确空的frontend/dist供资源阶段，排除旧generated static，产出后端专用Jar；不能把空目录当当前前端构建成功。若确需打包前端，另以本地Vite直接build并审查插件产物，不调用带npm i的build:flush。本轮只定义路线，不预签Maven一定成功；Tests skipped必须显式记载。最终绑定新Jar、嵌入SDK与每个实际源输入、生成资源/QueryDSL和构建日志，才能把其行为归到当前代码。

前端复用现有vite.config/common/pages/dev和已安装依赖，在任务源码副本里用最小Vite配置覆写loopback、新port/strictPort、私有cacheDir/envDir及两个API代理。现有dev固定7070→8100不能直接用；/api与/api/f的既有rewrite保持。通过本地Vite CLI直接`--mode dev --host 127.0.0.1 --strictPort`，不运行原npm dev的0.0.0.0入口，不升级依赖。当前MVP门禁实码要求import.meta.env.DEV与VITE_FILTER_COPY_DEV_VALIDATION同时满足；任务新env仅白名单显式设置，仍是DEV权限桩，不接线真实权限。确切需要的其它前端env白名单仍须下一card查明，不复制用户.env填空。

## 私有H2/JCache：先封闭路径，再启动一条受控链

后续`runtime-private-r001/run-r001`只使用新建资源，具体相对布局已在合同逐项规定：home、work/null、config、metadata/meta、engine/data、cache、logs及data/excel/report/font/share-secret/drivers/custom-drivers/static-resource/exportData。私有JVM user.home下必须存在ConfigUtils固定位置`opt/dataease3.0/config/application.yml`的最小任务配置，Spring也使用明确任务配置；不能认为-Ddataease.path.ehcache或一个外置Spring yml就覆盖早期EhCacheStartListener。只用单一active=desktop，不能附加逗号profile导致LocalModelUtils枚举解析不明。

两个H2文件分别用于元数据库和引擎，保留MODE/大小写条件；单进程候选关闭AUTO_SERVER，冷启动核实兼容。默认JCache路径全部私有，不启动Redis。数据库、缓存、日志以及所有上述资源目录都必须回读实际生效路径；主类硬写tmp为null，因此工作目录内work/null需明确创建并实测文件去向，不能谎称-Dtmp覆盖生效。H2 console关闭，服务仅loopback且使用新任务端口。新端口值由未来card固化；不借现有7070/8100/8110。

InitSqlListener/ddl-auto会写新库，CoreDataInit初始化设置/菜单/演示数据，DataSourceInitStartListener会初始化引擎、池和任务，应用还有Scheduling与Xpack任务初始化。下一独立Builder必须先盘点任务fixture和有效连接目标；只允许新空白私有库、自有数据源及明确白名单的任务资源，不能导入真实连接或凭“desktop”推定无外连。使用现有成熟webServer/fixture管理精确任务进程并保留退出见证，不新造manager；首次冷启动需观察迁移结果、归属、监听与有效配置，再做产品动作。

## CR21最小维护入口：先正常保存，再独立验证历史和失败分支

后续E2E拟落`tests/quality/s052-tooling/e2e/`：一个标准Playwright配置、一个owned-dataease.fixture、一个只封装DataEase业务动作的editor-page POM、numeric-gauge/history/save-failure三个spec和README。POM只做打开编辑器、定位、DEV角色、复制/粘贴/确认、undo/redo、保存/退出重开及只读诊断；禁止通用adapter重造平台，禁止page.evaluate改Store冒充UI操作。网络/trace/report复用Playwright，离线证据业务校验复用已独立通过的checker，PNG沿既有小函数；不改冻结输入。

必须先证明fixture instance/resource/chart/dataset/字段ID映射独占，原历史ID仅追溯，禁止直接写。原始数据seed来源目前未知，尤其6761/5093不能凭默认新演示数据或拼凑聚合数当已相同。下一fixture输入card须绑定可追溯原始数据、字段编码、完整过滤树及实际类型；来源缺失则setup_failure，不能换oracle或把当前草稿充作服务器last_saved。setup创建请求与业务save次数分账，不可因搭fixture多发一次保存而改原场景动作。

| 优先级与冻结身份 | 操作者目标和原动作 | 必须观察的结果与反例边界 |
| --- | --- | --- |
| 首条产品链：OBS-NUMERIC-GAUGE | 独占gauge目标200，复制source500，粘贴确认，正常save一次，退出重开 | 原数值6761→5093、series原预期；candidate query1、业务save尝试1/成功1；完整树及重开500/5093，空clipboard。保留已保存500，不能为了统一清理再save恢复200。 |
| 随后：OBS-PASTE-HISTORY | 先绑定服务器last_saved完整树；编辑target200，copy500，paste、undo、redo；退出拒绝草稿重开 | 原顺序200→500→200→500及对应真实query；业务save0；最终同resource/target/type与动作前last_saved完整树比较。禁止把编辑200假定已保存200，也不新增save。 |
| 同保存影响负路：OBS-SAVE-FAILURE | 独占bubble-map已保存200，复制粘贴500，仅一次save在浏览器发送前route abort；不重试 | abort1、成功save0、800ms无成功toast、loading释放、编辑500保留；释放route后重开bubble-map200/空clipboard，服务器完整树未变。此处不宣称后端事务失败。 |

这些是原冻结业务表的3个独立身份，不是拼成一个新流程。把undo插入numeric-gauge、给history补保存、把save-failure改为后端写后异常，都会改变原oracle，应先退回设计而非自行修预期。numeric正链第一条跑通后，按实际共享保存/快照影响再启用后两条；若环境准备失败，不以smoke/helper绿测关闭任何一个产品场景。

冻结expected/action_contract以source-and-runtime-inputs.json的scenario JSON pointer与摘要为准，non_normative_provenance递归禁止作为runtime前置/动作/oracle。当前56身份完整保留。旧大表runtime_status/independent_review_status是冻结历史字段，当前设计按已绑定独立第3轮裁定读取有效性，不回写历史。

## 克制回归与交接判据

首片只跑2技术用例，不跑默认56、默认完整Node/类型或新增UI矩阵。进入产品片后先一条numeric正链，再原history与save-failure；DataEase POM自身变更按其影响做最小正反例，不为零风险文件写镜像测试。后续DEV49按实际受影响类型/共用逻辑/入口列重跑、同SHA证据复用（注明层级和理由）、not_run/Unknown；原56映射保持，不把三个新spec当其余已验收。

本轮没有引入依赖、修改API/产品行为、放宽PNG/业务条件、删除原义务或启动任何代码。本次只输出设计候选4件，已完成评估报告及退出见证独立Builder原件保持。首片可交独立预审；后续源码依赖closure、fixture raw seed/私有映射、产品运行revision和新端口仍为明确Unknown且是相应片的硬前置，不阻止独立浏览器烟测先推进。
