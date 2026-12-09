from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
text = (session / 'design-r001.md').read_text()
text = text.replace('任务卡摘要 `', '任务卡canonical_json摘要 `')
text = text.replace('# S050 查询重建与异步观察的独立设计', '# S050 查询重建与异步观察的第二版设计')
text = text.replace('design-package-r001/prompt.md', 'design-package-r002/prompt.md')
text = text.replace('1b4bd2f302af558280af71e144d9c3a2cba863c8546d8a5cc1886bc63bd4cba5', 'fe1fac2a735fab24cbb5ea6f49c0432a55e8c52fc7fec30697f53da35c5570f2')
text = text.replace('source-trace-r001.json 和', 'source-trace-r002.json 和')
text = text.replace('仅写入三设计文件及 design-output-r001', '仅写入三设计文件及 design-output-r002')
text = text.replace('三设计文件及 design-output-r001 中写入', 'r002三设计文件及 design-output-r002 中写入')
text = text.replace('见source-trace的caller_matrix', '见source-trace-r002的caller_matrix')
text = text.replace('`cases-r001.json` 冻结159个公开函数案、4个真实调用链集成案、60个异步轨迹、7个共同工具案及5种控制。', '`cases-r002.json` 保留原159个公开函数案、4个真实调用链集成案、60个异步轨迹、7个共同工具案和5种控制的235个身份，并新增55个兼容案，合计290个稳定身份。')
text = text.replace('完整输入/expected放design-output-r001/fixtures-r001.json，每案绑定规范化SHA，原fixture整体SHA及新派生文件SHA可追溯。', '原159案完整input/expected继续引用design-output-r001/fixtures-r001.json，新55案完整input/expected位于design-output-r002/fixtures-compatibility-r002.json。每案fixture对象按canonical_json绑定SHA，fixture文件整体按raw_bytes绑定SHA。')
text = text.replace('真实探针索引为design-output-r001/probe-index-r001.json。', '本轮真实探针索引为design-output-r002/probe-index-r002.json，r001探针及失败原字节继续保全。')
start = text.index('首次探索中生成器把mock内Vue导入')
end = text.index('\n\n建议后续新增', start)
text = text[:start] + 'r001探索错误及其更正继续见原索引。本轮最终23组运行重新绑定r002案例、当前源与probe脚本摘要，18条真实SFC轨迹及两种单侧控制的卸载、global descriptor恢复和临时目录删除均通过。r002探索中的生成器语法错误及移动端异步mock互操作问题另见下方修订记录。' + text[end:]
text = text.replace('运行159个函数案、7工具案及4个carrier真实session/target调用链集成案。', '运行原159个函数案、新55个兼容案、7工具案及4个carrier真实session/target调用链集成案。')
text = text.replace('正式60条轨迹尚待后续实现测试。', '本轮修订影响中的18条真实SFC轨迹及两种单侧控制已重放，正式60条完整入口继续等待后续实施。')
text = text.replace('原 QuerySingleSelectObservationAsyncPureModelContract-r001 明确限制该模型为离线纯转换，禁止Vue、Pinia、Store、网络等依赖。', '原 QuerySingleSelectObservationAsyncPureModelContract-r001 的纯函数API禁止Vue、Pinia、Store、网络等依赖。其authority_boundary记录历史准入阶段。当前选择独立oracle的依据为真实身份和职责差异，以及同事件轨迹与单侧坏变异控制的可复验性。')
text = text.replace('三次正式挂载报告均已核对', '本轮20次正式SFC挂载报告均已核对')
text = text.replace('另见下方修订记录', '另见前述修订记录')
text = text.replace('未知构造即执行错误。', '未知构造即执行错误。新兼容fixture的alias按明确from/to路径复用同一数组引用，null-prototype按明确condition路径构造；该解析规则另列于compatibility_representation_resolution。')
text = text.replace('当前Builder尚未准入。', '当前进入同身份第2轮Delta独立预审准备，Builder准入等待root后续匹配。')
text = text.replace('以159案同身份GREEN及全部原三入口', '以原159案及新55兼容案同身份GREEN及全部原三入口')
text = text.replace('Builder写域排除本design/cases/source-trace、fixtures、probe/index', 'Builder写域排除r001/r002两版design/cases/source-trace、fixtures、probe/index')
text = text.replace('形式校验阶段把空 checkedFields', '形式校验阶段把空 checkedFields')
policy = '保留既有 INVALID_INPUT → UNSUPPORTED_FIELD → UNSUPPORTED_SHAPE → PLAN_MISMATCH → TARGET_UNRESOLVED 的优先级。'
text = text.replace(policy, policy + ' 共同core逐阶段遍历完整condition数组和全部chain/node数组，随后再进入下一阶段。source.propValue/cascade、plan.conditions/chains和directory整体均为空时保留合法空转换，每个输出数组新建。逐condition非空约束只作用于实际存在的condition。')
repair = '''## 第一轮预审反馈的逐项修订

本轮沿同一 DE-EXEC-S050 设计身份推进。第一轮独立预审已用1/3，当前修订交付给第2轮Delta审查，最多3轮。F01–F05是该设计包的输入及兼容保护修订，原24 CR、11 QAC、七Session及其处置分母保持。五项反馈的独立复核仍由下一轮Reviewer承担。

### F01 无默认值情境先建立真实运行选值

原轨迹在挂载前关闭默认值并删除defaultValue。Select.init会清空内部及config运行选值，bootstrap[A,B]完成后该值仍缺省。原事件未建立refresh需要捕获的A，本次确认该设计输入问题。

r002保留 `S050-ASYNC-supported-no-default` 身份。在bootstrap后增加真实ElSelectV2 update:modelValue/change的pick A，验证显示值为A且defaultValue自有键仍缺省，然后触发refresh并在其飞行中pick C。模型design投影完整替换为 `{datasetId:'d1'}`，defaultValue继续缺键。模型capture独立按冻结池构造，先核其verificationRequest与独立期望身份相等，再用独立捕获值结算。

真实重放依次断言bootstrap选择缺省、真实pick A、两次初始请求、初次缺C新增唯一核对，以及最终两侧 C/valid/[A,C,X]/loading=false/defaultValuePresent=false。default缺键没有被补成undefined或null。另两个可缺省配置变体分别在挂载前删除optionFilter或displayFormat，均仍由原默认A建立初始运行选择，重放通过。该同类核查覆盖全部三组configuration_overrides。

### F02 过滤变化使用真正的上游节点

仅 `S050-ASYNC-dataset-filter-change-success/failure` 两个身份配置专属parent→q1链。上游为 `ds--parent--f-upstream`，目标仍为 `ds--q1--f-name`。bootstrap及旧核对时，上游值为UP-A。事件修改上游parent.currentSelectValue为UP-B，再调用真实已登记的q1-select回调。

旧核对的完整请求为 queryId=f-name、displayId=f-label、sort=asc、sortId为空、resultMode=0、searchText为空，filter为 `[{fieldId:'f-upstream',operator:'in',value:['UP-A']}]`。新请求只有该filter值变为UP-B。两个完整requestInput均以冻结字面值先验断言，然后验证旧核对成功或失败不会改变新状态、选项、loading、请求数、config、级联值及注入回调。新请求随后用[A,C]结算，保留C、默认A、map=[]，loading=false。两条轨迹均实际通过。

其余58个异步身份继续使用原单节点注入或各自原独立输入。isFromRemote轨迹仍用于远程级联守卫，其新请求filter继续为[]，另有明确oracle。共享fixture没有替换为上游链。

### F03 共同core的全数组阶段与空转换保护

共同core顺序冻结为完整输入/基础身份、全部字段、全部形态、plan、directory、build。每一阶段先走完整condition数组，再走所有chain/node，保留原阶段内顺序，阶段完成后再前进。较早condition的形态错误不能覆盖较后condition或node的字段或基础输入错误。

新增55个独立兼容身份，每个都有完整input/expected和来源。

- 三模式各14条跨数组或相邻阶段案，共42条。覆盖condition与condition、condition与node、node与condition、node与node的基础输入/字段/形态优先级，以及shape→plan、plan→directory与directory单独失败。
- 三模式各一条整体空source、plan、directory的合法正例，共3条。结果为新的propValue=[]、cascade=[]，两输出数组互相独立且与输入全图无共享。
- 五入口各两条null原型及无循环共享引用输入案，共10条。三个重建器接受null原型condition并输出普通对象，carrier/target维持原INVALID_INPUT及ENVELOPE分层。共享引用输入仍合法，输出与输入及design/runtime互相脱离，default复制的两份值数组也各自独立。

55案实际全部通过。自有内存坏变异将condition字段和形态合并为逐condition执行，6条新案对三个模式分别观察到原UNSUPPORTED_FIELD变为UNSUPPORTED_SHAPE。正式兼容harness要求该变异在目标断言被拒绝。原159案及4集成案本轮也重放，结果仍为143通过/16语义失败及3通过/1语义失败。

### F04 摘要的序列化规则显式化

所有文件ref、source、脚本和整个fixture文件的SHA-256使用 `raw_bytes`，保留实际UTF-8字节、空白及末尾换行。case内fixture对象与lane_task_card工具的expected卡摘要使用 `canonical_json`，按ensure_ascii=false、sort_keys=true、separators=(逗号,冒号)序列化为UTF-8后计算SHA-256。

原159案只增加fixture_digest_serialization元数据，fixture ID、输入、expected和fixture SHA保持原来源。source-trace-r002与delivery明确分列卡的raw_bytes和canonical_json两种摘要，并按消费端核算。r001卡记录及原始字节继续作为历史证据保存。

### F05 十二条超域配置的legacy投影

十二条原身份都保留既有configure事件。r002给出configure后真实控件、运行选择、选项、loading、请求数、map值、默认值自有键、当前公开status投影与合法回调增量，再以完整快照关系判断旧响应的零应用。每条均经过真实SFC setup、watch、Promise回调及生命周期重放。

| configure目标 | 当前事件后的具体投影与合法副作用 |
| --- | --- |
| isConfig=true | 单选C，选项A/B，loading=false，总请求2，无新增注入回调，默认A保持 |
| multiple=true | 原运行态watch在isConfig=false时提前返回，该事件仍显示原局部单选C，选项A/B，总请求2，无新回调 |
| displayFormat=1 | Flat展示activeItems=[C]、选项A/B、multiple=false、loading=false；该分支没有公开single状态key |
| isMobileDataV=true | 单选和VanPopupSelect同时存在，Popup的selectValue=C、multiple=false、选项A/B，总请求2 |
| optionValueSource=2 | 运行态该watch提前返回，当前选项仍为A/B、选择C，总请求2；无手工来源立即重建或新增枚举 |
| isFromRemote=true | 真实q1-select回调新增一个legacy枚举，总请求3、loading=true。旧initial不关闭新loading。新请求filter=[]，用[A,C]结算后C/默认A/map=[]/loading=false |
| disabledFirstItem=true | 由defaultValueFirstItem=true产生实际计算守卫，首项watch主动选择A、map=[A-code]，合法调用isConfirmSearch一次，总请求2 |
| required=true | 守卫关闭观察并退役旧loading，当前选择C、选项A/B、map=[]、总请求2，无新回调 |
| optionFilter=[A] | 此事件本身只关闭观察，原选项A/B和运行选择C保持，总请求2，无新回调 |
| defaultValueFirstItem=true | 首项watch使用已有A/B主动选择A、map=[A-code]，合法调用isConfirmSearch一次，总请求2 |
| fieldId为空 | debounce后setOptions清空options，保留运行C和默认A，总请求2，无新增枚举 |
| waitingForUnmount=true | 待卸载列表加入q1后旧响应失效，当前选择C、选项A/B、loading=false；releaseSelect回调增量0 |

其余合法配置事件副作用都冻结为queryDataForId/setCascadeDefault/releaseSelect/messages增量0。旧响应交付前后的请求、状态、级联、默认及回调快照相等。Flat状态采用未暴露的null投影，移动端Popup另有独立props字面oracle。上述投影限定在已冻结的运行中配置变更事件，后续新挂载/init的产品分支继续按各自原合同验证。

### r002的probe边界及更正记录

最终23组运行包括原159函数、4集成、新55兼容，1条健康共享SFC/model、两种单侧坏变异、3条可缺省配置、2条上游变化和12条legacy轨迹。实际共有18条不同SFC轨迹和两种单侧控制。正式60条完整维护入口、7个新共同工具案、全57入口及733长矩阵继续等待后续实施与独立验收。

本轮自有生成器扩展可缺省配置时出现一次Python字符串语法错误，修正为显式多行字符串。随后移动端动态import seam因缺少ES模块互操作标记未能得到可渲染Popup，已在自有mock声明__esModule并保留独立props oracle。生成器现在由wrapper先执行，失败会立即终止。正式23组已全部重新运行，missing-render warning、导入/路径/编译错误列入execution错误分类。所有r001字节保持由末检逐摘要复验。

'''
text = text.replace('## 操作者情境与系统保障', repair + '## 操作者情境与系统保障')
(session / 'design-r002.md').write_text(text)
