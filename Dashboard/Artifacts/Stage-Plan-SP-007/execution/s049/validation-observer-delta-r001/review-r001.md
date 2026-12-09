# S049 测试观测器独立增量验证

## 裁决与适用范围

本轮裁决为 **partial，部分修正有效且仍有三组测试观测阻断**。当前包尚不满足按原 S049 全范围授予生产修复准入的条件。阻断来自仍可复现的 timer 漏检、不可达的整体政策见证和实际观察到冻结谓词的映射问题。四匿名 timer、六阶段类型和未来恢复/item/report API 缺席本身，继续作为相应生产结构和修后验证义务，不要求在生产实现前成功调用不存在的 API。

承接本人的 validation-full-red-r001 完整基线及其后条件语义澄清，原三轮架构预审和既有审查身份保持。本卡 `SP007-S049-VALIDATE-OBSERVER-DELTA-r001` 的 canonical SHA 为 `099ae3dd199e140b838f3b9e3e20d1adeed855c8aa569f9757f90a22c13546b2`，接收复验通过。原89 case、733 trace、147 slot、51 fixture、expected、argv、fixture SHA和顺序全部逐值保持。原24 CR、11 QAC、七Session及10/24关闭集合保持。

## 冻结包和终态执行绑定

实际完整运行base归档SHA为 `6dc73862d1e1dd36327d3bc7f873bbbf1f5e545ba6f59b8de83c5896c0bccbae`。独立安全解包后，2545文件与manifest全部匹配。相对原1ed903包恰有10个文件改变、2个helper新增，2533个原文件保持。生产源码及冻结输入位于保持集合，原registry完整对象与前次独立物化结果逐值相同。

最终文案包SHA为 `0106fa4f332fe12176d98bdbb0eb893db4acec452bdf30f9de322b383f2ffbcf`。独立逐2545文件对比，恰有README一处文件变化，2544文件相同，路径集合相同，无非regular成员或摘要错误。最终manifest SHA为 `33baf93949a5f1db22b1dbccad65bb4b14ae386fbe0e36a2966ea198f8b99efc`。完整执行绑定base，最终包通过明确docs-only overlay复用其可执行证据。overlay纠正了单轨迹局部退出与整包政策状态的文案。

root后补固定的20项交接全部逐SHA匹配，绑定文件SHA为 `60896d72464eca9bd937939a01eb21818c2a51cb2b8b3de6bc95fbb816cd0ecd`。handoff、results和dispositions的明确摘要均加入最终read manifest，原base卡和原报告没有改写。

唯一完整默认54实际耗时939.360411秒，整套exit1。52项exit0，旧C2桥和新S049入口均exit1，全部error/error_code/signal为空，命令stderr为零。前后各2545项source列表均与base完全匹配。

完整run为 `4311a8c2-844b-464e-b24d-a76a82121d3e`，测试源指纹为 `f09a2e729a6b9dc32871f835981f87abab5c9d425df880b621b9b6b8073a7300`。733条全部execution ok，报告分类为422 fail、62 pass、249 not_observed，其中6条阶段类型结构缺口、4条资源所有权结构缺口。source_drift为空。所有733行的身份、argv、run/source、fixture摘要均匹配，21822条source_refs和87个唯一路径全部匹配独立冻结树或显式已有依赖。

422仍为驱动分类数。本报告按实际谓词及入口层级判断可信性，下文指出wrapper部分计数仍有层级错配，不能把该总数作为422个独立生产缺陷。完整stdout为152901695字节，SHA为 `897d2729f4cdd86f2b8ca08f00a53b2988d7d76302a746b0eebfcecf9ed6c188`。

## 本轮独立控制及已验证修正

仅复用既有node_modules，在独立tmp中运行必要定向控制，没有重复默认54或整个733。

