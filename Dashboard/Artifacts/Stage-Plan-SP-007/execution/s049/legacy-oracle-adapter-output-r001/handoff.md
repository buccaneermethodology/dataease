# 原G2两个维护入口的候选交接

## 交付与证据上限

本lane按已复验的 `legacy-oracle-adapter-package-r001` 卡片实施，卡片摘要为 `e877496aceb08c14fcea1fd63f400306791d28b33b1d02fe57ea627832642196`。交付为两个原维护入口及三个实际使用的支持文件，共五个候选源码文件。文件清单及逐文件摘要在 `candidate-files.json`，写前字节与392项保护引用在 `baseline-bindings.json`。

仅八条当前oracle采用已独立支持的冻结F03演进，分别为 G2OWN-020/021/022/023 与 HV001-002/003/008/010。原helper全部23条及reentrant全部10条ID、scenario与fixture保留。helper实际为4条演进加19条其余，root已通过 `legacy-helper-count-correction-r001.json` 更正旧intake中的15计数，原intake保持。component实际完整执行6条主case、8条supplement及C03/C04/C06分别2/2/5个子情境。

当前状态为候选交接，独立最终Validation由root编排。原89 case、733 trace、147 slot、51 fixture、24CR、11QAC、七Session及10/24、QAC02原关闭集合保持原范围与原状态。完整733执行由root另行负责。本lane证据覆盖下文列出的入口与控制。

## 精确执行输入

全部最终执行位于独立临时树，叠加基础包、完整生产r007、lifecycle最终14测试、legacy最终六入口加两支持文件，以及本lane的最终五文件快照。依赖复用既有node_modules。最终 `final-r002/input.json` 保存2334个生产源文件及2554个树内文件的输入摘要，运行前核对，运行后重新比对。实际读集无漂移，finally已删除自有临时树。

- 基础包摘要为 `003bba8306de72777125355f80445ff04e00ae4c1f852258a79fb9fcc99bcf32`。
- 完整生产r007摘要为 `7d34ba32b6a5e09721e0fda7af09c27d05b367f840051f38d8924213e176b3fa`。
- lifecycle最终r009摘要为 `928bd36d453bcead4320ce3a18f80f9b4e3703262e5e686e5ef47fe67bbcd9d3`。
- legacy最终六入口包摘要为 `c7487fbb1baba6c53952bf7dcfe40e18e7a6f046e2ca7b338e1aecf26d302172`。
- 冻结oracle source r003摘要为 `d4faab5574a383bbf6ada9ada19396466a64d21fda61c0f782e5be2491c77721`。
- 本lane最终测试快照摘要为 `a71137ee4fa67f3a735b3659b0e9ad6bcb7c85ff9428ef6c0a48fd198055f416`。

本lane过程目录的 `adaptation-r008` 是测试维护过程版本。父任务并行生产修复的 production-map-r008 使用独立包，本lane所有正式回放仍绑定完整冻结生产r007。live maps/check与SFC由父任务指定的外部owner处理，实际保护读回单列其变化。

## 实际结果

最终原始日志、argv、退出码与日志摘要保存在 `final-r002/results.json`，入口依次为helper、reentrant、component、原helper oracle自检和新增控制。五入口均退出0。

| 入口 | 实际结果 |
| --- | --- |
| 原helper check | 23执行、23通过、断言失败0、执行错误0 |
| 原reentrant | 10执行、10通过、断言失败0、执行错误0 |
| 原component | 6主case通过，8 supplement通过，全部原子情境保留 |
| 原helper oracle自检 | 17个diagnostic witness通过，原生产导入标记false |
| 新增控制 | 接受8条真实观察记录，拒绝138项有效变异 |

component原入口默认mode仍报告 `red`，其实际 `green_rule_satisfied=true`，原标签原样保留。原helper自检仅提供原diagnostic oracle控制证据。

新增控制还实际证明同一个普通function两次登记保持同一callback引用，形成两个不同scope/item，原接收者、invocation参数与返回token引用一致，SDK实际一次。原throw在两attempt与生产catch保持同一sentinel引用，观察记录中换成同message新Error会被拒绝。未知import子进程实际退出1，并匹配明确的unknown-import错误。全局观察slot恢复至运行前集合。

