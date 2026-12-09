# S049 地图 handle metadata 失活兼容独立核查 r001

本轮判定为 `original_regression_confirmed_bounded_repair_supported`，即原 14 条兼容回归成立，支持单 `ChartComponentG2Plot.vue` 路径的有界修复输入。原地图断言、清理 detach、SDK 有限预算与未知结果保持。当前属于旧兼容输入核查，原架构／预审预算继续，CR／QAC／Session 关闭集合保持。

## 固定证据与实际执行

Lane Card 为 `SP007-S049-METADATA-INVALIDATION-REVIEW-r001`，canonical SHA-256 为 `d588790540100df786c146240e5b5309f5353c125e75c7ebe79b7b864b840a3b`，接收端复验通过。

生产为完整冻结 r006，归档 SHA-256 为 `c72edd3fbb614fe6c823ac86731b6a07013f74ce3504b4e535d2124ea9e5d566`，2334 个生产源匹配清单。旧测试使用 adaptation-r005 的 `test-snapshot.tar.gz`，SHA-256 为 `4b310fdb3e7c0079badbf734509f3321e102506b5aaa52963d477397e7c9ec95`，其中 10 文件逐一匹配 input.json 所列摘要。

复现树由既有固定基础包、完整生产 r006 和该精确测试快照依次层叠，依赖只复用既有 node_modules。fixture JSON 从固定基础包读取，其字节与当前原文件相同。producer input 未单列该 fixture 的独立摘要，本轮已补记录来源与 SHA，见 fixture-binding。

独立执行原 `node tests/filter-copy-mvp-maps/check.mjs`，完整 stdout 为 **303 pass、14 semantic fail、0 execution error，共 317 条**，与冻结 producer 原件一致。原 oracle 和测试源码未改。原 14 条失败均为 metadata 预期抛错未发生。

| 七个原地图 fixture | dispose | unmount | stale |
| --- | --- | --- | --- |
| map-flow | 原断言失败 | 原断言失败 | pass |
| map-heat | 原断言失败 | 原断言失败 | pass |
| map-symbolic | 原断言失败 | 原断言失败 | pass |
| map-polygon | 原断言失败 | 原断言失败 | pass |
| bubble-map-polygon | 原断言失败 | 原断言失败 | pass |
| map-point | 原断言失败 | 原断言失败 | pass |
| bubble-map-point | 原断言失败 | 原断言失败 | pass |

原行分别保持 `C2V001-handle-dispose`、`C2V001-handle-unmount`、`C2V001-handle-stale` 身份。所有 action 前均先确认 metadata 可读且重复读取为同一对象，再执行 action，最后要求抛 `/paste_map_cancelled/`。effects 仍为 0 的断言和原后续 dispose 保持。

自有运行摘要后处理首次用 `C2V001-handle-` 前缀，误将 before-adopt 场景一起归入，导致分类 assert 中断。原 Node 完整输出已产生，随后按三个 action 精确相等恢复 21 行，没有重跑或更改 oracle。外层执行 exit1 有工具记录，原 Node 子进程 returncode 和耗时未在该次中断前持久化，当前均保留 null。源码按 failed14 设置 exit1，仍与实际落盘的子进程退出码证据分开记录。

## 实际因果链

每次 prepare 都有自己的 `alive` 与原 `isCurrent` 参数。其 dispose 先执行 alive=false，再进入真实 createComponentCleanup。组件卸载同时设置 chartComponentUnmounted=true 并调用同代清理入口。

createComponentCleanup 捕获原 bridge 后，将 mapPasteReady、mapPasteInstance 与 cancelMapPreparation 从活动字段 detach，捕获的原资源继续按 scope 释放及报告。该 detach 保留原清理义务。

metadata getter 当前仅调用全局 assertMapPreparation。后者只有在 mapPasteReady 存在并 check=false 时才抛 paste_map_cancelled。dispose／unmount 将字段清空后，该函数直接返回，getter 继续返回 metadata，没有读取本 handle 自己的 alive、组件卸载状态或原 isCurrent。

stale action 只使原 isCurrent 变为 false，bridge 当时仍在字段中，其 check 能识别失活，因此七条 stale 原断言通过。这个通过依赖活动字段仍指向旧 bridge，不能代替 handle 自己的生命周期检查。

