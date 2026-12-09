# run-r002 最小配置恢复实际候选交接

本lane只维护prepare/spec/README，Playwright config原字节保持。prepare必须显式合同path与SHA，无旧fallback；缺输入/错SHA拒绝，有效import不自动prepare。一次新root准备后，由/root宿主按execution-request唯一标准CLI运行，session64478已exit0，01:15:21.639479Z至01:15:29.978457Z；作者与执行者分列，没有重试。

四源前像/后像快照和完整before→after diff可还原，原首轮完整/dev/null patch、31个文件（含原DB/配置/凭据/raw）聚合字节指纹及旧候选/独立报告保持，首轮partial没有被改写。当前所有其它3225保护refs、固定Jar/Java/Node/CLI保持。本轮只将新配置engine URL由jdbc:h2:file:/...改为已有合法jdbc:h2:/...，metadata仍file:，其它路径reroot；不改生产guard、SDK/Jar/POM。

API case：标准expected1、skipped0、unexpected0、flaky0、global errors0；/model为200true，/user/info为200且社区id/oid字符串检查通过，/engine/getEngine为200/业务成功/id非空字符串/type=h2。engine轮询用标准expect.poll最多10秒，只输出布尔，不存configuration、真实id、完整body/header或秘密。标准webServer还有/model就绪轮询，不能说整个运行只有3次HTTP请求。无browser/CSV/save/validate。

环境Gate单列为观察通过候选：完整标准stdout及info/error日志窗口未见原JsonUtil H2 file:拒绝、DataSourceInitStartListener初始化ERROR或Fail to init engine connection；三日志ERROR行均0，error.log为空。真实引擎记录响应结合这些日志支持本片就绪，不靠CLI0或物理目录单一判据。元库meta.mv.db及engine/data.mv.db实际出现，私有JCache7文件、日志目录、29个目录全700和21个文件全600；data资源目录存在但本轮文件数0，不继承首轮11图片或未来fixture作为本轮事实。组2的2.40/2.41/2.42迁移日志成功，组1/3无SqlBlock；未直接查询迁移表行或运行完整业务query。

双配置26键＋两个省略秘密策略覆盖完整28项，静态值与新policy一致；新随机H2账号/密码与{}秘密由应用正常初始化，报告只给存在/非空/一致布尔与mode，不输出值或个别秘密文件摘要。实际worker umask0077，未录trace/HAR/截图/视频；raw日志仅0600私有保留，不公开归档。

停止层保持Unknown：应用日志PID73601、desktop及Tomcat18347可见；标准stderr36/37显示Terminating于01:15:29.718Z、Terminated于.965Z，应用有graceful/JPA/Hikari shutdown。真实Java raw code/signal仍null/Unknown，不从CLI0/监听消失/toy补值，不关闭CR22。root12个lsof样本实际01:16:11–17，全晚于CLI结束，仅停止后工具可见域无监听；没有运行中OS监听owner样本，也没有额外ps73601采样，有限PID和完整进程组状态不填不存在。未观察强杀不等于证明无强杀。

本包是配置恢复后的有界私有环境就绪候选，待另一独立Validator核实际。它不代表身份fixture、真实权限、CSV/前端/业务save/56家族或Goal完成，也不证明OS全部IO/网络封闭。原24CR/11QAC/7Sessions、20/24、CR21–24开放、S052 doing、S053 todo、S041/S046延期及原分母保持。交回root后停写，不再更改源码/配置/原始证据或运行。
