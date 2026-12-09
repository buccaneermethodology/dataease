# S052 工具维护设计 r002：集中更正冻结合同，待第2轮Delta预审

维护者的目标保持为：从干净环境显式选场景、fixture、目标和全新输出位置，能够独立运行维护工具并分清观察不成立、输入或执行错误、应用失败、预期停止和清理结果。本包只提供 CR-21–CR-24 / QAC-09 的设计输入，未实现新维护工具、未取得 Builder 准入、未独立验收，原20/24、24项发现、11 QAC、7 Session、DEV49及S041–S046延期边界均保持。

authority是原始用户指令及execution/authority.md，completion-contract.json和goal.md:34为其投影。本轮接受卡`SP007-S052-DESIGN-r002`，canonical card SHA=`666fcc3d4d0b547c84c47161e61e610d686da52069e37de078cc2b53165f299b`；card validate与workflow check均pass。这是工具校验，不是独立语义通过。卡文件的raw SHA另列source-trace，不能与canonical摘要混用。

## 本轮修正的问题与最终方案

r001把20个missing-columns场景统一成反方向、把region不可达分支写成完整成功链，是设计错误。r001首轮Design Freeze Validity和Implementation Entry Readiness均FAIL，不能称为已验收合同。本轮明确更正这些未通过的预期，同时完整保留r001文件和原259个case ID，不追认旧预期、不让Builder自行选择正文或JSON。

| 发现 | 本次设计修正及直接入口 |
| --- | --- |
| B01 | 对全部56计划核源；41个missing-columns逐源提取baseline/source/candidate/reopen方向，20个为200→500→500，另21个为500→200→200。动作、fixture、request和expected统一；`direction-audit-r002.json`逐条给原源行与被废止的r001 expected。 |
| B02 | region仅维护实际可达probe：正常配置map/province/amount、打开区域UI并采selectorHtml/dropdowns/treeLabels，终态`probe_complete/REGION_PROBE_ONLY_NO_SAVE`，零candidate/零copy/零paste/零save；关闭dropdown、退出丢草稿并读回last-saved。没有沿死代码增加保存。 |
| B03 | 两checker×normal/-O的四个missing_file原ID维持，统一`input_error/exit2`；坏JSON及输入schema不足也是2。可解析、合schema但证据不成立才是`evidence_rejected/exit1`。 |
| B04 | 物化56场景纯数据计划、299个case各自的文件/事件fixture、逐值oracle、8资源情境及关键保护负控政策；新checker正例已含HTTP/code/resource/save-load配对。stock、field、numeric、S2、history、picture、date等不再只有布尔标签。 |
| B05 | 分开应用leader回收与本代组清空；自然退出后仍有可证自有子孙时执行有界TERM/KILL；所有权或探活不可判时明确unknown/cleanup_error，不扫外部进程。自然0/7、信号、预期stop、TERM、lease等原结果语义保留。 |
| N01 | 58份MJS中49份有当前counterpart，9份为历史归档/当前未知；null不表示当前行为已覆盖，也不要求迁移全部快照。 |

以上均为原合同更正或输入细化，Scope Delta为空，不增加第25项缺陷。第2轮仍属于同工件三轮预算，换revision不重置预算。

## 来源、维护分母与归档边界

继续绑定未变的180文件清点：108 JS、14 Python、58 MJS，168种原字节；逐项来源、引用、内容特征、global、revision diff和counterpart沿用只读r001 source-disposition。62个JS家族中56维护（41 missing-columns、15其他），6归档；最新56个JS文件加5个Python文件为61个维护文件，其余119归档含旧revision。数量是来源处置，不是场景验收百分比。

六个归档家族为capture-active-indicator、indicator-abort、logout-clear、logout-reentry、probe-plugin-metadata、recover-field-compatibility。分别保留私有Vue owner/DOM节点身份、历史emitter/6761旧实例、Vite登录现场/跨页上下文、元数据仅可见性或单次恢复的证据用途。归档不证明其当前等价维护，不关闭S049有界身份/资源/rollback与原保存重开义务。S053只评估已有数据库/Provider/权限证据与具体缺口，真实权限实施仍属于S041–S046原延期责任。

