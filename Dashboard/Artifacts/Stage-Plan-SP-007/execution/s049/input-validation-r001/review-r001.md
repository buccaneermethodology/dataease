# S049 创建门输入补丁独立核证

## 裁决与原始目标

**pass-with-findings（窄输入候选有界通过，保留探针包可得性和正式测试后续事项）。** 当前六处输入演进与真实创建条件一致，可作为 root 刷新测试上下文及匹配准入、随后交测试 Builder 消费 r005 的独立支持。正式 r005 全部 733 轨迹、真实默认 54 项、完整当前 C2、生产修复准入和 Session 最终收尾继续待证。

Reviewer 为 `/root/s049_validator`。任务卡 SHA 为 `8bbf2114618b73074da55d277224d1c04df07488fac1f09a3f8aff37155d4b67`，接收时实际验证通过。初始 58 份绑定来源摘要全部匹配。检查原意是修正正式测试阶段暴露的无效资源组合，让测试从产品实际支持的配置创建资源，并严格区分资源缺席、必需清理未发生、故障注入和执行错误。

原 24 CR、11 QAC、七个 Session 保留。原设计身份 `DE-EXEC-S049/design-r001` 的三轮架构审查历史及预算完整保留，本轮为真实运行新证据触发的窄输入核证。有效 G-OWNER/G-SAVE/G-WRITE、compensationEdit、adapter 和有限清理政策继续继承 design-r003。当前关闭集合仍为原 10/24，Scope Delta 为零。

CG skipped: no CG input provided

## 读取与实际依赖边界

本轮核原 Goal/authority/合同、三轮设计历史和当前 patch/intake，独立解析 r004/r005、source-trace、六条处置及 147 slot 分类。完整 Read Manifest 位于 read-manifest-r001.json。原 SGE Validation guard 已运行，原目标与既有历史材料按当前适用性复核，新增输入和实际运行依赖建立本轮完整基线。

独立逐份验证旧完整 r002 的 2536 份归档成员，再叠加 `probe-source-six-r001.tar.gz` 六文件快照。Designer 输出目录及 r005 输入复制到验证者唯一临时树，所有默认输出均落在该副本。五份相关生产源码在原包、当前文件和卡片绑定 SHA 间一致。当前仍变化的主/资源源码保留各自版本。

| 来源 | 实际 SHA-256 |
| --- | --- |
| 旧 r002 完整包 | `63abc4134b254dbb5d6d22ea2741ec8bae860ff96b7744f0f51b1e71e9f68615` |
| 六文件探针快照 | `b14b8945553ae70b7476bb4c55b0904951744d3fa1235b0e1967e9e0d6c8350f` |
| cases-r005.json | `5559db276ba2c6064764eede3e176172c4a363f342ef733a70693575a760e2a4` |
| source-trace-r005.json | `784691ed852db92fdc730b13c85a129e0fb5162b536e2340da2e6fafa2460a2f` |
| 独立物化 trace registry | `fc6397e94f7987168b47a1a628a69f403168cb48e91bd868dca99d30196d72c3` |
| 独立物化 51 fixture | `24cdb97ce552b8e63df24b1a3f7350585cb85e16ed673ad521d699450b4f5e5e` |

### N01 探针快照的两份依赖遗漏及本轮恢复

原 r002 加六文件快照的第一次真实重放在 registry.mjs:79 失败，creation 和 absence 两个探针均因缺 `fixtures-r001.json` 得到 ENOENT。继续检查同一冻结 registry，还需要固定 SHA 的 `s048-final-count-readback-r001.json`，两份输入都未随该组合交付。

root 已确认该快照可得性遗漏。本轮按既有核证权限在自有临时树补足，并保留原失败。

1. 验证者自行实现模板顺序合并、对象递归合并和数组/标量/null 整体替换，独立重建 r004。按冻结 registry 的派生协议生成 50 fixture 和 733 trace 绑定的 fixtures-r001.json。当前 mutable Builder fixtures 没有进入该步骤。
2. 从持久来源读取 S048 计数读回，独立核对冻结 registry 中的固定 SHA `c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a` 后复制到临时树。
3. 补足后重新实际执行两个探针，再运行副本中的 audit，输出和当前依赖起止身份全部保留。

该项在当前有界核证中已恢复，正式可重放包仍应包含两份输入，或提供相同约束的确定性重建入口。方法、文件字节 SHA、规范摘要、实际命令和起初失败分别位于 dependency-supplement-r001.json、dependency-rebuild-r001.py、dependency-rebuild-readback-r001.json、dependency-rebuild-command-r001.json 和 command-results-initial-r001.json。运行重建脚本时提供独立解包树、independent-materialized-r004.json、固定 S048 读回来源及本 lane 的 report 路径即可。

历史创建探针记录的 registry/harness 与本次六文件快照存在三处来源差异，已分列于 provenance-and-same-family-r001.json。历史记录保持其原来源。本次可达性判断绑定六文件快照加两份明确补足依赖的实际重放，探针读回的起止源码摘要一致。

