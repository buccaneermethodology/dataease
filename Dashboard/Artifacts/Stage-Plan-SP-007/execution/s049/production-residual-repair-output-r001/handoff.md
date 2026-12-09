# S049 生产残余修复 r004 交接

本轮承接独立 renderer 残余 findings 与 S2/Rich 活动字段补充，已经形成生产 r004 候选。当前状态为候选交接，完整匹配运行、147 槽位核对与独立 Validation 由 root 继续。原 24 CR、11 QAC、七 Session、89 case、733 trace、147 slot、51 fixture 及原 10/24 CR 与 QAC-02 关闭集合保持。

## 活动准入与写域

package-r003/card.json 的 SHA-256 为 `e5fefb26248c2b28f8d3ae7902696aea95a5867d75db68042f633775016a3e61`。本轮在接续时再次复验 card 与 production-residual-repair-r001-admission-r003.json，action builder、target repo://dataease/SP-007/S049/production 均通过。

八路径上界实际修改七条。`mvp-chart-filter-paste.ts` 现有 `dispose(): CleanupReport | void` 已覆盖所需返回契约，源码保持。本轮所有生产差异相对于冻结 r003 工作树原件生成。旧 S047/S048 与此前 S049 源改动一并保留在完整源归档中。

## 实际生产修改

- coordinator 在每条 `PreparedPasteWrite` 增加可选 `canRestore`，补偿按条目真实 owner 判断。前向仍使用原 root 检查，文档与 Store 字段继续用原 root 资格，wrapper 私有字段使用实际 node、操作和 renderer 归属。原同键外写观察、ABA 保护、当前值等于本次 next、补偿每项一次及错误分列继续。
- wrapper 同步 watcher 在匹配未退役节点实际存在时同步 component，保留存在节点重绑定和真实 undefined 卸载语义。不存在匹配节点时保持 W17 已恢复值。`retired` 先失活候选，传给 renderer 的实际 `isCurrent` 回调立即为 false。
- cleanup 用实际 handle 对象为 WeakMap key 保持同一有限预算。已知 helper 表达式调用前故障可进入唯一最终轮，最多两轮。handle 已进入并抛错时保留 partial_unknown。正常返回的子 CleanupReport 中，仅尚未终态的第一方项推进原 scope，SDK unknown 项由子 scope 保持。外层调用终结和子资源完成在报告中分列。终结时清除 invoke thunk 与监听闭包。
- wrapper 与 Thin 的 late/stale 入口共享上述真实 handle 预算。重复、父子卸载与重入沿同对象记录，后继 handle 保持独立预算。wrapper 在外层终结后按同身份清除 node.handle，并将旧节点报告放入原 adoption.cleanupReports。
- picture 首次捕获 cancel、carousel 与 refresh 后 detach 活动字段。S2 同样处理 timer、scrollTimer 与 resizeObserver，并增加所需局部可空类型。Rich 在原创建时捕获 timer 的 scope 上 detach paragraphTimer。释放闭包继续持有捕获的旧身份，后继字段由控制运行核对。原 Tiny 公共 Manager API 改动保持。

## 实际验证结果

- 冻结 observer 测试 r002 与当前完整 2334 生产源码在隔离树执行原 86 条轨迹。U02 为 24/24，OWNER-FOREIGN 为 10/10，U01 为 52/52，全部 execution ok、behavior pass，source_drift 为空。`regression-final-source-binding-r001.json` 逐 2334 摘要证明这次运行与最终 r004 源一致。
- U01 CLI 实际 exit1，overall 为 not_observed。所选 52 轨迹没有五类 vendor policy witness，policy_unobserved=5、policy_failures=0。该结果按实际保留，整体通过仍待 root 的完整匹配运行。
- 四条原固定反例首次定向均执行通过。最终 session-ABA 两条与 W16/W17 反例由上述 86 条最终源码运行再次覆盖。picture 在最终源码上另有真实 dispose 方法控制。
- 29 项核心模块自验通过，包含 owner mark、两种保存 ACK 顺序、新建 identity、unknown 保存事实及实际 Vue/Pinia。
- 11 项退休模块与实际 Thin prepare/retire/unmount callback 控制通过。覆盖调用前一次/持续失败、已进入 handle 的未知失败、子 report 资源续轮、SDK unknown 保持、重入、父子共享预算、同文字 ID 后继、reporter 抛错和 unmount 后 late-ready。
- 14 项实际组件方法与回调控制通过。包含 picture/S2/Rich 对象与数字句柄 detach、捕获值重试、后继 sentinel，实际 wrapper watcher 重绑定、undefined 卸载、缺失/退役节点保护、退役 isCurrent 与实际私有 owner 谓词，以及 coordinator 私有补偿、新根、外写、ABA、同键新 renderer 与原地新 nodes。
- 14 项实际 Rich/Tiny 方法控制通过，复用真实 Tiny Manager、Editor.remove、Tiny Vue unmount 函数与实际 Rich 清理方法。fixture 补充本轮 paragraphTimer 绑定，原 SDK unknown 与同 ID 后继边界保持。
- 22 个原 Goal 实际改动生产路径的 SFC compileScript/esbuild 语法和定向 ESLint 均 exit0。四入口 strict type graph exit0。owner type graph exit2，保留原 CryptoJS TS7016 与 delete TS2790 两处来源基线。全前端旧 TS6504 本轮未重跑。
- 22 路径 git diff --check exit0。无安装、应用/服务启动、业务数据库或 Git 写操作。

所有方法和 callback 控制都明确了受控 seam。完整 SFC 挂载、真实浏览器交互、SDK 初始化与堆内存测量尚未执行。对象 Timeout 与数字句柄的结果分别记录，浏览器内存效果保持待验证。

## 自验脚本修正记录

新增组件控制脚本第一次漏绑实际 S2 方法依赖 `myChart` 等变量，产生 ReferenceError。第二次将同键 ABA 在前向第一步触发的早停错误期待成 root 已变化，导致断言失败。两份错误日志保留在本轮输出中，之后仅修正输出内 fixture，最终 exit0。生产源码没有因这两处 fixture 错误发生改动。

## 归档与读回

完整生产归档为 `production-candidate-source-r004.tar.gz`，含 2334 源文件，SHA-256 为 `1c09b6dfe9a37dc497d7b18c35f81d24404aa763ed89d7e96ab7fb0ef0cf366e`，source fingerprint 为 `4b717ddd1ffdbd54fb89cff306e79db608cde0cd0dd2458f1893e0e061f5e719`。

`residual-repair-r001.diff` 是相对 r003 的最小差异，477 行。`candidate-full-r004.diff` 是相对原 Goal 生产写前工作树原件的完整差异，3233 行，原 28 路径中实际 22 条变化。候选清单、完整 source manifest、原十五件、三个旧生产归档、HEAD/index 与新输出摘要由 final-artifact-bindings 和 final-readback 逐项复验。

## root 后续动作

使用此完整生产 r004 与 observer Builder 最终冻结版本匹配执行，保留 U01 所选集 exit1 的原因及原失败历史。再逐原 147 slot 和全部声明 family 核对退役、释放、报告与未知边界，进入独立 Validation。S049-RR-F04 的 observer 身份纠正由其测试写域交付。CR/QAC 与 Session/Goal 的任何关闭继续由原独立程序判定。

本 Builder 在最终摘要读回后停写，五件及归档作为可复验交接输入。
