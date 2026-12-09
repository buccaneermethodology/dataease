# S048 独立验证输入说明（候选产生前）

本说明由root控制lane准备，是验证阅读指引，不是已发现问题的最终裁决。主实现由独立s048_builder，Validator必须自己读取原意、r002设计/39案例、pre-review-r003两项解释约束、implementation-clarification-r001以及最终候选/实际完整diff。当前说明产生时实现仍WIP；以下均要求检查最终是否落实，不得拿早期片段当最终事实。

## 完整分母与分层

S048覆盖CR01/02/03/04/06/14；完整Goal24CR+11QAC不减，当前只有S047四项独立关闭。39case及其可达子轨迹均须给证据/结论，不能每ID一次任意assert就计覆盖。真实Pinia、原SFC逻辑/模板按钮、实际canvasUtils及dataVisualization API包装到request seam必须实际执行；外壳/HTTP可控不代表后端/浏览器保存重开，S053责任保留。最终候选归档、依赖与fixture可得性和实际工作区字节分别核对。

## 优先复核的真实行为

- Manifest登记读取同raw身份；历史发布根、selection、query gate及readDesign同根。普通同tuple历史不推进document generation；未追加/伪造Manifest不扩权。
- 合法日期/多选/多条件一次确认；窄单选仍实际工作。分流只接纳已知合法普通形态，未知displayType/deType/字段与非法值不得借legacy绕过；失败latch需重复确认/重开语义。query-only退出不撤销同文档保存资格，覆盖保存中改普通形态后ACK身份采纳。
- 确认/undo/redo不取消已捕获同文档发送；target/mode/身份/clear/卸载及A→B→A撤应用资格。真正加载普通JSON退出旧query能力，新实际组件可正常查询；同tuple历史不被误失活。create已核ID狭窄采纳例外不掩盖意外tuple变化。
- 失活后在途请求仍可定位，按真实结果退役/归档；确定ACK不先人为变unknown。真正transport unknown、缺ID、已unknown后迟到ACK、同scope重入保护不能被测试映射洗掉。旧navigationSave三处断言映射只适用于同条明确成功轨迹，原unknown/乱序测试其余部分保持。
- pending/unknown create守卫不能被同文档可变名称/目录元数据绕过；明确另一document/身份不继承旧busy/脏状态/overlap。重叠ACK顺序不代表服务端写入顺序。
- 远端success和当前已保存/本地收尾分轴。当前画布重捕获/clone/removeGroupArea在response后失败，也必须结算原token；不留永久pending、不把remote改unknown。create identity_only保留新编辑/dirty/contentId，不运行旧导航/发布callback；缺ID不误报成功。
- 共享保存保持两入口×managed/legacy精确返回和时钟；legacy完整DTO构造优先级（尤其new contentId、水印、checkVersion、原nameTrim/app check顺序）实际请求验证。Object.assign旧dvInfo不能覆盖新contentId/强制null水印。API真实wrapper originName与原headers路径不被绕过；未改拦截器的静态证据与HTTP seam测试分开。
- DbToolbar、DvToolbar和MobileConfigPanel均核真实受影响路径。withPublish取得额外lease才检查持续持有及恰一次释放，普通保存无多余释放；await真正publish再terminal释放，unknown/no callback/reject/unmount/本地异常均清理。异步callback错误可观察且不成为unhandled rejection；本地字符串throw不能无依据视为Axios已显示。

## 测试本身与工具

原模板确认button/其footer AST须由Vue compiler生成render；手写onClick加regex不冒充真实接线。若只渲染原片段明确层级，原confirmClick/validate不替换。两toolbar只AST提取函数时说明未覆盖完整组件，并补最小实际接线核对/必要SFC观察，不能把合成ports说成全UI。

新增harness同样遵循CR20：tmp创建后所有路径finally；挂载前登记、断言失败仍逐实例卸载、单个cleanup失败不跳后续、恢复原全局descriptor、未知mock立即拒绝。故障注入与独立并发/清理计数可按实际改动选择，不为无变化S047重做全套。

RED分类必须区分业务oracle不符、保护性GREEN、结构新入口不存在、运行/loader/TypeError等。contract_valid/execution_ok不能只由ctx已创建推导；业务RED需匹配实际预期断言与有效执行轨迹。保存当前/写前基线代码字节和依赖明确，不能混合新版模块冒充原基线。所有新入口默认到达；原56源码/52入口及有序fingerprint保持；遗漏/child失败等实际非零传播。

## 类型与原环境限制

生产改动前npm run ts:check退出2：三处TS6504虚拟Vue JS输入，磁盘无这些JS。allowJs只读诊断在约4GB heap OOM退出134，无类型裁决，均有原日志。聚焦session真实依赖62输入有5既有TS4.9诊断，其中4在触及session、1在写域外carrier.ts443。不能用品牌类型测试替代生产类型证据；核对Builder聚焦编译是否使用真实依赖和项目alias、是否消除触及模块诊断并明确余项，不改全局配置/扩any伪绿。标准入口未通过这一限制须保留，不因聚焦通过宣称完整类型通过。

## 收尾

验证要覆盖实际完整交付与原目标，首个阻断后仍完成预声明维度；给全部阻断/非阻断/未覆盖及原因，按冻结合同判定，不临时扩大为CAS/跨进程恢复/真实权限。最终Dashboard/BDD/closeout候选齐备后另按既有冻结绑定顺序读取实际状态；不预判未来Stop Gate。root负责状态推进，Validator不修代码/改oracle、不关闭Goal。此文件本身不产生独立验收。

## 后续实施中定位到的同类核查点

本阅读指引尚未交付Validator冻结，以下追加的是既有案例子轨迹，不是新AC或已通过结论。

- CONFIRM-MANAGED-REJECT应核真实目标槽已移除、旧raw改为普通日期/多选、同ID替换/重复等情形，不能先按形态退出而绕过当前目标身份检查；displayType/deType非法类型不能先强转成已知普通形态。
- 合法清空应调用原SFC addOperation('del')删除最后一个条件，再确认。该原函数会把curComponent设为null；不能给harness补一个dummy对象来掩盖原路径的可空访问。须保留反例、正常一次事件/快照与失败后无未处理nextTick错误的证据。
- navigation失活后的同scope在途create也必须阻止重复创建；已核create绑定ID后，旧unknown update不能因scope仍指向原null草稿或重入走legacy而被后续成功洗掉。普通JSON不因此取得新的query来源资格。
- 当前saved-owner harness新增的单依赖演进须按implementation-delta-r001及pre-review-r004验证。只维护green、精确old/new SHA及scope/原字节来源，原40case/7项shape自检/三个其他fixture及历史RED锁不变；新执行身份不能冒认历史字节相同。原52入口作为完整前缀保留。额外文件是原Goal受影响测试的有界写域增补，原39case及24项分母不变。
