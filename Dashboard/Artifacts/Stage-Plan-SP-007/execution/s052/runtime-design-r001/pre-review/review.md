# S052 最小 runtime Design：首轮独立语义预审

**Design Freeze Validity = FAIL（当前首片生命周期方案须先收敛）；Implementation Entry Readiness = NOT_READY_AS_WRITTEN（现卡设计不宜直接签实施准入）。** 当前首片实质阻断1项；后续Maven配置隔离1项入口注意，另有正常环境变量的修复联动约束。问题是首片不必要地手管persistent context/profile及其收尾证明，不是缺少未来GREEN、产品环境或浏览器下载。改用标准fixtures并去除对应派生承诺后，首片有明确的最小准入路径；后续产品硬前置不应拖住独立浏览器能力验证。

独立来源 `/root/s052_webserver_api_pre_review`，本轮是 runtime-design-r001 的第1轮 full baseline；不是退出见证候选的实现验证，也不重开图片/离线旧轮次。接收端validate/render通过，card canonical SHA为 `99468b2a707550d581f30dd9ae6f0d692658c769af3ba297f8b37bcd9ce7ae86`。卡与pre-review-context所有必读引用摘要重算相等。只写本pre-review三件，未触正在实施的退出见证。

## 一项当前首片阻断：将浏览器能力烟测扩大为自管生命周期

**S052-RUNTIME-PRE1-B01，P2。** `design/design.md`首片、合同 `first_builder_slice.fixture.browser/cleanup`、SM01及required_evidence明确要求 `chromium.launchPersistentContext`、每case自建profile、context.close关闭该browser、监听disconnected及删除profile/temp。当前两技术用例只需要打开自有HTML、读身份、点击和截图，没有跨重启持久存储或复用登录状态要求，设计也没有列出标准fixtures不能满足的具体能力缺口。

这不是API不可用：已装1.65.1的persistent公开API及client源码可以返回拥有Browser的context，不能误报 `context.browser()`一定为null。实际问题是**该路径在本任务中没有必要性依据**，让Builder额外负责浏览器创建、profile路径、异常finally、多资源错误和每case关闭证明，与成熟工具优先/只写必要业务判断的原指令不符。原runtime-readiness报告本就推荐 `chromium.launch({channel:'chrome'})`与新context，未要求persistent。

实际标准实现已具备：`playwright/lib/index.js:211–233`提供worker browser，按配置channel启动并在fixture结束close；`366–447`以browser.newContext为每个测试创建context并在正常/失败/timeout收尾关闭；`455–464`提供page。coreBundle `41568–41583`在未传userDataDir时创建独有临时profile并登记框架清理，标准路径不需要接触用户profile或既有窗口。

最小修复应保持2个技术情境及其oracle，配置 `use.channel='chrome'`、headless、viewport640×360/deviceScaleFactor1，直接使用标准browser/context/page。只保留一个小test.extend fixture管理本任务同worker Node HTTP server及必要route限制，不重新封装browser生命周期。不需为移除persistent而增加browser manager、profile追踪器、通配进程清理、额外reporter或更多测试矩阵。

同时显式撤回这些Agent派生技术承诺：每case独立persistent browser、必须把profile置于证据根、每case浏览器disconnected/profile物理删除证明。使用标准fixtures后worker browser可在SM01/SM02之间共享，各test context/page独立；故不能再要求SM01结束时browser已断连。标准fixture teardown异常继续由框架报告；项目只对自己创建的HTTP server资源负责并保留失败。没有原Goal要求持久profile或逐case证明框架自己的清理实现，撤回它们是有依据的实现简化，不是减少24CR/11QAC/7Sessions、产品场景或可靠维护要求。

当前冻结合同不能由Builder边写边暗改。作者先以明确技术合同修订/新绑定记载以上处理，保全r001和本报告，再让新卡/admission绑定有效版本。无需为这些新增派生承诺向用户请求特批或反向当成原用户must-have；仍须独立确认修改后的技术oracle/清理责任一致。B01修复后，可短Delta复验相关字段与公开fixture路径，不要求重审不变3570源或先运行产品。

## B01修复时必须一并落实的环境约束

现合同保留正常父环境，不输出env，这本身不要求建立通用环境净化器。改为标准fixtures后应静态防止其控制变量把本地新启动改成连接/复用：实际 `playwright/lib/index.js:192–194,552–561`消费 `PW_TEST_CONNECT_WS_ENDPOINT`等连接参数，`432–435`接受 `PW_TEST_REUSE_CONTEXT`；coreBundle `41480–41484`的普通launch可因 `SELENIUM_REMOTE_URL`改走远端。

因此修订应对这些**具体影响本片身份/隔离的控制项**做存在性拒绝或由operator给无这些项的明确环境，不读取或输出其值；确认未配置connectOptions/remote/reuse。不是声称当前父环境实际存在这些变量，也不是认定当前persistent路径已经连接远端。当前persistent直接调用的代码没有走标准fixture的connect分支；这是B01改路后必须同时处理的兼容约束，不能随后作为突然新增finding。其余正常工具环境可按实际需要保留，不因假设风险扩建平台。

