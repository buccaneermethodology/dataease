# S049 完整测试候选与未修生产基线独立核对

## 原目标和审查基线

原24CR、11QAC、七Session及原DEV权限桩/延期边界保持。当前S049负责CR05/07/11/13及QAC04、QAC06/08贡献。原架构三轮预审历史、Runner全基线与集中Delta、窄r005输入独立核证均保留，完整生产修复尚未准入。

本材料仅是下一独立任务的输入说明，实际派发需冻结最新完整候选与真实执行证据、准备新context/card/topology。不能引用本说明作为已经独立核对或准入。新全包覆盖主/资源/Runner及r005，较早8路径有界复验不能替代本轮全基线。

## 必须独立检查

沿真实入口和完整diff核全部新测试、harness、配置、生成输入、重放脚本及调用方，兼顾作者声明和原Goal。源码/冻结输入/现有S048及原回归的身份、tracked/ignored可得性和clean重建范围必须明确。只读Git允许，Skill并发修改保持用户原边界，不纳入本Goal修复包。

89case、733trace、147slot、51fixture的ID/顺序/argv/分区及生成摘要均独立核。逐项分开contract/execution/behavior，失败必须来自实际调用与观测谓词，不能把expected复制到actual、用固定指纹名替代原因。C2的50映射/86实际轨迹与summary同run/source/registry/fixture身份关联，不能叠加多版本。正式733中属于C2的86及其summary各自位置保留，运行复用与独立CLI皆核实际失败传播。

核真实Vue/Pinia/Store/wrapper/renderer接线、保存/快照owner状态和完整before/after写点。fixture初态必须来自显式给值，hydrate仅补合法未声明字段，不把负例预设为成功。读实际DOM/SDK/网络seam、未知mock导入失败、每trace独立资源finally、并发/断言/清理失败负控和source漂移检测，不能凭正常进程退出证明资源清理。

147slot实际注册与释放要对应同资源身份。仅释放表达式被调用、clear(undefined)、无资源时可选链求值、同类其他timer清理都不能替代登记。两picture的真实静态轮播、四owned-line条件缺席及legacy-bar正向对应按r005独立原意核证继承。四slider限定normal-disposal未解绑证据保持hit0/exception=false，缺故障注入/重试不冒称已证，是否接纳窄RED给具体依据。

## 已知四条匿名timer证据问题

原design-r001第104行明确setEdit/editCursor两个零延迟timer本代归属，同时承认editorInteractive已有保护。当前原DOM链探针观察同timer在dispose/unmount后仍pending、匹配clear API0、回调后来实际执行、guard阻断副作用，活动阳性控制可见编辑和caret行为。原paragraphTimer alias已经撤回，四条正式轨迹目前保留释放映射gap。

请独立核原源码、原目标和完整正常处置证据，判断哪些谓词实际已证、哪些是源中不存在的计划释放路径、哪些仍为driver缺陷，分别说明它们对可信RED和生产修复准入的影响。不能把用户可见故障、异常注入或两轮重试写成已观察，也不能仅因缺函数就普遍视为业务RED。保持四条fixture/oracle/原ID，任何确需修改的政策须明确来源和影响；独立任务只提出结论，不替Builder改测试或缩减义务。

六条新阶段类型API缺失目前为TS2307结构gap/not_observed，也与业务RED、类型通过分开。具体受管路径的实际反例及新模块缺席事实分别可支持多强结论，按当前合同判断，不用空标签自动升级或降级。

## 执行与结论范围

使用冻结完整包和明确已有node_modules在独立tmp重建，沿实际脚本验证依赖和退出码。可复用前次独立基础并核改动，正式733、当前C2、默认54及原回归的源身份、真实argv/cwd/退出和完整分母需检查，复跑范围依风险与证据说明。源码变动后旧执行不套到新版本，timeout/buffer若有变化按实际新源及测量核对。

报告一次列全本轮阻断、非阻断、同类扩散、剩余/未检及原因，给反例支持程度和是否足以进入生产修复的明确有界判断。原24/11/七Session保持，阶段测试或有界准入不关闭CR/Session/Goal。最终产品/浏览器/保存重开/DEV49与生产数据库及真实权限覆盖仍按原责任和证据边界。

仅写派发卡指定的validation目录和独立tmp，不修改生产、测试、Builder输出、冻结输入或Dashboard状态，不安装服务/业务库/Git状态变更。固定Validation提示、read manifest、语言和源码最终读回按项目技能执行。原件及失败保留。

## Family 观察边界与最新修正

首bd83的通用no_new_generation_mutation比较使用handle.instance/destroyCount。picture的instance为null，已发现该比较不能支持其下一代保护，资源Owner在后续工作树把真实后继代pictureAlive/独立timer/query/API/effects等九项观察接回正式两条轨迹，并通过四个实际处置/重建下一代timer的负控。工厂mount({binding})返回首代外层binding的问题亦已修为mountBinding。首bd83完整测量及旧弱比较原件保留，不能套为后续新source的全量结果。

当前G2/S2/map的通用比较限于SDK seam实例与destroyCount，richtext的editor.remove在当前seam中不增加destroyCount。请按family逐项判断具体谓词证明力和必要补强，不把这些局部比较概括成完整编辑器或vendor生命周期验收。阶段RED的真实反例支持、结构/映射缺口与最终GREEN/产品义务分开说明，原Goal未验项仍保留。
