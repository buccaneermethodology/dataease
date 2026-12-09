# S049 TinyMCE vendor 与清理 owner 边界独立核查 r001

本轮固定核查生产 r002 与 observer r004 的 `S049-U02/tinymce/partial-internal-throw`。判定为 `triaged_with_findings`，即边界核查已完成并保留发现。该正式轨迹继续保持 `contract=valid / execution=ok / behavior=fail`，`entered_partial_vendor_reinvocation` 的原 expected 为 0、actual 为 1。原设计三轮、测试 source-form 四轮及各自历史继续有效。本轮只交付一次生产实现边界 triage。

## 输入与实际执行

- Lane Card 为 `SP007-S049-VENDOR-BOUNDARY-r001`，canonical SHA-256 为 `8f8737760264f7307d61310bbb7fffe201e0e01a0c879a9136f1991c0cec229a`，接收端复验通过。
- 生产归档为 `production-repair-output-r001/production-candidate-source-r002.tar.gz`，SHA-256 为 `45c73318c43dfcd57afe5e9ff97ba3f1807b8821213510732b896174d4c2d3dc`。隔离树的 2334 个生产文件逐字节匹配归档。
- observer 为 `production-observer-output-r001/observer-adapter-snapshot-r004.tar.gz`，SHA-256 为 `524360c73ddf80cf4a95d393eb6213b897dda16097b49fed86f208669b477da2`。14 个文件同时匹配归档与快照清单。
- 既有依赖只通过自有临时树的 symlink 复用。独立运行 `node tests/quality/s049-paste-reliability/check.mjs --trace S049-U02/tinymce/partial-internal-throw`，实际退出码为 1，stderr 为空。单轨迹运行约 0.898 秒，复现原失败。测试源码指纹保持 `8d6cc59bad43c415e18edccef04177fb1d07feed69680d7229e1e8db13a40d8a`。
- 另外执行 6 组真实 SDK 方法体与真实 cleanup scope 的受控方法验证，断言全部通过。执行层、源码 SHA、phase/depth、事件与各次报告保存在 `method-controls-result-r001.json`。
- 检查已安装 TinyMCE 公开类型并执行最小 `strict / noEmit` 类型验证，`editor.editorManager.remove(editor)` 通过。首次检查误用了 TypeScript 4.9.5 不提供的 Bundler 解析枚举，随后改用 NodeJs 解析重试。首次诊断及修正保存在 `public-manager-typecheck-r001.json`。

## 原合同的作用域

原始请求第 77 行要求对 renderer、observer、editor、事件及定时器逐项注入异常，后续清理仍执行且重复销毁安全。Completion Contract 的 CR-07 要求按项隔离异常、追踪完成状态、重复调用安全，以及逐项故障和失败重试。

`design-r002.md` 第 59 行将 attempts、callEntered、completion 定义在每个 slot 上，第 63 行规定复合 callback 的本地 item 标记 vendor 入口，第 74–78 行围绕同一个 cleanup scope、同一 item 身份和两轮预算。其上下文支持“本 owner 对未知 item 不再发起释放调用”的解释。r003 第 5 行继承该政策。

第 78 行的原句“未知内部完成项最多进入vendor一次，其后只做只读观察与报告”未明确排除独立框架生命周期入口。`cases-r005.json` 的 U02 expected 保留 `entered_partial_vendor_reinvocation=0`，r004 observer 使用 `max(0, records.entries - 1)`，将所有 API 入口合计。该冻结映射当前确实失败。只把 actual 改成同 owner 计数会改变判定分母，需要显式的设计解释与谓词演进记录。原件、原 expected、原 actual 和历史失败须一起保留。

## 本 owner 的实际行为

`DeRichTextView.vue` 第 201–234 行先将 `richAlive` 设为 false，首次捕获 `richEditor` 后清空本地活动引用，只登记一次 `rich:sdk`。该 item 紧邻 `editor.remove()` 调用执行 `invocation.enterVendor()`。后续 `disposeRich()` 继续调用相同 `richCleanup`。

真实 `mvp-filter-paste-cleanup.ts` 只重新执行 pending 或 retryable_failed。vendor 已进入后异常转为 partial_unknown，清空 release callback，后续 dispose 跳过。独立重跑的报告为 `rich:sdk attempts=1 / callEntered=true / completion=partial_unknown / firstErrorCode=cleanup_failed`，terminal 为 true，liveness 为 invalidated，其他已登记第一方项均有尝试并完成。自动恢复调度 pending 为 0。

这些事实支持本 owned item 没有再次 invoke vendor。报告中的 terminal 表示有限策略已终结，未知结果仍保留。当前轨迹还存在观察边界，完整 U02 义务须继续由其原测试矩阵核对。

## 真实 SDK 与框架调用链

TinyMCE 6.8.6 的 `Editor.remove` 方法体位于 `tinymce.js` 第 19208–19232 行。顺序为 getBody/getElement、在 body 存在时 save、`removed=true`、解绑、remove 事件、Manager.remove、样式与 DOM 清理、destroy。r002 第 65 行把顺序写成先 removed=true，遗漏 save 前缀，需要保留原件后追加事实勘误。

真实 Tiny Vue 在 `Editor.js` 第 101–105 行的 onBeforeUnmount 调用 `getTinymce().remove(vueEditor)`。真实 Manager.remove 第 31356–31386 行先用 `get(editor.id)` 查登记，去登记并发出 RemoveEditor 事件，然后调用 `editor.remove()`。

