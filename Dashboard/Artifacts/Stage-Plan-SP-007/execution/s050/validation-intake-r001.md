# S050 首轮独立实现 Validation

你是当前候选的独立Validation，保持read-mostly。用户已启动DE-QUALITY-001并要求先独立核实原审查与指令。原24 CR、11 QAC、7 Session保持，当前14/24及QAC02/04，S050五CR尚未关闭。依据原始目标和must-have ledger审查实际实现与测试，主动查证scope narrowing、证据缺口、同类残余和回归，输出有界中文结论。

## 当前冻结输入与实现现态

r002设计、290身份和原fixture已在Builder前经同身份第2轮双PASS独立预审。完整源码/测试现态为unified-candidate-r002/manifest.json的22文件，包含原21候选和一个S048隔离复制集合的一行适配。before/after、完整patch、当前source archive及2568文件replay manifest均提供。root已复算53原候选引用与51修复引用、22现态、2568副本摘要。Builder当前停写。

## 全量运行与独立工作并行

root的normal-default57-r002已经对固定22现态启动，包含完整S049/733。源码、测试、冻结输入与BDD在你本轮期间保持。你可以先完成静态、原合同、全diff和独立定向重放。当前长运行尚未完成，root随后通知新落的normal-default57-r002/root-readback-r001.json与logs/results.json。收到后必须读取完整57结果和733日志，重算实际case/trace、source及退出，绑定实际摘要后才给最终verdict。期间保留pending状态，不把run-start当通过。root第二轮报告完成前，双最终输出保持未签发。

不重复无差异长733。 独立重算三个新入口、旧fixture/类型/控制和修复适配的风险输入。可在自有隔离树按实际归档重建，显式复用既有依赖，禁止原工作区fixture挂载。核archive成员路径/链接、全部2568副本、22现态、Node与7个包依赖及后端预备字节声明。当前源tree与archive是否一致由你独立判断。

## 必查维度

- CR08原逐condition非空合同、96组合和三模式整体空转换，全condition/node数组阶段与拒绝顺序。CR09对象键序/值/类型及数组顺序和重复。CR10合法特殊自有键、null原型原验证域、共享引用/副本独立性，以及真实carrier/session和payload/target的公开结果。
- CR12共同core和小数据工具的实际导入、三wrapper/API/类型/错误union/缺键和值差异，真实调用方兼容，候选模块原未接线边界保持。
- CR16的9共享/37组件适配/14模型域及真实SFC执行路径。独立输入和两侧字面oracle，不许用组件captured或已处理状态回填模型。60轨迹及5控制身份/8见证均达到目标。各层计数以冻结290身份及实际输出为准。
- 新helper深拷贝与结构比较各自合法输入域，真实函数和工具7案，原5fixture入口，types正例/6目标反例，未知导入/失败/cleanup及同进程或临时目录隔离。
- 当前57与旧52/53/54的路径/命令/顺序/指纹/默认及限额，新增遗漏/换序/篡改/子失败传播，README当前与历史含义，空树实际输入可得性及负控。
- S048隔离复制适配只有新增真实依赖，无断言/fixture/oracle/历史证据变更。原39、九演进负控、历史RED、完整57首轮55/57及733的731通过/2执行错误均保留，后续第二轮不得覆盖失败。两处S049错误沿相同S048子入口判断，不把预期负控RED认作业务缺陷。
- OPCM24原义务、scope-delta-audit-r002、用户原意、QAC05/06跨S048/49/50证据合并，原DEV49/保存重开/真实权限/生产数据库等后续S053/S041–S046职责保持。对有界Session证据与整个Goal完成分别判断。
- BDD阅读卡/索引同一290来源，Dashboard doing/14计数与当前候选状态，执行记忆/产品truth放置。稳定产品支持范围未变，KB入口不存在或不适用须明确说明。

## 输出

只写validation-implementation-r001目录，至少review-r001.md、findings-r001.json、case-decisions-r001.json、state-bindings-r001.json、read-manifest-r001.json。先给任务中文理解和claim boundary，再列全部阻断/非阻断、已检查面、未检查理由、同类残余、Original Plan/Scope Delta/Test Gate/KB Dashboard/closeout语言及required repair。首个失败后继续当前预声明维度。当前为首次完整实现Validation，设计审查2/3轮历史保持，不重置设计预算。

本轮目标是当前实现及Session收尾准入，实际closeout/最终Dashboard及post-closeout需root后续落盘并由你作独立final-state绑定。源码/测试/设计/台账当前只读，勿替Builder修复。交齐后停写，所有局部GREEN及schema均不能自行关闭CR/QAC/Session/Goal。
