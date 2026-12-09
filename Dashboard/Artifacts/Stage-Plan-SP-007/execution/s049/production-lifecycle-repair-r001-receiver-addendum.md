# receiver 注销状态的同根补充

独立核查在真实 registerMvpPasteReceiver 函数体和已安装 mitt 上执行了受控 off 调用前故障。当前返回的注销闭包先把 registered 置为 false，再执行 emitter.off。首次 off 未进入时，后续再次调用会因 registered=false 返回，旧 listener 仍存在。正常控制可以完成解绑。

本补充为原 receiver first-party 清理故障的同根修复，新增 mvp-chart-filter-paste.ts 一条必要写路径。活动 package-r002 的五路径写域和 admission-r002 替代原 package-r001 四路径上界，其它实现、验证、归档与禁止事项保持。原四路径自有改动保留，统一交完整生产 r005。

使 registered 状态与实际 off 完成保持一致，保留旧 callback 的精确身份、通知隔离、幂等、晚到注销与后继新登记保护。核一次/持续调用前故障与正常解绑，实际 off 已产生效果后又抛错的重试须保持旧 callback 幂等，不能误移除新 listener。该受控方法层结果只说明故障处理路径，不能据此断言 mitt 正常运行必然抛错。

只修改此函数有据的状态顺序与必要局部保护，不改变 receiver 公共请求、事件、权限桩边界或注册启用条件。独立最终报告就绪后按条件扩读，其余测试接线由独立测试写域维护。新增文件写前须消费匹配新卡和准入。
