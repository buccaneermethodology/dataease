# 原G2案例的F03政策演进独立预审

root将Builder拟稿按原字节冻结为legacy-policy-candidate-r001.json，SHA为31b7d8eed3a3e58f30d3296ab36546643f0f0f8d6d59de8e67fb4b608cc0dc12。当前状态是候选，原两测试文件、原JSON/fixture与历史RED runner尚未修改。原23helper、10reentrant、18component、24CR、11QAC、七Session及关闭集合保持。

审查仅针对G2OWN020–023、HV001002/003/008/010八条原case的当前F03政策投影。原public scope.instance及Error[]回归已在生产r006修复，原两个入口仍各四条exact事件差异，不能据绿测或actual直接决定新oracle。原架构审查预算保持，本次为新oracle候选的首轮独立语义核查。

从原case arrange、真实fixture callback创建/重入图及已批准F03每registration两轮政策独立推导预期。检查原首轮顺序、对象/registration身份、初始与晚到通知批次、原Error/cause/返回顺序、SDK只进入一次、持久失败终态和后继保护。不能按字符串去重或只断言总数，也不能让去掉retry、SDK双destroy、漏notify、错误被替换等变异通过。

重点核HV003。草稿推导old2/inner4/deep8/outer1/destroy1，但closed晚到nested返回及late通知部分仍含描述性字符串。必须判断这些是否足以形成无歧义正式oracle。如需补充，给从原fixture/合同推导的精确各registration返回/错误/通知关系及反例要求，不能让“按实际判断”成为候选本身的预期。原open nested返回[]与closed throwing registration的返回需各自保留。

允许自有tmp内的最小参考模型/实际方法控制和受控变异，不修改生产、测试、候选或Builder输出。读取固定r006源码/manifest及原诊断作为反证线索，独立结论的推导来源须明确。scope_delta字段的文本只表示与已批准F03的演进追溯，任何真正新增/删减义务必须显式指出并留给root判断，不能自行缩围。

输出review-r001.md、findings-r001.json、case-decisions-r001.json、read-manifest-r001.json至validation-legacy-policy-r001。每个原case给支持/需要修订/unknown、非事件断言保留清单、可实施当前oracle准入预测。第一阻断后继续完成全部八条与同根风险，提出一轮集中修订要求。四件齐后停写，root按结果固定当前合同并给后续测试准入，当前不签完整S049验收。
