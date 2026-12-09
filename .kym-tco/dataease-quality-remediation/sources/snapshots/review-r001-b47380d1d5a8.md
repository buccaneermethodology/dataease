# S049 固定 r007 完整实现独立审查 r001

## 本轮结论

**当前完整生产实现需要修复。确认一项 P2 合同阻断，编号 S049-IMPL-r001-F01。** 普通地图刷新没有把未进入的 L7 定时器、已进入的异步返回及同组件后继刷新统一纳入退役所有权。原合法地图采用后执行普通刷新，再卸载或连续刷新，能够产生晚到未销毁实例，并让旧返回覆盖后继引用。

本轮已审全部 22 条生产路径的完整 3421 行差异、生命周期观察六路径 1178 行差异、旧回归八路径 683 行差异及必要调用方。首个阻断确认后继续完成全部预声明维度。除 F01 外，本轮没有确认其他独立根因阻断，也没有新增合同外 hardening 要求。

固定 r007 的原 89 case、733 trace、51 fixture、147 resource slot 及 44 runtime 政策执行通过事实保留。独立新增地图反例共 18 个观察序列，其中 17 个观察到问题，一个 L7Plot 待执行 timer 取消对照符合预期。新反例未加入或替换原 733 分母。五条 `deferred_modules_wired=false` 原 source 约束均获得本轮固定源码、差异与接线独立支持，详情见后文及 JSON。

本轮只形成固定版本的实现裁决。正式八条 F03 oracle adapter 仍由其他 Builder 交付，后续窄 Delta 核其实际落地与原完整入口。最终状态、实际 closeout、KB/Dashboard 及 S053 完整包绑定仍由后续步骤承担。原 24 CR、11 QAC、七 Session、10/24 与 QAC-02 关闭集合以及原审查预算保持。

## 输入和版本

| 输入 | 固定身份 |
| --- | --- |
| 当前卡 | `SP007-S049-IMPLEMENTATION-REVIEW-r001` |
| card SHA-256 | `27d4471396169656e1358046ecdce8f49cc0f43ad24bf331760688cce4b9fa29` |
| 生产 r007 归档 | `production-metadata-repair-output-r001/production-candidate-source-r007.tar.gz` |
| 归档 SHA-256 | `7d34ba32b6a5e09721e0fda7af09c27d05b367f840051f38d8924213e176b3fa` |
| 2334 源 manifest SHA-256 | `a938a053f58abf4d3b5a149b821c0749442c134a893c6c1e59e15bcdcb388dcf` |
| 完整 diff SHA-256 | `e6302119e9f79f979b3309e541501183fdb93f1629bc2d4ad777982f5d3e7691` |
| lifecycle 测试 r009 归档 SHA-256 | `928bd36d453bcead4320ce3a18f80f9b4e3703262e5e686e5ef47fe67bbcd9d3` |
| legacy 测试 r001 归档 SHA-256 | `c7487fbb1baba6c53952bf7dcfe40e18e7a6f046e2ca7b338e1aecf26d302172` |
| 当前稳定完整运行 | `bf9e81fc-2912-4852-b247-a6f01e5911f7` |
| test source fingerprint | `cf6820b12c6605e9cc28a6c3226ae8e5790670e45f270c5b16ed7bf7fd33a6cc` |
| 当前完整 stdout SHA-256 | `aa9283dbaa1baf7a0a6970eeac3cc2f5a473a1456fa8eb584f30c0e07c895cae` |

接收端已验证当前卡。独立临时树按基础包、r007、lifecycle r009、legacy r001 顺序安全解包，拒绝绝对路径、父目录跳转和链接条目，复用既有依赖。2334 生产源逐 SHA 核验通过，两个测试快照的 14 与 10 文件逐项匹配。原卡所有冻结输入 SHA 均匹配。

root 在审查期间明确交付已完成的 r007 完整运行后，本轮才读取其终态。独立重算原 733 trace 身份和顺序全部相同，733 条均为 contract valid、execution ok、behavior pass。逐结果共 23322 条生产 source 引用涉及 55 个独立生产文件，全部匹配固定 r007 manifest。root 的七个终态工件摘要也全部匹配。147 slot 原 trace 连接及 44 runtime 政策通过支持其声明范围。

## F01 普通地图刷新漏退役和后继污染

### 代码与触发

