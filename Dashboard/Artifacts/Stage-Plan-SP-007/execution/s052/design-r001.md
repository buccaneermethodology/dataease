# S052 观察工具维护设计 r001（独立 Design 候选，停写待预审）

本交付只提供 CR-21–CR-24 / QAC-09 的实现输入。维护者在干净检出环境显式选择场景、fixture、目标和全新输出位置，运行后能够分清业务观察、证据拒绝、预期停止、应用失败和工具执行错误。当前未实施新维护工具，未独立验收，原 24 项、11 QAC、7 Session、DEV49、S041–S046 延期边界保持；既有 20/24 为进入本 Lane 时的已绑定前序状态，不因本设计或探针上升。

authority 为原始 source-request / execution/authority.md 和 completion-contract.json，QAC-09 定位 goal.md:34。任务卡 `SP007-S052-DESIGN-r001` 的预期摘要为 `746ac0a2551c00cfcf3e276189ca383b80b3702d89e57bcef30474faa746a77d`，接收端 card validate、workflow check 均通过。原工作区有其他任务修改，本 Lane 只写设计三件和 design-output-r001，不执行 Git 写入、安装、启动服务、授权或数据库准备。

## 当前事实与旧判断更正

| 原项 | 当前源码与消费者证据 | 实际成立的维护问题与证据上限 |
| --- | --- | --- |
| CR-21 | 180 文件清点中有 108 JS、14 Python、58 MJS；168 种字节。JS 去 revision 名后 62 家族。多数为 `AsyncFunction(page,browser,fs,runtimeErrors)` 函数体，也有 DOM IIFE，不能全部当成独立 Node CLI。area r008:4–15、75、87–97、333–350 显示固定输出/ID、隐式 global、直接读取 pre、监听和最终写出。 | 参数/上下文与清理需要显式维护合同。S051 当前 editor index.vue:3504–3515 仅 details 展开时创建 pre，旧 driver 不能假设 pre 永在。新 driver 必须走 summary UI 展开。源码存在、syntax compile 或适配器通过不证明真实产品浏览器运行。 |
| CR-22 | watcher:28–52 已有 0700 root、0600 config、JAR hash 和固定 loopback 命令；69 行 xb 日志、独立 process group，122–131 行分别输出 returncode / child_reaped 并给外层退出码。prepare-r001–r004 复制 watcher；watch-symbolic-reopen 仅槽位改名。 | 旧外层 0 可表达“回收完成”，不是已证应用成功。历史 SymbolicFreshRuntimeValidation-r001:60 和 RuntimeReview-r003:50 已识别首次 returncode=1 为启动失败，不能追认旧验收误报。新维护入口将自然应用失败可靠传播，并显式表达预期 stop 与回收结果。 |
| CR-23 | comparator:23–28 尺寸不同跳过像素循环，输出 sizes 与 different_pixels=0。RuntimeNegativePngValidation-r002:22 使用独立 PNG decoder、CRC 与 bytes/SHA，并交叉检查旧工具。未发现当前 core/tests/.codex 代码消费这些旧入口。 | 缺少相等/可比较明确结论存在误用风险；没有证据证明历史消费者仅看 diff=0 而误判。新版本分开比较报告与相等 gate。 |
| CR-24 | UI checker:12–15、map checker:6–14 依赖 assert；合法查询零行与零条观察不同。UI 写死 backend PID/JAR，map 写死 flow 可见线等真值。config_guard-r002 是显式 GuardError/优化模式保护，不能把其保护泛化给另外两工具。 | -O 会移除断言，错误金额仍可能写成功。新版本用显式校验，不复制写死的运行/视觉事实。历史普通 Python 的既有结果不因本风险自动失效。 |

消费者搜索范围记录在逐文件清单：MVP 下 md/json/py/js/mjs 的路径/工具 basename 引用；另在 core、tests、.codex 排除产物搜索四个旧入口名称无命中。未命中不推断所有外部宿主调用不存在。原生宿主通过代码字符串调用的可定位例子见 `evidence/SymbolicPanelReopen-NativeRouting-r001.json`，area Handoff 中有 AsyncFunction 编译/调用形态。真实消费者 contract 以这些原件与 JSON 结果为准。

## 180 文件与场景的完整处置

