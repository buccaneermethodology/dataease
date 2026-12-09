# S049 生命周期修复 r006 候选交接

本轮按原 CR-07/F03、公开 G2 helper 兼容性及 root 明确补充的 Goal3 同域职责形成生产 r006 候选。原 24 CR、11 QAC、七 Session、89 case、733 trace、147 slot、51 fixture、10/24 CR 与 QAC-02 关闭集合保持。完整匹配运行、历史政策对账与独立 Validation 由 root 继续。

## 活动准入与版本谱系

最终活动包为 production-lifecycle-repair-package-r003，canonical card SHA-256 为 `af7feb6a2ab983b46b90779b1033e1a8fe669f4d1ed6c0bbda7b4ea8be352757`。card 和 admission-r003 在新增 helper 文件写前实际复验通过，action builder 与原 production target 匹配。原 package-r001/r002 保留。

六生产路径写域上界实际修改五条。`mvp-filter-paste-cleanup.ts` 沿用原真实 CleanupScope 和 handle retirement，源码保持。tests、Runner、ERBE、fixture、registry、旧输出及其它任务 Skill 的原件继续受摘要保护。

完整 r004 是本轮写前基线。provisional r005 在新地图 current/bridge 身份与 helper 兼容问题确认前已派发给测试 lane，其原归档保留，SHA-256 为 `d4c44acdf64360a2710052453ecac5476f27f8896d7f4639706a99382b599e22`。最终另出 r006，r005 到 r006 的精确差异为 83 行，涉及 G2 与 G2 helper 两文件，见 provisional-to-final-r001.json。

## 实际生产改动

### receiver 与查询事件

wrapper 每次实际 registration 建立独立 scope，scope 捕获同一注销闭包。watch 更换和卸载先 detach 活动 unregister/cleanup 字段，随后尝试旧 scope。注销失败仍继续 invalidatePaste 及所有节点退役。第一轮未完成时，新登记排在原 scope 最终轮之后，并按 generation/unmounted 判断资格。注册返回后的重入变化仍有资格复验。

mvp-chart-filter-paste 的原注销 closure 在 emitter.off 实际返回后才令 registered=false，并加 unregistering 保护重入。首次 off 调用前受控故障可再次执行同 callback，after-effect 故障再次精确 off 旧 listener 时保留新 listener。通知仍复用原隔离 helper。

root 确认 queryDataDebounced.cancel 与 query 事件卸载属于本 Goal3 引入的同域职责后，本轮新增 disposeQueryLifecycle。首次捕获 cancel、实际 channel 和 listener 后清空 registeredQueryEvent，两个资源项独立清理，首项失败继续后一项，原 Error 身份及两轮预算保持。

### Thin 每次 prepare 的本地资源

每次 prepare 为真实 reject/settlement callback 与真实 race timer 各建 CleanupScope。live preparation 集合仅持活跃 prepare，error/unmount 退休时立即移出集合。原 handle late-ready 继续共享实际 handle retirement。

持续 reject 调用前故障若与成功取消 timer 同时发生，会使 Promise.race 丢失原 deadline。本轮保留失败结算与 timer 两个独立 scope，error/unmount 先退役结算项，原 12/32 秒 timer 继续提供有限等待边界。callback、child 或原 timeout 使 Promise 实际 settle 后，finally 统一退役 timer 与 settlement。正常 reject 成功会立即进入 finally。持续故障的 exhausted 与原 Error 保持，未增加备用 timer。

finally 只在 rejectPreparation 身份仍匹配时清当前 rejectRender，旧 prepare 无法清掉新 prepare 的 callback。重复和重入调用沿各自原 scope 预算。

### G2/map 活动资源与对象所有权

首次捕获 g2Timer/mapTimer 与 resizeObserver/intersectionObserver 后 detach 活动字段，闭包继续持捕获旧身份至重试或终结。必要局部 timer 类型增加 undefined。对象和数字句柄、observer 后继 sentinel 均由方法控制分别核对。

固定 r004 的真实 prepare→active→refresh 序列确认，七地图刷新后的 current 图与初始 bridge owner 是不同对象，但旧 mapPasteReady 仍保留，旧 presence 门控跳过了新 current 的 SDK 清理。最终 r006 在捕获前绑定 mapOwnsChart 的真实对象关系。旧 bridge 继续 dispose/report，仅在 current chart 属于该 bridge 时由桥独占清理，current 为不同对象时走原 chart:sdk 的 enterVendor/unknown 政策。

createComponentCleanup 的 ownedScope/ownedMap 改为首次 capture 块内 const，清理 callback 与终态 reader 持有必要对象，返回 disposer 的外层仅保留终态 reader。

### G2 helper 原契约与通知反馈

