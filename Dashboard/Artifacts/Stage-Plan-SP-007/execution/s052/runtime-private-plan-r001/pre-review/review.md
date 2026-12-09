# PRIVATE-H2、社区身份与CSV准备：首轮独立设计预审

**Design Freeze Validity = PASS_WITH_MINOR_FIX（设计范围和行为边界通过，附一处标准配置键名小修）；Implementation Entry Readiness = NOT_ADMITTED_PENDING_EXACT_RUNTIME_BINDINGS_AND_STANDARD_CONFIG_KEY_MAPPING（尚未发实际启动准入，须绑定新产物、Java、端口、目录和标准配置）。** 阻断0、非阻断1。新Jar或未来GREEN尚未出现是启动前置，不被判作当前Design失败。

这份设计的实际用途是：先用一个全新私有目录冷启动当前源码构建的社区desktop后端，只观察路径、迁移、身份及标准停止；之后再用正常登录与产品UI准备原CSV及独立资源，最后才运行原三个业务场景。它不把桌面自动进入、端口ready、截图或正常CLI当产品验收。原24CR/11QAC/7Sessions、20/24、S041–S046和S053责任保持；已接收smoke和并行退出候选均不重开。

独立审查者 `/root/s052_smoke_independent_validation`，没有编写这份Design。已接收端validate/render新card，canonical SHA `b11f73e5f92bd86128acec8dddf4e1238ab9387fab7051504b53364f1be0743d`，context校验通过。没有实现、构建、联网安装、启动浏览器/server/产品，未触并行Maven写域。

## Read Manifest与确定性一致性

完整Read Manifest、设计四件摘要、全部来源摘要及逐case绑定见bindings.json。沿用当前已读AGENTS/SGE原Goal、24项/QAC09/Stage Plan和现态责任边界，新增读取本scope/card/context、Design四件、72项必要公共源码/配置的白名单结构及摘要、原种子四件、三个冻结场景expected/action_contract与原source，扩读标准Playwright锁版webServer/HTTP可用性及必要核心调用方。72来源和required/seed/frozen refs当前SHA均匹配。

源码/配置只核必要键与逻辑，配置密码、AES/IV/secret等字面量不进入产物；没有读用户实际配置/profile/env/rc/settings/旧Token、业务DB或XPack专有实现。大seed SQL只核初始化方法和写作用途，不归档其全文。不变源码摘要一致不声称全产品语义重审。

三场景expected与action_contract canonical SHA独立重算全部匹配；原三source SHA亦匹配。CSV按UTF8 BOM正确读为30行/19列，与原Source/Oracle/Plan的两条件含义一致；amount>200并且shop六枚举得14行6761，>500同枚举得8行5093。单独阈值不是该oracle，实际产品导入和API聚合仍not_run。

## 全部预声明维度的独立裁定

