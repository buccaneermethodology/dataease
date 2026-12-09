# S049 旧回归入口接线候选交接

本轮按 legacy-regression-package-r001 和匹配 adapter admission 执行，card SHA-256 为 `481d8cb5c04a168cfb6efe1a3eb28a92144a9c2329ac954b0905b3003c92b38f`，接收端复验通过。生产 r006 全部只读，六个列明旧 harness 与两个实际使用的支持模块发生变化。

当前状态为 **五个入口通过，maps 主入口保留 14 条真实生产兼容失败**。原 53 入口的路径、argv、顺序，23 helper、10 reentrant、18 component 与原 CR/QAC/Session 分母及关闭集合保持。

## 实际接线

- maps 与 renderers 接入实际 G2TooltipCarousel、CleanupScope、interaction/refresh/scroll 等生产模块。VM 补充真实 queueMicrotask、同 realm Error 和原 host window timer。纯几何/格式/散列依赖复用已安装包。
- renderer 的宽泛 helper fallback 改为具名模块边界，真实 label guard 的两个声明直接从当前生产 AST 提取。原 renderer 超时已解除，31 条原场景全部执行通过。
- tooltip 的声明 source 集增加实际 cleanup、chart defaults、refresh、scroll、formatter。已知范围外的 import 立即失败。明确列出的未使用地图/远端/导出端口在实际使用时抛错，防止空对象贡献假成功。
- paste 从当前生产 AST 提取 dvMain 八个方法与 snapshot.recordSnapshotCache，保留实际函数体和 this，再连接实际 lifecycle owner/coordinator。Store 仍是原具名响应式 fixture，实际 owner、journal、setter 与 snapshot 逻辑运行。原日志维持逻辑 `[type,id]` 投影，opaque token 继续送入实际方法。
- component-check 补齐真实 cleanup 与 map-ready/helper 依赖。原 resize 调度端口继续由案例控制，新增 cleanupForChart 绑定实际 Carousel 类和 cache。调度端口补回实际 API 已有的同身份 cancel 返回值。
- component-check 在真实 reportG2CleanupErrors 的 AST 入口增加只读 Error[] 观察，恢复原 Error 身份判据。生产的脱敏 console 反馈仍按原值执行。原 setup 返回 getter 与新反馈入口均保留所有原生产字节和顺序。

上述接线继续使用实际 SFC/Vue 与具名 Store/SDK/DOM/调度端口。完整 Pinia Store、浏览器、完整 SDK 和生产运行保持后续验证责任。

## 固定最终运行

每次运行使用完整生产 r006、冻结基底、冻结测试 r009 与明确的本 lane 六文件/两个支持模块快照，演进中的另一测试 lane 主文件未进入输入。最终运行快照为 legacy-regression-tests-r001.tar.gz，SHA-256 为 `c7487fbb1baba6c53952bf7dcfe40e18e7a6f046e2ca7b338e1aecf26d302172`。

该归档含 10 文件，六个维护入口、两个支持模块、两个只读 quality 依赖。复现组合与逐文件摘要在 final-r001/input.json，原 argv、120 秒与 16 MiB 限额保持。

| 原入口 | 最终结果 |
| --- | --- |
| maps/check-dot-loaded-r001 | 57 pass，0 fail，0 execution error，exit0 |
| maps/check | 303 pass，14 semantic fail，0 execution error，exit1 |
| paste/check | 21 pass，exit0 |
| renderers/check | 31 pass，0 semantic fail，0 execution error，exit0 |
| tooltip/check | 10 pass，0 fail，0 execution error，exit0 |
| g2-render-ownership/component-check | 6 主 case 与 8 supplemental 通过，0 assertion/execution error，exit0 |
| 派生 quality/check-harness | 原 argv exit0，受控 import/load/mount/cleanup/unknown-import、全局 descriptor 恢复、卸载继续与进程并发检查通过 |

component 本入口实际输出 6+8，原 18 组件 case 总分母继续按原台账核对。当前 lane 共重放旧 53 中七个原入口，其余入口在 legacy53-entry-mapping-r001.json 保留未重放状态。

原 assert/check/sameErrors 调用原文及顺序已对六文件和两只读 helper 脚本逐 AST 核对。六维护入口分别保留 41、60、184、62、27、32 个调用点。两个原 helper/reentrant 文件字节保持。八个变化文件 node --check 与 git diff --check 均通过。

最终及派生运行 source_drift 为空，自有隔离树已删除。paste 原 66 次注册对应 66 次实际卸载，主错误和清理错误按原通道保留。

## maps 的 14 条原失败

七地图各有 C2V001-handle-dispose 与 C2V001-handle-unmount 原场景失败，原 metadata 访问本应抛 paste_map_cancelled，实际仍返回 metadata。原 stale 路径在 bridge 尚存在时继续通过。

当前 G2 dispose 捕获后 detach mapPasteReady，metadata getter 仅调用 assertMapPreparation。字段变为 undefined 后，该函数跳过 bridge 检查，prepare 自身 alive/unmounted/isCurrent 的失活未参与 getter。

原 14 条断言和失败全部保留，逐条记录见 maps-retired-metadata-counterexamples-r001.json。root 已确认此真实生产兼容回归，并将另给单生产文件准入。当前测试维护角色保持生产只读。后续修复还需核旧 handle 与后继 prepare 的隔离、合法 active metadata 稳定性，具体独立输入由 root 继续提供。

## 八条历史 F03 oracle 候选

r001 候选保持原 SHA-256 `31b7d8eed3a3e58f30d3296ab36546643f0f0f8d6d59de8e67fb4b608cc0dc12`。

依据独立首轮集中意见形成 legacy-policy-proposal-r002.json，SHA-256 为 `5efbc6c32fb9c0d668e330307fe3e9b9045eafa762c96ac2d1200302310a1fdb`。其中明确 HV003 七项完成返回、五批 raw 通知、八个 registration 的父 attempt 图、每次 sentinel、phase、正常资源一次、SDK 一次和终态/drain 边界。其余 HV 的 closed 新增与 late 通知显式为空，HV010 的 setup 返回错误保持。

原 initial-lineage 首轮投影与新增 closed registration 的完整频道分开绑定。完整 callback 串、逐 registration/attempt、返回与通知全部比较，重复字符串、同函数、同 key 和同 Error 对象均保留真实登记身份。

该 r002 是待 root 固定和短 Delta 的设计候选，两个原纯 helper/check 与 reentrant 脚本继续只读。当前结构自验不贡献正式 oracle 接线或独立通过结论。

## 交接与下一步

五件、精确测试归档、最小 diff、旧 53 到本轮七入口映射、原断言保护、政策 r001/r002 和逐源/索引读回均在本输出目录。

root 继续固定 r002 oracle 及独立 Delta，安排 metadata 的单生产文件兼容修复，再用匹配源码重放原失败并推进完整回归及独立验收。本 lane 在最终输出摘要读回后停写。