58份MJS的49/9名单见`mjs-counterpart-boundary-r002.json`。旧prepare/grant/readback/basemap guard共9份Python仅做静态来源和保护评估，不执行DDL、授权、配置恢复或真实数据库准备。历史watcher已有0700 root、0600 config、JAR hash、固定loopback命令、环境白名单、xb日志与自身进程组保护；历史PNG已输出sizes、历史review曾识别应用returncode1。新设计不追认历史调用方已误判成功，不否定旧普通Python证据。

## 冻结输入、oracle与运行闭包

机器权威入口为`cases-r002.json`、`source-trace-r002.json`和本设计；场景具体数据在`design-output-r002/scenario-fixtures-r002.json`。原259身份按原顺序保留，新增40个子案另列，共299。每案固定fixture slot、文件内容或明确缺失路径、settings事件、expected逐字段结果及失败指纹。case数量不代替24/11/7/DEV49或既有测试分母。

`fixture-specs-r002.json`保存299份具体纯数据输入；`construct_fixtures.py`只将其UTF-8/base64字节写入**全新**owned目录，输出每文件raw SHA manifest。它不实现PNG decoder、evidence checker、Page driver或manager，不计算通过，不接受UUT传回的pass。输入与expected分开；Page适配器只按真实UUT触发的能力调用提供预定DOM/HTTP事件和原始返回值，不能把expected、pass或任意成功step回调给UUT。维护测试须检查实际方法调用trace和真实UUT输出，未发生的copy/save/query不能靠fixture常量补证。

**运行时闭包**为：已实施的s052维护源码、冻结`cases-r002.json`、`fixture-specs-r002.json`、`construct_fixtures.py`、物化文件及所需固定schema/README；若维护检查读取scenario-fixtures，也必须复制该文件并核raw SHA。`build_design_r002.py`只在Design域校准和生成，运行时不得依赖它或旧MVP。source_ref、旧源码、历史事件、r001和独立预审文件均为provenance-only，正常维护/干净重放不打开这些路径；不能靠相对路径偷读原Dashboard。`validate_design_inputs.py`是设计源核对工具，确需旧源，单独标为Design-only，不混入干净维护UUT入口。

独立物化的安全命令为：

```text
python3 Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/design-output-r002/construct_fixtures.py --output /private/tmp/<全新自有目录>
```

该命令不执行维护实现，输出不是GREEN。重放维护包时由create-replay显式复制上述runtime闭包，原树隐藏后依相同case/argv运行；缺依赖、缺输入、摘要错、偷读原树和子非零必须可靠失败。

## 公共维护模块与API

拟新增`core/core-frontend/tests/quality/s052-observation-tools/`下observer.mjs、scenarios.mjs、watch_runtime.py、compare_png.py、evidence_check.py、check.mjs及README/fixtures。只维护工具，不修改生产接口、历史工具和冻结证据。公共观察API为`runObservation({scenarioId,fixture,context,output})`；fixture显式提供schema/fixture ID、origin、resource/dataset/source/target字符串ID、字段、初态/条件树、type/axes、保存策略、超时与权限层。context显式提供Page/browser能力、借用/自建所有权、fs/output、clock和runtimeErrors；拒绝隐式globalThis.lifeArtifact/s02Select/s02Read/s02EditThreshold、任意step/eval和任意import。

driver自己实现固定正常UI动作：select、summary展开、axis clear/drag、copy/paste/confirm、原生条件编辑、update、save/discard/reopen、分页、DEV端口、截图。scenarios只选择这些固定动作与纯参数，不实现新DSL。getByTestId诊断后须确认唯一details，正常点击summary并等open/pre挂载，之后才读JSON；select等待fieldsReady前也须展开。editor及picture-group都遵守S051当前接线，不能调用私有Vue/hook/Store代替产品入口。