## 已检查无问题的首片维度

| 面向维护者的结果 | 当前设计与静态证据 | 判定 |
| --- | --- | --- |
| 两技术身份 | /smoke正常marker、0→真实click→1；/wrong-identity为HTTP200错误marker，同一核验函数rejects匹配固定fingerprint且先记实际值 | oracle清楚，不混入DataEase产品；不能用缺Chrome/超时/断连代替错误身份拒绝 |
| 身份反控的RED资格 | 定义为未来能力反控not_run，明确不是历史产品缺陷RED | 有效；无需另造有缺陷的产品或把expect.rejects通过写成标准test失败 |
| 截图边界 | screenshot原件+SHA+pngjs尺寸640×360，deviceScaleFactor1；不自比较、不用产品golden | 可证明捕获与尺寸，不能推出布局/业务画面正确；无需扩严格像素或视觉矩阵 |
| 实际Chrome版本 | Node binary/CLI/214依赖摘要相等；Chrome Info.plist摘要相等，元数据158.0.8127.38 | 公开channel存在与版本可定位；跨锁版159的协议兼容未观察不是设计失败，实际browser.version必须未来回读 |
| 固定命令/输出 | 本地CLI、repo cwd、明确config、workers1/retries0、forbidOnly、20s/60s；唯一新0700artifact根，路径已定，不删旧证据复跑 | 命令结构可实施；这4文件当前尚不存在，修订后还需有效卡/admission；不使用npx/自动install |
| 任务HTTP边界 | worker内node:http、127.0.0.1:0，两固定HTML route，同进程无toy管理器 | 是必要有限fixture；只限制page请求，未夸称阻断全部Chrome后台网络。server正常/异常关闭仍须框架fixture收尾 |
| 原任务边界 | 不接TCO file/CDP/现有Chrome、不运行DataEase/JAR/H2/Vite、不改锁与退出见证写面 | 范围明确；首片通过也不关闭CR21/产品或整个维护入口 |

B01修复不应“补足原四文件烟测的所有派生证明”。四个文件也只是当前实现切分，不是父Goal必须文件数：如标准fixture简化后不需某文件，可作者说明合并并更新写域；保留小HTTP fixture同样合理。判断标准是必要行为/证据与复用边界，不是交齐四文件或搭出基础设施。

## 当前源码与后续Maven/Vite：路线成立，入口尚未就绪

独立重算source-and-runtime-inputs中的3570项静态来源：frontend_current2392、backend_current435、sdk_current722、build_inputs21，全部摘要相等；214份已装依赖与11调用链引用也相等。这些是源身份快照，不是编译或运行closure。当前必要config/common/dev/pages/pagesConfig/g2-layout在清单中，不能因为归在frontend_current而误称遗漏；新的.env白名单仍未知，不复制用户.env。

已读S047 runner，确实只显式javac七个当前生产Java源和合成main，其余来自旧Jar/支持classes。因此拒绝“七源覆盖后启动整个CoreApplication即证明当前应用”的判断正确；不能改旧二进制掩盖来源缺口。后续选私有源码树正常root SDK install与backend desktop package、Vite DEV分离，符合当前聚合边界。

当前POM确认desktop在generate-resources会move frontend dist到backend static；设计把空dist限制为隔离树的后端专用运行、不声称前端构建成功，这个界限准确。Surefire显式skip，合同记录测试跳过，不把package成功当行为通过。未来仍需固定源树绝对路径/私有m2、依赖坐标、生成Q类/flattened POM/资源、新Jar及SDK来源；缺离线缓存须具体报告，再走标准依赖准入，不升级或自动联网。它们是后续入口硬前置，不是当前browser首片需要具备的输入。

**S052-RUNTIME-PRE1-N01，后续CURRENT-SOURCE入口注意。** 当前两条Maven模板只有 `-Dmaven.repo.local=<task-private-seeded-m2>`，并没有 `-s/-gs` 指向自有无凭据settings。仅改local repository不会禁止Maven默认加载用户/全局settings；“不复制用户settings”也不等于不会读取它。后续精确卡必须明确自有settings/global-settings及必要构建环境，避免默认读取外部配置，与“禁止读取用户settings”保持一致。此处只要求标准Maven选项/新任务文件，不要求修全局Maven。本轮未读取任何用户settings，未证明其实际存在何种内容。由于尚未允许CURRENT-SOURCE构建，本项不阻止B01修复后的browser首片，但必须在对应构建入口前解决。

已读当前Vite/common/dev/pages：现有dev代理7070→8100不能直接借用；合同明确最小任务配置覆写loopback、新port/strictPort、cacheDir/envDir、两个代理并保留rewrite。源门禁实际同时需要DEV与VITE_FILTER_COPY_DEV_VALIDATION。当前所需env全白名单未齐、Vite实际依赖解析/插件写路径未运行，均保持后续硬前置；不能靠安装树可见当Vite环境ready。

## 私有H2/JCache及副作用界限