## 独立物化、差异全集与原义务

验证者的 independent-materialization-r001.py 没有复用 Designer 的 merge 或 materialize 函数。独立结果与 Designer 物化输出逐值相同。

| 核对对象 | 独立结果 |
| --- | --- |
| case / trace / slot | 89 / 733 / 147，ID 和顺序保持 |
| argv 与 child_argv | 全部 733 条保持原值 |
| fixture | 原 50 个 ID 与完整物化值保持，新增一个静态 picture fixture，共 51 |
| 实际 trace 差异 | 恰六条，两个 picture 更换专用 fixture、四个 owned-line 改为明确条件缺席，其余 727 条逐值相同 |
| slot 表差异 | 恰三个，两个 owned carousel slot 增加适用性/正向对应，picture carousel selector 显式演进，另外 144 项逐值相同 |
| slider 四轨迹 | 原 fixture、steps、expected、fingerprint、argv 逐值保持 |
| UNMANAGED 三轨迹 | 原值保持，实际 phase=unmanaged、saveActive=false，初始 dirty=false |
| 继承政策 | parent、设计及既有保存/恢复政策保持，147 项创建证据分类如实分层 |

147 项分类为 140 项历史观察来源、2 项本轮 slider 注册留存证据、2 项 owned-line 创建门与缺席证据、1 项静态 picture timer 证据、2 项明确 driver 映射 gap。这个分类保留了旧义务和实际缺口，历史 140 项继续维持其历史证据层。

独立生成的完整结果、六条变化、四个同顺序正向对应和摘要见 independent-materialization-check-r001.json。13 个负控在副本 audit 中全部实际拒绝，包含八个语义变异、四个身份/argv 变异和一次优化模式退出。`python -O` 是在物化器入口明确拒绝运行，本轮据此记录“可靠非零退出”。

## Picture 两轨迹的真实可创建性

原 Component.vue 的 initCarousel 在第 158 行先要求非 candidate 且 pictureAlive，在第 162 行要求非编辑、threshold.enable=false、非空 urlList 和 carousel.enable。candidate→active 的原 watcher 在第 485 行调用 initCarousel。旧 queried fixture 的 threshold.enable=true 与此创建门冲突。

新 F5 fixture 完整规范 SHA 为 `df470ba5cb485f63f40b4f2f83a53b14a4cc2d22b5bf5d20e58197dfb1f4d908`。它明确静态 picture、preview、candidate→active、两张 URL、carousel.enable=true、time=5。新增 fixture 与原创建探针显式构造值的规范 SHA 相同，原 queried/static 其他支持及旧 fixture 均保留。

本轮重放原创建探针后，另外独立编写 independent-picture-r001.mjs，从 r005 独立物化值直接构造公开 binding 并运行真实 SFC。

| 实际运行 | 创建和处置观察 |
| --- | --- |
| 静态 picture，handle→unmount | candidate 时无 timer，active 后原函数创建 5000ms interval，真实处置后该 timer 的 `_destroyed=true` |
| 静态 picture，unmount→handle | 相同创建门和 timer 身份，反向真实处置后 `_destroyed=true` |
| 旧 queried 阈值开启控制输入 | 其他显式创建条件补齐后，active 仍未创建轮播 timer |
| 静态 picture 关闭 carousel 控制输入 | active 未创建轮播 timer |

四次均实际 prepare 成功，API request observer 为 0。这里观察的是隔离 SFC/Store seam 的调用。完整 wrapper 查询和真实图片网络仍归正式测试层。处置后组件变量继续持有已停止的 timer 引用，本轮确认的实际事实是 interval 已停止，不把引用读回写为 null。独立结果位于 independent-picture-results-r001.json，正常清理记录含描述符恢复、组件卸载和临时目录删除。

两条原 ID 中的 queried 字样保留了旧身份，当前参数与 fixture 明确为 static。它们继续保留原释放 oracle、before-effect 和有限重试义务。正式 r005 两轨迹的故障执行由 Builder 后续消费新输入完成。

## Owned-line 条件缺席与 legacy-bar 正向保护

ChartComponentG2Plot.vue 第 799 行的 owned caller 明确要求 type=line。G2TooltipCarousel.ts 的 retainCarouselBackground 第 790 行要求 column，selection RAF 的调用位于 column 或含柱混合图分支。保留当前真实 owned-line 输入并观察该两类资源缺席，符合原用户要求的受支持资源治理。未从这些组合推导新的 owned-bar 产品能力。

实际重放中，owned-line 的 active scope 已建立，原 carousel 可见事件和 resume 已驱动，连续采样的 background 与 selection RAF 均缺席。两个卸载顺序的零抛错 observer 记录真正资源 API 调用均为 0。optional remove 表达式求值和具有实际资源 receiver 的调用分别记录。

每个条件缺席 ID 都保留同 slot、同卸载顺序的 legacy-bar 正向轨迹。验证者逐值核对四个对应的 bar 输入、before-effect 故障和原 oracle，再额外实际执行四个正向对应。四次均 execution ok，原真实释放锚点实际命中 2 次，各返回 5 项未修基线业务违例。该运行支持资源和故障位置可达，完整清理修复继续等待后续。

