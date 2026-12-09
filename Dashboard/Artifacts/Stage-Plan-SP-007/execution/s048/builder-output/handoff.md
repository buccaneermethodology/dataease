# S048 实现候选交接（待独立验证）

## 交付结论与声明边界

本 Builder 已交付可进入独立 Validation 的实现候选。当前工作区默认套件 **53/53**，干净候选目录重放 **53/53**；冻结 S048 **39/39** 案全部 GREEN，附 **89 条顶层补充子轨迹**及嵌套观察、timelines、依赖演进负控。这里的 GREEN 是 Builder 的实际回归结果，不是独立验收，不关闭任何 CR，不代表完整 Goal 或产品完成。

原 Goal 的 24 项、11 项 QAC 及 S049→S053 顺序保留。本轮负责 CR01/02/03/04/06/14 的既有范围；S053 仍负责真实浏览器保存、离开重开、DEV49 对账和最终集成。没有安装依赖、启动服务、连接业务数据库、改后端/XPack/.codex、暂存/提交/推送或发布。

最终主证据为 `focused-green-final-r003.json`、`current-suite-final-r002/results.json`、`clean-replay-suite-r001/results.json`、`candidate-package-r002.json`、`candidate-integrity-final-r001.json`、`candidate-files-final-r001.json` 和 `implementation-diff-final-r001.patch`。本目录 `results.json` 给出摘要、精确引用与摘要值；`artifact-inventory-final-r001.json` 列出本目录全部既有交付/失败记录的真实字节身份。

## 实际贡献与仍保留的责任

| 对象/条款 | 触发条件与修复后行为 | 实现入口与对应冻结案例 |
| --- | --- | --- |
| CR01 Manifest 身份 | 真实 Pinia 返回 proxy snapshot 时，登记/读取统一 toRaw，仍只认证实际 append 的同一原对象；不靠 JSON 值相等 | dvMain 的 record/prepareHistory；PINIA-UNDO、MANIFEST-OWNERSHIP |
| CR02 历史发布根 | prepareHistory 只创建一份恢复根，capsule 与实际发布/选中组件同 raw；undo/redo 后 reader/query 有效 | query-single-select-session 的 prepare/commitHistory；HISTORY-PUBLISHED-ROOT、PINIA-UNDO；snapshot.ts 无需改字节 |
| CR03 普通确认与拒绝 | 合法日期、多选、多条件/清空一次确认即发布；open 受管会话先核实际唯一目标 raw/ID，再按严格字段类型分流；未知/非法/陈旧目标不逃逸 legacy，失败 latch 和 i18n 明确反馈 | QueryConditionConfiguration、classifyQuerySingleSelectConfirmationShape；CONFIRM-DATE/MULTIPLE/MULTI-CONDITION/MANAGED-POSITIVE/MANAGED-REJECT |
| CR04/06 捕获与应用 | 查询编辑 revision 与保存 application generation 分离；预检期间确认/undo/redo仍发原完整捕获；target/type/mode/UID/OID 的同步 ABA、clear、createInit、真实加载和卸载撤应用资格 | canvasSaveActivation、dvMain/user/hooks、canvasUtils；PRECHECK/INFLIGHT 各轴 |
| ACK 与 unknown | 失活不提前洗掉或伪造在途结果；明确 ACK 定位原 token 退役/归档，陈旧回包 application=none；真正 unknown 保留完整捕获，普通 ACK/成功/导航不能清账 | owner 的 pending/unknown/archived ACK 与稳定 scope；UNKNOWN-*、TOKEN-REPLAY、UPDATE-OVERLAP-ORDERS |
| scope 与重入 | 已核 create 转为 UID/OID+类型+resource ID 的稳定资源 scope；可变 pid 不洗账；同来源在途 create 也阻止重复创建；legacy 重入仍受旧 pending/unknown 应用保护 | getState/capture/settle 与 legacy application guard；UNKNOWN-SCOPE、UNKNOWN-UPDATE 的新有效 RED/GREEN |
| create scalar 身份 | 唯一合法 scalar ACK 可 clean；期间编辑只 identity_only 采纳 id/必要模式字段，保留当前根/dirty/contentId且无旧 callback；下次走 update；狭窄票据不吞掉采纳中意外身份变化 | bindCreatedResourceIdentity/activation adoption；CREATE-SCALAR、INFLIGHT-CREATE-*、CREATE-MISSING-ID |
| CR14 共享执行 | 两个旧 wrapper 与新增 handle 复用同一检查/HTTP实例；publicCompletion 保持 managed/legacy 原时序，terminal 等 HTTP 与同步/异步 callback；远端结果不被本地异常改写 | canvasUtils 共同执行实例；LOCAL-THROW、SAVE-COMPATIBILITY、SHARED-FLOW-USED |
| caller/loading | 只有 clean 执行原导航/发布/app 流程；额外 loading lease 只由 terminal 的 releaseOnce 释放，发布 Promise 被 await；Dv 启动前卸载及 mobile 失败保持正确收尾 | DbToolbar、DvToolbar、MobileConfigPanel；TOOLBAR-CALLER-EFFECTS |
| 默认质量入口 | 原 56 源与 2 维护入口的既有 fingerprints 原值保留，原默认 52 入口为完整前缀，S048 扩展位于其后；精确 case ID/顺序/实际到达、重复/未知/同数替换拒绝 | quality inventory/run/check-runner/README；QUALITY-EXTENSION |

