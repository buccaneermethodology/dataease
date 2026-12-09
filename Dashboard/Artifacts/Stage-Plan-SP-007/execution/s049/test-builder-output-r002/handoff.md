# S049 r005 完整执行候选交接

当前状态为 partial。完整733、当前C2、单独C2 summary与真实默认54均已执行，默认54暴露旧C2桥输出超出16MiB的问题，修复与复验继续由Runner Owner承担。四条匿名timer映射缺口、六条类型结构缺口及独立完整核对保持待办。

## 当前源码候选

当前完整候选为 `candidate-source-r002.tar.gz`，SHA-256为 `1ed903d5f86ff5558ea3b93c6d40c0f159e00f134f7f60bed485f75ef10b6a23`。对应 `candidate-package-r002.json` 的SHA-256为 `7be63e312cd2d4b1a355a6213e1a1fc247f7e2d004251b14977253a81901d809`。

2543个成员逐文件核对后独立解包至 `/private/tmp/s049-r005-final-972g7jwb`，明确复用既有node_modules。默认54、当前C2及单独summary的起止源码摘要全部匹配。准备依赖、版本与路径在manifest中保存。

`candidate-files.json` 固定主12、资源3、Runner8共23个文件及完整包身份，其SHA-256为 `42a04f9a017e2a645782d82c6d072039154f581de7b0f0de9becb40fa7df5d21`。主域四个实际变更文件为registry、check、派生fixtures与README，完整增量见 `main-owned-final.diff`。其余主域文件逐摘要保持既有候选身份。

## r005输入与主域变化

- 输入保持89个case、733个trace、147个slot、51个fixture。registry规范SHA为 `fc6397e94f7987168b47a1a628a69f403168cb48e91bd868dca99d30196d72c3`，fixtures规范SHA为 `24cdb97ce552b8e63df24b1a3f7350585cb85e16ed673ad521d699450b4f5e5e`。
- 逐值读回确认727条trace及原50个fixture保持原值，733个ID、顺序和argv保持。六条创建门修订及F5显式creation_setup保存于 `input-refresh-readback-r001.json`。
- r004作为对比谱系。r005真实物化父输入为cases-r002，其SHA为 `02003e36d1ea7a4dbd7e58d75c3b2b1aea31d79249fb20ef5b3d62e3f4d9924f`，由冻结r005.parent_ref及原物化器读取严格传递校验，完整包直接交付该文件。
- 主入口的测试来源指纹绑定run.mjs、check-runner.mjs及冻结refs，保留同run/source/registry/fixtures完整86行C2聚合。异常中的error.observations进入逐行结果，四匿名timer的原guard正面事实与映射缺口均有原始观察。

## 实际执行

| 执行对象 | 实际结果 |
| --- | --- |
| 首包bd83完整733 | 135 pass、588业务RED、6类型gap、4匿名timer执行gap，耗时815.252秒，stdout138551982字节，exit2 |
| 当前1ed包默认54 | 52个入口exit0，第1旧C2桥ENOBUFS/SIGTERM，第54新S049正常返回exit2，整体耗时940.618秒、exit1 |
| 当前1ed包内第54完整733 | 135 pass、588业务RED、6类型gap、4匿名timer执行gap，733个身份完整且source_drift为空 |
| 当前1ed包当前C2 | 50映射、86条，execution全部ok，32 pass、54业务fail，真实exit1 |
| 当前1ed包独立summary | execution ok、behavior fail，实际调用current C2 CLI并向入口传播exit1 |
| 默认第53 S048 | 39个案例、184个顶层子轨迹及逐案例labels全部匹配最终compact读回，exit0 |

当前完整733的run_id为 `1486bd22-758f-49c9-91d6-d60a26ca1e54`，测试来源指纹为 `75e7a5ef7da7c557762f6ba4c6430eee9e371223fe86fc4afe2061de5dcc36e5`。原始结果位于 `suite-default-54-r001/suite-results/54-tests_quality_s049-paste-reliability_check.mjs.stdout`，138565021字节，SHA-256为 `22a8f856d070fff62509dbfa8ef07fb0b2d5f7d1bd455e0056eef3dc83052fa7`。

`full-run-readback-r002.json` 与 `trace-index-r002.json` 保留逐ID索引、合同/执行/行为、失败谓词和实际故障信息。当前C2全部86行与该完整run的fixture及执行/行为逐项相等。summary在完整run中复用同run86行，并保留其自身原ID。

377资源分区按原冻结ID清单精确提取，373条execution ok、4条映射gap，行为为368 fail、5 pass、4 not_observed。`resource-partition-r002.json` 指向原始733的准确JSON pointer，并保留两条picture新代与四匿名timer的详观。

## 旧C2桥缓冲失败及纠正

默认第1入口保存为原16MiB上限下的真实ENOBUFS/SIGTERM。随后从相同冻结树直接流式执行旧桥，得到完整可解析输出17600525字节，真实exit1，内含86条execution ok及54条业务fail。同一JSON对象的紧凑序列化为8829885字节，完整诊断见 `bridge-output-diagnosis-r001.json`。

旧桥把current C2的紧凑报告再次以2空格缩进序列化，输出超过原上限823309字节。已通知root及Runner Owner在其写域最小移除pretty缩进，保留全部字段/值及真实业务退出。紧凑CLI的修复后捕获与默认54恢复继续待办。

我此前根据末尾第51—53条进度推断旧53全部exit0，该推断有误。完整suite读回已纠正为旧第1缓冲错误、其余旧52条exit0。旧桥默认s049-v1透传当前C2的业务退出1，historical-r003为独立显式合同入口。最终结论均以完整原始suite及后续读回为准。

## 已验证的保全与控制

- `post-second-run-source-readback-r001.json` 对2331份frontend src、28项生产摘要/缺席哨兵及81份固定refs逐项匹配，源码增删集合为空。
- r005的13项C2聚合机械控制通过，合成数据分类明确。
- 主域七项Node语法、定向ESLint、receiver正常入口和六条真实类型gap检查完成。首次误用S049-STAGE-TYPES得到未知案例退出2，后按冻结ID S049-TYPE-STAGES执行六条，结构gap为6、业务RED为0、执行错误为0，原记录均保留。
- Source package成员、主12文件差异空白检查及各次实际命令的起止源码摘要均已保存。

## 证据边界与下一步

四条setEdit/editCursor匿名timer继续为ANONYMOUS_TIMER_RELEASE_MAPPING_GAP。正常处置后真实晚到callback进入原guard并被阻断副作用，用户可见失败未观察，故障释放点与重试映射待验证。六条类型gap行为保持not_observed。

picture正式两轨迹已采用下一代的真实pictureAlive、独立5000ms interval身份/运行、query、effects及旧清理API次数观察，保留actual_instance=null。G2/S2/map的通用比较覆盖SDK seam实例身份与destroyCount。richtext的editor.remove在当前seam中不增加destroyCount，其通用比较对完整编辑器生命周期的证明力有限，独立核对按family评估。

超时轨迹保存实际生产deadline并显式缩放时钟，真实墙钟时序证据继续待验。当前交付的声明上限为完整执行过的测试候选与未修基线观察。独立完整核对、四匿名timer政策与映射、旧桥恢复、生产修复准入及CR/QAC/S049/Goal结论由后续证据推进。

下一步由Runner Owner完成旧桥紧凑输出，按新源身份冻结下一份包并验证默认捕获及显式历史合同，再完成所需的完整默认54同源重放。历史bd83/1ed包、所有失败和r001 partial保持原件可定位。