稳定入口是 `source-trace-r001.json`，逐文件原始路径、SHA、重复组、来源引用行、内容特征、global 依赖、当前测试 counterpart、revision 差异与理由见 `design-output-r001/source-disposition-r001.json`。每文件具有 S052-SOURCE-001…180 ID。字节重复保留多个原路径；不以 168 种字节代替 180 文件，也不以家族数代替独有场景验收。

`scenario-map-r001.json` 为 62 个 JS 家族定位；`scenario-plans-r001.json` 冻结其中 56 个维护家族的具体动作、expected、轴/type 源行及原操作片段。旧修订作为历史变体保留，最新家族维护不表示覆盖所有旧 revision 语义。逐字 revision diff 另存于 design-output-r001/revision-diffs/，不得将删除的旧检查静默视为当前通过。

| 来源 | 本轮处置 | 具体边界 |
| --- | --- | --- |
| 56 JS 维护家族 | 参数 driver 固定场景实现，旧新双向映射 | 41 个 missing-columns 家族保留每型轴/字段/清理差异；其余 15 家族为 empty-target、field-compatibility、inflight-switch、map-region、numeric-gauge/liquid、paste-history、picture-save、repeated-paste、两类 DEV role、S2-pagination、save-failure、static-date、symbolic-reopen，精确列表见 JSON。 |
| 6 JS 归档家族 | 原件保留；理由逐项列明 | capture-active-indicator 私有 Vue owner/DOM 身份；indicator-abort 使用该旧实例快照/emitter；logout-clear 与 logout-reentry 依赖已验证 Vite 实例和登录现场；probe-plugin-metadata 仅目录可见性；recover-field-compatibility 为单次历史恢复。S049 既有身份清理/rollback 与原保存重开义务保持，归档不关闭它们。 |
| 5 Python 文件 | 新维护实现承接 | 2 watcher 槽位版本→1 manager，PNG→compare/gate，2 checker→symbolic-csv / map-stable 两模式。旧文件不改。 |
| 其余 9 Python | 静态评估并归档 | prepare/grant/readback 涉私密环境/DDL/授权；basemap guard 的 rollback/DB 合同不迁移。本轮不执行真实命令。 |
| 58 MJS 文件 | 测试快照/前像/最终源归档 | 分别定位当前 test counterpart 及相等/不同字节；沿当前 quality inventory/replay 维护，不将快照混入新执行分母。 |

上表中的家族名称概述只帮助阅读，JSON 为可逐项定位的清单。尤其两个 role 场景是 DEV 正常 UI 参数端口，绝非真实权限，不能因文件名 role 而归档。S053 仅评估已有数据库/Provider/权限证据与具体缺口，不承担自动实施真实权限；原真实权限实施延期仍属于 S041–S046。

## 维护模块、入口和输出契约

拟新增目录 `core/core-frontend/tests/quality/s052-observation-tools/`：`observer.mjs`、`scenarios.mjs`、`watch_runtime.py`、`compare_png.py`、`evidence_check.py`、`check.mjs`、README。场景参数与冻结输入在独立 fixtures 子树或从本设计 frozen JSON 读取。新增模块只服务维护工具，不修改生产源码，不调用私有组件/Store 方法，也不读真实配置秘密。

公共 Node API 为 `runObservation({scenarioId, fixture, context, output})`。fixture 为纯数据，必须带 schema_version、fixture_id、source_refs、declared_origin/resource/dataset/source/target 字符串 ID、field mapping、type/axes、初始/复制/预期树、允许的 UI 动作、读写/保存策略、超时、权限层 dev_stub、输出 schema。context 显式携带 page/browser（能力对象）、ownership（borrowed/owned）、fs/output sink、runtimeErrors、clock；不依赖 globalThis.lifeArtifact/s02Select/s02Read/s02EditThreshold，也不默认创建带登录状态的新 context。缺能力在任何 UI 写之前 input_error。

这不是“注入一个 step 函数就运行”的空执行器。driver 必须自己实现正常 UI select、details 展开、field drag/axis clear、copy/paste/confirm、原生过滤编辑、update、save、discard、reopen、截图、特定分页与 DEV 端口操作；scenarios 只选择已实现的固定动作及纯数据，不接受任意函数、eval 或动态任意 import。所有 56 个计划的实际动作必须到达，且产生该计划声明的 wire/诊断/DOM 证据。原操作片段用于迁移核对，禁止直接执行旧函数体。

