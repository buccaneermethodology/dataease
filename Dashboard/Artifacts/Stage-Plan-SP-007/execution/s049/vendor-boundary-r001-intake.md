# S049厂商API与清理owner边界的独立核查

## 当前问题与判定任务

完整生产r002与observer r004的实际U02中，tinymce partial-internal-throw为execution ok但entered_partial_vendor_reinvocation实际1、expected0。真实rich:sdk报告attempts1/callEntered=true/partial_unknown，API总进入2。测试Builder核到第二入口来自Editor double onBeforeUnmount直接editor.remove，真实Tiny Vue走getTinymce().remove(vueEditor)。Manager先登记移除再调用editor.remove，SDK remove先save再置removed，本次首save故障时removed仍false。因此不能仅依据double升级完整框架行为复现，也不能把API总2直接归因清理scope重试。

独立核四点。原r002/r003/U02合同中的未知vendor最多一次/不得重放究竟约束当前owned cleanup item还是所有第三方生命周期入口；具体生产DeRichTextView dispose、真实Tiny Vue和Manager之间有无已证同一item第二次invoke或其它必要生命周期入口；当前double与真实路径差异是否影响本条成立；最小观测/解释纠正应如何保留原expected、真实API总数、owner phase/depth、report未知状态和既有责任。不要根据root或Builder说法预设结论，不为实现求绿擅自改义。

若原内部设计确实把可控first-party owner与第三方框架调用混同，请明确指出原句、原用户要求、真实source和必要解释更正，区分有界可证明与尚未观察。若属于当前生产缺陷，请给真实触发链和最小修复方向。若缺运行证据，保留unknown并指出具体缺口。不能把正常返回当内部全部释放，也不能删除原未知保留/禁止本owner重试义务。

## 输入与范围

原24CR/11QAC/七Session、89case/733trace/147slot/51fixture保持。当前10/24/QAC02关闭集合不变。新完整生产r002为45c73318归档，observer r004为524360c7归档。只读冻结源码/报告和必要SDK方法，主测试仍由另一Builder适配，实际读取其源码请用r004快照以防漂移。production-resource-focused-r001为真实2case/28trace分组运行，12执行错误共Carousel port缺方法，3运行违例分列；当前聚焦Tiny一条，不由这些其它失败自动推翻全部证据。

此为第一项生产实现边界的有界独立triage，保留原设计三轮与测试source-form四轮历史，无预算重置或第四轮架构审查。不是最终Validation，也不关闭CR/QAC/Session，不批准扩大产品边界。不要修改生产/测试/合同/旧证据/状态。仅写本独立目录和自有tmp。可按风险做少量无服务无库的真实方法控制，原引用、步骤、source SHA和执行层需明确。无需完整733或新架构审计。

## 交付

四件独立报告/发现/对应U02判断/读取清单，精确区分支持、反证与unknown，并给最小后续。原失败保留，不写完成Gate，不签发生产准入。独立审查不代测试Builder改代码。
