# S052 第1轮独立设计预审：冻结与实现入口均未通过

本轮服务于维护者“从干净环境显式选择场景、fixture、目标和新输出，分清应用失败、预期停止、证据拒绝与工具错误”的原目标。**Design Freeze Validity=FAIL（设计冻结未通过）；Implementation Entry Readiness=FAIL（实现入口未就绪）；Overall=BLOCKED（当前不能据此启动Builder）。** 共5项阻断、1项非阻断说明。它们是设计合同问题，不是新工具已实现后的验收失败。原20/24、24项发现、11 QAC、7 Session、DEV49及S041–S046延期边界保持。

## 审查身份、输入与恢复

独立reviewer为`/root/s052_pre_review`，未参加被审设计或实现。本轮仍为同一工件第1/3轮；传输恢复不增加实质轮次，也不重置预算。原card摘要`c3e934707b0fc36885cea44e4cf49e4475ad7cca8bd5992bea4a8ee06e632fbd`、workflow包与全部card绑定原件交付前再次复验通过。详见[输入清单](pre-review-output-r001/review-input-manifest-r001.json)。Context Bootstrap工具先前返回0；结构检查不是本语义结论的替代。

本reviewer只写预声明三个输出及自有输出目录。没有改作者合同、旧证据、源码、测试、台账或Progress；没有安装、服务/数据库或Git写操作。最初workflow命令参数/相对repo错误已纠正为显式`--bundle`和绝对repo；不作业务反例。独立子孙探针首试存在wrapper argv绑定setup错误，失败JSON保留；改为先绑定pidfile后按同一意图执行，不能把首试作为可信RED。

## 五项阻断与非阻断说明

| ID | 结论与影响 | 必须由Design处理 |
| --- | --- | --- |
| B01 | 20个missing-columns最新源码实际target200→source500→500，冻结生成器却统一为target500→source200→200；操作片段、步骤和expected冲突 | 逐家族冻结source/target、阈值、字段/轴和重开结果。完整20项名单见[source audit](pre-review-output-r001/source-audit-r001.json)，不能只改一例 |
| B02 | region探针打开区域UI并采样后无条件`REGION_PROBE_ONLY_NO_SAVE`；后续copy/save/reopen不可达，新plan却把它当完整成功链 | 保留probe-only终态及零save，或显式说明另一个有依据的完整场景/写入变化；不得把死代码当原成功合同 |
| B03 | 两checker×normal/-O的4条`missing_file`固定exit1/evidence_rejected，正文却规定缺输入exit2/input_error | 统一正文与机器预期并保留原case身份；坏JSON亦给具体冻结输入 |
| B04 | 关键fixture、故障和oracle仍以标签/布尔占位；旧checker valid构造缺新合同所需HTTP/业务成功与resource配对，资源错误未固定失败分类；旧独有断言仅保存片段 | 物化或绑定确定性输入构造器、逐值预期和单故障；补当前明示规则的目标敏感反控，禁止Builder自行定义expected |
| B05 | leader自然exit7且reaped时，同一自建PGID孙进程可继续活；新用例仍只检查leader_reaped | 冻结PGID所有权、group残余/不可观察状态、有界清理与具体反例；不得扩大到外部进程 |
| N01，非阻断 | 58份MJS中49份可定位当前路径，9份counterpart=null；概述容易被压成全58均接续 | 保留历史归档与未知，澄清表述；不要求迁移所有旧快照 |

逐项来源、影响、修复边界与证据在[结构化全量发现](pre-review-findings-r001.json)。B04不是要求无限增加测试：它针对当前已声明的fixture/错误/独有行为，具体例包括stock-line四指标顺序/二次校准和日期降序、field九案各自reason、未知adapter方法/导入失败、重复IHDR/缺IDAT、checker错resource/坏JSON/非法wireEnd。其余PNG规范化/不支持格式扩展不加入本轮。

## 全基线检查结果及边界

180文件与168种字节数准确，实际树集合与inventory完全一致；108 JS、14 Python、58 MJS未混作场景数。独立脚本逐项重算全部原件摘要、引用行、逐字revision diff、现存counterpart摘要/相等标志和global列表，均匹配。56维护计划的源操作与轴配置行真实存在，positive/counterexample身份存在；这只能证明追溯与结构，不能消除B01/B02/B04。62 JS家族=56维护+6归档，旧修订与字节重复保留各原路径。完整逐文件结果不以本报告抽样名单替代。