- 6个真实family负控覆盖richtext dispose/replace、S2 dispose、G2 replace、picture dispose和wrapper后继代dispose。新代变化均产生对应谓词违例。原richtext整代处置漏检已修，picture专属九项仍保持。
- 4条精确deadline控制覆盖G2 component、S2 component、L7 component和G2 request，实际deadline-1尚未结算、到deadline结算、迟到不发布均通过。本次同源完整22条的8项timeout矩阵也均有实际见证。
- lifecycle cancel重放得到真实清理异常后的后项未尝试违例，TYPE-SWITCH保留完整legacy模板观察缺口。U01前向失败后实际状态残留成立，补偿自身预算和二次故障保持未观察。
- 匿名timer现在execution ok并明确为resource_structure_gap。原注册、处置后pending、clear零次、晚到callback与既有guard观察保持。没有恢复paragraphTimer错误alias。
- 独立三态helper、同源C2全部未知控制、实际指纹差异控制均执行。C2纯未知没有被汇总为业务失败。全部422个实际指纹由原violations集合独立重算匹配，冻结语义标签单列，N01修正有效。
- 实际单条G2 component CLI为局部pass、current_sequence_only、exit0，同时overall为not_observed、7项其余矩阵未贡献。最终README已准确表达此范围。多轨迹完整维护入口因真实违例和政策缺证保持非零。

本轮另外执行了真实SFC timer停止负控、24条U02合成完整政策见证控制、3条原谓词映射重放及wrapper原SDK副作用计数观察，形成下面三组集中发现。合成政策控制只检验helper的可达性，不能当作生产政策已通过。

## OD-F01 timer前态保留可变对象导致漏检

`resource-traces.mjs`第25行把timer对象直接放入before，第70–74行在比较时读取同一对象当前的_destroyed。它没有保存capture时的running原始值。

独立通过真实G2 SFC创建 `g2ResizeTimer`，capture时timer实际运行。随后对同一真实timer调用clearTimeout，实际_destroyed变为true，timer身份保持。compareGeneration仍返回unchanged=true，其checks中连timer_running项也没有生成。停止操作同步改变了before持有对象，导致第73行条件被跳过。

证据保存在 `timer-generation-control-r001.json`。确认情境为 `S049-RESOURCE-G2-OWNED/resize-timer/line/handle-then-unmount`。通用renderer、Thin、wrapper和C2共享该helper，需按其真实已创建timer逐一核适用性。本轮没有把所有调用方均计为已复现。picture专属九项有独立running检查，保持其原有效贡献。

最小修正是capture不可变的运行/取消状态，同时保留资源身份，再增加同timer身份被真实停止的负控。整代dispose/replace负控无法覆盖这个具体反例。

## OD-F02 整体政策存在不可达见证

`observation-evidence.mjs`第63–88行对全部U02的infinite_recovery_promised无条件删除actual并设为condition_not_triggered。第195–224行的整体收集却只接收同名、pass且observed_in_this_sequence的见证。当前registry只有U02声明该字段，因此该见证没有可达产生路径。

独立给24条原U02身份提供全部expected匹配值及完整vendor内部失败/partial_unknown/未知保留报告事实，运行同一apply和collect helper。即使五个vendor政策见证都能满足，infinite_recovery_promised仍永远为not_observed。真实完整run也保留这个政策未知。

证据在 `helper-controls-r001.json` 的all_expected_matching_policy_control。它证明当前测试接线不能因生产报告完成而关闭此项。最小修正应依据原有限预算政策，关联真实有界尝试、调度或相应有效政策见证，补充达成与违例两种机械控制。原expected=false、24个ID及有限预算义务保持，不能填入固定false或删除整体检查。

## OD-F03 观察字段、适用角色与入口层级尚未完整映射

### 已执行check的别名没有接回原谓词

8个POSITIVE case的原谓词customFilter仍为test_observer_missing，但真实驱动已经在 `wrapper-traces.mjs:992` 执行canonical_filter检查并保存实际tree和通过结果。6个POST-ADOPT序列的原cleanup_errors没有映射到第2113行已有cleanup_errors_reported_without_sensitive_data检查。

独立G2正向重放得到canonical_filter通过、原customFilter未知，POST old-first重放同时保留已有report检查和未映射原谓词。这14条身份的现行映射问题不依赖任何未来生产API。证据在 `predicate-alias-controls-r001.json`。应建立具名check到原谓词的明确语义映射，保持原expected和实际值，不能复制expected成为actual。

### shared expected表仍需明确当前序列及整体见证

完整run机械标签中有358个test_observer_missing谓词，涉及116条轨迹。该数是原标签清单，不能作为358个现行缺陷。`gap-taxonomy-r001.json`逐项保留身份并分轴。

其中包含上述14条明确别名问题，也包含query-adapter、DEV permission和negative-controls的跨variant共享表、六阶段类型未来结构、owner/recovery复合规则、slider的正常缺解绑与未来故障item义务，以及TYPE legacy真实模板观察。当前单条未创建其它分支时，应按原steps和条件给出本条贡献，并关联同源整体矩阵。缺失的未来恢复/type结构继续待验，不能因本轮机械标签扩成新的产品功能或审批要求。

