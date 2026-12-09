# R4 浏览器语言设置方案独立预审

**方案有界通过（`PASS_BOUNDED_R4_LOCALE_FIXTURE_DESIGN`），阻断0、非阻断0、待答问题0。** 可以据此形成一张准确的源码修改卡；入口判断为 `READY_TO_FORM_SOURCE_ONLY_ADMISSION`，本报告本身不授予源码、准备或运行准入。

本轮评估的是：明确使用成熟 Playwright 的中文语言选项，避免测试环境依赖默认浏览器语言；原身份检查和网络失败标准保持。R3 真实登录及新 context 恢复是已记录的中间成果，但 FI01 仍因8次活动请求取消失败，FI02跳过。R4不把这些取消豁免，也不把以后可能通过倒推成R3原因已确定。

## 实际核对与依据

- card按canonical SHA `8cfd5d8f28b0082473c4f68d2651f8b19dff5f201655f54d21f307bffabd59af`复验通过；context验证exit0。17个card来源逐SHA核合，Design handoff三项SHA/bytes和当前四维护源均匹配。
- 原30个合同活动leaf与manifest两个活动leaf逐指针核为run-r003→run-r004；源码输出域为builder-output-r004。旧diagnostic_recovery_r003迁移说明明确保留为历史，当前迁移由locale_fixture_r004.migration声明。manifest其余原字段逐对象保持；2411源码/137直接依赖/1127包条目/46scope/139 optimizer与原frozen_cases不变。没有全扫已核5994输入或重复旧矩阵。
- R1/R2/Jar/metadata历史引用与原R3诊断块保持，新增R3 root回执摘要准确；`run-r004`当前不存在。原auth/cache/state、HTTP、网络零失败、公开生命周期及秘密边界未放宽；原24CR/11QAC/7Sessions、20/24及剩余责任保持。
- 已装Playwright三个包均1.65.1。Test的 `lib/index.js:122` 将组合选项中未显式指定的键传入手动newContext；默认locale于247为en-US，coreBundle.js:64799调用该hook。故config.use.locale也可传播。显式newContext.locale是调用点上更直接的环境声明，不是框架缺乏继承能力。
- 公开产品源码支持：locale store初值来自缓存或navigator.language；user.setUser在用户语言不同时可能reload；社区user/info默认zh-CN但可被cache覆盖。该链只支持候选环境选择，不能证明R3实际navigator/user语言或8取消的时序、原因。

## 源码入口的具体条件

同一个guardedContext承接FI01、FI02空context和FI01恢复context，在此传显式zh-CN即可，不需要新框架或重复在config设定。保留原storageState及serviceWorkers选项。原bootstrap完成后只读navigator.language并返回布尔，空context和恢复context分别记录；false按现有外层错误路径失败。该检查不读取Store/cache/用户身份、不增加认证请求，不改16键ready表达式、短路读取和已通过的B01修复。

后续少量验证足够针对该改动：从真实guardedContext片段检查空与恢复选项传递；真实原生布尔回调的真/假和失败传播；原网络断言、事件计数、bootstrap、realLogin、close及config的精确不变比较；三语法和无动作loadDesign。当前这些属于源码卡的验证条件，**本预审没有执行未来源码控制，也没有加载整个spec或注册测试。** 不需要重跑296/754/1007来证明本设计。

## 未观察项与下一步

本轮全部预声明设计维度已核完，当前输入未发现同类阻断残余。实际R3语言/reload因果、新R4源码、准备、绑定和两项FI运行结果均未观察；生产库、真实权限、CSV/业务链、Java raw及全进程组仍不在本结论内。这些限制影响验收结论，不能由设计通过代替。

root可另形成准确source-only卡/admission，独立Builder只修改四维护源内的已声明薄增量；源码独立核通过后，前端/backend分别准确准备、统一核实际request/collector，最后按双摘要另行准入一次新冷运行。原R1-R3失败保持，未关闭CR、Session或Goal。

Reviewer仅写本目录三件后停写。一次只读README查看误用了artifact目录，工具报文件不存在；已改读实际源码README，没有写入或改变任何候选。这是Reviewer读取路径纠正，不是Design问题。

收束前按root提供的新证据trigger补读R3实际独立报告（SHA `ca9ded48…`）：证据核通过与FI仍未通过分列，语言与storageState限制及最薄locale候选与本Design一致；未重复读取raw或5994准备输入。
