# 共享 renderer 工厂接口增补

`createRendererHarness({storeHarness, fixture, binding, key, options = {}})` 从 `resource-harness.mjs` 导出。storeHarness 必须是主 lane `createStoreHarness` 的返回对象。Vue 从其 api 使用，Store 使用其 dv/snapshot/user，禁止独立 Store 替身。fixture 是冻结纯物化对象，binding 是调用者创建的 `{current: api.shallowRef({phase:'candidate',view,element})}`，key 是 suffixId。

返回 `{component, prepare, unmount, observations, source_refs, binding, host, snapshot}`。component 是原 SFC 已挂载实例，含原 public prepareFilterPaste。prepare(input,isCurrent) 转交 component.prepareFilterPaste(input,binding,isCurrent)。unmount 通过已登记到 storeHarness.scope 的 app 执行，幂等性由 scope 保证。observations 为事件、SDK seam 调用与本地DOM记录，source_refs 逐实际读取源码绑定 path/sha256，snapshot 只读当前内部资源引用。

调用示例为 `const renderer = await createRendererHarness({storeHarness:h,fixture,binding,key:node.key})`，然后将 renderer.component 交原 wrapper。主 scope 在 finally 统一清理所有登记 app、timer、descriptor 与 tmpdir。工厂失败也由主 finally 的 h.cleanup(primary) 回收。

原 runResourceTrace(trace,fixture,registry)、runC2Trace(mapping,registry) 兼容签名继续有效。本增补授权仅涉及已有资源测试支持写域。

## 同步挂载与CLI兼容增补

`options.deferMount=true` 时工厂返回 `{definition,mount,source_refs}`。await工厂发生在原wrapper接收操作之前。`mount({binding,key})`同步挂载并返回上述已挂载接口，真实wrapper可在它原有的Vue nextTick之前安装renderer。新的binding只补冻结物化对象未声明的BASE/原UiC234缺省字段。prepare在query response缺省键上补SDK所需fields/sourceFields/data/tableRow/series，并将补充键写入observations.hydration。input.kind为local时保持输入并直接转交原prepare。

`runC2Trace(trace,registry)`接受带parameters的整条现行trace，`runC2Trace(mapping,registry)`继续支持50映射项并逐其current_trace_ids顺序执行。CLI无参数执行50映射的86条现行trace，只选择有historical_case_id的轨迹。stdout为单JSON对象，任执行错误或业务谓词失败退出1。原4条owner40/shape7/evolution9/c2-current50回归保护由主lane调度，不混入86分母。
