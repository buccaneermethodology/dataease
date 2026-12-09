# receiver、Thin 和图表定时器的生命周期补齐

## 固定基线与原义务

本轮为原 CR07/F03 清理 family 的增量实现，保留原 24CR、11QAC、七 Session、89case/733trace/147slot/51fixture 和 10/24、QAC02 关闭集合。原设计与预审历史继续。独立生命周期核查在冻结 r004/r009 上进行，root 同源完整733正在隔离树运行，两者与本轮生产修改写域分离。当前新的独立结论尚待交付，原实现输入直接追溯原 F03 及已实际观察的资源身份。

生产基线为完整 r004，归档 `production-residual-repair-output-r001/production-candidate-source-r004.tar.gz`，SHA `1c09b6dfe9a37dc497d7b18c35f81d24404aa763ed89d7e96ab7fb0ef0cf366e`。测试基线为最终 r009，归档 `observer-repair-output-r001/observer-repair-tests-r009.tar.gz`，SHA `bed50a4b0b2031f7db54c501e1452946af935dabe4263d474ea4a7b71ad23941`。root 已逐2334/14文件与主源核对并重算最终输出摘要。原 r004 五件/归档、最终测试五件/归档、所有旧失败均冻结。

## 三项准确缺口

receiver 两条原轨迹见 observer-repair-output-r001/source-r004-retirement-final-r001。handle→unmount 实际注销成功后，活动字段 unregisterPaste 仍持旧闭包。unmount→change 中，原注销回调调用前故障只尝试一次，旧登记仍在，且异常阻断同一 onBeforeUnmount 中其余 handle 退役。原 callback 的身份与登记、字段、其它 handle 进入分别观察，不能靠后继回调代答。

Thin 的 race-timer 和 render-error-reject 四条原轨迹中，原 target 只有 attempt1/body0。旧 driver 误计的第二次调用分别属于后继的另一个timer和null optional no-op，r009已修正。当前 finally clearTimeout 和局部 rejectRender 缺少该资源自己的隔离与有限清理路径，底层 handle retirement 报告不能覆盖这两个本地职责。原 timer 未销毁的受控观察与其它尚缺证据分别保留。

G2 owned/legacy g2-timer、首次map500ms三条代表见 source-r004-fields-remediation-r001。原项实际两轮并完成取消，g2Timer/mapTimer 活动字段继续持同一旧句柄。root 已读 createComponentCleanup 捕获路径。补齐活动字段 detach，保留原闭包捕获资源的有限重试。Node Timeout、浏览器number与实际堆内存影响分别声明。map500ms原driver附加的第二prepare已去除，当前首次prepare尚未返回时使用真实内部disposer窗口，公开handle transport边界仍待独立核，不新增双prepare产品义务。

## 实施范围和行为

允许 wrapper index.vue、FilterPasteRenderer.vue、ChartComponentG2Plot.vue 三个必要文件，以及确有共用逻辑需要时的 mvp-filter-paste-cleanup.ts，共四路径上界。原 r004 renderer/owner/Tiny/其余组件保持，所有 tests、Runner、ERBE、fixture、registry、历史输出和其它任务 Skill 只读。写输出仅 production-lifecycle-repair-output-r001。先报告真实调用方与最小方案，复验匹配准入后继续，无需另设用户批准。

按原F03复用既有 CleanupScope。receiver 每次注册的注销闭包按真实注册身份捕获，活动字段及时 detach，局部清理失败不能跳过 invalidatePaste 和其它节点退役。重试只处理同一个已知 first-party callback，最多两轮；切换、重新注册和卸载不得重新激活已退役登记或清掉新登记。核所有 watch/unmount 入口，保留原DEV权限和受支持library的启用条件。真实注销结果与报告终态、字段释放分开。

Thin 按每次实际prepare建立本地清理所有权，timer 与失败结算callback 各有资源项和预算，调用前错误由同一scope持有至有界最终轮，其余职责继续。onErrorCaptured、失败finally、卸载和late-ready均消费实际所属资源，旧finally不得清掉下一次prepare的回调或timer。捕获真实timer/callback后detach活动引用，保留所有 Error 身份、报告未知和无界等待的边界。重入与重复卸载安全，终态释放闭包，不以永久强引用表或仅测试可达API补观察。

G2/map的字段处理保持 r004 S2/Rich/picture 同类政策，捕获旧身份后detach原活动字段。核正常渲染与待prepare窗口、重复清理和同名后继对象，旧清理不能覆盖后继。原 vendor enterVendor、partial_unknown、异步未确认、budget及实际成功回调语义保持。公共后端API、持久化结构和组件事件保持原契约。

## 验证与交接

独立报告就绪后作为 conditional evidence_gap 扩读，若与root/Builder推断冲突，先核具体证据并修正当前实现选择。原 expected/ID/fixture/argv不改。维护测试的接线由单独测试lane处理，生产方法自验、源码提取或SDK/DOM seam不能代替完整组件/浏览器。

自验覆盖 receiver一次/持续故障、其它节点清理继续、旧新登记身份、切换及卸载；Thin同timer/callback的首次故障与重试、finally与unmount顺序、重入、超时/渲染失败/late-ready、后继保护；G2/map对象与数字句柄、原map500ms窗口和终态引用。原r004四反例、86核心轨迹、实际handle退役和SDK未知回归保持。可在冻结隔离源码和固定测试r009上做有界原case，旧anchor变化或缺观察如实记录，由测试lane适配实际入口，不回退生产求绿。

完成后提供五件、相对 r004 最小diff、相对Goal写前完整diff、完整生产r005的2334源码归档及指纹、逐源/索引/旧输出摘要读回，并停写。root 再进行新生产与最终匹配测试的完整回归、独立验证和状态绑定。本轮没有安装升级、服务/业务库或Git写操作。