138项变异覆盖删除第二轮、超预算、released重跑、替换首错与retry sentinel、SDK第二次进入、删除返回通道、错返回/批次顺序、reporter混入raw或丢失、HV003闭态返回清空、deep代丢失、错父attempt、按相同key/Error合并、错误phase和虚假终态。`negative-control-map-r001.json` 列出每项case、变异层和拒绝结果。这些控制分别变更实际运行transcript、比较器输入字段、实际观察记录中的Error引用或loader输入，其证据上限依对应层确定。

## 原断言与回调保真

`original-assertion-preservation-r001.json` 通过TypeScript AST token比较记录原断言位置，排除空白与注释差异。helper原73个assert调用中72个token原样保留，余下一个是四目标case的事件投影比较。原14个辅助函数token摘要保持，包括契约校验、预期失败分类、result/notification/operation错误通道、primary/cause检查和原selftest。全部原case JSON摘要保持。

reentrant原20个assert或sameErrors调用中16个token原样保留。四个变化分别是nested返回比较、保存final返回再比较、保存repeat返回再比较及四目标事件投影。原inner/deep计数表达式在四目标上的guard演进也已单列，改由冻结完整aggregate counts与逐registration graph精确断言。六个其余case继续使用原事件和计数oracle。原10 fixture AST token保持，fixture身份摘要仍为 `7e4dba72e57bb8d8b65cbd90df2224b52b6cf70ead227479a21b0b192ebbb8c0`。

`assertion-evolution-map-r001.json` 逐条解释变化和对应证据。原initial错误与首批通知断言仍在final/repeat之前，final与repeat连续同步执行，中间无新增await。其后有界16turn drain，再核实际private closed/running/queued/items、terminal及post-terminal dispose。

观察器仅在内存对真实两个生产模块的登记、item.release、原try/catch、API返回和通知入口加只读hook，执行原函数体。label登记返回传入的同一个callback，scope.add持有原callback引用。同函数新登记、同key和同Error保持独立registration与实际scope/item关联。首轮投影基于冻结registration ID和attempt1选择，另行核完整callback串、graph、逐throw、通道、批次及phase。

支持JSON从冻结r003精确复制八条条目，实际运行重新读取冻结source并核其SHA、完整投影、observer_contract和required controls逐字段相等。原helper case和HV fixture在begin时与source原件深比较，expected未从actual生成。

## 过程缺陷与修复

本lane前期观察AST接线先后遇到无expression Return判断、插入语句缺换行和G2OWN022首add parent标签错误，对应失败保存在adaptation-r001/r002/r003。adaptation-r007的phase反例最初选择了本来就是initial_open的值，反例自检因此失败。已改为明确old-1 attempt2从final_dispose_closed变成initial_open，最终该项被拒绝。过程失败保持原始字节和日志。

## 静态检查与保护读回

新增observer和controls两个MJS完整定向ESLint退出0。两个旧runner完整lint仍非零，helper从写前128项prettier降至114项，reentrant从26项降至21项，其中19项prettier和原有2个empty method。单独排除prettier后的规则结果与写前一致，helper退出0，reentrant保留原2个empty method。准确argv、原始报告及摘要在 `lint-final-comparison-r001.json`。局部格式清理仅处理原diff新增行，既有fixture与整文件格式保持可追溯。

保护引用最终读回见 `final-readback-r001.json`。392项原保护文件中391项保持摘要，maps/check变化由root声明的production-map-refresh-repair-package-r001外部owner单列，冻结r007归档保持原摘要。两原runner写前diff、全部五文件精确快照及最终bindings已提供。当前交接只绑定本lane源码与输出，父任务其余生产版本由root各自汇总。

## 后续责任与未验证项

root接收本候选包后编排独立最终Validation，核原目标、冻结oracle、全部候选diff与最终保护读回，并处理适用的BDD reader同步与最终状态绑定。当前lane写域限定两runner、实际支持目录和本输出目录。

真实G2库、实际浏览器视觉、权限、Copy/Paste MVP全链路、stage/query/Store原子提交、完整Goal完成及生产发布结论继续由对应验证负责。component runner自身列出的未证明项也已保留在执行库存中。

## 中文收尾检查

Closeout language verdict: PASS（中文说明）

本交接采用中文说明状态、缺陷和证据边界，技术路径、固定ID、字段名和verdict按原标识保留。实际语言门执行结果在 `closeout-language-r001.json`。
