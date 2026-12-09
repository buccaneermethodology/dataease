# 私有H2与fixture设计交接

仅Design候选，未实现/启动/构建/联网安装；源码/配置仅白名单结构与摘要，未读用户profile/实际配置/旧Token/XPack实现。接收端validate/render已通过。scope要求的PRIVATE-PATHS/LOCAL-IDENTITY/OWNED-FIXTURE/FROZEN-ORACLE/MINIMAL-ENTRY均在design.md和machine contract逐项落地，不自报环境ready。

优先切片为4个private-runtime源+一个新私有run目录的“request-only冷启动”：依赖另一lane当前source-build产物，标准webServer管理Java，不使用旧Jar，不造manager；先核路径/迁移/身份与标准停止，再进正常CSV fixture。所有产物/Java/port占位必须在未来card绑定，当前不是可直接执行的准入。

两个重要兼容点须在独立预审中明确处理：

- desktop自动路由可无token，但DEV session要求token/time与Store/cache一致。设计使用真实localLogin、既有加密协议与成熟web-storage-cache序列化的标准auth storageState作为setup候选；不伪造Token/model/uid，不写Store替代UI。先新context实际观察，不可用则保留失败。
- 固定Node toy的退出码策略不能套Java。标准webServer仍唯一stop owner；真实Java code143/signal null等仅在实际stop intent/身份/exit/日志/监听关联可见时按新冻结窄策略处理。实际不可见则Unknown，不反推、不回改旧27toy、不自建信号平台。

原CSV普通UI导入→Excel数据源正常save/引擎提取→单表dataset/实际字段目录→新dashboard及UI native全树路径已核。必须回读新ID/dataeaseName/类型/30行与6761/5093，不直接使用旧ID或反推数据；第一次UI正常请求中mode/type/ID形态仍需观察。findById MAIN_EDIT可触发snapshot写入，基线读必须按原保存语义选择。

原gauge1/1、history0、save-failure1/0三个业务身份与恢复预期保持；setup单独完整记账，业务仍真实UI。原56/DEV49/真实权限/Provider/S053和24CR/11QAC/7Sessions/20保持，不默认全量56UI，不关闭任何CR/Session/Goal。已通过smoke与Node toy原件不改；smoke保护引用口径为3786记录/3785不同路径。

请root交另一独立Reviewer预审，按上述兼容点与最小首片准入检查，勿把未来运行尚未出现等同当前设计失败；真实来源/动作冲突则集中列阻断。不触当前source-build Design写域。

## 交付摘要

- `design.md`：`27970e715acfc7cb6ad40e8796046f00c92dede38d649c5ef1fd3af3625eb23e`
- `completion-contract.json`：`da96271c302fdb5fce778e36808118120791326d2433df79292dfeec68165259`
- `input-manifest.json`：`8ace74182db32e663a2922dca690a6d04bd467717db61b95cde653eb57ba343e`