查询能力退出与真实文档失活分别实现。普通配置、无效 register、缺 Manifest 或 query 发布失败只退出 query 能力并保守 mark edited/dirty；同文档保存 ACK 身份采纳仍可进行。若其间实际改了资源或身份，独立同步观察器仍会撤 application。没有通过关闭整个 lifecycle、删除接线或默认放行权限求绿。

## 字节保全、有限依赖演进与历史关系

已验证的最新卡是 `builder-package-r004/card.json`，canonical SHA 为 `42712b3baacca86579f380538cdb44deb33016a72487a7e5acd8aa5a7b5eaa97`，新 admission-r002 的 action/target 匹配。准入把写域从原 23 条精确文件扩为 **24 条**，只新增既有 saved-canvas-owner 当前维护 harness；实际 **23 条改变、snapshot.ts 1 条未改**。原设计、39 案、10 个 frozen inputs 的 SHA 均未变，写前原件仍在四份追加式 baseline 中。

旧 session 测试只按 implementation-clarification-r001 修改同一 navigationSave 轨迹的三处相互关联断言；真正 transport unknown、缺 ID、已 unknown 后迟到 ACK、BUSY_CREATE 与乱序断言保持。其当前精确 SHA 为 `bf7ccfc72d1f6aed19f734d6f7e62c80c377bc6a10d446d3b138c2bf45c23ce8`，没有为演进映射改其他字节。

旧 saved-owner 合同/40 案/原 4 项依赖旧锁原样保留。维护 harness 仅在明确 GREEN 且唯一 session 依赖偏离原锁时消费 `fixtures-r001.json.creation_regression_evolution_r001`；其固定 canonical SHA 为 `37250263142187490287449c61b8940aa6538336ad6a141a65fe0218271a7cf2`。old/new SHA、原字节备份、旧合同、Goal、clarification、delta、匹配 card 和独立 pre-review 逐一核实际字节及候选内真实路径；不能编辑记录就任意放行。当前 GREEN 实际执行完整 40 案、7 项 API-shape self-tests 和当前创建回归；结果同时记录旧锁与新执行身份。

9 类依赖演进负控覆盖缺记录、依赖改一字节、wrong old/new、wrong scope source、wrong original bytes、未知第二映射、scope 字节漂移、缺来源，均可靠非零；历史 RED 不启用映射。它们在候选副本中执行，冻结原件未改。当前维护 runner 的字节已经改变，不能冒认与历史 RED runner byte-identical；这是基于旧冻结行为 oracle 的当前维护 GREEN。

写前 workflow package 初次 check 为 PASS；授权改写其输入 harness 后，写后 check 明确保留 `BINDING_DRIFT`。旧 seal 未修改，也不用于证明最终源不变。root 已确认由后续独立 Validation 建立新的最终 snapshot/context/package。card 和 admission 的末次复验仍 PASS；最终字节由候选清单、archive 与 readback 绑定。

## 已执行验证与证据上限

