# S049 资源测试 r005 整合交接

## 当前候选与授权

当前接收卡为 `test-resource-package-r002-r003/card.json`，SHA-256 为 `30ff888f359ff4303cb905b82d76d23a9e4e7531d477074d65859beed2d45448`。已复验卡与资源 Builder 准入。root 追加要求已将 picture 下一代真实状态观察接回正式入口，并加入针对性负控。

本轮消费 r005 的89 case、733 trace、147 slot、51 fixture，当前修改为 `resource-traces.mjs` 与 `resource-harness.mjs`。C2 文件保持原内容。14条生产baseline逐SHA读回相同，当前卡83个固定引用逐SHA读回相同。早一轮主Builder修正 `check.mjs` 后发生的协调依赖差异保留在历史字段，当前r003卡已重新绑定。

## 输入创建与条件缺席

两条 picture 轨迹逐项读取 `creation_setup`，原 candidate→active watcher 实际创建5000ms interval。API request 与 chart query observer 均为零，双卸载顺序各实际命中原 clearInterval 两次。停止后timer变量仍保留已停止对象，报告逐项保留这一状态。

四条 owned-line 轨迹使用冻结的条件缺席oracle。实际 owned scope 存在，真实轮播可见和resume后连续采样400次，背景节点与selection RAF均缺席，目标真实释放API为零，两种顺序均完成dispose/unmount。四条轨迹分别保留同顺序legacy-bar正向对应，后者实际创建资源并各命中原释放表达式两次。

## 正式 picture 下一代观察

首包通用行通过handle.instance与destroyCount比较下一代。picture的instance实际为null，已保留首包和原行，并将当前正式picture两条轨迹改为实际采用下一代后读回9项状态。

- pictureAlive保持true。
- 下一代timer与退役代timer身份不同。
- 重复旧代dispose/unmount后，下一代timer保持身份、运行状态及5000ms间隔。
- chart query、API request及effects保持实际原值。
- 旧代资源清理API调用数保持原值。

`picture_successor.actual_instance` 继续记录null，`no_new_generation_mutation`由上述实际检查决定。四个负控通过同一 `runResourceTrace` 正式分派，分别真实处置下一代及通过candidate→active重建timer，各覆盖两个卸载顺序。它们均产生明确的 `no_new_generation_mutation` 谓词违例，观测到alive/运行状态变化或timer身份变化。

正式接回过程中发现共享工厂 `mount({binding})` 返回外层首次binding，导致通过返回接口采用下一代时timer缺席。工厂已最小修正为返回实际 `mountBinding`。首次默认mount保持相同引用，指定下一代返回对应binding。两次临时失败stderr与qualityReport保留，修正后正式入口的双顺序正向及四个真实负控通过。

## 当前定向验证

`focused-results-r001.json` 当前绑定e7ac/bcf2/c7ec三源及同源主入口，24条结果为16条行为失败、4条条件缺席通过、4条匿名timer映射缺口。六条既有driver修复保持execution ok。四条slider仍实际观察精确target/callback/capture注册、完整处置后callback留存及匹配remove为零，故障注入与两轮重试继续待证。

四条richtext匿名timer均由真实双击事件链创建。处置后晚到callback各执行一次，原guard阻断副作用，活动阳性控制可触发编辑行为。用户可见失败未观察，释放入口、故障注入和重试映射显式保留为gap。

八项原负控及四项picture正式入口负控全部通过。三个Node语法检查与三源定向ESLint退出0。24条定向资源轨迹与四项picture负控均完成临时目录和全局描述符清理。

## 稳定源码

| 文件 | SHA-256 |
| --- | --- |
| resource-harness.mjs | e7ac410ce435a25c0e22da2ef00a79cf49fd80dd90b2ee598dcde71aa1187841 |
| resource-traces.mjs | bcf2c81edcc1889ad503d1523b56faa12046386b8f795b2168a23194d3b4a0fc |
| c2-current.mjs | c7ecc19b1a266316dc8366866c15313332eaf099553c6ce0246b07ef6deccf6e |

源码已停止写入，交给主Builder冻结下一完整包。

## 正式运行与当前证据边界

首包完整733的run_id为 `a3bcbace-fd3b-408a-9fa6-341a19039e1a`。已从该run逐ID原值提取377资源分区到 `resource-partition-full-733-r001.json`，结果为368条行为失败、5条通过、4条匿名timer映射缺口。该文件保留完整行及原null字段，绑定首包6a2bad资源源码和原picture弱比较边界。

当前e7ac/bcf2源码的完整733与377分区等待新冻结包运行。历史377与当前定向结果分别保存，当前正式分区需要从新同源完整run逐ID读回。

通用G2/S2/map行比较SDK seam实例身份与destroyCount，其他状态字段变化的覆盖有限。richtext editor.remove在当前seam中不增加destroyCount，通用比较对完整编辑器生命周期的证明力有限。picture当前正式入口覆盖上述9项实际状态，其补充历史探针仍单独索引。

当前证据执行真实SFC、helper和同bundle Vue/Pinia/Store。SDK、DOM、图片解码与资源扫描为已声明seam。独立RED核证、真实54回归、生产准入及Goal完成继续由后续对应证据决定。

正式check CLI的两条picture轨迹也已实际重放，均为execution ok、行为fail、退出1，picture_successor的9项检查全部true，actual_instance继续为null，source_drift为空。两条CLI报告拥有各自run_id并绑定同一当前source fingerprint，索引为 `picture-formal-cli-r001.json`。

## 验证交接包

当前状态为partial（部分交接），当前源码的完整377分区、独立RED核证与生产准入仍待后续。语言检查记录为 `Closeout language verdict: passed`（语言检查通过），对应命令输出保存在 `closeout-language.stdout`。四项交接产物的最终摘要保存在 `freeze-manifest-r001.json`，冻结后保持字节。