维护场景按41个missing-columns和其余15家族检查。轴/type差异、S2分页page2/原生300/恢复bubble200、两类DEV角色3×2及deny优先、field九案、重复paste递增operation、history undo/redo、picture资产120×80、save abort、静态日期双save/语义恢复与owned context关闭均在源/计划中可定位；有这些片段不证明新driver已经到达或具备独立oracle。stock-line的特殊排序、t-heatmap失败截图、region探针终态尤其不能被共同步骤吞并。数值gauge/liquid正文提到范围但没有具体数值oracle，后续不得凭文件名自行造预期。

六归档家族逐项核对如下，均不计新driver已覆盖：

| 家族 | 归档依据与保留残余 |
| --- | --- |
| capture-active-indicator | 特定私有Vue owner/DOM WeakMap身份快照；归档合理，原实际节点身份并未由正常UI或合成fixture等价证明 |
| indicator-abort | 依赖上述旧实例与emitter取证；S049受控wrapper/renderer取消/rollback合同可引用，但不能据此称旧浏览器身份已复现 |
| logout-clear | 依赖登录现场及验证过的Vite模块实例；S049 user.clear/身份失效层保留，真实浏览器登出与跨页身份不因此通过 |
| logout-reentry | 承接前一page/context与saved200；不是独立干净场景，原恢复/重开义务仍可追溯 |
| probe-plugin-metadata | 仅可见元数据/UNKNOWN探针，不能推导插件支持/renderer/权限；本轮无公共维护承诺 |
| recover-field-compatibility | 历史失败现场的退出/丢草稿恢复；新driver finally应承接资源与恢复政策，未实验证明与旧现场完全等价 |

明细见[归档与oracle边界](pre-review-output-r001/archive-and-oracle-boundaries-r001.json)。S049已有受控case如`S049-POSITIVE-INDICATOR`、`S049-LIFECYCLE-CANCEL`、`S049-RESOURCE-INDICATOR`和原资源回归，最多支持各自适配层，不证明旧私有实例、真实登出或产品保存重开。S053评估已有证据与缺口；真实权限实施仍属原延期责任，没有转交即关闭。

CR22已核两watcher差别、prepare复制调用、既有消费者及历史review对returncode1启动失败的识别。自然失败外层0是回收/应用结果接口的维护风险，不追认旧验收误报。新正文的自然0/7/信号、预期stop/TERM/lease、未声明TERM143/lease124、manager/cleanup2与安全根/配置/JAR/env/xb边界有明确方向；B05补足的是当前自建组义务，不要求全OS或逃逸子孙治理。只有当本代PGID所有权仍可靠时才可管理，身份漂移或探活不可判应标Unknown/cleanup_error；脱离自建组、父SIGKILL和系统崩溃保持未覆盖。

CR23分开compare成功返回0与equality gate差异返回1，尺寸不同same_dimensions=false/comparable=false/equal=false/different_pixels=null，RGB补alpha255、不预乘alpha与错误equal=null均有明确正文；既有消费者未被证明只看diff0误判。格式支持限8bit RGB/RGBA/noninterlaced/filters0–4，不新增规范化需求。明示格式不变量的具体case不足属于B04。

CR24正文涵盖CSV聚合/代表行/字段映射、HTTP/业务状态、完整filter树、save/load同resource配对、hard reload/空clipboard和匹配样本非空；合法查询零行与空观察已区分。禁止常量视觉true、合成后端身份冒充真实及旧普通Python证据作废的边界合理。具体正例输入与错误oracle仍受B03/B04阻断。其余9个Python的prepare/grant/config_guard仅静态保护/归档评估，未执行授权、配置恢复或数据库操作。

公共driver正文明确执行固定UI动作而非任意step/eval，context/fixture/output显式、未知场景/缺能力应fail-fast，唯一details需summary展开后读pre。已核当前editor和picture-group的pre都由open控制。request对象关联、sequence排序、pending body、逐项finally、借用资源不关闭及新输出wx等方向合理；8个资源故障的具体失败oracle不完整，不能用统一清理布尔证明工具错误被拒绝。

