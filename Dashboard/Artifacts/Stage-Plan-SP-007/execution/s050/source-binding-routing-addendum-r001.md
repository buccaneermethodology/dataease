# S050 源绑定维护控制的默认路由补充 r001

本件只补原源绑定设计在第3/3轮独立预审发现的执行接线缺口。原方案把23条控制加入维护源码读集和手工CLI，默认维护链没有真正运行它们；源码指纹本身不能证明控制已执行。本件保持同一S050设计身份、当前第3/3轮及原任务范围。卡canonical_json SHA为 `c7e5b70f8ddfec673006fafa9bf045468f807f5b2bfc426e275123fcc3486820`，卡与workflow包均已重新复验。

本件交付补充设计及自有候选树见证，供当前独立Reviewer核验。三件原source-binding设计、原23案expected、固定演进record、原290/733/57、registry、业务oracle、生产代码、live tests和状态均未修改。没有执行完整733或57，也不能据此声明live B01已修复、独立Validation通过或Goal完成。

## 最小默认接线

继续使用既有 `S049-REGRESSION-S048/default`，不增加inventory入口或registry案例。在 `checkChild` 的原S048分支先 `await runS048SourceBindingControls(root)`，成功后继续原S048子入口及39案、184子轨迹、九项演进拒绝检查。其它分支不调用该控制。当前registry只有这一条S048回归trace，因此默认733链经过此处时运行一次23条控制。三次定向见证均经过实际维护目录 `check.mjs` 的公开 `run()`，保留其默认CLI解析、readTestSources、runtime gate、executeTrace、最终source回读和退出传播，没有绕过到手写子函数替身。

实际调用参数为：

```text
node tests/quality/s049-paste-reliability/check.mjs --case S049-REGRESSION-S048 --trace S049-REGRESSION-S048/default
```

见证driver以同样argv调用公开 `run()`，保存完整report和返回exit，并以该exit退出；外层记录driver实际argv、cwd、开始时间、耗时和退出码。每组report仍声明total_registry=733、selected=1，这不代表执行完整733。

新增控制模块继续落在原建议维护路径 `tests/quality/s049-paste-reliability/check-s048-source-binding.mjs`，导出异步函数并保留手工CLI。`proposed-routing.patch` 是相对于原设计 `check-logical-candidate.mjs` 的局部补丁：导入、一次await、独立observations、持久source_refs合并以及catch中的error.sourceRefs传播。控制失败时沿原executeTrace收集执行错误，run返回2；不把维护控制缺陷记成业务RED。

控制结果单独放在 `observations.s048_source_binding_controls`，含expected_count、executed、passed、每案结果和input SHA、tested_helper、持久source_refs、固定new fixture SHA及cleanup。23条控制为3正例和20反例，保持原case id、输入变异定义和全部expected；不并入原290、733、57或S048的39/184分母。

## 被测对象、固定输入与来源引用

控制函数读取与自身相邻的**实际维护目录** `s048-source-binding.mjs`，把该模块实际字节复制进唯一临时树后import。冻结prototype仅作为候选模块初始来源；执行控制不会从prototype取得另一份正常helper替代被测维护helper。报告的tested_helper路径及SHA同时由driver回读实际维护目录核对。故实际维护helper被弱化时，控制消费相同弱化字节。

合法new fixture由旧77f257…原字节与原固定record中的唯一anchor及insert_line重建，核SHA为e15344…。不从可能已坏的当前S048源反向当作合法正例。SB-004继续对合法new追加一个换行，产生原23案中规定的非法输入；其SHA与本次实际弱化树内的S048非法输入完全一致。没有修改原case包或通过重算expected接受非法字节。

原固定record raw SHA为 `2f99a7d1ff4efe971594d5298e5e7df4e8f492b2be425dcdfa71ec0e00e6bee1`，原23案包raw SHA为 `6cefafd4b1e66b549e6e97eb1a294446f754f685c19f2308a35411367fc1a87d`。正常helper SHA为 `43510a95696f4d37aa8017c2eb95c1200af76f7fd5e1165d1d2c31df4fd5bb65`。

控制读取的永久来源包括实际控制模块、实际helper、实际record、原23案、readback、旧字节快照、before manifest、patch及原authority/Goal/admission。每项使用候选root内实际相对路径和raw SHA。控制临时目录及其变异文件不进入持久source_refs。成功分支按path+sha合并source_refs，保留真正不同的版本供原漂移逻辑拒绝；错误分支也附上持久引用。driver对每个引用实际回读，并核无绝对路径、越界路径或临时控制路径。