输出`s052_maintenance_result_v1`固定case/fixture/source SHA、evidence_layer、execution_ok、classification、observed、expected、assertion_failures、primary_error、cleanup_errors和resource_readback。observer有效观察通过0、目标断言不符1、输入/执行/清理错误2。probe-only成功分类`probe_complete`，不与应用success混同。watch自然非零按专门合同传播。PNG同时固定compare和equality-gate两个命令结果。main错误与cleanup错误都保留，cleanup不完整不得输出全通过。

只写显式新output槽位，wx/O_EXCL，拒绝输入重合、历史evidence/源码覆盖、symlink或路径逃逸。ID保持字符串；认证/授权/登录响应和配置内容不进入公开结果，业务wire只保留合同必要且脱敏的观察字段。所有输入只读。

## 56个场景的实际操作与逐值预期

56计划逐项列出source SHA、初始views/diagnostic、字段catalog、axes、具体actions、UI动作源行和expected。missing-columns的20/21方向由原`assertTree(r.baseline/sourceBeforeCopy)`、candidate/openSaved matchingQuery核定，不由名称、旧AREA注释或共同模板猜。41场景分别保留轴顺序/字段summary/空可选轴，target最终type、复制的完整tree/ownKeys/undefinedPaths和一次candidate/一次save/服务器重开clipboard空；不能统一改成500或200。

| 关键家族 | 冻结的具体差异与oracle |
| --- | --- |
| stock-line | yAxis顺序open/close/low/high，ID依次1158/1159/1161/1160（完整ID见JSON）；首次排列有相同四成员才允许校准，最多两批drag，第二次仍错立即失败，不尝试第三次。date字段ID1793083721147、deType=1、groupType=d、dateStyle=y_M_d、datePattern=date_sub、sort=desc，逐字段都有单变异反例。 |
| field-compatibility | 九案：loading与network_abort→fields_unavailable，malformed_arrays→fields_unavailable；missing_reference、same_name_different_id、different_type、duplicate_reference、valid_empty→field_incompatible；unreferenced_removed→null且允许paste一次。loading释放后null；每案clipboard不变，零save。具体metadata数组/变异及每案reason/disabled值已冻结。 |
| numeric gauge/liquid | 真实历史wire中阈值200的tableRow/series为6761，阈值500及重开为5093，字段f_279128a5b9f8601b，series.name=amount、type分别gauge/liquid。本次固定这些值及同轮wire对应，不捏造旧脚本没有断言的min/max配置范围。 |
| S2 | table-info/shop列，page/simple/10；paste200一次，正常下一页产生goPage=2且条件树200；原生编辑后query300。两帧300ms采样不当S2 ready事件。零save，退出丢草稿恢复bubble-map200、clipboard空。 |
| history/repeated | history依序200→paste500→undo200→redo500并观察各query；零save、重开原200/空clip。repeated两次operationId=1/2、各一次query、clipboard完整树不变，零save。 |
| picture | 独立picture ID、120×80、complete/visible，paste500一次、save HTTP200/code0一次；重开条件500且clip空、资产再次ready。缺资产不能称图像通过。 |
| static-date | 实际先原生编辑旧target200为2024-03-15，叶值2024/03/15、fieldId1793083721147、filterTypeTime=dateValue、timeType=date、term=gt；该target作为源复制给原source500。第一次save两图日期树均在；再原生恢复symbolic-map amount500与bubble-map amount200并第二次save。只核冻结语义字段，不要求归一化前后own-key/timeType字节相等。 |
| 两DEV role | 三端口×deny/unknown六组合分别保留，独立角色不覆盖其它两项；deny优先。controls全程query0；inflight暂挂原样continue后旧target200/canvas/clip/session保持，六次wire确实完成但不adopt，save0，重开200/空clip。不是后端真实权限。 |
| save-failure / switch | save仅单次transport abort，800ms采样无success、loading释放、编辑500留存但服务器仍200，禁止自动重试；switch在query暂挂后选另一目标，旧target树/canvas/session/clip不变，无save。 |
| empty-target / symbolic-reopen | empty-target原copyReason=empty_source但已有clip可paste，候选一次→完整500树，Observer解绑；无save后恢复200。symbolic在显式owned context/page重开source500，find/getData HTTP200/code0、clip空，只关闭自建context/page，borrowed browser不关。 |
| t-heatmap | 保留canvas可见屏障；20秒内只有SVG而无可见canvas时，先采root故障截图并记录表面节点，再execution_error/2，零save，恢复last-saved500；截图字节来自能力seam，不冒充真实产品视觉。 |

