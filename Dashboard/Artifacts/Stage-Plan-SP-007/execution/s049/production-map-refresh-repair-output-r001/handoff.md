# S049 普通地图刷新生产候选 r008

本轮处理独立实现审查 S049-IMPL-r001-F01 的三个普通刷新窗口。生产仅修改 ChartComponentG2Plot.vue，维护测试仅修改 tests/filter-copy-mvp-maps/check.mjs。

## 实现与实际身份

真实 renderChart 入口推进普通map代次，覆盖同library、另一地图library及G2后继。普通L7/L7Plot的timer、已经进入的draw返回和组件/handle退役使用本地CleanupScope。过期返回不能赋myChart，旧callback和resetLoading受当前代资格限制。

L7沿公开getScene判断底层Scene身份，L7Plot按真实实例身份登记SDK清理。不同wrapper共享当前Scene时保留当前owner，旧Scene已经退役时沿其原SDK/bridge报告避免再次进入。空Scene wrapper没有新SDK释放证据。晚到新资源进入独立身份清理scope，等待返回期间报告保持未终结，释放之后读回实际结果。SDK进入后抛错保留partial_unknown和一次进入，明确destroy取值前故障使用原两轮预算并保留首错对象身份。

## 同测试快照的RED和GREEN

最终测试快照为map-refresh-tests-r003.tar.gz。两个正式默认argv均为 node tests/filter-copy-mvp-maps/check.mjs。

| 范围 | 固定r007 RED | 固定r008 GREEN |
| --- | --- | --- |
| 原317条 | 317通过、0失败、0执行错误 | 317通过、0失败、0执行错误 |
| 冻结35条补充 | 8通过、27语义失败、0执行错误 | 35通过、0失败、0执行错误 |
| 14条额外控制 | 6通过、8语义失败、0执行错误 | 14通过、0失败、0执行错误 |
| 实际子进程退出码 | 1 | 0 |

原317 main完整字节保持，默认入口完整执行。35条身份、fixture、窗口及retirement与冻结addendum逐项一致，新增结果独立分列，失败影响真实exit。

14条控制包含正常刷新/resize、共享当前Scene、已退役Scene不同wrapper、空area/尺寸/geo、跨地图library、跨G2空端口、晚到geo错误与诊断抛错以及两类有限SDK清理故障。诊断sentinel被局部观察并记入case，r007对应case明确FAIL且观察到一次诊断拒绝，r008对应观察为空且PASS；未知拒绝继续失败。

开发red-r001的两个补充metadata观察错误已修正，原35条的27个语义失败证据保留。red-r002因旧生产未隔离诊断产生异步拒绝，真实exit1且无完整stdout，原件保留为执行失败，不承担最终可信RED。最终r003重新匹配RED/GREEN。开发和恢复记录见development-and-recovery.json。

## 其它实际验证

- 旧dot57、paste21、renderers31、tooltip10、component6主加8补充控制均通过，5条入口实际exit0。
- 原六metadata动作通过，旧dispose/stale handle不会借后继复活，健康active且请求settled可读同metadata对象。
- 原S049定向18次调用、32条唯一trace，behavior32通过、execution error0，全部实际exit0。7条资源单trace仍各保留5类policy not_observed，完整政策由root全量运行继续。
- 22路径SFC/TS语法、G2Plot定向lint、四核心严格类型、测试语法及diff-check通过。最终测试变更后额外再跑语法与diff-check，7次静态命令均exit0。
- 每次隔离运行保留精确归档、逐文件读集、fixture/argv、真实子进程退出码、timeout与finally清理。最终maps读集2551文件，源摘要无漂移，自有tmp均删除。

## 冻结交付与后续

完整r008归档SHA-256为 `cf676ed5363748065f03e2acd051c90e28bf63349b9718b038d4cfa0d0482133`，2334生产源，fingerprint为 `fddcd4b5705ae31f9df48e300d38f336f0efdfd015cdc59817231675b5325c6e`。

r007→r008最小生产diff为319行、1生产路径。原S049工作树基线→r008完整生产diff为3688行、22路径。维护maps最小diff、最终r003精确测试归档、逐文件清单和35身份映射均在本目录。

测试运行真实Vue SFC与真实map handlers，SDK/DOM继续使用原具名seam。跨G2空端口仅贡献失活控制，完整G2由原实际回归入口贡献。真实浏览器、SDK内部释放与堆内存未在本轮验证。

两formal G2 oracle runner及其支持目录由另一lane独占，本lane只使用冻结旧版本，完整733/147、正常54入口与最终独立窄Delta由root继续。原24CR、11QAC、七Session、89case、733trace、147slot、51fixture以及10/24和QAC-02关闭集合保持。

最终bindings/readback写入并读回后，本lane停写。
