# S048 Builder 实现说明（待独立验证候选）

这份说明绑定当前实现切片，不是独立验收或 CR 关闭。完整 Goal 的 24 项、11 项 QAC 与 S049 至 S053 顺序保持；本轮候选只处理 CR01/02/03/04/06/14 的已批准范围。

| 对象 | 已实施的行为 | 当前证据与限制 |
| --- | --- | --- |
| CR01 Manifest | dvMain 登记/读取 Manifest 前统一 Vue toRaw，仍按实际追加的原对象认证；未追加、克隆和另一 epoch 拒绝 | 实际 Pinia snapshot undo/redo、Manifest ownership；不是 JSON 相等认证 |
| CR02 历史根 | prepareHistory 只造一个 detached componentData 根，capsule/selection/实际发布根保持相同 raw 身份 | 实际 prepare/commit/snapshotPublish、reader/query gate 和 undo/redo；原 snapshot 模块无需改字节 |
| CR03 配置 | 明确普通形态第一次确认走既有路径；受管候选继续完整校验，失败 latch 和 i18n 保留对话框并阻止静默 legacy | 从原 template AST 提取唯一确认按钮并由 Vue 编译原绑定，实际原 confirmClick/validate；外围 UI 隔离，不是完整浏览器 |
| CR04/06 保存 | 保存 token 的 document/application/identity 与查询 revision 分开；同步观察 target/type/mode/UID/OID 的每次变化，ABA 不复用旧资格 | 真实 Store/API wrapper/request 边界，含前置检查/在途编辑/undo/身份变化、clear 与 load；无后端 CAS 或跨进程恢复声明 |
| ACK/unknown | 失活保留在途原 token；明确 ACK 退役归档，陈旧回包 application=none；真正 unknown 保留完整捕获与 duplicate-create 保护 | 已知 ACK 与 unknown late ACK 分开见证；同来源未保存草稿无法区分时保守阻断 |
| create 身份 | 非空 scalar ACK 的同文档 create 可 clean 或 identity_only；后者只采纳 id/必要模式字段，当前根/dirty/contentId 和成功 callback 不覆盖 | 普通/复制 create、期间受管或普通确认/样式/undo、下一次 update；对象 `{id}` 不当兼容成功 |
| CR14 编排 | 一个实际网络/检查实例，旧两个 wrapper 与新增 handle 共用；publicCompletion 保持原公开时序，terminal 覆盖 HTTP/同步及异步 callback；loading 只由 releaseOnce 释放 | managed/legacy、发布 Promise、identity_only/none/unknown/失败；旧 wrapper 忽略返回值时异步错误有观察且不产生未处理拒绝 |
| caller | 两 toolbar 仅 clean 执行原导航/发布/app 流程；Dv nextTick 启动前卸载释放已取得 lease；mobile 失败不提前 reset | 函数从原 SFC AST 提取执行，业务保存链仍为生产代码；非完整组件 DOM 验收 |
| 质量入口 | 原 56 源/50 当前检查/2 维护入口的两个有序 fingerprint 保持，versioned extension 默认追加 S048；精确 39 ID/顺序/实际到达守卫 | 原 52 默认入口作为前缀，新入口最终为第 53；完整 suite 与干净重放还需在旧依赖 SHA 演进接线后重跑 |

`focused-green-r003.json` 是 39 案、76 条额外子轨迹的实际 GREEN 记录。四份 `negative-*-r001.json` 在内存定向破坏 identity、unknown、callback 或 terminal loading 守卫后使同案出现 execution-ok RED，未改生产/冻结 oracle 求绿。测试失败、未知导入、loader、TypeError 与业务断言分别报告；缺依赖或未实现未来入口不当业务 RED。

原 `navigationSave` 测试只按 root 的 implementation-clarification-r001 修改同一轨迹三处矛盾断言；真正 transport unknown、缺 ID、已 unknown 后迟到 ACK、BUSY_CREATE 与乱序保护保留。原字节和失败报告未改写。

当前标准 `npm run ts:check` 后置复跑退出 2，仍是写前的三个 TS6504 虚拟 Vue JS 输入。没有再跑 allowJs，也没有升级/安装或改 tsconfig。真实生产 session/activation 的 TypeScript 4.9 聚焦程序覆盖 75 个实际源/依赖文件，新改模块无新诊断；写域外 carrier.ts443 的既有 reason 窄化诊断保留。这不等于完整生产 Vue 类型检查通过，品牌测试 types 也不作替代。

当前完整默认 suite 的第一次结果是 52/53：旧 saved-canvas-owner harness 以历史 SHA 固定获准演进的 session 测试字节，在 40 个自身案例前失败；root 正对必要 reader/依赖演进接线作有界 delta 准入。该失败未隐藏、没有删除原入口或修改历史 Contract。其他已获准检查继续通过。最终候选应绑定补齐后的完整 suite、干净重放及独立 Validator 结论。

BDD reader card、Dashboard 状态及最终 Stop Gate 由 root/Closure 继续处理；当前精确 Builder 写域没有 BDD/Dashboard 持久状态入口，Builder 不越域写入，不自报独立 Validation 或终态。S053 的真实浏览器保存、离开重开、DEV49 对账、后端持久化和真实权限责任均未被 request seam 替代。
