# 新TCO候选的独立入口预审

本轮只把最新KYM的能力与目标展开为可读TCO候选。它不恢复原修复Goal，不改产品、测试或原KYM，不批准Coverage，也不证明产品功能已执行。唯一独立审查者是 `/root/tco_rebuild_validator`；作者分片和阅读器由其他lane负责，审查者不代改。

**Design Freeze Validity：`VALID_WITH_BOUNDS`（本轮候选设计有界有效）。Implementation Entry Readiness：`READY_FOR_HUMAN_REVIEW_CANDIDATE_ONLY`（可进入人工阅读候选的实现；不允许把完整CLI包、真实浏览器或产品验收视为已就绪）。这不是最终交付通过。**

## 输入与范围复验

接收端实际运行项目 `lane_task_card.py validate/render`，卡canonical SHA-256为 `6f9b2a8f90bb9667c8076bca689d7772225bf61c52cb0d817d13d27750d70c5c`，validate结果pass。source-user、合同、design、context、reader-contract均已读取；context的9项必读输入实际字节摘要全部匹配，逐项见 [preflight-checks.json](preflight-checks.json)。原始用户要求保留为authority，合同/卡只是投影。

KYM草稿r007实际SHA-256为 `15b8dda3d1e20c39e809f2c973d6a836bba59bd8cab2b953fd7494a0c187d648`。独立重数得到7Profile、25条源要求、26M、原24CR；旧模型有15个m1。最新KYM的26M输入/输出/规则/例子、7Profile与其要求已核读；98项来源目录与上一轮独立最终报告已定位。本次入口不把上一轮报告中的历史运行数字重验成当前产品事实，也不声称逐行重验全部98份历史材料。

用户示例当前实际位于 `/Users/xiaomei/Documents/projects/icf_aibspm/docs/kym&tco/r001/tco.html`，已直接只读源码确认原生details、SVG、过滤与深链模式；原用户链接的旧路径失效不构成复制业务数据的授权。

## 已检查的完整预声明维度

| 维度 | 入口结论与后续验收要求 |
| --- | --- |
| 原分母和Target | 7Profile/25要求/26M保留；6切片与长期愿景分别呈现，长期总览不进入六切片达成分母。25是要求数，不是M数。每要求只映射一次，可关联多个非组M。最终须核对实际映射，不据设计文字预签。 |
| 旧15能力的稳定性 | 设计明确六个聚合能力拆分、其余保留及新增粘贴通道。最终血缘应完整覆盖：history→M1/M2，config→M3，save→M4/M5，paste→M6，dispose→M7/M8，query→M10/M11/M12，async→M13，diagnostic→M14/M15，regression→M16/M17/M18/M19/M26，observation→M20，process→M21，image→M22，evidence_check→M23，persistence→M24，map_query→M25；M9为新增显式能力，不新增已确认缺陷。旧聚合id若改为mc需保留拆分关系，组不得进入能力分母。 |
| 详细TSP及流程/IPO | reader-contract规定单一steps数组派生图节点、转移条件、Process正文；主v4 Scope仅放边界，详细流程在阅读底表。每M明确业务执行方、输入输出、正常/失败/未知边界和例子，展开逻辑标推断。最终需逐M核实图与正文相同，不能以共享数组本身替代语义审查。 |
| 关键业务边界 | M4请求退役与响应采用分开，保留identity-only窄例外；M5未知不报成功；M6提交后清理不回滚已采用结果；M10整体空转换与逐条件拒绝按原合同；M24保存成功离开重开与未保存恢复分开；M25保留已有Handler/H2与历史真实库保护且不泛化真实权限。S052两阻断、N01未修及原延期范围保留。 |
| Coverage及progress | 不把拆分/建模/本轮任务结束作为Coverage升级；旧聚合证据不能无条件复制给孩子。最高test_bound是上限，不是所有M的默认值；未落地项design_only仍需真实可计数证据。轴、弱必需项、历史贡献、当前整理贡献分开。progress须显式旧15→新26变化与原子要求账本，缺CLI报告保留unknown。 |
| CLI与来源 | 独立运行tco --help及doctor；CLI0.4.6环境ready，package/verification/audit未由doctor执行。r007正式revisions文件实际不存在，只有draft，完整包阻断有事实基础。不得补造revision、回退旧KYM或拼接旧external-run包。最终仍须保存实际validate/package/audit输出与退出码。 |
| HTML与UTF8 | 设计以同目录UTF8-BOM来源HTML、source_id稳定锚点、转义文本和编码相对URL解决外部裸文乱码，方向可行。需实际检查来源全文、中文/空格路径、唯一锚点、精确M过滤、祖先匹配污染、深链和下载。当前未在真实浏览器观察，不能签外部打开/中文显示/交互通过。 |
| 范围及独立最终绑定 | 只写本轮指定路径和5个Dashboard入口；原Goal暂停、旧证据、产品及测试不变是本轮边界。最终需作者交完整清单、5组before/after与限定patch、closeout、README和报告，由本lane独立回读实际字节。全工作区既存dirty diff不能算本轮成果，不能靠清单存在断言范围外全部字节未动。 |

## 阻断、待观察与实施准入

当前未发现必须先修改设计才能制作人工阅读候选的语义阻断。流程、来源、共享身份和状态边界具有可检查的实现接口，不需要新通用测试平台或新服务。

以下继续阻断相应较强结论：完整CLI候选包受未登记r007约束；外部浏览器真实行为尚未观察；实际模型/详细底表/coverage/progress/MD/HTML/来源及收尾尚未交付最终审查。用户“确保外部浏览器打开且无乱码”的义务仍然保留，不能因运行受限而从分母删掉；最终最多给人工阅读候选有界裁决并明确未完成观察项，不能写成用户全部要求通过。

当前 admission.json 的design_review指向design.md，不是本独立预审。作者若把admission用作后续Builder的实际准入凭据，应在消费前绑定本报告并复验实际target/action/topology；本报告不替作者签发机器准入，也不声称已经验证该准入链。

最终审查仍在同一工件首轮完整基线内。未观察项保留，不从本次预审倒推最终通过。作者交实际对象后，本lane将继续做唯一final-review与final-bindings。

Closeout language verdict: PASS（仅表示本预审以中文解释判断、限制及后续，不是最终closeout验收）。
