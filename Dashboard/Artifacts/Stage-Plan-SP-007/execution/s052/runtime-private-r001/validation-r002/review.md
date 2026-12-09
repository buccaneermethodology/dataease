# r002 配置恢复后私有环境：独立 Validation

**证据包一致性：PASS_BOUNDED_OBSERVATIONS（有界观察证据包通过）。运行验收：PASS_BOUNDED_PRIVATE_ENVIRONMENT_READINESS_JAVA_EXIT_UNKNOWN（本片私有环境就绪有界通过，真实 Java 终态仍未知）。** 当前合同内新阻断 0、非阻断缺陷 0。原 `S052-PRIVATE-COLD-START-VAL1-B01` 在新 run-r002 中可记为 `resolved_for_run_r002_by_config_only_adaptation`；首轮失败仍保持，不改写历史。此裁定可供后续最小身份 setup 设计及另一张匹配卡/准入使用，本报告不授权或执行该 setup。

本轮验证的是：只将 engine URL 适配到当前既有安全校验接受的形式，在新任务目录进行一次标准启动后，原 model/userinfo 和新增 engine 读取断言成立，完整运行日志未再出现原初始化错误。它不证明真实权限、独立身份 fixture、CSV、当前前端业务、保存重开、完整引擎查询、真实 Java 预期停止或产品完成。

独立 Reviewer 为 `/root/s052_webserver_api_pre_review`；实现作者为 `/root/s052_independent_builder`，宿主实际运行者为 `/root`，三者分列。唯一有效卡 canonical SHA 为 `d00b66bbd2fac8bbff85289f5de07aba4fd14d799751141284f1523f4cb2c5a9`，接收端 validate/render 与 context validate 通过。新运行因合同/输入/engine 断言变化建立 `full_baseline`，parent_snapshot_ref 为 null；首轮独立报告仍为必读历史基线。旧错误卡未作为入口。Builder 卡 canonical SHA `8f4b14cbb88df02eac2b056656219de8b6d570f63141779cbfba2b6e6f6231bd` 及 admission 的 builder action、实际 private-runtime target 复验通过。

本 lane 没有执行准备、服务、测试、构建、数据库或网络操作，没有修改作者材料；只写本目录的 review/findings/bindings 三件。没有读取 credential JSON 或 DB 内容，没有解析随机 H2 用户名/密码值、收集其单项摘要或输出完整配置。阅读日志时只输出白名单状态、行号及相关非秘密日志；保护性核验只计算允许文件的摘要。

## 完整合同维度