原registry模块及其s048_regression/source保持冻结，driver与check共享同一模块实例，前后比较整个父对象JSON不变。父source仍为旧 `77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09`，actual source另行返回，不能改父对象来消除漂移。所有三次见证的source_drift均为空。

## 两项集成见证与同一变异前后对照

完整机器见证、源码及压缩报告绑定见 `source-binding-routing-output-r001/routing-witness.json`。两个自有候选树是独立复制，不修改Reviewer树、当前源码或原设计输出。

| 运行 | 实际维护helper与S048输入 | 默认trace中的控制 | 原S048子链 | 真实run退出及目标 |
| --- | --- | --- | --- | --- |
| healthy-default | 正常helper；合法e15344… | 执行23，23通过 | 39案、184子轨迹及九拒绝均保留 | 0，behavior=pass |
| weak-unhooked | 两处demand放松的helper；非法152324… | 关闭执行，仍列源码读集 | 真实39案链通过 | 0，behavior=pass；暴露未接线缺口 |
| weak-hooked | 与上一行逐字节相同的helper和非法152324… | 执行至第4案，前3通过，SB-004拒绝弱化 | 控制先失败，未运行子链 | 2，execution=error、behavior=not_observed、business_red=false；`SB-004-UNKNOWN-BYTE:MISSING_REJECTION` |

弱化仅把下列两项检查分别换成同名 `demand(true, …)`，与Reviewer既有独立变异helper逐字节相同，SHA为 `9e9388452b1ae6348ed81b1c69476b2b5b8fb2aa88bdff00d87f4ff25b8e1f55`：

```js
demand(actualSha === NEW_SHA, 'UNKNOWN_BYTES')
demand(sha(expectedNew) === NEW_SHA && bytes.equals(expectedNew), 'EXACT_ONE_LINE')
```

接线前后实际S048源均为合法e15344…追加同一个换行，raw SHA为 `152324c9e622415ef43918ab2fcef66df3734cd3b1bc8c1d6b016e3857e456eb`。控制失败案报告的input_sha256也恰为该值。接线前后record、case包、helper、S048实际输入均逐摘要相等；只替换check的控制调用及对应结果引用接线。未接线版本不合并不存在的控制source_refs，保留同一解析器调用、原读集声明、输入与业务检查。

weak-tree后来保留hooked版本，因此未接线运行时的check字节另存 `variant-sources/check-unhooked.mjs`。routing-witness按运行时路径/SHA映射到该永久前像，避免后续覆盖使旧报告不可复核。hooked和controller也分别有永久快照；其余报告引用仍在对应候选树按原路径逐项核对。

这组对照说明该具体弱化及该具体未登记输入原本能通过真实默认回归分支，接入原23控制后在目标断言被拒绝。不是把原S048子进程失败或来源读集漂移冒充控制生效；两次source_drift都为空，拒绝来自维护控制自身。

## 清理、重试与证据边界

控制临时根使用 `realpath(await mkdtemp(...))`，避免macOS `/var` 与 `/private/var`别名使解析器root保护拒绝合法SB-003。早期自有smoke遇到该路径别名后，只修控制runner的临时root规范化，未改helper、case或expected。正式smoke为23/23；健康默认链和目标拒绝链均经finally删除临时树，cleanup.temp_removed=true，末检未发现该前缀残留目录。

弱化probe的Node driver已按预期生成两份完整报告并返回0/2；初版Python外层包装器把预期退出2误判为异常。已修正包装器按mode检查预期退出，依据既有完整报告重核目标断言，未改写真实argv、时间或退出记录，也未重复计数为新任务。

本补充不扩大未来Builder写域。仍为原七个维护路径：s049/check.mjs、三个新增helper/record/control文件，以及quality/create-replay.py、replay-inputs-r001.json、README.md。本件新增语义仅落check和既有control文件设计，未来replay仍须交付实际维护控制及其永久输入。本次没有声称已完成重放打包或完整57/733验收。

三件原设计、原交付manifest与其冻结文件、原22候选、原290来源及live维护入口均在末检逐SHA复核。当前输出只有本addendum及自有routing-output。独立Reviewer沿当前第3/3轮消费显式Delta补充；正式Builder必须等待完整预审结论和匹配新admission，之后由独立Validation验证最终落地和完整运行。交付两件后本设计lane停写。