region的源233–234行在区域采样后无条件抛`REGION_PROBE_ONLY_NO_SAVE`，所以源码后面的baseline/copy/save/reopen是不可达历史片段。本维护将该有意探针结束表达为正常probe_complete；fixture明确selectorHtml、dropdowns=[中国/广东省/浙江省]、treeLabels同三标签，candidate/copy/paste/save计数均0。正常关闭dropdown并退出丢草稿，重开last-saved bubble-map200/clip空；borrowed page不关闭。读取selector失败为execution_error/2，恢复失败为cleanup_error/2且restored Unknown，空标签为有效执行的断言失败1。完整map保存链由已有OBS-MAP-MISSING-COLUMNS承接，不由region新增写入。

## 八类资源情境与错误oracle

request用真实request对象关联单调sequence，response body乱序完成按请求顺序落盘，不靠结束时间匹配。finally逐项释放gate、await handler、unroute、等待body、解绑自身handler、disconnect Observer、取消自有timer、关自有page/context并回读。不得清空外部全部listener来伪造“自有0”。

| 情境 | 明确输入/失败点 | exit / classification / 关键结果 |
| --- | --- | --- |
| response_body_reordered | A序0延20ms、B序1延0，完成序B/A | 0/pass；输出仍A body=A、B body=B；自有监听/route0。 |
| body_rejection | response[A].text抛BODY_READ_FAILED | 2/execution_error、execution_ok=false；primary BODY_CAPTURE_FAILED，body=null/capture_error保留，清理继续。 |
| pageerror | paste后终态前发S052_INJECTED_PAGE_ERROR | 2/execution_error；primary PAGE_ERROR_OBSERVED，page_errors含该值，不输出pass。 |
| timeout | operation1无终态，50ms截止 | 2/execution_error；primary OBSERVATION_TIMEOUT，timeout_ms=50。 |
| primary+首项cleanup失败 | 候选999；owned route unroute抛UNROUTE_FAILED，后继listener/observer/timer/page仍需清理 | 2/cleanup_error；主CANDIDATE_TREE_MISMATCH与cleanup UNROUTE_FAILED同时保留；所有后继均有attempt，失败route残余1，不能假报全部0。 |
| repeat借用page | 同P1两run、不同新输出，预有foreign:F1 | 0/pass；两次自有listener0、foreign:F1仍在、借用page仍open。 |
| concurrent自建runs | CA/PA与CB/PB在barrier后并发、输出A/B | 0/pass；分别关闭自有资源、cross-run关闭为空，输出独立。 |
| unknown adapter/import | 适配器加载未声明模块，UI前失败 | 2/execution_error、execution_ok=false；primary UNKNOWN_ADAPTER_IMPORT，UI mutation0、allocated resources空；不是业务RED。 |

这些case均固定primary_error、cleanup_errors和资源回读，见cases-r002。失败残余由外层测试harness在不篡改UUT结果的finally兜底，不把兜底后的资源0改写成UUT清理成功。

## CR-22：应用结果、leader与自建组终态

生产CLI继续固定JAR factory、0700非symlink owned root、0600配置、精确JAR摘要、loopback8110/standalone、allowed env、xb日志、start_new_session；不增加任意command入口。测试API的显式命令factory只换为已冻结的有界Python命令，不启动JAR/数据库。结果分application、termination、cleanup，分别保留raw_returncode、reason、leader_reaped、group_state、TERM/KILL、ownership证据与错误。

