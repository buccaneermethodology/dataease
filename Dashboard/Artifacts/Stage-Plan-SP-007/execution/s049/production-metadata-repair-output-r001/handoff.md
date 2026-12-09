# S049 metadata 生命周期单路径生产候选 r007

本轮交付生产 r007 候选。ChartComponentG2Plot.vue 的 metadata getter 新增4行，使用本次 prepare 的 alive、组件卸载状态及原动态 isCurrent() 判断资格，之后继续执行原地图 bridge 已知失败检查。

地图失活保留 paste_map_cancelled，G2 失活沿既有 paste_cancelled。这是 intake 允许范围内的实现选择。合法 candidate/active handle 继续返回原 metadata 对象，已采用且原请求 settled 的场景按原 wrapper 动态资格仍可读取。

## 实际验证

- 固定基础包、完整2334源 r007、冻结 lifecycle-observer-tests-r009 与 legacy-regression-tests-r001 依次组合到自有临时树，只复用已装 node_modules。
- 六旧入口实际退出码均为0。dot 57、maps 317、paste 21、renderers 31、tooltip 10、component 6主控制和8补充控制通过。原 maps dispose/unmount 14条恢复，stale 7条保持，317条全部通过。
- 独立review原六动作控制以固定新预期执行，map/G2 dispose和stale旧handle在后继前后均拒绝，后继健康handle可读，active且请求settled仍可读同一metadata对象。
- 原 S049 定向调用20次，执行108条、去重108条轨迹，behavior全部pass，execution error为0。逐调用policy_unobserved和实际退出码保存在targeted-trace-summary.json。存在未观察政策的调用数为8。
- 实际22路径SFC/TS语法、单文件定向lint、四核心严格类型及单文件diff-check均退出0。
- 组合读集2550文件运行前后无摘要漂移，临时树finally清理完成，全部命令已退出。

## 冻结交付

完整2334源归档为 production-candidate-source-r007.tar.gz，其SHA-256为 `7d34ba32b6a5e09721e0fda7af09c27d05b367f840051f38d8924213e176b3fa`，fingerprint为 `16977a78bd6e74e48e984d86be3a19210a8d25c53106d0924f6d67587be70642`。逐源清单为production-source-manifest-r007.json。

r006到r007仅一个生产路径发生变化，metadata-repair-r001.diff共13行。原S049写前工作树到r007完整diff为candidate-full-r007.diff，共3421行、22路径。写前原字节保存在source-before-r006.vue，写前mode、index entry、HEAD与旧30件摘要在baseline-bindings.json。

## 证据范围与后续

测试执行真实SFC/生产AST接线，SDK/DOM沿冻结测试具名seam。component resize调度继续使用具名host double，cleanup错误回报入口有只读AST观察。完整浏览器、真实SDK初始化与堆内存没有本轮运行证据。

本轮按明确分工只跑定向轨迹，完整733和147槽由root匹配r007统一复验，最终独立Validation仍待安排。四核心严格类型通过仅覆盖该配置的入口。原24CR、11QAC、七Session、89case、733trace、147slot、51fixture以及10/24和QAC-02关闭集合保持。

本lane完成最终bindings与readback后停写，由root继续完整运行、独立Validation及治理收尾。