| 维度 | 独立核实结果与证据上限 |
| --- | --- |
| 源码 delta 与完整补丁 | 当前四源、四份 before/after 快照共 12 个引用的摘要/字节匹配。按 before→after 独立重建 unified diff，精确等于完整 complete-diff.patch。只有 prepare-owned-config.mjs、private-startup.spec.mjs、README.md 改变；playwright.config.mjs 字节保持。旧四源摘要与新 before 快照及首轮 source-manifest 一致，从首轮 /dev/null patch 恢复的四份内容也逐份等于 before 快照。 |
| 显式 binding 与 import | prepare 必须显式给绝对 binding path 和合法 SHA，核普通文件、非 symlink、真实 SHA 及合同内 path 一致性，无旧合同 fallback。缺输入/错误摘要静态 raw 分别出现约定拒绝 fingerprint；静态记录均 exit1/root_created=false，有效 import 记录 exit0/root_created=false 且 stdout/stderr 为空。源码末尾直接执行判断仍在，import 不调用 prepare。退出码和当时目录不存在是绑定执行记录的历史观察，本 lane 不重跑来制造新证据。 |
| 标准复用与准确执行 | 绑定 Jar、Java、Node、Playwright CLI 四件当前 SHA/字节均一致，未变 SDK/backend 语义沿首轮独立结果复用。标准 Playwright webServer 保持唯一启动/停止 owner、reuseExistingServer=false、1 worker、0 retry、180 秒启动/10 秒 graceful。execution-request argv/cwd 与 bound 合同一致，精确 env 仅 PATH、pw:webserver 和两个 binding 输入且不继承父环境；host receipt 绑定 request SHA。资料记录一次 prepare exit0、一次宿主 CLI exit0，没有重试记录；本 lane 未执行这些动作。 |
| 28 策略与最小变化 | 独立比较旧 policy 与新 policy 的全部 28 个 key/value，把旧路径 reroot 后只有 dataease.path.engine 的 file: 片段被删除；metadata 的 jdbc:h2:file: 保留，其余固定策略及原停止策略保持。新双配置各有 26 键，24 个非秘密固定值均精确匹配新 policy（port18347 覆盖模板），两个随机账号/密码行在值解析前跳过，两个默认秘密策略按合同省略。包括 ConfigUtils 固定读取所需键；两份非秘密固定值一致。 |
| 随机秘密与双配置上限 | 新随机凭据和初始两个 {} 文件有源码生成路径、准备记录及作者布尔支持；不冒称本 lane 直接读值证明随机性/非空或两个秘密文件内容正确。完整双配置字节相等引用同 buffer 写入实现、准备布尔及标准 config verifyPrepared 路径，本 lane 只独立比较了 24 个非秘密固定值与键集合。credential 仅独立核存在、普通文件及 0600。 |
| 本轮私有结构/权限 | 对 run-r002 无内容遍历：29 个目录全 0700、21 个文件全 0600、无 symlink；metadata/meta.mv.db 与 engine/data.mv.db 确实存在，JCache 区 7 文件，私有日志存在。data 资源目录文件数为 **0**，不继承首轮 11 图片，也不当作已交 UI 资源。trace/HAR/截图/视频关闭且未见相应记录。engine 文件存在是额外事实，目录是否为空不单独决定本合同 Gate。 |
| 标准报告与真实请求断言 | 7 个 raw ref 的 SHA/字节逐件核对。标准报告 expected1、skipped0、unexpected0、flaky0、global errors0，单结果 passed、retry0、无附件。实际白名单 model=HTTP200/desktop true；userinfo=HTTP200/id 与 oid 为非空字符串且匹配当前社区桩；engine=HTTP200/JSON/业务成功/id 非空字符串/type h2。spec 的 expect/expect.poll 确实断言这些条件；engine 10 秒轮询属于同一次 CLI 内只读等待。未保存真实 engine id、configuration、完整 body/header。 |
| 请求类别与副作用边界 | 源码实际调用清单只有三类 GET：model、userinfo、engine/getEngine；标准 webServer 另有 model readiness 轮询，engine 也可能多次 GET，不能说整个运行恰好三次 HTTP。observed.browserUsed/csvImported/businessSaveRequests 是源码声明常量，**不是独立运行计数或副作用探针**。request-only 范围由实际 spec/配置调用清单支持：没有 browser fixture、CSV、save 或 validate 调用。正常启动迁移、加密/缓存等写入已存在，不能据这些常量宣称运行无副作用，更不能继承为 CR17 产品无副作用验证。 |
| 完整日志 Gate | 标准 stdout 全 469 行、info.log 全 409 行、error.log 0 行，三窗口均独立扫描，ERROR 行数均 0。使用独立构造的正确正则再次核旧 JsonUtil H2 file: 拒绝、DataSourceInitStartListener 初始化 ERROR 和 Fail to init engine connection，三类均在三个完整窗口中 0 匹配；error.log 字节数为 0。结论结合真实 engine 断言与日志，未从 CLI0 单独推出就绪。 |
| 迁移与引擎事实 | stdout426/428/430 为组2版本2.40/2.41/2.42迁移成功；421/431 为组1/3 No SqlBlock，不称三组迁移全执行成功。新元库/引擎文件与本次日志/HTTP形成有界关联；没有直接查迁移表、引擎持久化行、连接池内状态或完整业务 query。 |
| 停止层 | stdout56 记录 PID73601，57 为 desktop，397 为 Tomcat18347；stderr36/37 为 01:15:29.718Z Terminating 与 .965Z Terminated。stdout434/435/443/466/467 分别有 graceful、JPA、Hikari 关闭记录。真实 Java raw exit code/signal 均 null/Unknown，expected-stop policy 未验证；没有从 CLI0、SIGTERM 配置、143 惯例或 Node toy 补值。 |
| PID、监听与关联 | host receipt 运行窗口为 2026-11-27 01:15:21.639479Z 至 01:15:29.978457Z。root 12 个 lsof 样本为 01:16:11.916299Z 至 01:16:17.901727Z，全部晚于 CLI 完成，全部 exit1/空输出；只支持这些停止后采样点的工具可见域无监听。运行中 OS listener owner、73601 额外有限 PID 状态、完整进程组状态均 not observed。没有强杀记录不证明没有强杀，也不把本次未知套用为首轮有限 PID 观察。 |
| 原运行/报告保护 | run-r001 仍有 31 个普通文件，权限 0600，无 symlink；其中 26 个非秘密文件独立逐件 SHA/字节保持。另 5 项（两份配置、两份 credential、metadata DB）仅 stat，不读内容/单项摘要；作者“全部31聚合保持”在绑定材料中保留为 reported 保护声明，本 lane **未独立重算这5项或全31聚合**。旧 candidate/validation 16 项、其他 3225 个保护 refs、4 个工具/Jar、输入 refs 均逐件 SHA/字节匹配。旧 raw、完整 patch、首轮 report/partial 裁定没有被当前新源码的合法变化错误判为漂移。 |