| 检查 | 结果 | 精确证据 |
| --- | --- | --- |
| S048 冻结身份 | 39/39 GREEN；89 顶层补充子轨迹，真实行为观察而非 expected 自报 | focused-green-final-r003.json |
| 当前默认完整套件 | 53/53；原 52 为完整前缀 | current-suite-final-r002/results.json |
| 干净候选默认完整套件 | 53/53；独立目录从已绑定候选字节读取 fixtures/原字节/来源 | clean-replay-suite-r001/results.json |
| 定向生产负控 | identity/unknown/callback/toolbar 的内存变体各使同冻结案 execution-ok RED、退出1 | negative-*-candidate-r001.json；在最终干净候选运行 |
| 依赖演进 | 正常40案+真实创建回归0；9类拒绝与历史RED拒绝映射 | QUALITY-EXTENSION 子轨迹、当前套件第40入口 stdout |
| 定向 lint | 12 个实际变更生产 TS/Vue/locale 文件退出0 | eslint-final-r002.log |
| 真实生产聚焦类型 | TS4.9、75个实际源/依赖；改动 roots 新增诊断0；写域外 carrier.ts443 的既有 TS2339 保留 | focused-production-types-final-r001.json |
| 标准完整 Vue 类型入口 | 后置运行仍退出2，为原先三个 TS6504 虚拟 Vue JS 输入；不是通过 | ts-check-post-r001.log；写前 TS6504/OOM 原日志保留 |
| 字节/范围/差异 | 24 精确路径、23变更；冻结10输入、workspace/replay/archive 2511 文件逐 SHA 一致；diff --check退出0 | candidate-files-final-r001.json、candidate-integrity-final-r001.json、implementation-diff-final-r001.patch、diff-check-final-r001.log |

`test:quality:types` 在默认套件通过，只证明其品牌测试类型，不冒充生产源类型检查。没有再次运行 allowJs OOM 诊断，也没有通过安装、升级或改 tsconfig 掩盖基线。

正式 harness 执行真实 Vue/Pinia、dvMain/snapshot/owner/canvasUtils、真实 dataVisualization API 包装到 request 边界。确认按钮从原 template AST 唯一节点提取并经 Vue 编译，实际原 confirmClick/validate 不替换；Element Plus 外围控件仅作显式 UI shell。nameTrim/deepCopy 从原 utils AST 提取执行。toolbar/mobile 函数从原 SFC AST 提取，控制流不手写复制。严格未知导入拒绝、scope 管理临时目录/mount/timer/global，已执行失败注入清理。该层不证明真实 DOM 视觉、真实 Axios headers 的网络传输、浏览器保存重开、后端持久化或真实权限。

最终候选 archive 为 `candidate-r002.tar.gz`，SHA 为 `050c8211f704a46f280291599e7b7753a2eefd143d36e28a2e9ce8a941d04b0f`，2511 个源码/测试/精确输入文件。重放树为 `/private/tmp/dataease-s048-replay-r002`。依赖是显式既有 Node v24.21.0/node_modules；archive 不交付依赖二进制，node_modules 的外部 symlink 只供已声明包依赖，不供 fixture/原字节/来源回读。已有 backend jar/classes 只按原 packaging 脚本声明，没有借默认套件宣称后端或数据库验收。

## 返工与旧时点保留

最早 formal-baseline-r001 是 harness 语法配置失败，不算业务 RED。formal-baseline-r002/r003/r004 保留有效业务反例和保护性 GREEN 的已执行范围；没有声称39项都先RED。其后增加同案子轨迹，不改冻结39 IDs/预期。

有效新增反例与对应 GREEN 分别保留：scope-reentry、update-reentry、confirmation-slot，以及 empty-delete-confirm 的 r001 报告。尤其合法清空最终执行原 addOperation('del') 删除最后条件，再原确认；此前用 dummy curComponent 把异常解释为 fixture 未初始化的判断已撤销。真实反例观察到 nextTick 对 null 写 id；最终只给原收尾加 null 安全保护，并观察无未处理异常、一次快照缓存及原事件一对。dummy 初态已经从 harness 移除。

`focused-green-final-r001`/最初 `candidate-r001` 及相应 suite 时点不作最终完成证据；最新一组引用在本说明首节。旧失败报告、旧 archive、52/53 时点没有覆盖或删除。

## root 与独立 Validator 的下一步

请依据最终候选及上述 readback 建新的独立 Validation snapshot/context，按原39案和完整Goal边界核 landed diff、unknown/重入/身份/terminal、精确演进及干净重放；Builder 自检不能替代该裁决。BDD reader card、Dashboard 收尾、最终语义复核/Stop Gate 和后续 S049 由 root/Closure 接续，当前 Builder 未越域改写这些状态。

残余明确保持：无服务端 CAS、无跨进程 unknown 恢复；同来源未保存草稿缺 nonce 时保守阻断；完整生产 Vue 类型检查仍有已知基线；真实保存离开重开与环境/权限/数据库责任由 S053 观察。本候选不声称原24项全部关闭或产品验收完成。