| 维度 | 当前真实来源/Design观察 | 裁定与边界 |
| --- | --- | --- |
| 两配置读取链 | ConfigUtils.java按JVM user.home拼opt/dataease3.0/config/application.yml，缺失会静默fallback；EhCache initializer和StaticResourceConstants分别取cache/data，desktop Excel与report另取固定配置。设计同时写固定文件和显式Spring override，单一desktop、classpath与后置file位置清楚 | 28映射和4个双写键覆盖当前两链；启动后必须核实际目录，不仅相信yml |
| tmp/H2/cache/log | CoreApplication硬写java.io.tmpdir=null；设计P/work+work/null而不假称-Dtmp覆盖；H2 metadata/engine分文件不AUTO_SERVER；EngineManage从Spring取引擎用户名/密码；Ehcache persistence取系统属性；logback读取logging.file.path | 路径方案有源码支持；H2/JPA/迁移兼容仍待冷启动，不构成Design blocker |
| 资源/凭据/副作用 | data派生map/map-origin/geo/appearance/report/plugin/i18n/front与Spring font/driver/custom/static/export/i18n各指P；substitule/share-secret预建{}0600、目录0700，核心代码原位生成新秘密；InitSql groups1/2/3、CoreDataInit、ApplicationReady、template parse/visualization init、engine/调度都有写行为 | 设计没有把desktop说成无写启动；仅新空私有库，保留实际失败/日志/文件回读；不搬真实元数据/连接 |
| Spring/环境与后台目标 | 显式CLI profile/config location、私有user.home、env -i排除继承的Spring/JVM环境；source模板没有设置default-pwd/default-link-pwd，省略后可走当前新生成分支 | 设计不承诺OS级禁网；默认设置可能含外部URL不等于已外连，实际可见非自有连接停止并记录；不因未跑而伪称已隔离 |
| 最小首片与框架复用 | 4拟新增源，prepare仅写固定配置/目录；标准webServer唯一Java启停owner，request-only、无browser/CSV/业务save；新产物/Java/port明确null待绑 | 保持最小实施梯度；没有新manager/platform或默认56UI全跑 |
| 实际应用身份 | 标准isURLAvailable接受200≤status<404，故403或单一/model不能证明应用身份；设计另要求/model=true、核心userinfo、本次spawn/绑定Jar/实际listener/新文件与迁移关联 | 下一card必须落实已有归属观察，不能复用现有端口/旧Jar；标准webServer私有process handle不被当公开身份API |
| Java停止 | 锁版webServer私有launchedProcess被group SIGTERM，close等待与timeout处理；onExit(code)主要用于启动早退竞争，标准报告不保证提供ready后code/signal与stop intent细节 | 设计明确真实143/信号需本次stop前后关系，早退/强杀不当expected；不可见就null/Unknown，CLI0及Node toy不能补值。允许首片只产启动事实和停止未知，不新增无限证明或第二stop owner |
| 正常社区身份 | conditional loginServer、真实dekey/localLogin签名token/exp0与user/info id1/oid1有公共核心实现；permission.desktop可无token，setUser沿cache；DEV readIdentity要求uid/oid/token/time与Store/cache一致 | 编辑器可达与DEV会话可用分开。真实API登录后以已装web-storage-cache序列化真实token/exp/time，再标准storageState的新origin/bootstrap取uid/oid，属于正常身份setup候选，无伪造JWT/Store/model |
| 身份未知与秘密 | 设计没有承诺后台request uid已有证据，CSV save实际调用V3UserUtil依赖必须运行观察；auth-state/新口令仅私有0600，不入报告/trace/HAR | 正常请求失败保持失败，不改鉴权默认放行；真实权限仍延期 |
| CSV/DTO/API/目录 | uploadFile接受csv与file/id/editType；ExcelDetail清data/jsonArray后Base64 sheets；DatasourceServer createEngineTable/extract；DatasetTree/create与tableField、union/currentDs/currentDsFields/allFields、字段listEncode及CalculateFields解码均吻合 | 上传成功不替引擎落数据；新ID/字段名/类型和合法mode/type/临时ID从真实UI/目录取得，不照抄历史ID、不猜DTO |
| native树/读写/分账 | FilterTreeObj/items/default/null/enum/axis完整保留，原UI建树；MAIN_EDIT可dvSnapshotRecover写库，设计显式区分last_saved/镜像及重开 | setup/业务/环境回收三者分账，业务窗口不能藏额外save；独占资源及真实全树聚合先验 |
| 三原oracle | gauge1/1正常保存后500/5093与空clipboard；history0并绑定动作前实际last_saved，退出拒草稿后同资源/type/全树相等；save-failure单次发送前abort1/0、800ms观察、bubble200重开/全树不变 | 方向、预期与恢复互不拼接；不由non_normative_provenance生成运行输入；固定摘要未漂移 |

## 唯一发现与要求

**S052-PRIVATE-PRE1-N01，non-blocking cleanup**：completion-contract的`/start_template/webServer/timeout_ms`和`/start_template/webServer/gracefulShutdown/timeout_ms`是自定义描述键；实际锁版框架消费`webServer.timeout`和`gracefulShutdown.timeout`，不是`timeout_ms`。当前文字已明确180秒/10秒，尚无实际配置，故不判行为失败。须在Design修订或下一精确Builder卡明确映射为`timeout:180000`与`gracefulShutdown:{signal:'SIGTERM',timeout:10000}`，避免字面照抄导致框架默认60秒/关闭等待0。修正只落实既定时间语义，无需改变oracle、数据写入、停止owner或新增矩阵；做确定性短查即可，不重开完整Design基线。

阻断0、questions0。该同类问题的两处已集中列齐；未发现其它已知oracle/authority/数据写入冲突。无需新增平台或扩大实现范围。

## Design Freeze与实际runtime前置分列

Design在原authority下范围完整、负例与未知明确，具有最小首片、后续身份/fixture/业务梯度，稳定产品真源没有被Dashboard候选替代。单行压缩为“私有环境已ready”或“Java正常停止已通过”均会超过本Design，禁止如此使用。本片为Dashboard-only设计证据，没有新增canonical KB law或CR/Session关闭。

实际启动前仍必须：另一lane的新Jar/SDK/相关前端来源receipt及摘要；精确Java21绝对路径和身份；新0700非symlink任务root、端口与完整命令；双配置和凭据权限/新空库的准确写面；标准timeout键名；独立Builder card/admission与实际topology/action/target全部匹配。入口应先核这些实际输入，不拿旧Jar或同名产物补空值。原任务已授权必要操作，不因这些计划内前置重复请求业务许可。

首次运行才会观察H2迁移、实际写目录/调度目标、spawn/listener归属及标准stop可见性；不可见的exit code/signal/stop时序保持Unknown，不能把未出现的未来GREEN当本次Design缺陷。正常身份、CSV导入、字段/合法图表与三业务结果按各自小准入继续；其runtime结果未验，不被本预审代签。既有56/DEV49/Provider/真实权限/S053及最终Stop Gate责任继续保留。

本轮只写pre-review/review.md、findings.json、bindings.json。后续集中处理N01及实际绑定，短查合格后可准备request-only冷启动首片准入；不因此自动授权或声称已启动。
