# 私有冷启动首片实际候选交接

本lane只编写合同四源码和一次私有准备；真正Playwright→Java宿主执行者为/root，采用execution-request唯一固定argv/env/cwd及0077。root-host-execution-receipt记录10:44:16.454557Z至10:44:25.490858Z，标准CLI exit0，session4250已结束。根目录及失败/部分初始化证据保留；没有重跑、改四源码/配置、打开浏览器、CSV或业务保存。

标准request-only案例expected1、skipped0、unexpected0、flaky0、global errors0。显式/model为200且desktop=true，/user/info为200且字符串id/oid与当前社区桩一致；spec只保留状态/布尔，未记录完整body/token/header。标准webServer另有/model就绪轮询，不能把这说成整个运行只有2个HTTP请求。worker实测umask0077；准备与实际所有29目录700、31文件600。双配置26键＋两个省略秘密策略完整28项保持，新随机H2身份/口令与应用生成秘密只私有。

实际Java日志PID36691、desktop profile、Tomcat18347和Spring Started可见。新H2元库meta.mv.db、私有JCache7文件、日志与11个正常初始化资源图片出现。组2的2.40/2.41/2.42迁移成功；组1/3明确没有SqlBlock，不写成三组都已执行成功。元库行未直接查询，迁移状态以日志和新文件关联为上限。

必须保留部分失败：stdout430 JsonUtil拒绝file:参数（H2.jdbc序列化），482 DataSourceInitStartListener捕获toJSONString返回null导致的NPE。HTTP仍可通过，不能因此把完整私有引擎记ready。engine目录空是观察事实；initSimpleEngine主要保存引擎记录，本身不必然立刻产生物理文件，所以不能单凭目录空判失败，未就绪依据实际初始化ERROR。未改安全policy、配置或产品；后续仅由root另卡判断恢复。

停止证据分层：标准stderr39/40分别是10:44:25.214Z Terminating及.480Z Terminated；应用stdout有graceful shutdown、JPA关闭、Hikari关闭。真实Java实际退出code和signal没有被标准日志暴露，均null/Unknown，不能从CLI0或Node toy倒填，不自签expected-stop已验证。未观察强杀也不等于证明无强杀。

root原命名含during-run的lsof文件实际在CLI完成后采样，其更正说明已绑定；它只证明停止后单时点工具可见域无18347监听，运行中OS监听PID归属not observed。本lane后采lsof同样为空；子laneps被沙箱拒绝不当成PID不存在。root另行宿主ps -p36691 -o pid= exit1且输出空，支持停止后该有限PID未见，不推整个进程组或退出code/signal。

Jar/source/SDK/旧包/原始证据和四源码均SHA保持，完整四源diff及原始标准报告/日志refs可读。凭据仅存在/一致布尔和mode，不输出其值或摘要；raw应用日志可能含任务配置，保留600私有，不公开归档。没有trace/HAR/截图/视频。没有证明OS全网/全IO封闭。

本包是请求冷启动通过、引擎初始化部分失败、实际Java退出见证Unknown的有界候选，待独立核验。身份fixture/真实权限、CSV/当前前端/业务save/56家族/QAC08/DEV49/S053及完整Goal余项保持。原24CR/11QAC/7Sessions、20/24、CR21–24开放、S052 doing、S053 todo及延期不变；不关闭任何CR/Session/Goal。