### delegate计数尚不能代表item尝试与实际释放

八wrapper轨迹现在真实标明cleanup_item_entry为not_observed、delegate已进入和原body入口层级，原F03的虚假callEntered=false已撤回。但 `resource-traces.mjs:1506–1510` 仍把包装函数calls/bodies直接投影为item尝试数和释放成功数。

独立只增加原目标instance计数后，candidate-handle原序列加后继代保护步骤得到delegate进入3次、包装bodies计2次、原SDK destroy副作用实际1次。原dispose的幂等返回也被包装bodies计为一次成功释放。因此released_success_count=2、item尝试3不能仅据这些外层计数确认。该行真实unhandled rejection仍独立保留，整个case也不能因此改成通过。

证据在 `wrapper-level-control-r001.json`，完整仅观察字段补丁随复现材料保存。修正应分列delegate/body进入、同资源实际副作用与未来item预算。真实item入口尚不存在时，相应item预算保持结构未知，已有原API/请求异常反例继续贡献。

## 原findings的增量处置

| 原项 | 本轮独立决定 |
| --- | --- |
| F01 固定actual | 固定completion/report/retry失败已移除，条件策略未触发与当前结果分列。OD-F02/F03仍需修正 |
| F02 新代保护 | richtext真实dispose/replace已拒绝，picture九项保持。OD-F01仍是当前可复现漏检 |
| F03 故障边界 | 已明确delegate/API和缺未来item结构。item预算及释放计数仍需OD-F03层级修正 |
| F04 lifecycle/timeout/U01 | 8序列已真实注入异常，完整结果6 fail、1 pass、1 unknown。22精确deadline及矩阵通过。U01实际恢复缺口与修后待验分开，未使用空集证明预算 |
| F05 旧桥ENOBUFS | 独立Delta解决。本次原120秒/16MiB真实捕获9568346字节，exit1、error/signal为空，原失败保留 |
| N01 指纹自证 | 独立Delta解决。422个实际摘要重算匹配，expected标签分列 |

377条资源域仍为完整分母，报告213 fail、8局部pass、156 unknown。147个slot共348条slot轨迹均保留映射。原139条不足见证分区本次为10条有报告违例、129条unknown，不能倒改原历史或自动当作生产通过。各slot及case的实际行、gap和裁决在 `slot-decisions-r001.json` 与 `case-decisions-r001.json`。

当前C2的86条全部execution ok，36 fail、50 unknown，与本次默认首桥逐身份、执行/行为及violations一致。full summary使用同run/source/registry/fixture的86原行，纯未知控制不会虚造业务fail。S048真实第53项保持39 case/184原轨迹，exit0。

## 原义务和阶段准入边界

真实采用中断、状态残留、通知中断、正常缺解绑与部分释放失败已经有有效原调用链反例，足以支持对应生产修复方向。当前仍需先修正OD-F01–F03的现行测试接线问题，再由明确Delta进行有界复核和准入判断，复跑范围依据实际影响确定。

4条匿名timer归属/释放、6条阶段类型、未来恢复/item/report及vendor私有图边界保持原义务。生产API出现后，应从同身份实际入口检验恢复、有限重试和报告，不在实现前循环要求不存在入口已通过。

TYPE-SWITCH的旧代退役和真实清理故障已有本轮观察，完整legacy模板后继renderer的原子义务仍缺证。其当前透明unknown不冒充通过，后续须按原Node/seam及S053浏览器责任承接真实模板观察。本轮没有把该缺口删除或自行延期，也没有仅因未运行浏览器扩成新的生产前产品验收要求。

本轮未安装、启动服务、访问业务库或执行Git写操作，未改生产/测试/冻结输入/Builder输出/台账，未重开架构轮。实际执行仅是Node、Vue、Pinia、原SFC、Store和声明的SDK/DOM/API seam，浏览器、真实vendor内部释放、保存离开重开、DEV49、真实权限和最终产品验收保持原责任与未验边界。

最终read manifest包括原卡全部引用、20项后补固定交接、完整命令/原始报告、base与docs-only映射及本轮独立控制。原件、失败和预算均保留，原CR/QAC/S049/Goal未关闭。

Closeout language verdict: passed（本报告中文标题与裁决完整，英文状态均给出中文含义。）
