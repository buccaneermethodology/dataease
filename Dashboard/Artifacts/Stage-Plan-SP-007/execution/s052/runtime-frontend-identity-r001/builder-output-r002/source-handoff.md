# R2四维护源：source-only候选交接

当前仅源码候选与允许的静态自核已交，待独立源码Delta。先完整保留四源修前字节、SHA与原untracked状态，再落本轮delta；after四源、complete-diff.patch及从空文件到当前源码的累计完整diff均在本目录。原R1 source-manifest/diff与实际partial报告只作冻结来源，未回写。playwright.config.mjs无必要改动，字节SHA9c8b90…保持。

prepare只切换当前已审R2 design/manifest（b3d689…/853873…），新增139项与冻结metadata/manifest/typed overlay一致性检查。原wrapperSource全文保持，仍由Vite成熟mergeConfig继承common8并追加139，不自建resolver/loader、不建空extensions、保留原G2 optimizer和插件政策。全部活动路径消费当前R2数据，原R1 metadata只作已审历史候选引用。

spec新增实际resolved optimizer.noDiscovery及完整include数组一致guard，静态预期为147项/140个不同字面项；真正Vite resolved尚未执行。原ownPassword/startupLogGate/backendReadiness/guardedContext/assertNetwork/closeContext/bootstrap/realLogin全文与before相同；FI01/FI02的实际加密/login/useCache、storageState、新context Store消费、精确错口令/HTTP计数及零网络失败断言保持。新增primaryFailureKind只输出已审固定枚举；原catch仍not_ready并抛固定错误，不保存raw异常/动态name或秘密，不补写R1原因。

实际允许检查：3个Node --check、无动作import、--check-inputs（2411源/137直接metadata/1127包/46scope）全通过；3个缺失/错格式/错路径binding反控均按固定错误拒绝；10个只提取诊断函数的纯控制通过，任意marker文本不能进入输出。没有import整个spec或注册/运行tests。原wrapper及关键行为函数字节不变、Java8源SHA保持、UTF8/行尾空白核合。准确命令和实际stdout/exit在static-checks.json。

没有运行prepare或创建R2任何phase/controls/包链接/backend/config/secret/DB；没有Vite/Chrome/Java/Playwright CLI/网络/信号。当前run-r002实际仍不存在。没有重跑1007/754/296或扩全包/历史保全矩阵。139是候选闭包，不证明新冷运行能完成两条身份路径；Vite6.4.3实验性公开选项、R1原异常因果与本FI Java raw/OS/全资源边界继续保留。

README已激活R2并保留R1事实：FI01 real_module_login失败、登录POST0、FI02 skipped；scanner错误/reload为观察，HMR因果未确认。独立单Java四轨迹不能代签本FI caller。

下一步root交原Reviewer独立源码Delta，只有源码独立通过后，另发一次新前端准备准入；之后backend准备、实际派生wrapper/binding/request/collector及双摘要运行均另准入。本次没有未来绑定/源码摘要预签。原24CR/11QAC/7Sessions、20/24、CR22 open、S052 doing、S053 todo、三个业务oracle及延期义务保持。本lane六件交齐后停写等待followup。