runner/replay方向已沿当前run.mjs/create-replay.py/清单/README核对：旧s051的58项、argv、顺序和指纹保留，新增一个s052入口为59；旧733/290、39/184、九拒绝、S051203记录/202id、四图片组子案/两负控及DEV49独立保留。新源码、Python、fixture与冻结输入须复制到空树、逐SHA校验并拒绝原Dashboard偷读；依赖明确复用预装Node模块，不安装。尚无新实现可实际重放，B04未解前不能称干净检出已具备新维护合同。

## 独立复跑与失败保留

| 自有证据 | 实际观察与上限 |
| --- | --- |
| [23条旧行为复跑](pre-review-output-r001/baseline-probes-r001.json) | 23/23预期成立；旧PNG同/异/尺寸，真实Python自然/信号/stop/TERM/lease/manager，两checker normal/-O正控/错金额/空观察，以及旧diag片段折叠失败/summary展开正控。只有REPO/OUT定位适配，旧源码未改，临时根删除；诊断是page适配层，不是产品浏览器 |
| [PNG独立编码正控](pre-review-output-r001/png-format-probe-r001.json) | 独立stdlib encoder生成2×3多色RGB/RGBA，filters0–4×normal/-O共20正控全部成立；2个重复IHDR旧接受观察亦保留。不是新decoder GREEN或浏览器视觉证明 |
| [同组子孙反例](pre-review-output-r001/descendant-probe-r001.json) | 有效执行命中`NATURAL_LEADER_REAP_LEAVES_OWN_DESCENDANT`；leader7/reaped、孙进程同PGID仍活；reviewer仅回收自建组并确认孙进程消失及tmp删除 |
| [子孙探针setup失败](pre-review-output-r001/descendant-probe-setup-failure-r001.json) | execution_ok=false，argv绑定错误；保留并排除可信RED。修正后单独结果如上，不覆盖失败 |

传输恢复后仅核摘要/源绑定复用上述已落盘结果，未重跑未变化长733。独立观察成立不等于新工具已修复或Session已通过。

## 未检查、同类残余及修后准入预测

没有执行56个真实产品浏览器场景、DEV49完整矩阵、真实权限/数据库/Provider或服务；没有运行尚不存在的新工具、59入口与新空树重放。项目无Playwright包不等于宿主无浏览器，当前库存记录仅表明曾有IAB/MCP Apps、无tab和原生Mac locked，未据此声称浏览器执行失败或通过，也未绕过Progress展示拒绝。

180份原字节/引文/diff/counterpart清点为独立自动复算；人工沿维护家族、变体差异、消费者和关键合同定向核读，**没有声称逐行人工阅读全部历史快照，也没有证明所有不可定位外部宿主都不存在**。这些上限不改变当前五项实质阻断；未来全场景语义映射应借B04的可执行具体输入补足。

同类残余须集中修：所有56计划的源/操作/expected一致性，所有资源故障的失败输出及隔离清理，格式/身份/配对规则的关键反例，归档与现行维护证据层。无需另造治理框架或第25项缺陷。N01不改变oracle、状态码或写入，可作非阻断说明。

修后预测有条件：由Design集中修B01–B05并绑定具体数据/constructor/oracle后，在同一工件第2/3轮按Delta核验；当前不能无条件预测pass。任何revision/card/rebaseline不重置三轮预算，Builder不得代改冻结expected。

## 最小下一入口与误用防护

当前下一步是Design修合同，非Builder准入。最小后续实施闭环为公共结果/显式新输出校验加PNG compare/equality-gate同身份正负例；之后checker→manager→Page公共动作与56固定场景→runner/replay。root在双verdict满足后核匹配admission，独立Builder实施，再由独立Validation验原目标和实际包；S053最终承担DEV49、数据库/Provider/权限证据缺口与完整分母对账。

| 未来误读 | 防护 |
| --- | --- |
| “180文件已核”被压成56场景真实浏览器通过 | 仅来源/版本结构核定；场景/适配/产品层分别记未实现、未验 |
| “归档6家族”被读成原身份/恢复义务消失 | 原件、残余、S049有界证据和S053/延期责任显式保留 |
| “23旧探针成立”被读成新工具GREEN | 旧行为观察与未来同身份新UUT执行分开 |
| “child_reaped=true”被读成整组无残余 | leader与本代group残余、所有权及Unknown分列 |
| “设计交齐/59入口”被读成S052或Goal done | 本轮双FAIL；20/24及父级状态不因预审改变 |

本轮三件交齐后按卡停写，不代修、不签准入、不更新状态、不运行Goal终止收据。父Goal继续由root处理当前未就绪入口。
