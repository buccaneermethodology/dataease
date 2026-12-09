# S049 TinyMCE Manager入口有界修复

## 原范围与独立依据

独立validation-vendor-boundary-r001已复现原Tiny U02失败并完成真实方法体6组控制，支持准备仅DeRichTextView.vue的Manager公共入口修复。owned rich:sdk本身只有attempt1，但direct Editor.remove在save前缀异常后尚未去登记，真实Tiny Vue的Manager卸载仍可第二次进入。正常direct路径另有depth2内部递归，必须区分来源。

在原rich:sdk callback保留enterVendor紧邻调用，改用公开且类型兼容的editor.editorManager.remove(editor)。继续同一scope、各自第一方清理、未知状态和有界报告。无需修改SDK、Tiny Vue或后端，不引入全局补丁或平行注册表。实际正常Manager去登记/RemoveEditor事件/Editor.remove时序须核实，事件先抛错也必须保留partial_unknown。Manager正常返回或无登记不能提升为released。

核全部当前调用方、同editor/manager身份与同ID后继对象保留。原paste节点suffixId来自node.key，需保留真实身份来源；不能泛称所有上下文ID永不重用。若公开Manager路径确有实际支持兼容反证，先报告具体源与触发，不擅自扩大写域或默认回退direct remove掩盖问题。

## 写域与验证

只写core/core-frontend/src/custom-component/rich-text/DeRichTextView.vue及production-vendor-repair-output-r001。所有其它2333生产源、tests/Runner/ERBE/旧证据和其它任务Skill只读。原production r001/r002归档、五件及所有失败保持。新候选作为r003完整2334源码交付，相对r002最小diff和相对Goal写前完整diff均提供。

验证覆盖normal、save前缀异常、unbind后异常、无登记、RemoveEditor事件异常、重复dispose/父子卸载顺序及同ID新对象保护。可复用独立真实方法控制来源，必须执行当前实际SFC清理callback或明确层级，不能只改一段合成函数声明。更新observer由另一个Builder承担，所有原expected/API原计数、phase/depth和unknown状态保持。完整SDK/SFC/浏览器未执行时如实保留，模块自验不代独立验收。

原24CR/11QAC/七Session、89case/733trace/147slot/51fixture不变，当前10/24/QAC02关闭集合保持。先报准确最小方案即继续，候选五件完成后冻结停写，root继续实际资源和完整回归。无安装升级、服务/业务库或Git写操作。