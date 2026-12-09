# S051 诊断成本的事实核查与独立设计

用户已启动DE-QUALITY-001，并要求核实原指令后执行。S047–S050现19/24、QAC02/04/05/06有界完成，S050最终独立绑定已释放本Session。原24/11/7、DEV权限桩和S041–S046边界保持。本Session仅负责CR-15/QAC-07，修复设计尚未开始，先以实际源码和调用关系确认问题、冻结行为及反例。root负责控制/收尾，你只提供独立设计与可信输入，后续独立预审、Builder及Validation各司其职。

## 原意与当前线索

入口useChartFilterCopyMvp.ts当前250ms时钟参与pasteReason/diagnostic，diagnostic读取getMvpFilterClipboard和getMvpPasteObservation后JSON.stringify。editor/index.vue的details折叠时仍插值diagnostic。clipboard getter作防御clone/freeze，observation getter作防御clone，capture response本身也需要其现有隔离语义。原发现是DEV/validation诊断路径成本，没有已证实生产卡顿或预设提速比例。

目标是TTL按截止时间更新、诊断按实际修订缓存、重型详情展开时生成，保持诊断新鲜和可用。字段树预索引仅在实际热点有证据时处理。你须独立确认原线索，不把root猜测作为oracle。

## 必须核清的行为与兼容性

读取真实hook、editor调用与details绑定、clipboard/observation发布和全部调用方、现有回归及harness。250ms内还调用sync，须查它在用户/组织/cache不匹配和会话失效中的真实职责，不能因TTL改deadline就删除其他必要同步。区分TTL通知、身份同步、receiver变化、observation修订、view/fields/permission变化及面板展开/关闭，先冻结各自原合同，再选择最小实现。保留DEV启用边界、已有public getter防御副本、复制/粘贴创建时间和revision语义、token隔离及业务查询/发布结果。

缓存须明确实际所有权、失效键和生命周期，覆盖同operation不同响应/结算、目标切换、身份/资源变化、重复通知、无关变化、展开/关闭/重开及卸载。大响应写入的必要防御拷贝与诊断读取额外重复成本分别计量。若新增内部轻量metadata/version方法，列全导入/调用方和现有getter兼容策略，默认不改后端API、持久化或组件公共事件。不能为了减计数直接共享可变响应或删观测字段。

## 设计和可信反例

交中文Design、machine-readable frozen cases和source-trace。每个case有稳定ID、原义务/用户场景/系统行为/任务及连接关联、明确输入/环境、oracle、关键负例、观察层和非承诺。比例化覆盖原CR15/QAC07，既有24义务保留，不以case数当目标完成率。准备最小可执行RED和反例正负控，证明有效执行、失败指纹及真正观察点，不把缺import/mock错误当业务RED。

可信成本验证须观测真实生产hook/实际模板绑定的执行路径，声明SFC/原模板片段/真实Vue/DOM或平台seam层。只在测试里循环调用getter不能冒称真实折叠面板成本。冻结合成大响应数据和实际clone/serialization计数，展开关闭与无修订时间流逝、真正修订、TTL前/到点/过期、复制刷新与面板卸载逐项验证，必要失败/未知import和恢复也包括。只报告实测计数/耗时和环境，禁止预设提速比例或生产卡顿结论。

现有57当前入口/原733/290、S04839/184/九拒绝及23源绑定/10重放控制作为独立分母保持。计划新增维护入口时冻结当前57的版本/路径/argv/顺序/失败传播及旧版本保持方式，复制/重放必须带全部实际依赖。沿真实调用链审查可能受影响的S049 harness/回归，避免仅看入口文件。设计阶段不跑无差异长733，不重写历史/业务expected。原源绑定和N01候选继续保全。

## 写域与交付

仅design-r001.md、cases-r001.json、source-trace-r001.json及自有design-output-r001目录可写，tmp只用于自有隔离探针并finally清理。不改生产/现有测试、Dashboard状态/台账/Progress、冻结原件或其他Skill。不安装、不启动服务、不触碰业务库和Git写操作。这些是本设计lane的副作用边界，整个Goal后续隔离验证权依原授权判断。

三件齐备后停写，报告问题成立性、支持/限制、原事实更正、RED/来源和下一步独立预审。设计不作修复/Session/Goal完成声明。独立预审设计预算最多3轮，原失败保持，不通过换名重置。