## 原 B01 处置与后续准入

原 B01 是测试任务配置与既有 H2 序列化 guard 的兼容性失败。首轮已核因果链仍保持：EngineManage 将 engine URL 放入 H2 DTO，Jackson 读取 getJdbc 时经 JdbcUrlSecurityPolicy 拒绝 file:；JsonUtil 返回 null 后触发 NPE，Listener 捕获而 HTTP 仍可成功。新运行没有改生产 guard、SDK、Jar 或 POM，仅适配 engine URL，保留元库 URL、参数和私有文件目标。

本次除原 model/userinfo 外，新增实际 engine 记录 id/type 断言，且三个完整日志窗口均无原错误，元库、引擎文件、JCache 和迁移关联证据成立。因此原 B01 可在 **run-r002 的配置恢复范围内** 解决；首轮失败、raw 和原 finding 保持。本轮未出现当前配置或新增断言中的同类残余阻断。

后续可据本报告进入最小身份 setup 的设计与单独匹配卡/准入核验；实际写入对象、身份来源、权限允许/拒绝、业务调用和验收应由下一合同确定。本报告没有创建身份、生成下一卡、自动准入或开始后续执行。当前合同内无需 Builder 修复。若下一步要求真实 Java expected-stop policy 或 CR22 关闭，必须提供相应真实终态证据，当前不能签通过。

## 未核、原分母与声明上限

以下未核不构成本次有界配置恢复合同的新增阻断，但限制后续声明：真实 Java raw code/signal、有限 PID/完整进程组状态、运行中 OS 监听归属、全网络/全 IO 隔离；随机秘密内容及双配置完整秘密字节独立读回；原运行敏感5项及全31聚合独立重算；迁移/引擎持久化记录直接 DB 读回、完整 query；独立身份 fixture、真实权限及拒绝路径、CSV、当前前端、业务 save、保存重开、CR17 产品无副作用验证与56家族完整产品验证。

原范围保持 24CR／11QAC／7Sessions，累计仍 20/24；CR21–24、QAC08/09、S052、S053及完整 Goal 均未由本报告关闭，原延期与所有原义务不变。此处交付独立 lane 输出，最终 Dashboard/BDD/Goal 收尾、Stop Gate 与最终状态 reconciliation 仍由父 Orchestrator 按原 authority 处理，不能将此局部 PASS 替代完整 Goal 验收。
