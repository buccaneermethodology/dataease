# S049 测试阶段真实创建门输入补丁

## 本轮边界

本补丁依据 `input-rebaseline-intake-r001.md`、root 的最终物化读回、资源测试 r005 的实际失败以及本轮真实函数探针，修订六条资源轨迹的输入适用性。有效架构设计继续为 `design-r003.md`，当前候选案例包为 `cases-r005.json`。同一设计身份 `DE-EXEC-S049/design-r001` 已消费三轮架构预审，本补丁保留这段历史和预算。

完整任务分母继续为 24 CR、11 QAC 和 S047–S053 七个 Session。S049 对应 CR05、CR07、CR11、CR13、QAC04 以及 QAC06/08 的贡献。当前已关闭集合仍由 S048 结果确定，为 10/24 CR 与唯一 QAC02。本轮没有关闭条目。

修订后保留 89 个 case、733 个 trace 的 ID、顺序、归属和 argv，保留 147 个资源 slot 的 ID、来源与原释放义务。六条 trace 发生显式演进，其余 727 条物化 trace 逐值相同。旧 50 个 fixture 的 ID 和物化值保持，新加一个专供 picture 轮播两条轨迹的 fixture，总数为 51。完整一对一映射位于 `cases-r005.json#/r004_trace_evolution`，逐 JSON pointer 差异位于 `input-rebaseline-output-r001/exact-delta-r005.json`。

## Picture 轮播的实际创建输入

原两条轨迹的身份中保留 `picture-group-queried` 字样，分别为 `S049-RESOURCE-PICTURE/carousel-interval/picture-group-queried/handle-then-unmount` 和 `S049-RESOURCE-PICTURE/carousel-interval/picture-group-queried/unmount-then-handle`。该字样继续用于追溯旧身份，当前 `parameters.fixture_selector` 显式指向 `picture-group-static`。

原 queried fixture 明确声明 `threshold.enable=true`，原 `Component.vue/initCarousel` 的创建门要求 `!isEditMode && !threshold.enable && urlList.length > 0 && element.carousel.enable`。本轮使用原静态 picture selector 的 `threshold.enable=false`、`query.kind=static-picture`、零查询和 `metadata.queried=false`，新增独立 fixture。其他 queried/static 支持差异及其原测试输入继续保留。

新 fixture 的 `creation_setup` 冻结 `showPosition=preview`、初始 `phase=candidate`、采用后 `phase=active`、两张合成图片 URL、`element.carousel.enable=true` 和 `time=5`。Builder 从此字段构造公开 binding 与 element，随后触发原组件的正常采用 watcher。物化输入中的显式字段必须逐值读回，默认 hydration 只补未声明字段。原 release oracle、before-effect 故障、两种卸载顺序及两轮预算继续适用于这两条轨迹。

`creation-probe-r002.json` 证明与 r005 相同摘要的 fixture 在真实 Vue/Pinia/Store 同一 bundle 中进入原 SFC。candidate 阶段没有 timer，active 后由原 `initCarousel` 创建 timer，正常 dispose/unmount 后 timer 清空。探针使用已有 DOM、图表 SDK、图片解码与资源扫描 seam，未运行真实浏览器和图片网络请求。

## Owned-line 的条件缺席与 legacy-bar 的正向保护

原 SFC 的 owned caller 明确为 `chart.type === 'line'`。`G2TooltipCarousel` 的背景持有需要 column 图，selection RAF 由 column 或含柱混合图的 selection 分支创建。四条 owned-line 轨迹继续使用原 line fixture，当前 oracle 明确观察 `conditional_absence`、资源未创建、真实资源释放 API 调用为零以及没有故障注入。它们分别为两个 slot `g2-owned/carousel-background-node`、`g2-owned/carousel-selection-raf` 的双卸载顺序，完整 ID 在处置表中列出。

每条条件缺席轨迹保留同顺序的 `S049-RESOURCE-G2-LEGACY`、`bar-adopted-carousel` 正向对应。对应条目的 before-effect 故障、原清理 oracle 和重试预算全部保持。147 slot 表中的原义务继续可追溯，两个 owned slot 增加输入适用性及正向对应字段。picture slot 的 selector 显式改为 static。案例包把 `resource_slots` 从继承字段移到显式表，仅这三项发生可核差异，其他 144 项逐值相同。

本轮实际驱动原 carousel 可见事件和 resume。owned-line 的 active scope 实际存在，连续采样中两类资源均缺席。legacy-bar 实际创建背景节点和 selection RAF。补充 `absence-release-probe-r001.json` 在两个卸载顺序中定位原释放表达式，以零抛错 observer 记录 optional guard 求值和真正资源 API 调用。缺席背景的 optional remove 求值不记为释放调用，两个顺序实际资源 API 调用均为零。