G2RenderScope.instance 恢复原 `instance: created.instance` 数据属性，保持 readonly T 与稳定对象身份。私有 instance 仍按原 SDK 清理终态置空。外部消费者持有 public scope 时的实例引用沿原契约另计，内部 parent activeScope 及 report reader 按终态释放。

兼容诊断还确认原 replaceCleanup 的多代登记 drain 和 Error[]/通知行为被早前改动破坏。r006 恢复逐真实 registration 的 while drain，累积原 Error 身份和顺序后统一 reportCleanupErrors 一次，避免覆盖同函数重新登记的新资源。每个实际 scope 的 F03 两轮与 SDK unknown 仍保持。

两条已采用通知原轨迹仅脱敏反馈谓词失败。wrapper notify 现输出静态 channel/code/phase，reporter 自身抛错继续隔离，已采用 success 与一次结算保持。报告字段限定为上述静态信息。

## 最终源码自验

- 冻结测试 r009 的原 86 核心轨迹全部 execution ok、behavior pass。U02 为 24/24，OWNER-FOREIGN 为 10/10，U01 为 52/52。
- 原 POST-ADOPT-ERRORS 六条全部 execution ok、behavior pass，包括两条通知原失败及 reporter 故障相关场景。
- 原 picture、G2 owned g2Timer、G2 legacy g2Timer、首次 map500ms 各一条全部 execution ok、behavior pass。map 仍按原单次 prepare、公开 handle 尚未返回的真实 disposer 窗口观察。
- 以上 96 条原轨迹与最终 r006 的 2334 源摘要逐一匹配。U01 所选集 CLI exit1 保留，其五类 vendor policy witness 为 not_observed，policy_failures=0。
- 38 项实际生命周期方法/callback 控制通过，涵盖 receiver/mitt、wrapper、query cancel/off、Thin 失败结算/原 deadline、G2 timer/observer、旧 bridge/current/successor 身份和原 unknown 保持。
- 8 项真实 G2 helper 兼容控制通过，覆盖正常、SDK partial_unknown、本地 once/persistent、setup-stale 与 setup/render/afterRender 抛错，核公共实例身份、原 Error、预算和报告。
- 29 项核心模块自验及 11 项共享退休/实际 Thin late-ready callback 回归通过。
- 22 个原 Goal 实际改动生产路径的 SFC/esbuild 语法、定向 ESLint、git diff --check 均 exit0。四入口 strict type graph exit0。owner graph 保留原 CryptoJS TS7016 和 delete TS2790 两处基线，实际 exit2。全前端旧 TS6504 本轮未重跑。

### 原 helper 与重入诊断保留的差异

只读原 23 helper 与原 10 reentrant 脚本在自有固定隔离源各跑一次，原断言未改。helper 为 19 pass/4 assertion fail，reentrant 为 6 pass/4 assertion fail，两入口均 execution_errors=0、实际 exit1。

G2OWN-020/021/022/023 的剩余差异是旧 exact 事件序列新增 first-party 最终轮。HV001-002/003/008/010 当前通过原 Error[]身份/顺序、一次通知与 setup attempt 错误断言，随后在旧 exact 事件序列上失败。HV001-009 的同函数新登记已恢复通过。重试回调中新建的登记按真实 scope 身份单列。

legacy-policy-delta-r001.json 保留旧/新政策与实际失败，两个入口保留实际 exit1。历史事件政策演进及维护入口适配继续由 root/测试 lane 对账。原 23/10 与组件 18 case 分母保持。

## 归档与证据边界

完整 production-candidate-source-r006.tar.gz 包含 2334 源，SHA-256 为 `c72edd3fbb614fe6c823ac86731b6a07013f74ce3504b4e535d2124ea9e5d566`，source fingerprint 为 `a24866c8513ced7af109d6d488219f3577b680256d811166d1816ef32f0362ba`。

相对 r004 的最小 diff 为 lifecycle-repair-r002.diff，共 375 行。相对原 Goal 写前工作树的完整 diff 为 candidate-full-r006.diff，共 3410 行，原 28 路径中仍是 22 条变化。原四组生产五件、冻结 observer 五件、四个旧生产归档及 provisional r005、HEAD/index/mode 均由最终读回复验。

方法/callback 控制使用具名 SDK/DOM/timer seam。完整 SFC 挂载、浏览器、SDK 初始化、私有函数帧完整引用图与堆内存测量保持待证。正常 mitt 的异常概率、浏览器堆内存变化与生产可用性保持待证。

receiver/Thin 新入口的最终 observer 匹配、C2 同对象/新对象运行、旧入口演进及完整 733/147 核对仍由 root 继续。本 Builder 在最终五件及输出摘要读回后停写。