`readDiagnostic` 检查唯一 details，若折叠则正常点击 summary，等待 open 与 pre 挂载后读 JSON；必要时对 picture-group 实际诊断宿主同样处理。不能对折叠 pre 直接 textContent，不能调用 hook/私有 Vue 实例来替代 UI。select/权限桩等待 fieldsReady 之前也要展开，不能只在最终 diag 处补展开。

维护命令形态：

```text
node tests/quality/s052-observation-tools/check.mjs [--case=<stable-id>] [--report=<new-output>]
python3 tests/quality/s052-observation-tools/compare_png.py compare --before <png> --after <png> --output <new.json>
python3 tests/quality/s052-observation-tools/compare_png.py equality-gate --before <png> --after <png> --output <new.json>
python3 tests/quality/s052-observation-tools/evidence_check.py --mode symbolic-csv|map-stable --events <json> --csv <csv> --fixture <json> --output <new.json>
python3 tests/quality/s052-observation-tools/watch_runtime.py --root <0700-owned-root> --jar <jar> --jar-sha256 <hash> --lease <seconds> --expected-stop <declared-reason>
```

observer 是可由已授权宿主显式传 context 的 API，不假设普通 Node CLI 能凭空获得真实登录 page。check.mjs 使用显式能力适配层执行真实 driver，运行的实际 observer/scenarios SHA 进入报告；适配器只提供 Page/HTTP/文件事件，不能把 expected、pass 或全部成功步骤回调给 UUT。真实产品浏览器运行是另一证据层，不随适配测试通过自动获得。

所有维护输出使用 `s052_maintenance_result_v1`：case_id / fixture_id / fixture_sha256、tool/source SHA、environment、evidence_layer、execution_ok、classification、observed、expected、assertion_failures、primary_error、cleanup_errors、resource_readback、output_refs。分类含 pass / assertion_failure / evidence_rejected / input_error / execution_error / cleanup_error / expected_stop / application_failure。CLI：0=所选合同已满足（watch预期stop另列结果）、1=有效执行但观察/证据不满足或 equality gate 不相等、2=输入/执行/清理故障。watch 自然应用非零按下节传播。出现 cleanup_error 即使主断言通过也不能报告全通过。

output 必须显式指定新槽位，wx/O_EXCL，不覆盖历史。输入只读；输出不能与输入/历史 evidence/源码重合，拒绝路径逃逸与 symlink，报告对所需输入逐份绑定 SHA。业务 ID/字段名只从 fixture 取得且保持字符串，不写入固定生产地址或 ID。输出不包含授权/登录响应、Token、配置内容；业务 wire 只记录合同所需且经现有脱敏边界处理的字段。

## CR-21 场景与清理规则

维护者的贯穿动作是“选择 target → 更新基线 → 从 source 复制 → 粘贴 → 按场景 undo/分页/保存 → 重开”。missing-columns 原最新流程通常为 target500 基线、source200 复制、粘贴变200，不能误改成统一500；numeric、history、picture 等为 source500→target200，分别冻结。类型、轴与条件以每案计划源行的实际值为准，历史 AREA 注释/错误名不作为类型 oracle。

field compatibility 明确逐项保留九案：loading、network_abort、malformed_arrays、valid_empty、missing_reference、same_name_different_id、different_type、duplicate_reference、unreferenced_removed；expected reason 取其原冻结数组，不先验统一拒绝空目录。S2 必须执行翻页/精简/10条每页、goPage=2、原生条件改300、不保存后恢复 bubble200。DEV 角色两场景各保留三端口×deny/unknown 六组合及 deny 优先/角色隔离；inflight 场景只暂挂原样 continue，不当后端撤权。

finally 逐项隔离异常，释放 gate、await route handler、unroute、等待 pending body、解绑各 listener、disconnect Observer、取消 owned timer、关闭 owned 页面/context、回读剩余资源。借用 page/browser/context 不关闭。自有监听数不能通过 Page 上全部监听被清空来证明；只核登记的 handler。主错误与 cleanup 错误均保存，第一项 cleanup 抛错不能跳过后续。重复/并发运行用不同输出、独立 ownership registry；finally 不创建未声明 save，不在未知 save outcome 时自动重试。

request/response 用真实 request 对象作为关联键，分配单调 sequence；response body 可能乱序完成，最终按 request sequence 输出，不能以结束时间误配候选。body 读取失败、未结算 handler、pageerror、截图失败、run 超时都显式报告，不以 finally 写出 JSON 冒充观察成功。服务端已保存事实与本地恢复结果分别表达；没有确认恢复就不能写 restored=true。