自然0→success/0，7→failure/7，信号N→signal/128+N。显式声明的stop、TERM、lease命中策略且清理完整→expected_stop/0，不能叫自然success；未声明TERM143、lease124。先观察到应用自然退出不得由后到stop改写。manager/cleanup故障外层2但保留应用原returncode，spawn失败保留not_started。TERM忽略后KILL的raw_returncode=-9。handler/umask必须在finally恢复调用前的精确值。

**所有权和可观察边界**：Popen建立时记录pid=pgid、start_new_session和父进程身份/创建nonce；在leader仍活时以该Popen与实际getpgid(child.pid)==child.pid证明自身组。leader_reaped并不证明group_empty。若group探活`killpg(pgid,0)`明确ESRCH可记empty；成功/EPERM本身不能证明这是原代组，也不能列成员。leader退出后仍活的成员须持有本次创建时继承的受控所有权channel/nonce握手，并回读其当前PGID与本次PGID一致，才能继续向该组发信号。测试由真实Python子孙持nonce并报告PID/PGID；该能力是显式受控观察seam。普通Java子孙若没有可验证本代成员凭据，不从旧PID、进程名或扫描系统列表推断归属，group_state=unknown/cleanup_error/2；宁可不声明清理成功，不扩大到外部进程。

在所有权凭据有效时，对仍存活的本代同组成员有界TERM，0.15秒测试grace（生产沿明示上限）后仍活则KILL，0.5秒kill grace后回读；分别记录leader_reaped与group_empty。leader自然退出但留同组子孙的冻结案要求应用7/0原结果保留、组最终empty、无关sentinel仍活；所有权漂移或EPERM案不得signal该组，返回identity_drift/unknown、cleanup_error/2。允许探活只限本次已知PGID/已登记成员，禁止扫外部进程。无法证明/无法观察、仍有僵尸或残余均不能写complete。

明确不覆盖脱离自建组的进程、父SIGKILL/系统崩溃。所有测试Python自身限4秒、外层限5秒，finally只清自建Popen或仍有有效nonce/PGID凭据的组；sentinel独立session，断言整个维护过程中存活，最后由其直接owner回收。`process-controls-r002.json`为本轮真实OS/旧watcher控制，证实自然0 leader漏同组子孙、旧handler/umask未恢复，以及独立TERM→KILL原语；这不是新manager GREEN。原自然7反例继续绑定独立review原件，不重复运行23个未变旧观察。

## CR-23：PNG比较与相等gate

支持范围仍是8bit RGB/RGBA、non-interlaced、filters0–4。冻结encoder提供2×3多色、多行、跨filter的具体PNG字节，不扩大palette/16bit/interlaced支持。RGB补alpha255，RGBA逐四元组比较、不预乘alpha；透明RGB差异仍算不同。

必须显式检查signature、chunk长度/CRC、唯一IHDR、存在IDAT/IEND、zlib/scanline长度及filter。已有错误案保留，新增duplicate_IHDR、missing_IDAT的normal/-O具体字节。尺寸不同必须same_dimensions=false、comparable=false、equal=false、different_pixels=null；同尺寸相同/异像素分别真/假且差异数准确。保留sizes/metadata/colors/diff_sample兼容报告字段，旧报告不改。

compare对合法差异exit0，equality-gate对不等exit1；两命令的逐项expected都冻结。缺失/损坏/不支持输入均2/input_error、execution_ok=false、equal=null，不输出成功；普通与-O一致，不能依赖assert。构造器正控调用旧decoder只证明新合法编码输入，不是新decoder执行或浏览器视觉验收。

## CR-24：checker输入与证据拒绝

两模式使用具体events/CSV/fixture三文件：四行CSV中合格500+指定shop两行600/700，同坐标聚合1300；代表ID1来自eligible、shop和坐标一致。合法空query以threshold10000、成功匹配query+空tableRow表示，保存重开证据仍齐；空wire或无匹配样本不是合法零结果。