主定位在 `core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue` 的 1140–1161 行，关联同文件 649–703 行实际分派、1110–1137 行及 1614–1700 行清理捕获。

- 普通 `renderL7` 使用独立 `mapL7Timer`。当前 `createComponentCleanup` 只捕获 `mapTimer`，所以 L7 的 500ms 调度在退役后仍会进入真实 draw。
- 普通 `renderL7` 与 `renderL7Plot` 都直接把 `await chartView.drawChart(...)` 的返回赋给全局 `myChart`。其进入、await 返回及 callback/resetLoading 通知没有该刷新 generation 或卸载资格检查。
- 组件 cleanup 第一次调用后固定 `captured=true`，已经完成的 scope 不会重新捕获上述晚到实例。原 dispose 和之后重复 dispose 都可返回 `terminal=true`，真实晚到实例仍存活。

合法 DEV 桩 MVP 地图 prepare 成功后，把 binding 置为 active，调用原 `renderChart(response)` 即可进入这些普通刷新路径。该链也是已有 resize/普通取数后渲染的调用方。本问题位于本轮采用与退役影响链内，不改变 S041–S046 的原延期责任。

### 独立反例

反例复用冻结 legacy 地图测试的完整真实 Vue SFC、真实五个地图 handler 及真实 L7Wrapper。DOM 与 SDK 继续使用原具名 seam。已进入窗口只在测试 provider 中包装实际 `handler.drawChart`，先执行真实方法，再持有真实返回对象，释放时返回同一对象。生产源码、生产清理表达式及原测试均保持原字节。

| 窗口 | 运行范围 | 实际观察 |
| --- | --- | --- |
| 普通刷新 timer 尚未进入即 dispose/unmount | flow、heat、symbolic 三 fixture | 旧 Scene 的 destroyCount=1，随后新 Scene 的 destroyCount=0，实例数从 1 变 2，原与重复 dispose 均 terminal=true |
| 同时检查 L7Plot 未进入 timer | map-polygon 一个对照 | 当前 mapTimer 被取消，没有新增 Plot，原 Plot destroyCount=1 |
| 实际 draw 已创建结果，持 await 返回，再 dispose/unmount 后释放 | 原七 map fixture | 三个 L7 新 Scene 与四个 L7Plot 新 Plot 全部 destroyCount=0，原与重复 dispose 仍 terminal=true |
| 首刷新持返回，第二刷新先完成，再释放首返回，最终卸载 | 原七 map fixture | callback 先 second 后 first，首晚到结果覆盖后继引用，最终只销毁旧实例和首结果，真正第二代 Scene/Plot destroyCount=0 |

所有观察中 Vue error 均为空。这里的计数属于原 host/SDK seam 的对象生命周期证据。L7Plot 对象的内部 Scene 释放仍沿原 vendor 边界，没有根据 seam 中 Scene 字段推断真实 vendor 内部完成。

现有旧地图 `C2V004` 和 `C2V002` 在普通 refresh 已完成后再退役，因而没有覆盖上述 timer 和 await 窗口。原 733/147 通过与本反例可同时成立。

### 最小修复与复验

修复集中在该生产组件及受影响当前地图回归。

1. 从真实 renderChart 分派入口统一推进或失效普通刷新代次，将 L7/L7Plot 两个 timer 纳入组件现有退役所有权。后继切换 G2 或另一地图 library 时，旧地图回调也要失效。handle 退役和 unmount 应同步撤销旧刷新资格。
2. 在普通 callback 进入及真实 draw 返回后检查该代仍当前。过期返回不赋给 `myChart`，旧 callback/resetLoading 按实际当前代隔离。对真实晚到资源复用已有有限 cleanup/report，继续区分 API 返回与 partial_unknown，SDK 按实际资源身份最多进入一次。
3. 结合真实返回身份处理 L7Wrapper 的 Scene 复用与空结果。flow/heat/symbolic 普通 draw 可能创建新 wrapper 但复用旧 Scene，缺容器或空尺寸也可返回包着旧 Scene 的空 config wrapper。map/bubble-map 在缺 areaId 或空 geo 情形可返回 undefined，point fallback 也存在旧 Scene wrapper 返回。不能对每个 wrapper 盲目再次销毁其已退役 Scene。
4. 覆盖三个窗口及七 fixture，增加正常刷新/resize、旧 Scene 复用、空返回、旧 metadata 失效和后继保护对照。保留原分母，同源复跑当前 733/147 和受影响旧入口，正式 oracle adapter 另按后续窄 Delta 绑定。

