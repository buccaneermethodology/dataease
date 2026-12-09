# S049 Rich公共Manager入口候选交接

## 当前候选与交接状态

本轮消费 `SP007-S049-PRODUCTION-VENDOR-REPAIR-r001` 卡及匹配admission。卡canonical SHA为 `6ecaf9956ccf07a525b4299dcb0573943d0c664d6c1ed81c50c720619a751db3`。当前单文件生产候选已冻结为r003，五件、自验、最小及完整diff均已形成，交root继续匹配实际SFC/资源运行与独立验证。

原24CR、11QAC、七Session、89case、733trace、147slot、51fixture及原关闭集合继续由root核对。当前成果为有方法层自验支持的候选，CR/QAC/Session/Goal仍待相应证据收尾。

## 精确候选与写域

- `production-candidate-source-r003.tar.gz`含2334份生产源码，SHA-256为 `4eceb37f4672c4b026217b937ff67be59d93cb6c479794d6dabb06853e98896d`。
- 完整生产指纹为 `8af3b16a3ec2c2146f53a9f34bc3da847223f0d078c2887016c0495d7c05c728`，逐源摘要见 `production-source-manifest-r003.json`。
- 相对r002仅 `DeRichTextView.vue` 一行改变，另2333份生产源码逐字节相符。Rich新SHA为 `fd96275e199ad1090fd7bb99b6aac3489bfc6eed7cc3f64d45660df4288a5700`。
- `vendor-repair-r001.diff`为相对r002的11行最小统一diff，`candidate-full-r003.diff`为相对Goal写前工作树的2967行完整统一diff。
- 写前2334份原件、Rich摘要、HEAD/index及r001/r002两组旧五件核对记录在 `baseline-bindings.json`。当前归档、路径及两种diff绑定在 `candidate-files.json`。

## 单行实现与真实调用链

原 `rich:sdk` callback中的 `editor.remove()` 改为 `editor.editorManager.remove(editor)`。原 `invocation.enterVendor()` 仍紧邻实际公共Manager调用，后续沿同一richCleanup、同一item、有限尝试和unknown处理。原第一方清理继续由既有局部scope逐项执行。

已复读TinyMCE 6.8.6真实方法体。Editor构造函数保存创建者Manager。Manager.remove先按id查登记，再按对象从列表移除并发出RemoveEditor事件，之后调用Editor.remove。Editor.remove的body/element读取与save前缀早于removed标记，之后才有解绑、事件、Manager、DOM和destroy。

真实Tiny Vue的onBeforeUnmount callback通过getTinymce().remove(vueEditor)进入公共Manager。当前方法控制直接执行了该callback函数及实际SFC的disposeRich、cleanupEditor、cleanupEditors和Editor remove事件callback，所用代码均按AST从当前文件抽取。

## 事件、对象身份与报告边界

| 场景 | 当前实际观察 |
| --- | --- |
| 普通owner先退役 | Manager先去登记及事件，Editor API一次，后续框架旧Editor API进入0，owned item为api_returned |
| save前缀异常 | owned item attempt1、callEntered true、partial_unknown，Editor仍removed=false，后续框架旧Editor API进入0 |
| unbind入口与controlled-after-effect异常 | owned item attempt1、partial_unknown，第一方后续清理均完成，完整SDK native解绑实现仍属未执行边界 |
| 无登记 | Editor API进入0，owned item仅api_returned |
| RemoveEditor事件异常 | Manager已去登记，Editor API尚未进入，owned item仍partial_unknown |
| 框架正常先卸载 | 实际SFC remove事件先清掉本地richEditor，后续本scope可能没有rich:sdk登记，报告保留该真实缺席 |
| 框架先失败 | 框架原错误分列，随后owner公共Manager正常返回仍只贡献api_returned |
| 同ID后继 | 三组受控时点均保留新对象登记、active与focused，新对象remove API为0。旧Editor总API为3，包含depth2及独立框架入口，原partial_unknown继续保留 |

Manager.get按id，removeEditorFromList按对象。新对象保留与旧对象API可能再次进入应分别理解。当前控制没有产生所有上下文ID永不重用或旧API永不再入的保证。

实际paste节点的suffixId来自wrapper模板中的node.key。该key由目标ID及wrapper局部operation序号组成，tinymceId进一步拼接element.id、suffixId与showPosition。跨wrapper生命周期的同ID情况在本轮对象控制中单列。

正常Manager返回、查无登记及removed/destroyed单个标志均只按其实际层级记录。当前候选没有把vendor完成升级为全部资源released。

## 同脚本前后对照

`method-controls-r004.mjs`执行14组控制，涵盖普通、save前缀、unbind入口、controlled-after-effect、无登记、Manager事件、重复dispose、owner及框架卸载顺序、同ID后继对象。它使用实际SFC函数、实际Tiny Vue卸载callback、真实TinyMCE Editor.remove及Manager.get/add/remove/removeEditorFromList方法体，以及真实cleanup scope。registry、DOM、事件与waiter使用具名受控seam。

相同脚本在r002完整冻结源私有树实际exit1，原save-prefix控制命中 `PARTIAL_TINY_EDITOR_REINVOKED`，expected为0、actual为1。相同脚本在当前r003实际exit0，14组断言通过。源码与方法SHA、全部phase/depth、原Error identity、各轮报告和对象登记事实保存在 `method-before-after-r002.json` 与对应完整报告。临时旧源树已删除，生产来源无漂移。

完整SFC挂载、真实SDK init、完整Tiny Vue生命周期及浏览器实际运行仍待后续匹配验证。本轮14为方法控制数量，原case/trace分母继续按冻结合同计算。

## 类型与局部检查

- 22条完整候选修改路径的SFC compileScript及esbuild TS语法实际exit0，见 `syntax-r001.json`。
- 单Rich生产文件定向ESLint实际exit0、0 error、0 warning，见 `eslint-r001.json` 与command。
- 实际抽取的rich:sdk callback使用生产同源 `RichEditor` 定义及真实 `CleanupScope`，strict/noEmit实际exit0。类型输入、真实TinyMCE声明与摘要见 `sdk-callback.typecheck.ts` 和 `sdk-callback-types-r001-command.json`。该结果只覆盖此回调类型。

首次方法控制脚本将仍带TypeScript可选参数注解的cleanupEditor直接交给new Function，产生SyntaxError/exit1，stderr已保留。后续控制脚本对抽取SFC函数组合执行真实TypeScript转译后重新运行。生产代码始终只有该单行替换。初次脚本错误作为执行历史保留，正式前后对照绑定修正后的同一脚本。

## 五件与后续入口

本目录五件为handoff、results、baseline-bindings、candidate-files、finding-dispositions。完整候选、最小与完整diff、方法控制、原失败、类型及语法lint报告一起供root读取。

root继续匹配更新observer的正式U02、reentrancy与实际SFC/资源运行，随后处理完整733、原回归、vendor内部持有图、最终DEV源约束、独立Validation及S053原责任。原r001/r002归档、五件与历史失败保持冻结追溯。
