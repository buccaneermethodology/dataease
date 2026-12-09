# S050 公共工具提取后的隔离回归依赖修复

当前完整57入口首轮在S048第53入口发现S048-QUALITY-EXTENSION失败。该用例手工复制saved-owner/session/carrier及原依赖到tmp，carrier新导入的query-json-data.ts没有进入复制集合。root按同一复制集合运行真实旧session测试，原集合因Could not resolve ./query-json-data退出1，仅补入真实helper即退出0。具体反例及清理见s048-copy-dependency-probe-r001/result.json。

本修复沿原Goal的真实调用方/测试兼容义务推进，原24/11/7、290身份、错误码、oracle及MVP边界保持。此前Builder旧测试只读是该入口的写保护。当前证据已确定一个受影响的维护复制清单，root将其作为有界实现适配纳入新的匹配准入。原历史测试版本、冻结case/expected及旧失败证据均保全。

仅允许修改core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs中QUALITY-EXTENSION的隔离复制集合，添加carrier的真实新依赖。不得改变任何断言、fixture、预期、数量、旧RED/演进协议或生产字节。复制范围按实际静态import闭包核对，未知依赖仍应失败。原件见copy-dependency-repair-before-r001/manifest.json。

复验准入后做最小维护改动，先运行原S048-QUALITY-EXTENSION与全部39案，检查九个原演进负控和历史RED责任仍在。新建隔离树分别证明删除该helper时原session子回归在目标缺依赖点失败，存在时通过。必要格式检查定向执行。原S050三个新增入口与check-runner做快速保护性复跑，生产21候选中的源与原oracle字节保持。

输出仅在builder-copy-dependency-repair-r001目录，交付handoff.md、results.json及candidate-manifest.json，包含真实argv/退出/摘要、单文件diff、before/after及临时清理。不重复57/733长矩阵，不更新状态。root完成首轮失败采集后才派发本卡，并随后重跑完整57/733及独立Validation。