修复成本为一个生产组件内的局部生命周期改动与地图回归增量，实际耗时未知。不存在增加通用资源平台、真实权限接入或重开原延期功能的依赖。

## 全部预声明维度检查

| 维度 | 当前检查与裁决 |
| --- | --- |
| 发布准备与多 setter 采用 | wrapper 在采用前 clone DTO、metadata 与各步投影。W05/W06、snapshot 两写点按 step 预登记，method-after 故障仍可识别。读取完整 coordinator 与真实 dvMain action，原冻结序列支持其有界恢复 |
| 同键外写与 ABA | 每个实际键有独立观察及一次性写许可，wrapper 两 sync watcher 消费严格匹配投影。独立抽跑 same-field/external-last 通过，原外部 style/owner/save 轨迹通过。没有确认整段采用豁免残余 |
| owner/snapshot/Pinia | token 只存在闭包与 WeakMap，一次 own mark 之外均登记外部编辑。snapshot 原两参调用兼容，第三参走真实 action。saveFactsVersion 与 owner guard 分轴，保存事实不进入 journal 恢复 |
| ACK 与补偿编辑 | 独立抽跑 ack-before-current 通过。补偿改变持久字段且保存事实改变时新增 compensation edit，普通无残余失败恢复原 dirty，owner 已替换时保护新 owner。原保存与采用调用兼容 |
| 请求结算与提交后错误 | 正常入口封装结算一次，准备最外层消费覆盖 clone/filter/session 读取。采用完成后先成功结算，再旧 nodes 退役与事件通知，清理报告脱敏。F01使普通地图的后续资源完整性需要修复 |
| 清理登记身份与有限预算 | cleanup item 与实际 handle 身份各自保留预算，成功项释放 callback，first-party 失败最多两次，SDK 进入后 throw 留 partial_unknown。late add、reentrant 和复合报告按实际 scope 关系观察。当前正式 F03 adapter 后续交付保持 pending |
| 原 G2 API 与 Error[] | scope.instance 保持原实例身份，公共 remove/replace/dispose 仍为 Error[]，原 Error/cause 路径保留。第2轮 F03 语义结论沿原绑定复用，component 旧硬编码18已撤回，以6主/8supplement/全部subcase为据。当前不预造新adapter通过 |
| receiver 与通知隔离 | clipboard/observation/receiver 按本次订阅快照逐项捕获并脱敏报告，新增订阅延后，退订不改当前快照。receiver 原 unregister 闭包与 generation 保护分开。真实 mitt 观察与终态 scope 来源已核 |
| 身份失效与登出 | clipboard/身份先清空，再通知。user.clear 继续 invalidate 后执行 binding/image/cache 清理。独立实际 user.clear 抽跑通过，原身份切换八轨迹保持 |
| 能力集中与 DEV 边界 | helper 仅集中既有七 library 到五 family，renderer 保留组件映射，metadata kind 使用同 family。五条 source 约束的当前接线结论见后文 |
| 地图 strict 准备与 metadata | 本 prepare 的 alive/unmount/isCurrent getter 门已在 r007恢复，旧桥/后继prepare不能使旧 handle 复活。此前独立 metadata 结论在本版本延续。普通地图刷新已确认F01 |
| G2 同 family 异步 | render attempt 的 current/version/unmount 门覆盖迟到实例，owned scope 与 legacy 分支的 cleanup 按实际实例捕获。完整读 resize、carousel、slider、legend、label变更，未确认与F01不同的新增根因 |
| S2 同 family | draw 创建同步，strict await 受 current 门控制。布局 off、strict/layout/render 三结算链、debounce、timer、facet和observer独立登记。普通 debounce 进入前有 chartComponentUnmounted 门。本轮未确认地图式新实例晚到根因 |
| Rich/Picture/Thin 同 family | Rich 的 assertEditor/currentPaste、document与preparation scope，Picture 的 alive/settled/decode gate，Thin 的同 prepare settlement/timer 与 late handle retirement 均核实际来源。没有把原 SDK/DOM seam 计数提升为真实浏览器或SDK内部释放结论 |

## 22 路径覆盖

全部条目均完成完整差异阅读，准确 source SHA 和 diff 行段保存在 read manifest。