当前CoreApplication在main硬设java.io.tmpdir为字符串null并启Scheduling；EhCacheStartListener调用ConfigUtils按user.home固定文件取ehcache并覆盖系统属性。设计明确 task home 下固定config与Spring显式config同时生成、work/null真实去向回读，不能只传-Dtmp或-Dcache就宣称隔离，这与实际调用相符。

元数据库与engine分文件、新空白私有库、JCache私有目录、不借Redis、loopback新端口、关闭H2 console、迁移/DDL/演示数据/调度/引擎连接逐项盘点的路线合理。它是后续启动准备，不是已经证明H2迁移兼容/无外连/所有路径受控。本轮没有读取实际业务配置或连接值；启动前仍须固定精确路径、端口、有效参数、fixture准备/恢复和允许连接目标，首次冷启动验证实际生效及归属。父S053的Provider/生产数据库/真实权限责任未被H2替代。

## 三个原业务身份与克制回归

三条scenario JSON pointer、expected与action_contract canonical SHA经独立重算相等；原56 ID集合完整，不使用non_normative_provenance作为运行动作或oracle。

| 原身份 | 本设计保留的关键分界 | 判定 |
| --- | --- | --- |
| OBS-NUMERIC-GAUGE /scenarios/26 | gauge target200复制source500；6761→5093、series原预期；query1/save尝试1成功1；正常重开保留500/5093与空clipboard，不补save恢复200 | 与冻结原义务相符，不能插入history的undo或改成其它类型 |
| OBS-PASTE-HISTORY /scenarios/28 | 200→500→200→500、save0；动作前只读同独占resource的last_saved完整树；拒绝草稿重开后比较同target/type/全树，不用编辑200充作已保存200 | 与r004有效恢复细化相符；clipboard实际采样，不硬填常量 |
| OBS-SAVE-FAILURE /scenarios/44 | bubble-map已保存200→编辑500；浏览器发送前route abort一次，成功save0，不重试；800ms无成功toast/loading释放；unroute后重开200/空clipboard、全树未变 | 不冒充后端写入后事务失败，不给history/numeric套此恢复值 |

三案后续分别准备独占fixture/API/字段ID映射、服务器读取和UI动作；setup请求与业务save分账，不对历史ID直接写，不用page.evaluate改Store制造UI成功。正常numeric优先后再按保存/快照影响启用另外两案，并非把三案拼成一个新oracle。保留56映射、DEV49按实际影响列重跑/同SHA分层复用/not_run，不默认新增56条UI矩阵，也不把三案通过当剩余义务通过。

root在本预审期间追加 `fixture-seed-readback-r001.json`，SHA为 `0d419661594cd19356423cc7fa3f9cf190c3fbce4ea89743f14e584038775844`。本lane已读取该报告并核其四个来源摘要相等；报告给出原30行CSV、基础5列对应和csv/Decimal的6761/5093计算。**本lane没有重算该聚合、导入产品或验证字段/图表ID。** 因此这是后续fixture片可消费的新增来源线索，不再笼统假定完全找不到seed，但不回写冻结Design中的历史Unknown，也不自动证明实际API聚合、私有映射或保存重开。无需因此重开首片或增UI案例。

## 准入分列与修复后预测

| 判定面 | 当前裁定 | 下一最小动作 |
| --- | --- | --- |
| Design Freeze Validity | FAIL，B01的生命周期选型/派生承诺须收敛 | 作者改为标准browser/context/page，保留必要HTTP fixture；明示撤回手管profile及逐casebrowser断连证明，更新有效合同和摘要 |
| 首片Implementation Entry | NOT_READY_AS_WRITTEN | 修订后短Delta核oracle/fixture/env控制/写域，root签匹配独立Builder的最小准入；本报告不代发 |
| 后续CURRENT-SOURCE | 未准入，N01及依赖closure/路径需补 | 明确自有Maven settings和私有repo/source精确输入；不等浏览器GREEN也可继续静态准备 |
| 后续PRIVATE-H2/CR21 | 未准入，尚有精确配置/端口/私有映射/seed实际消费等硬前置 | 依据对应独立卡逐片准备；不拿这些Unknown反向阻止独立首片 |
| CR/Session/Goal | 原状态保持 | 20/24；24CR/11QAC/7Sessions、S052 doing/S053未完，无关闭 |

当前没有其它阻断首片oracle的发现。全部预声明维度已静态核查；不因首个B01提前结束，也不把后续未实现GREEN当成现在失败。B01修复后首片预期可ready，但实际标准Chrome兼容、截图内容、框架/HTTP收尾、host权限和工具运行仍未观察，必须后续真实验证。

本轮未运行browser/server/Playwright/DataEase/JAR/H2/cache、Maven/Vite构建、安装或网络；未读取用户Chrome profile、用户settings、实际配置字面量或无关凭据，未认领既有服务。未对3570项来源逐文件重做全产品语义审查，只重算摘要并沿必要调用链读取；未运行迁移/调度/外连、产品保存或新增数据集。未审正在实施的退出见证源码/候选，不把本报告交错充当其实现Validation。所有未验域及责任保持，三个产物返回后由root安排作者修订，不由本lane修实现。