## CR-22 manager 合同

生产 CLI 保持固定 JAR factory：0700 owned root、0600非symlink配置、精确JAR摘要、allowed env、固定 loopback8110/standalone、xb log、独立进程组，禁止任意 `--command`。测试仅在 Python API 私有 `_command_factory` seam 中将原模拟命令替换为真实 Python 子进程，记录 mode/argv digest；不启动真实 JAR/数据库，不弱化生产根校验。

结果分 application / termination / cleanup 三个对象：application.kind=natural_exit|signal|not_started|not_observed，raw_returncode 保留原值；termination.reason=child_exited|explicit_stop|parent_signal|lease_expired|manager_error；cleanup.reaped/group_identity/term_sent/kill_sent/errors 独立。自然0→应用success/外层0；自然7→failure/外层7；自然信号N→signal/外层128+N。manager/cleanup故障优先外层2但仍保留原应用returncode，不能覆盖为成功。

expected-stop 必须显式列允许 reason。explicit_stop、TERM、lease 命中声明且自身 child 回收完→外层0、application_outcome=expected_stop（不是自然success）；未声明TERM→143、未声明lease→124。先观察到child自然退出时不得被后到stop改写成预期停止。manager error即使reap也为2。TERM超时后KILL只作用当前Popen且验证自身PGID；无关sentinel进程必须继续存活。finally恢复原signal handler与umask，不清理外部root或历史槽位。父SIGKILL/系统崩溃无法执行finally，明确未覆盖；不承诺全OS恢复。

## CR-23 PNG 合同

stdlib decoder 保留合法8bit RGB/RGBA、non-interlaced、filters0–4，分别由独立 encoder 生成多行多像素fixture；PNG signature、chunk边界/CRC、唯一IHDR、IDAT、IEND、压缩数据长度/scanline/filter需要显式校验，普通Python/-O一致。不支持palette/16bit/interlaced须 input_error，不能被assert优化绕过。

像素比较规范为RGBA四元组，RGB补alpha255；不预乘alpha，透明像素RGB不同仍计不同。保留sizes、metadata、colors_before/after、diff_sample兼容报告字段，但 different_pixels 在尺寸不同为null。same_dimensions=false、comparable=false、equal=false 必须同时成立；尺寸相同时 equal 与实际不同像素数一致。compare 对有效不同图片外层0（报告成功），equality-gate 不相等外层1；坏/缺/不支持图片两命令均2，equal=null，不能输出成功。没有源码消费者要求维持尺寸不同diff=0，所以新增维护版本明确schema，旧历史报告不改写。

## CR-24 证据 checker 合同

输入为事件、CSV和fixture；读入/结构/HTTP业务结果/字段映射/匹配样本与业务数值均显式检查。CLI 输入缺失/坏JSON为2，能够解析但证据内容不成立为1，全部合同成立为0。普通/-O完全同结果，不直接禁用优化模式来掩盖依赖assert。

symbolic-csv：至少一条匹配symbolic-map查询，HTTP200/code0；从CSV阈值和shop谓词独立算坐标聚合；每组恰一代表行，代表ID存在且eligible、shop/坐标一致、聚合额和代表额一致；坐标不重复，不以dict覆盖重复组。保存/load按同一resource、请求顺序和fixture pairing匹配，至少一对，完整filter树相等；hard_reopened标记存在且clipboard空。不能从 marks 存在推断网络成功。

map-stable：原三个 heat/flow/corrected reopen 标记各有界 wireEnd 和对应type查询；字段/坐标/amount聚合、诊断树=request.customFilter、clipboard空；至少一个正确资源的save/load pair，每对完整树相同；symbolic hard reopen标记满足。没有save时零pairs不得成功；未匹配type/mark、wireEnd非法、重复配对拒绝。合法查询空结果允许：至少有匹配请求/成功响应，CSV筛选独立算得空，响应确实空，所需save/load和hard-reload仍齐全。空wire/无匹配样本不能当合法零行。

backend_pid、JAR SHA只能来自显式可定位输入/观察，并标来源和证据层；合成fixture不得写成实际后端身份。flow_first_no_clear_lines_retained、flow_corrected_visible_lines_builder_inspected等视觉事实没有真实图像/人类观察来源时为Unknown或不声明，不能常量true。PNG字节相等只表示字节相等，不等于动画/renderer稳定或可见线。pageErrors即使为空也不能关闭历史ubo。当前checker的合成验证不重新认证历史运行。