| 路径 | 已核影响 |
| --- | --- |
| views/chart/components/views/index.vue | 准备、journal、watcher、采用、退役、receiver与query清理 |
| custom-component/filter-copy/mvp-chart-filter-copy.ts | clipboard和observation逐订阅者隔离 |
| custom-component/filter-copy/mvp-chart-filter-paste.ts | dispose返回兼容、receiver通知和注销重入 |
| custom-component/filter-copy/query-single-select-session.ts | token、own edit、owner/save guard与补偿dirty |
| store/modules/data-visualization/dvMain.ts | 真实owner桥及公共调用兼容 |
| store/modules/data-visualization/snapshot.ts | 真实snapshot第三参和预分配queue |
| views/chart/components/views/components/FilterPasteRenderer.vue | 同prepare的settlement/timer与late handle |
| views/chart/components/views/components/ChartComponentG2Plot.vue | G2/map prepare、metadata、普通refresh、dispose与unmount，F01 |
| views/chart/components/views/components/ChartComponentS2.vue | 三等待链、layout、SDK、timer、observer |
| views/chart/components/views/components/g2-render-attempt.ts | registration替换、Error[]、SDK与稳定instance |
| views/chart/components/js/panel/charts/map/filter-paste-ready.ts | bridge listener、late resource、timer与复合报告 |
| custom-component/picture-group/Component.vue | image wait结算、解绑、decode与interval |
| custom-component/rich-text/DeRichTextView.vue | editor/document、field、timer与prepare scope |
| custom-component/filter-copy/mvp-filter-paste-capability.ts | 既有library/family纯映射 |
| custom-component/filter-copy/mvp-filter-paste-coordinator.ts | 完整journal、descriptor、ABA、补偿和残余 |
| custom-component/filter-copy/mvp-filter-paste-cleanup.ts | item/handle预算、terminal、SDK unknown、通知与引用 |
| views/chart/components/js/panel/charts/map/label-layout.ts | 六项资源独立清理 |
| views/chart/components/js/G2TooltipCarousel.ts | 实例cache身份、timer、DOM、observer和全局最后实例清理 |
| views/chart/components/js/panel/common/common_antv.ts | slider逐target与逐drag身份 |
| views/chart/components/js/panel/types/impl/g2-legend-tile.ts | chart off、observer、style恢复 |
| views/chart/components/js/panel/types/impl/g2-assist-line.ts | 三legend off |
| views/chart/components/js/panel/types/impl/g2-legend-pagination.ts | listener与navigator compare-and-restore |

以上路径统一以 `core/core-frontend/src/` 为根。原 S047/S048 未受影响部分未重新验收，真实 owner/snapshot 与受本 diff 影响的保存调用已按本轮范围核对。

## 五条 source_constraint 独立处置

五条原 expected 均为 `false`，原 case/trace 和报告保持。共同检查范围包括完整 r007 差异、wrapper/useChartFilterCopyMvp/copy/paste/renderer/capability/user.clear 接线，以及全部 src 内候选 query 重建和跨 context 管线的具名 import 消费者。

候选 query-reference-pipeline、product-paste-preparation、三 rebuild 及 target-rebuild 等模块仍只沿其候选模块相互引用，没有由本轮 MVP copy/paste/renderer 新增接入。已合法接线的 S048 owner、saved carrier 等调用保持原有角色。新增 capability/cleanup/coordinator 不导入真实权限服务或候选通用 query/跨 context 管线。

| 原 trace 后缀 | 当前 source 与 runtime 贡献 | 独立结论 |
| --- | --- | --- |
| production | UI visible/启用受DEV与严格flag控制，wrapper receiver亦有DEV门。实际dispatch=0，permission service calls=0，状态disabled | expected=false得到当前source接线支持 |
| dev-flag-false | 原DEV receiver规则保持，UI enabled还要求字符串true。实际dispatch=0，permission service calls=0，状态disabled | expected=false得到当前source接线支持 |
| unknown | 三角色初始unknown，只有三者均allow才允许。实际dispatch=0，permission service calls=0，状态permission_unknown | expected=false得到当前source接线支持 |
| deny | 任一deny优先，实际dispatch=0，permission service calls=0，状态permission_denied | expected=false得到当前source接线支持 |
| all-allow | DEV+flag+三allow后沿原request→wrapper→getData→具体renderer链dispatch=1，permission service calls=0，状态pasted | expected=false得到当前source接线支持 |