## 已创建 slider 资源缺少解绑的限定反例

四条 slider 轨迹的 fixture、steps、expected、fingerprint 和 argv 逐值保持。它们来自 `g2-owned/slider-pointerdown-off × line-slider-drag` 与 `g2-legacy/slider-pointerdown-off × bar-slider-drag` 的两个卸载顺序。

原 `installG2SliderAdapter` 在 SDK target 上以 capture=true 注册匿名 pointerdown callback。返回的 cleanup 结束拖动并解除 afterrender，源码中缺少匹配 pointerdown remove。本轮从原 SFC/原 helper 实际观察注册，记录相同 target、callback 和 capture，在真实 dispose/unmount 完成后读回原 callback 仍然有效，匹配 remove 调用为零。测量完成后，探针通过同一 target 的 remove API 做阳性控制，正确观察到移除尝试并清除原 callback。

只有同时满足上述实际注册、精确身份、正确 API observer、完整处置、原 callback 留存、匹配 remove 为零及无装载/定位/提前终止错误的四条候选，才可在独立 Validator 核证后把 `injection.hit_count=0` 解释为 `required_release_not_attempted`。候选业务失败只证明原必需解绑没有发生。`exception_injected=false`、before-effect 故障路径待执行、两轮重试待验证，均显式保留。其他注入未命中继续报告 execution_error。

SDK target 和事件 API 当前为 seam。探针证明 first-party 注册及清理调用缺失，vendor 内部销毁与真实浏览器资源回收仍待相应验证。候选反例不会覆盖整条原清理 oracle 的其他保障义务。

## 同类扩散检查与归还 Builder 的工作

147 slot 的逐项输入与创建证据分类在 `cases-r005.json#/resource_slot_creation_matrix`。其中 140 项保留历史 harness 的资源或调用观察，2 项由本轮 slider 注册/留存探针支持，2 项为有源门限制的 owned-line 条件缺席，1 项由新静态 picture timer 探针支持，2 项明确保留 driver 创建到释放的映射缺口。历史观察仍绑定原报告及原源码身份，当前输入物化不会把它们升级成独立可信 RED。

原资源报告 r003、修复报告 r004 与 r005 依次读回后，最新未命中共十条，恰好为六条创建门冲突及四条 slider。map 的 500ms schedule、S2 layout/strict render、S2 adopted scroll、picture image wait、richtext content/editor waiters 等依赖真实在途窗口，已有 driver 通过原 prepare/render/事件序列建立窗口。它们保留原 fixture 和清理 oracle，后续持续核对实际登记与故障命中。

扩读当前 `planFor` 发现 `richtext/setEdit-timer` 和 `richtext/editCursor-timer` 仍派生到 `clearTimeout(paragraphTimer)`。原 `setEdit` 与 `editCursor` 分别创建独立的无句柄 `setTimeout`，它们与 paragraphTimer 的身份不同。该问题进入 driver 派生映射处置，旧两 slot 的义务和 oracle保持。Builder 需要从原公开事件/函数建立对应 timer，并证明创建/释放或回调失效的具体谓词。旧 alias 的命中不能证明这两个资源已覆盖，本补丁没有把缺释放入口普遍判为 RED。

UNMANAGED 的最终物化已正确绑定 `phase=unmanaged` 和 `saveActive=false`，本轮逐值核对对应 trace 与旧 fixture 相同。原采用恢复、G-OWNER/G-SAVE/G-WRITE、compensationEdit、adapter 版本和有界清理政策继续继承。原设计、三轮审查、冻结 r001–r004、有效失败和 S048 产物保留原字节。

## 机械验证与交接

新物化器 `input-rebaseline-output-r001/materialize-r005.py` 延续有序对象递归合并及数组/标量/null 整体替换规则，使用显式失败函数。`python -O` 被显式拒绝，新增 helper 不依赖会被优化移除的 assert 断言。完整 registry、51 fixture、733 argv、继承字段、旧 trace 演进、六条实际差异和创建证据摘要均可从报告重算。

Designer 自检通过 89/733/51/147 身份与派生检查、八个创建门语义负控、四个机械负控及优化模式负控，共十三个负控均被拒绝。本轮第一个 picture 探针把允许补缺的完整 element 与最小显式 element 做全对象比较而失败，原失败 stderr 保留。随后改为逐项验证本轮显式字段并记录 hydration，实际组件和 fixture 均未为此改值。r002 探针另以调用前独立保存的 fixture 摘要核对调用后值，取代 r001 对该新 fixture 的同值副本比较，r001 原报告仍保留。

本补丁与 cases-r005 目前等待独立输入可达性和原意核证。root 应在该核证后刷新测试阶段上下文、准入和派生输入，Builder 才消费 r005。完整 733 RED、独立全包核对、真实 54 回归、生产准入和 Goal 仍为 pending。
