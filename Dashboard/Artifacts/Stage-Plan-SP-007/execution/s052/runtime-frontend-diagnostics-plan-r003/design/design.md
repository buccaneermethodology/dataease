# R3最薄安全诊断：只读Design候选

R2独立实际报告（b028dadd…）已核得FI01卡在empty_real_bootstrap/unclassified，pageError1、聚合requestFailure8、登录POST0，FI02 skipped；noDiscovery/147/140、后端前置与Vite公开close成立。11处ECONNREFUSED全是ready前webServer探测，不能对应browser的8次聚合失败或推断proxy/bootstrap/cleanup原因。原pageerror正文已丢弃，不能还原。本片不改变139 include、原FI断言或collector。

## 选择与收益上限

主要增量是bootstrap最后安全布尔快照；新pageerror/requestfailed只增加固定类别计数。R3选择module_public_id恒null。它最薄，不额外读metadata/解析URI，也不可能回显路径/export；能区分模块导入、Store/cache、身份与token/time/exp条件卡点，但**缺export类别本身不能定位具体依赖，也不能保证无需再一次观察**。

可选小适配是“合同冻结139公开ID＋本run自有optimizer metadata精确唯一匹配，只返回白名单键”。它可能提高同次定位价值，但要增加metadata形状/归属/URI一对一匹配及负控；未来文件/served URL未观察，仍可能零命中/歧义，不能保证根因。当前不选，不把建议变must-have；若root在Builder前选它，应先做有界Design delta/pre-review，禁止发展通用URL/错误解析器或按文件名猜ID。

## 标准事件的固定投影

复用现pageerror监听点和context requestfailed，不新增观察平台。原pageErrorCount先加1，原routeFailure的active/teardown计数保持；新诊断失败只能落固定unclassified/incomplete，不能吞错误。pageerror类别为module_export_unavailable、dynamic_module_load_failed、syntax_error_other、type_error、reference_error、unclassified；只对已知公开消息模板作不返回捕获的布尔判断或已知name相等判断。

仅保留首个pageerror固定对象：类别、当前Node阶段枚举、相对诊断序号、当前bootstrap尝试序号和module_public_id=null。阶段/序号只是handler采样时点，不证明浏览器内部错误起始或因果；无逐异常数组。

requestfailed的errorText仅在内存与6个固定net::ERR_*字面量相等比较，输出固定net类别/other_transport_failure/unavailable。HTTP404/503按Playwright属于response，不混入transport；原moduleHttpFailure/auth HTTP判据不变。8是现聚合回调增量，不是8个独立URL；新requestfailed bucket只统计该事件，不能拿其和替换原含route/WS catch的计数。另用固定requestfailed_event/route_handler/websocket_handler及active/teardown来源桶补最小归属，原计数每次加1的语义不变。

输出只用固定键/枚举、布尔/null和有限标量计数；不用动态key直方图或逐异常数组。不输出原name/message/stack/cause、任意正则子串、路径/URL/query/export、body/header、Axios、秘密或摘要，不展开raw对象。新诊断不以既有methodPaths通道回显错误路径，也不扩大其原合同范围。

## bootstrap最后完成快照

保留同page.goto、原两次动态import与正常Store/cache读，完整原ready表达式、expectedToken两分支、30秒poll及原失败语义不动。只新增两阶段（空token、state恢复）的固定holder：lastCompletedSnapshot初始null，各已尝试步骤true/false，未尝试为null；字段仅模块是否导入、Store/cache是否可读、uid/oid是否原预期、cache是否匹配及token/time/exp条件真假。真实值永不离开浏览器回调，expectedToken只是布尔。

浏览器内部原catch仍返回ready=false，附最后安全flags；只有import本身被catch时可加同一固定importFailureKind枚举，不能拿Store/cache错误冒充import失败。Node仅严格固定shape投影并让poll返回原ready；page.evaluate若拒绝，标记evaluationRejected，保留“最后已完成”快照作为过去观察，然后继续抛入原safe catch；不补一次evaluate、不把拒绝改false或延长等待。失败finally仍写原case证据，诊断永远不能把失败升格。exp0和无token分支原语义保持。

## R3冷输入与不变边界

为兼容原helper，不新loader：input-manifest直接复用冻结2411/137/1127/46及139清单，仅两活动根改run-r003；contract逐指针迁移30个phase相关leaf，并将本轮source artifact写域指builder-output-r003。私有node_modules/.vite-temp/.cache、wrapper/root/cache/envDir/fs.allow、HOME/TMPDIR、controls、Java cwd/home/config/command均R3。旧Jar/source快照及R1 metadata候选绝不reroot；R1/R2运行根和失败证据只作immutable历史引用。精确活动pointer清单在contract诊断块，manifest实际SHA由新contract绑定；没有未来源码/binding/request/collector摘要预签。

noDiscovery139/common8/147/140、原插件/默认bundle.mts、18347/18348端口政策、真实auth/cache/Store、HTTP/零失败、1worker0retry/maxFailures1、秘密边界、Java raw与全资源Unknown保持。当前四源不改，不接CSV设计，不新FI/业务case。本设计也不证明R3会恢复身份或定位根因。

下一步独立预审本四件；其后source-only精确卡、独立源码核、分别新前端/backend准备、统一准备/请求独立核、root外部双摘要一次运行。R3只沿原FI01/FI02，失败保留不自动重跑；首次看安全分类/最后快照是否足够，不足继续Unknown，不猜修复。少量纯诊断正反控制仅待源码卡，不重复296/754/1007。原24/11/7、20/24、S052 doing、S053 todo及原业务/延期义务保持。