## 冻结用例、可信 RED 与执行次序

cases-r001.json 的稳定ID沿 CR/QAC→维护情境→系统规则→正例/最小反例/边界→oracle/evidence 映射；case数量只说明测试计划，不是 Goal进度。56家族各有具体recipe、正例和单一故障反例；基础输入、错误/乱序/清理/重复、watcher自然/信号/预期stop、PNG格式全集、两checker普通/-O、runner/replay负控另外列出。失败注入只能改变输入或明确平台seam；测试必须执行真实维护UUT，不能断言自写mock常量。

`design-output-r001/baseline_probes.py` 已执行23条观察，`baseline-probes-r001.json` 绑定原源码SHA并保留实际字段。PNG同一编码fixture尺寸反例、watch自然7真实Python子进程、CSV/map错误金额普通/-O与空观察已复现。checker通过自有cwd镜像原root glob定位，没有修改任何旧源码；watch只有内存Popen命令factory seam。所有子进程已reap，自有tmp已删除。诊断case执行旧diag原片段与Page适配器，折叠pre缺失失败、正常summary展开后通过，这是适配域反例，不称产品浏览器RED。

可信 RED 要求 valid contract、execution_ok=true、目标指纹命中；导入/缺fixture/环境/清理错误不是业务RED。GREEN 使用相同case身份、输入内容和oracle。Builder可新建维护实现与runner，不可改本设计/cases/source-trace、scenario plans、baseline脚本/结果或历史工具来改变expected。若预审发现合同矛盾，由Design revision并重基线，不以换revision重置三轮预算。

建议Builder切片：先公共结果/输出与fixture校验→PNG和checker→watcher结果/清理→Page能力与公共动作→全部场景固定接线→当前runner/replay增量。每片先同身份负例再最小正负/错误/清理回归。最后新增 `s052-v1` 一个明确入口，旧s051的58项/顺序/fingerprint原样保留，当前选择扩为59；run/replay自检必须验证漏项/换序/argv/子非零传播。`create-replay.py` 必须复制新Python/mjs/场景fixture和冻结输入闭包，校验源码与空重放树SHA，不从原Dashboard偷读；显式复用预装Node依赖，不安装。需Python3.10+、Node24；PNG/checker只用stdlib。

已有原733/290、S04839/184与九拒绝、S049 trace、S051203记录/202id/四图片组子案/两负控和DEV49各自保留，不默认重跑未变长矩阵，不以新59入口替代它们。Builder先取得匹配Design/预审/topology的execution_admission，再变更runner等维护源码。

## 分层现态与交接

| 对象/连接 | 来源与本轮贡献 | 当前状态与下一步 |
| --- | --- | --- |
| O-S052-OBS / C-S052-PAGE-DRIVER | 108JS清点→62家族→56维护计划/6明确归档；原操作片段和轴定位保留 | Design候选，公共能力来源可定位，维护接线/真实浏览器均未验证；预审后Builder实施固定动作。 |
| O-S052-WATCH / C-S052-PROCESS | 两旧watcher与真实Python子进程探针分清应用/回收 | 旧行为观察已完成；新manager未实现，私密根/错误/handler/own-group合同待验证。 |
| O-S052-PNG / C-S052-PNG-FILES | 旧decoder对尺寸反例有效执行，冻结合法格式与相等gate | 新decoder/gate未实现；需要同fixtureGREEN及错误图片普通/-O。 |
| O-S052-EVIDENCE / C-S052-WIRE-CSV | 两checker同原字节在自有合成镜像复现-O与空观察 | 新checker未实现；保持真实运行/视觉事实Unknown，未来独立Validator审查原始目标。 |

能力事实：Python/Node和stdlib可用，项目/Python没有Playwright包不等于整个宿主没有浏览器。root补充CUA inventory存在iab/mcpapps、无tab；原生apps受Mac locked限制。当前未实际新建或操作产品tab，不报告浏览器通过，不为旧展示材料绕过既有拒绝；无需安装依赖。后续真实浏览器必须用适用Page API能力或明确适配器，不能假称所有CUA都支持旧Playwright函数体。

本Lane到此交齐三件与自有证据后停写待独立预审。该停写是任务卡规定的Design交接边界，不是Session完成或Goal终止；主Agent继续预审/匹配准入Builder/独立Validation和最终状态治理收尾。未知真实权限、数据库/Provider与产品浏览器层原样保留。