symbolic-csv核HTTP200/code0、字段映射、坐标聚合与唯一代表行、代表ID/店/坐标/聚合金额；重复坐标不能被dict覆盖。map-stable保留heat、flow、corrected三个标记，各自wireEnd必须在当前wire范围且对应正确type query、诊断tree=request.customFilter、clipboard空；hard-reopen标记必须存在。save/load各HTTP/code成功、同resource ID、顺序及请求ID配对，至少1对，完整filter树一致；重复pair拒绝。当前events和fixture明示pairing，配对身份不能由列表位置猜。

输入缺文件、坏JSON、缺必需schema字段均input_error/2；缺来源字段映射、HTTP业务失败、金额/代表/树不一致、无配对、错resource、非法wireEnd等可解析证据拒绝为1。两模式normal/-O每条同身份，错误时success_output=false。单字段变异从新完整valid fixture派生，不能让Builder补HTTP、code或ID。

backend PID/JAR和flow可见线等不再写常量事实：合成输入runtime_identity=null/visual_observation=null，结果分别Unknown。真实值只有可定位观察来源才可声明。PNG字节相等不证明动画或renderer稳定，pageErrors空不关闭历史ubo。checker工具结果不重新认证历史运行/数据库/权限。

## 可信控制、验证与后续交接

可信RED必须contract valid、execution_ok=true且目标断言指纹匹配；未知import、input/schema/setup或cleanup错误分别报告，不当业务RED。GREEN必须同case身份、同冻结输入/expected，执行真实新维护UUT。`sensitivity-controls-r002.json`给具体目标保护的单项源码断开/变异政策：stock顺序/日期desc、field ID/reason、region禁写、numeric5093、PNG唯一IHDR、checker配对/金额、逐项cleanup、组残余等。变异仅在临时UUT副本执行，绑定实际源码SHA和唯一锚点；目标负例若被错误接受，维护gate必须以不可混淆指纹非零。导入或清理故障不能冒充这些控制命中。UUT尚不存在，因此这些是冻结控制政策，未声称已敏感性通过。

本轮`constructor-controls-final2-r002.json`核原259身份、299输入物化、两新目录字节相同、41方向、region可达性、新checker正例和8资源oracle；方向只改一个值的Design负控命中DIRECTION_SOURCE_CONTRACT_CONTRADICTION。较早同名初次/第一次final自检文件只保留过程证据，当前绑定以final2为准。PNG合法case的normal/-O两子运行共用同一冻结expected，不另造case身份。`process-controls-r002.json`给有界真实Python/OS控制。源/数据一致性和旧行为控制都不是新维护GREEN，更非独立Validation。独立预审的23旧观察、PNG格式与自然7子孙反例继续只读绑定，不重跑无差异180源/长733。

Builder顺序保持公共结果/新输出校验→PNG完整闭环→checker→manager→固定Page动作与56场景→runner/replay。必须先通过本轮双verdict并取得匹配Design/预审/topology摘要的execution_admission，Builder不得修改冻结cases/fixture/oracle来转绿。新`s052-v1`仅在s051原58入口之后追加1项为59；旧顺序/argv/fingerprint和733/290、S04839/184/九拒绝、S051203记录/202id/四图片组子案/两负控各自保留。先做本次影响面的可信验证，不默认重跑未变长矩阵。

Node24/Python3.10+及stdlib可用，不安装依赖。项目无Playwright包不等于宿主无浏览器；root曾观察iab/mcpapps无tab、原生Mac locked，当前没有运行产品浏览器。后续应选实际兼容能力，不把Page适配测试冒充真实UI/权限/数据库，也不绕过既有展示拒绝。

本包三件交齐后Design Lane停写待第2/3轮Delta预审。新维护实现、59入口、空树UUT重放、真实产品浏览器/权限/数据库仍未验证；CR/Session/Goal未关闭。状态、Progress、Skills、生产、旧工具、原测试和r001证据均不在本Lane写域。
