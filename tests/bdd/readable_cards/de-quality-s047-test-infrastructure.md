# S047：可信测试入口、污染检出与隔离清理

权威范围是 `Dashboard/Artifacts/Stage-Plan-SP-007/execution/s047/cases-r003.json` 的21个案例和 `inventory-r003.json` 的原56个源码归属；本卡是人类阅读投影，不是第二套通过判定。执行入口为 `core/core-frontend/tests/quality/run.mjs`，类型由 `check-types.mjs` 真正调用TypeScript编译器。

## 纯模块与类型

给定实际单选纯helper及其失败输入，当调用真实导出，则失败输出、输入不变及请求/Store/snapshot的实际观察分别成立；当仅在内存源中加入上述三类副作用，各自必须被同一检查拒绝。fixture.expected计数只属于fixture schema检查，不替代行为观察。此见证只覆盖该纯模块的有限依赖/全局端口，不证明真实Pinia或组件副作用。

给定除品牌外完全合法的输入，当TypeScript编译正例、仅缺snapshot或binding品牌的两个负例，则正例合法、负例分别拒绝；当只移除目标品牌约束时，只对应的expect-error失效，无关形态约束仍有效。Node原生TS执行不属于类型检查，也不证明运行认证或真实权限。

## 两套组件harness

给定observation或paste harness，当正常运行、import/load失败、mount中途失败或单个cleanup抛错，则原断言仍执行或原失败被保留，已登记实例逐项卸载，本轮定时器取消，原全局descriptor恢复、原不存在属性删除，唯一临时目录移除。必须在同一JavaScript进程中读回恢复状态，不能以子进程退出代替。

给定同一harness的两个独立进程并发运行，当两者生成和删除bundle，则各自仅操作自己的临时目录，均不覆盖或误删另一方文件。给定未声明的mock import，当构建实际SFC，则明确失败，不以空对象或通配替身掩盖。

## 清单、失败传播与重放

给定冻结原清单，当运行默认suite，则49个当前Node入口与1个类型入口各到达一次，再执行2个新增基础设施检查；原4个browser源、1个support模块、1个原S044 deferred入口保留独立归属。picture的版本化当前入口不得仅因文件名含revision而漏跑；owner入口使用实际支持的显式green参数。

给定缺fixture、依赖、错误参数、清单遗漏/换序或子入口非零，当运行suite，则总入口非零并保留逐项结果，不能用末项成功覆盖先前失败；其他可执行项仍继续记录。历史RED/错误参数非零不得混为当前通过或可信产品RED。

给定完整候选源码/fixture字节及显式预备依赖，当从独立目录重放，则源码和fixture来自候选包本身，不偷用原工作区。已有地图Java/runner目前ignored未跟踪，须由完整候选提供实际字节；jar/classes是明确预备产物，不能称干净检出自带。

## 声明边界

本卡不宣称独立Validation、S047、整个Goal、真实浏览器、DEV49产品链路、生产数据库或真实权限通过。结果以当次实际日志及独立审阅为准；原延期、失败预算及全部24项/11QAC仍保留。S047没有修改生产实现。