wrapper 的实际 metadata 调用位于 `views/index.vue` 的 ready 返回后、同步发布前。在读取之前仍有原 current、handle key／binding 与 renderer 检查。metadata getter 的最后一道防线仍有实际作用，尤其是 ready 返回后到发布前的已知错误或退役。

## 后继身份与合法采用控制

本轮从固定快照的原 load 函数前缀生成只读派生装载模块，原 runner 文件和生产源码保持。使用真实 SFC prepare／dispose／getter，SDK 与 DOM 沿原明确受控 seam，额外执行 6 个有界控制。

| 控制 | 固定 r006 实际结果 |
| --- | --- |
| map-flow 旧 handle dispose 后读取 | 后继创建前后均仍返回原 metadata |
| map-flow 旧 handle stale 后读取 | 初次抛 paste_map_cancelled，后继 prepare 完成后又返回原 metadata |
| map-flow 已采用且原请求已 settled | 原 wrapper active 资格仍为 true，metadata 合法可读，身份稳定 |
| G2 旧 handle dispose 后读取 | 后继创建前后均仍返回原 metadata |
| G2 旧 handle stale 后读取 | 后继创建前后均仍返回原 metadata |
| G2 已采用且原请求已 settled | 原 wrapper active 资格仍为 true，metadata 合法可读，身份稳定 |

旧地图 handle 可以借后继的全局 mapPasteReady／pasteIsCurrent 重新提供 metadata。仅在 getter 中读全局 pasteIsCurrent 无法绑定旧 handle 的身份。

合法采用控制使用原 wrapper 的 current 语义，即 node 未 retired，candidate 阶段使用原请求资格，active 阶段使用 activeKey、unmount 与 node 资格。请求 settled 后，其请求 current 为 false，但已经采用且仍有效的 active handle 继续可读。修复必须保留该行为，不能直接以请求结算状态代替原传入的动态 isCurrent 回调。

G2 与地图共享当前 getter，G2 没有地图 bridge 时也没有本地失活门。方法层结果支持同路径补资格检查。地图原错误文本有 14 个明确断言。G2 原快照只明确正常及采用后 metadata 的合法内容，未独立固定失活读取的错误文本，本轮不创建新的错误码或修改原 oracle。修复任务应沿现有取消语义明确该分支，并保持 G2 所有合法读取。

## 单路径最小修复边界

支持仅修改 `core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue` 的本次 prepare／metadata 闭包。

1. getter 首先用该 prepare 自己的 alive、chartComponentUnmounted 与原 isCurrent() 判断资格。
2. 保留原地图 bridge 已知失败检查和 paste_map_cancelled 语义，避免已知 error／destroy 后仍被采用。
3. 保留原 metadata 对象及只读结构，重复合法读取的 identity 保持。
4. 继续 detach 活动字段。getter 不重新强持有已释放 bridge，不恢复旧全局字段，不改变 dispose、SDK 重试预算或原 partial_unknown 政策。
5. 不使用后继全局 pasteIsCurrent 代答旧 handle，也不把已 settled 请求直接等同于已采用 handle 失效。

该修复方向只补恢复缺失的 owner 资格。公共 API、持久化、准备结果 `{ok, reason}` 与地图既有错误策略保持原责任。当前无需重开架构审查或修改 14 个原断言。

## 复验与证据上限

后续匹配新生产版本后，沿同一个固定旧 maps 入口检查 317 条，预期原 dispose／unmount 14 条恢复，同时原 stale 7 条及 ready 后 error／destroy／多微任务深度场景继续保持。需要保留 SDK 实际清理一次、正常 metadata identity、effects=0 与后继保护断言。

另外保留本轮旧 handle 不借后继复活的控制，以及 map／G2 的 adopted-request-settled 合法读取。原 wrapper 在发布前的读取和 G2 正常 metadata 内容是受影响调用方，按实际错误策略核对。

当前 r006 的完整 733 通过仅作为固定版本背景，不覆盖这 14 个旧兼容断言，也不证明新修复已经生效。真实浏览器、SDK 初始化、堆内存及完整产品验收保持后续责任。

本轮仅写独立目录与自有 tmp。原生产、测试、oracle、旧证据和状态保持只读。所有命令已退出，临时树清理及输入／输出摘要见 read-manifest。原 24CR、11QAC、七 Session、10/24 与 QAC-02 关闭集合及原审查预算保持。