证据位于 replayed-absence-release-probe-r001.json、legacy-counterpart-results-r001.json 和 runtime-summary-r001.json。四条改为缺席的轨迹、其正向释放义务和原 147 slot 来源均保持可追溯。

## 四条 slider 的限定未解绑反例

common_antv.ts 第 1134 行的真实 installG2SliderAdapter 给 SDK target 注册 pointerdown 匿名 callback，capture=true。返回 cleanup 调用 endMouseDrag 并解绑 AFTER_RENDER，源码没有匹配的 pointerdown remove。快照中的事件 seam 逐项保存 name、callback、capture 和 active，并记录精确 remove 尝试。

本轮重放实际观察四个 owned/legacy×双顺序的原轨迹。每条都有一个真实原 helper 注册的 callback，执行完整 dispose/unmount 后，同 target/callback/capture 的原注册仍 active，匹配 remove 尝试为 0。测量结束后调用同 target 的 remove API，四次阳性控制均记录匹配尝试并清除原 callback。

这四条具备当前限定政策的全部必要观察，可接纳为 `required_release_not_attempted` 的窄业务反例证据。记录严格保持 hit_count=0、exception_injected=false，before-effect 故障与两轮重试均待验证。实际缺 API、装载失败、未创建、定位错误或提前终止仍归 execution_error。完整原 oracle 的其余保障没有从本次未解绑观察获得验收。

SDK target/DOM 为具名 seam，本轮支持 first-party 注册和对应 remove 调用缺失。真实 vendor 销毁与浏览器资源回收继续维持其各自验证边界。详细身份检查、阳性控制、四个原 ID 和清理记录保存在 replayed-creation-probe-r002.json。

## Richtext 两项映射缺口与后续 Builder 工作

快照 resource-traces.mjs 第 26–27 行把 setEdit-timer 和 editCursor-timer 均指向 clearTimeout(paragraphTimer)。真实 DeRichTextView.vue 第 649 行的 setEdit 和第 677 行的 editCursor 分别创建独立无句柄 setTimeout，paragraphTimer 位于另一条文本处理路径。

原两 slot 及其四条轨迹在新输入中逐值保持，147 项矩阵明确记录 driver_creation_release_mapping_gap。现有 paragraphTimer 命中只能沿其本身来源解释。本轮支持将这两项派生映射归还 Builder 修复，仍需从真实 setEdit/editCursor 入口登记实际 timer 身份，观察释放或回调失活的原谓词，并按原冻结 oracle 取得有效运行证据。当前没有给这两项晋升可信覆盖。

其他 140 项仅按已绑定来源和矩阵分类保留，本轮没有逐项重跑或晋升为当前独立可信 RED。完整 r005 733/54/C2、这两个 driver gap、slider 修后故障命中及有限重试，以及其余未修业务违例继续由正式测试与修复流程承担。

## 全部发现、未检与修复责任

当前六处输入与新物化包没有剩余阻断。N01 为已在本轮恢复的探针包可得性遗漏，root/正式整合 Builder 应把确定性派生输入及固定 S048 读回纳入重放交付。N02 为本轮实际来源与历史 probe 的版本差异，已在报告和摘要中分列，后续应引用本次重放的版本身份。

Richtext 两个 slot 的 driver 映射、slider 修后 before-effect/两轮重试、正式 733 与 54/C2 都是完整测试阶段的后续工作。原浏览器、DEV49、保存重开、真实权限和数据库责任沿 S053 及原延期保持。此处的未检范围对应原阶段划分，不改变原始完成分母。

验证者初次调用 r004 helper 误加了该 CLI 未支持的 --json-out，实际 exit 2。随后使用其真实 --check 入口，并由独立物化器生成完整 r004/r005 值。首次探针因缺依赖退出后，初次副本 audit 仍读取了复制的 Designer 旧报告，其 exit 0 仅作为旧自检重演记录。补足依赖后实际重跑探针及 audit 的记录独立保存，报告中的运行结论均引用补足后的重放或验证者独立探针。原失败、旧复制报告和原件全部保留。

## 原意、知识与终态边界

本轮演进纠正无效测试输入，并保留真实可创建配置的正向义务、缺席条件和旧身份映射。未观察到删减原 CR/QAC、静默改写其余 oracle、覆盖历史原件或重置架构审查预算。所有证据仅追加到 input-validation-r001 及自有临时树，原生产、Builder 产物、冻结输入和 Dashboard 状态均保持各自原件。

本轮没有新增稳定产品知识晋升。当前执行证据留在 Dashboard Artifacts。root 可据本报告刷新测试阶段上下文、依赖与实际匹配准入，Builder 随后消费 r005 并继续完整正式测试。本核证没有签发生产修复准入，也没有关闭 CR/QAC/Session/Goal。

Closeout language verdict: passed（通过，仅记录本报告语言检查）。
