# S048设计输入与完整义务

S047已由独立Validator通过，4/24已处置；本Session处理CR01/02/03/04/06/14，完整Goal/QAC2/3/6不减。读取execution/goal-r001及completion-contract、context-r002、原台账和事实更正。

设计需沿真实调用链：snapshot.ts→dvMain.ts→query-single-select-session；dashboard新建及QueryConditionConfiguration.confirmClick；canvasUtils.saveCanvasWithCheck/相关API及全部调用方。先读原生命周期/保存设计及既有cases判断兼容，不仅依据当前绿测。

保持受支持managed单选功能，不能以关闭整个生命周期/撤掉所有接线绕开问题；普通日期、多选、多条件一次确认有效，形态不适用与真正受管失败/过期必须分开，后者不能静默legacy回落。快照key统一raw身份；恢复后发布对象与生命周期绑定同一根；真实Pinia+组件断言，不仅纯对象。

保存：请求退役与能否应用当前画布分离，未发送/在途/迟到/确认/undo/身份或目标切换/卸载/失败/缺ID都明确；保留outcome unknown与duplicate-create防护，不可通过取消保护或忽略所有旧响应来使测试易通过。处理创建成功资源身份与未保存的新编辑一致，未知结果不报成功。先修行为，再最小共享保存编排，保留API/headers/DTO/Promise/回调/dirty/快照与legacy路径兼容，不扩any。

冻结必须直接转成可信RED/GREEN的案例和oracle、接口及所有调用方、写范围及禁止域，给具体模块改法与类型，允许合理内部实现选择。不改src或现有tests；仅设计材料和隔离基线probe。Root已有S047/lifecycle-baseline-probes-r001.json支持Pinia manifest miss和恢复对象拒绝，范围为真实Pinia与实际owner但非完整dvMain/UI；用作线索，正式需补真实入口反例。

输出design-r001.md、cases-r001.json、source-trace-r001.json，cases覆盖QAC2/3与CR14结构保持，不用关闭功能/删失败用例/只测helper缩小目标；验证分层与真实浏览器保存重开最终在S053继续，不能拿stub证明持久化已验。