五条还由本Validation在固定隔离树独立抽跑，均 contract valid、execution ok、behavior pass、source_drift=[]。源约束结论由实际 source/diff/接线判断承担，Node只贡献其实际装载、能力分派和请求事实。责任人为本轮 `/root/s049_validator`，检查时点与对应 source SHA 存在 JSON；后续生产变化须重新绑定，S049最终窄Delta与S053再对账。

每条均保留相同未覆盖入口。真实权限后端/实际授权配置、跨context完整协议、浏览器动态插件内部及S041–S046延期能力的运行验收仍未覆盖。

## 测试质量与执行证据

生命周期六路径完整差异已核。新增AST观察保留实际 item.release 表达式、参数、this、返回和异常，scope/item与真实SDK target的调用栈身份绑定。报告区分第一次dispose快照和最终动作后同scope只读report，Thin按真实prepare对象关联两个scope，receiver用真实mitt与原unregister闭包，TYPE-SWITCH编译原wrapper完整renderer区域并挂真实S2。历史 completion 投影仅在同item两次明确调用前失败、raw exhausted、callEntered=false时成立，raw enum保留。

旧六入口八路径差异已核。未知import改为fail-fast，carousel/cleanup与必要生命周期模块取真实源码，原断言主体保留。旧paste测试的Store action取真实AST方法与owner，但其原host仍是显式reactive/Store seam，完整Pinia/owner贡献由当前正式harness承担。component调度端口继续为具名host double，新增cleanup读取真实类，完整carousel资源观察另在资源harness。没有把这些窄入口升级为真实vendor运行。

Builder r007的20次调用/108个唯一trace版本和结果已核。108 behavior pass保留，各调用中原policy not_observed仍逐项列出，没有从exit0推定全部政策通过。本轮独立重算已完成完整r007终态，44 runtime政策全部通过，五source约束由上节补齐。

独立重跑现有正式轨迹共八条，包括五DEV分支、ACK先于补偿、同键ABA external-last和真实user.clear，均valid/ok/pass，source_drift=[]。独立新地图序列的原始观察、生成来源、probe摘要及复现步骤保存在 findings JSON，不覆盖原tests或旧证据。

所有探针只使用自有临时树和既有依赖，没有安装、服务、数据库或Git操作。原冻结生产与测试字节前后摘要一致。自有tmp及运行handle已在交付前清理，终态记录见 read manifest。

## CR/QAC 候选处置及下一步

| 对象 | 本轮处置 |
| --- | --- |
| CR-05 | 准备、多setter采用、owner/snapshot补偿在固定序列有界支持，采用后的普通地图资源完整性受F01影响，当前不具备完整关闭依据 |
| CR-07 | F01需要修复，原147slot通过事实保留 |
| CR-11 | 当前source与Node层逐订阅者隔离、身份失效和真实登出有界支持，最终状态绑定仍待后续 |
| CR-13 | 当前职责提取、能力集中与renderer映射有界支持，公开接口与家族metadata契约保持 |
| QAC-04 | 资源退役和后继保护因F01未完成 |
| QAC-06 | S049局部收敛贡献有界支持，跨Session完整结论待S050/S053 |
| QAC-08 | 当前Node观察与版本追溯支持原运行范围，F01需新增回归，浏览器/最终完整入口与最终绑定继续后续 |

原89case逐项决定、trace连接及新反例影响在 `case-decisions-r001.json`。原733运行结果不被改写，原登记未包含的地图窗口另列。

后续由原生产作者集中处理F01三个窗口，再冻结候选源码及测试增量。下一次独立窄Delta核F01修复、完整同family残余、同源回归与正式adapter的实际交付。届时可基于已读完整r007差异复用未变化结论，仍需检查新增影响链。当前正式adapter未交付只记录后续缺口，未据此新增设计阻断。最终状态核对在实际closeout后完成。

当前未验证真实浏览器渲染、vendor内部释放与堆内存、服务器持久化、真实权限或产品就绪。报告中的terminal表示有限生命周期预算终结，任何api_returned、partial_unknown、exhausted或unconfirmed_async均保留原证据层。F01还显示晚到资源根本没有进入原scope，不能由旧scope的terminal代替其处理事实。
