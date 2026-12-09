# G2 公共实例身份的兼容修复

root 在固定 r004 原53入口中实测 G2OWN-012 等案例失败。G2RenderScope 的 readonly instance 类型始终为 T，旧实现的数据属性保存 created.instance，当前 getter 却在 dispose 把私有 instance 清空后返回 undefined。主前端唯一生产消费者为 ChartComponentG2Plot，setup/render/afterRender、发布及resize使用该属性。旧方法与调用方契约需要保持，不能仅更改冻结断言。

新增允许 g2-render-attempt.ts 一条必要生产写路径，活动 package-r003 将当前五路径上界补为六路径，统一输出最终完整 r006。恢复 scope 数据属性 instance: created.instance，私有资源变量在SDK清理终态后仍可释放。public scope由外部消费者持有时保持原实例身份，其外部引用单列。内部父owner仍须清空 activeG2Scope，并让 createComponentCleanup 的 ownedScope/ownedMap 仅在首次capture块内由清理callback及终态reader持有，避免disposer外层长期保存对象。

保持 T、对象身份、Error[]返回契约、原SDK未知和有限清理预算。不得使用 WeakRef 或非空断言掩盖类型/运行不一致。核原23个helper和10个重入案例，原有限重试政策确需演进的历史事件断言须另列旧/新政策和来源，不能跳过案例或修改历史原件。

原五路径自有工作保持，所有旧候选与已派发provisional r005归档保留。最终 r006 相对r004的完整最小diff包含当前map对象身份修复及本兼容修复，另列provisional r005到r006的精确差异。原分母、独立验证与其它禁止事项继续。
