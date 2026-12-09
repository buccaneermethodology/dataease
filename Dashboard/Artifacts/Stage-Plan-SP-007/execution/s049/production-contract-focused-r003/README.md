# 冻结生产 r003 的合同定向核查

主任务将完整生产 r003 的 2,334 份源码与 observer-repair-tests-r002 的 14 个测试文件组合到隔离树，执行原 U02、OWNER-FOREIGN-EDIT、U01 三组共 86 条轨迹。生产归档 SHA 为 `4eceb37f4672c4b026217b937ff67be59d93cb6c479794d6dabb06853e98896d`，测试快照 SHA 为 `dedd411e874920c4e7a7e1835fedce21a5978c36ea0d37c6757bff72ae0f7e12`。

全部 86 条执行成功，行为判定为 83 条通过、3 条失败。U02 的 24 条均通过。FOREIGN 的 session-ABA 两条在 owner 已替换后保留了悬空 activeKey，候选移除后私有 renderer 指针不一致。U01 的 compensation-fails-W16 保留实际补偿故障，另一个已经补偿的 component 字段在最终读回时失去恢复值，需核查同步 watcher 与候选清理的联合作用。

原预期、轨迹身份和失败记录保持。上述失败尚须结合生产和 observer 的真实执行逐项判断，主任务读回尚未构成独立验收。其余资源槽位、完整 733、历史回归、浏览器和 S053 责任继续。

[输入与逐轨迹身份](input.json)、[运行结果及退出码](results.json)、[主任务来源与失败见证](root-readback-r001.json)保存本轮证据。来源漂移为空，隔离树已删除。驱动沿用历史固定版本，复制来源和摘要见 [driver-provenance.json](driver-provenance.json)。