因此首 save 抛错时，direct owner 尚未设置 removed，也尚未调用 Manager 去登记。随后的 Tiny Vue 式 Manager 卸载仍可以通过查登记门控，再次以独立 depth1 进入同一 Editor.remove。该分支在真实方法体控制中得到支持。Manager 门控只有在对应查登记已返回 null 时才跳过调用。

正常 direct owner 的调用也存在两次 Editor API 入口。第一次 Editor.remove 设置 removed，再进入 Manager，Manager 去登记后递归调用 Editor.remove。此时第二入口为同调用栈的 depth2，并因 removed=true 立即返回。API 总数需要配合调用 phase、depth 和 guard 结果解释。

## double 差异与方法控制

r004 的 Editor double 第 1173 行直接在 onBeforeUnmount 调用 `editor.remove()`，其 vendor 方法探针把 `editorManager.remove` 接为具名 seam。它省略真实 Manager 的查登记、去登记、事件顺序及递归调用，因而限制了框架代表性。其 `body_entries` 计数也在 wrapper 进入后立即增加，不能单独表示已经越过 removed guard 并执行清理主体。

| 受控场景 | Editor 总入口 | owner 的 depth1 入口 | 框架卸载的 depth1 入口 | 终态报告 | removed / destroyed |
| --- | --- | --- | --- | --- | --- |
| direct owner 正常 | 2 | 1 | 0 | api_returned | true / true |
| direct owner 首 save 异常 | 2 | 1 | 1 | partial_unknown | true / true |
| direct owner 首 unbind 异常 | 2 | 1 | 1 | partial_unknown | true / false |
| Manager owner 首 save 异常 | 1 | 1 | 0 | partial_unknown | false / false |
| Manager owner 无登记 | 0 | 0 | 0 | api_returned | false / false |
| Manager owner 的 RemoveEditor 事件异常 | 0 | 0 | 0 | partial_unknown | false / false |

所有场景中的 owned `rich:sdk` attempts 均为 1，后续本地清理项均完成。首 save 异常后框架再次正常返回的场景仍保留 partial_unknown。无登记返回 null 的场景只记录 api_returned。

这些控制使用真实 Editor.remove、Manager.get/remove、removeEditorFromList 方法体与真实 cleanup scope。registry、DOM、事件及辅助函数采用明确受控 seam，Tiny Vue 卸载调用按真实源码显式调用 Manager。本轮完整 Tiny Vue 与浏览器的实际运行结果保持 unknown。r004 double 与真实方法控制共同支持首 save 故障下全 API 仍可为 2，原失败继续保留。

## 对后续有界修复的判断

支持父 Agent 在原范围内准备单 `DeRichTextView.vue` 路径的生产修复，将 owned vendor 回调的公共入口改为 `editor.editorManager.remove(editor)`，继续把 `enterVendor()` 紧邻实际调用。该方向在本轮方法层比较中使 Manager 先去登记，首 save 内部异常后 Tiny Vue 式卸载通过相同查登记门控跳过第二次 Editor 进入。

该入口公开可达且类型兼容。`tinymce.d.ts` 第 2784 行公开声明 `Editor.editorManager`，第 2587 行声明 `remove(editor: Editor): Editor | null`。Editor 构造函数第 30751 行保留创建者 Manager。Vue 通过全局 TinyMCE 的 init 创建 Editor，并在 setup 中保留同一对象。SDK 第 31762–31777 行将扩展后的 EditorManager 同时导出到模块与 window.tinymce，因此支持本组件常规路径中共用 Manager 登记门控。

主前端中显式提及 tinymce 的 10 个 Vue/TS 消费者文本检索，仅发现 `DeRichTextView.vue` 第 221 行具有 Editor 的直接 remove 清理调用。检索范围与各文件摘要保存在 `tinymce-callsite-search-r001.json`，XPack 与动态反射调用保持未核。

后续修复需保留现有 first-party 清理项、同 scope 预算、未知状态及错误报告。Manager 正常返回或查不到登记只贡献 api_returned。Manager 的 RemoveEditor 事件在去登记之后、Editor.remove 之前发生，事件异常可以留下 Editor 尚未进入而登记已去除的状态，仍须 partial_unknown。原 direct 路径与 Manager 路径的事件顺序存在差异，下一版 observer 与资源定向验证应覆盖该差异。

Manager.get 按 id 检查，removeEditorFromList 按对象过滤。tinymceId 由 element.id、suffixId 和 showPosition 拼接，本轮未证明所有旧新实例永不共用 id。后续需要在原相关替换场景绑定 editor/manager 身份。该证据限制不妨碍准备上述有界修复，生产效果仍待匹配版本的真实 SFC、资源定向和独立验收。

## 四项裁决与下一入口

1. 原合同上下文支持 owned item 的有界预算。未限定的原句与冻结全 API 谓词存在广义读法，当前正式失败仍须保留。
2. 当前证据支持 rich:sdk 自身只执行一次并保留未知。第二个 Editor 入口可由独立框架卸载产生，正常 direct 路径还可产生内部 depth2 递归。
3. double 的差异影响框架代表性。真实 Manager 路径下首 save 异常仍支持第二次 Editor 进入，差异没有消除原全 API 失败。
4. 下一入口为有界 first-party Manager 公共入口修复与匹配 observer。正式观察保留原 expected、API 总数，同时记录 owned scope/item、对象身份、phase、Editor/Manager depth、guard、返回与异常。每个未知项仍独立保留。

本轮原 24CR、11QAC、七 Session、89case、733trace、147slot、51fixture 和 10/24、QAC-02 关闭集合保持。未执行完整 733 轨迹，未签发生产准入，未更新任何关闭状态。本 lane 的服务与后台进程均未启动，运行命令均已退出，自有临时树的清理结果见 `cleanup-r001.json`。
