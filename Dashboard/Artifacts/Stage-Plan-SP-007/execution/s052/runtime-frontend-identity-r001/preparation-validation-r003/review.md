# R3 实际准备、固定请求与 collector 的统一独立核

**PASS_BOUNDED_R3_ACTUAL_PREPARATION_AND_FIXED_REQUEST_COLLECTOR**：当前 R3 两项实际准备、固定 request 与 collector 常量派生，在非秘密输入、文件状态和已审规则复用范围内通过；新增阻断 0、非阻断 0、待答问题 0。可以据此形成准确的一次冷运行卡，**本报告没有授予 runtime 准入，没有真实 R3 FI 结果**。秘密内容证据仍保留作者 reported 的上限。

本卡 canonical SHA `44074af1e767038df80902ec226dbccd255f23b9544c15ceebb337a4e72caa50` 已独立 validate/render/context validate。29 个卡内来源（含 Goal）SHA 匹配；前后端 Builder admission 的 action=builder、各自绝对 target 和引用复验 exit0。原工作区大量其它修改已识别，Reviewer 只写本目录三件。

## 当前实际准备与输入

| 核对面 | 独立结果与证据边界 |
| --- | --- |
| 2411 副本及 dev 派生 | 当前副本 SHA/bytes、原始来源 SHA/bytes、derived 标记逐项吻合 manifest/binding。2410 项原字节相同，唯一 dev 按两个替换描述、三次精确命中重建；before/delta/after 全部相等，原 dev 未变。 |
| 1127 链接、46 scope | 当前包入口集合与 manifest/request 精确相同；逐项 symlink、realpath、package.json SHA/bytes 匹配。scope 全为真实 0700 目录，无 node_modules 根、scope 或共享隐藏 cache 链接。拓扑 canonical SHA 为 `4823ee59…`；没有声称整包所有文件字节不变。 |
| 私有库存与权限 | 新 phase 合计 527 个真实目录全 0700、2423 个普通文件全 0600、1127 个授权包链接；前端及 controls 为 504 目录/2418 文件，backend 为 23 目录/5 文件。文件集合与约定精确相同，backend 目录集合按原 prepare 源重建相同，无额外运行文件。 |
| 空目录及未来 cache | env/home/tmp/evidence/auth-state、前端隐藏 cache 和规定 backend 空目录均为空，metadata/engine/cache/logs 仍无运行产物。13 个预期运行输出均不存在。`cache/vite` 当前不存在符合运行时生成政策，不能据此要求补建；本轮未查端口、未预留 listener。 |
| wrapper | 只提取已审 helper 的纯字符串生成函数，全文重建与当前 wrapper 相等，SHA `e21d125d6ce86b28ee4600662b5d86d9c757837b3b5bf4d07269e0a7887e71d5`。noDiscovery=true、overlay139、原 common8 的预期合并147/140保持；没有求值 wrapper 或导入 Vite，实际 resolved 配置仍待运行观察。 |
| 非秘密 backend controls | 从原合法 recovery/policy 独立重建，只有 planned paths 与每键 planned value 按新 B 换根，其余对象保持；28 键不变，engine 短 jdbc:h2:/ 与 metadata jdbc:h2:file: 保持。backend binding 全对象重建精确相等，Jar/Java/Node/CLI 实际摘要匹配。 |
| 当前固定 request | schema/run_id=S052-FI-r003、两案 FI01/FI02、一次尝试/零重试、准确 argv/私有 F cwd、12 键非继承 env、单 Java 标准 webServer 逐项匹配 Design 和真实 binding。当前四维护源明确绑定 B01 修后 spec `4a7e8711…`；没有 request 自指或 collector 描述/inputref。 |
| 5994 当前引用 | 5994 个唯一非秘密输入当前 SHA/bytes 全部独立重算通过。与 R2 选择按顺序一一映射，只变新 phase/准备交付及当前 Design、manifest、修后 source-review 路径；1127 links/metadata 和 13 缺席项同样按序对应。没有重扫历史保护大包，也没有读取秘密/DB/raw。 |

## 一次准备记录与秘密边界

前端持久记录一次固定 Node 的 `--prepare`、repo cwd、exit0，时钟夹取边界为 01:06:13–01:06:23 UTC；该边界不是精确进程完成时间或推算耗时。后端记录 01:12:56.804992–01:12:57.060967 UTC 一次调用、exit0，6 键非继承准备环境精确为四个公开键加两个实际 binding 键。两项当前产物与执行记录吻合，Reviewer 没有重跑或现场独立观察历史进程，不以 mtime 推断执行者/耗时。

四份敏感配置/credential 只检查 lstat、类型、mode、realpath，不读取内容或其摘要。第五个 backend 文件 `evidence/preparation.json` 是非秘密记录，已读并绑定；其中 28 策略/26 配置键、双配置同字节、随机账号/秘密形状与初始凭据空对象的内容结论，是作者内存检查报告及既有生成源码关联，仍为 reported_pass。未来获准 caller 的内存前置校验不能提前写成已经独立读取秘密值。

frontend binding 的 preparation_scope 与 backendCreated=false 是前端准备当时的阶段字段；当前 backend 已存在，另由本轮 23/5 实际 stat 核查支持，不把两个时点混为当前矛盾。

## collector 派生与原资格规则

新 collector SHA 为 `176356fdeec68cefbb55040b3fa2e0a35c8bcc6dd5588b40602529a3016675db`，来自已独立通过的 `0d669b92…` 修复版。独立 AST 语法解析通过；只有 REQUEST、BOUND_REQUEST_SHA、EVIDENCE、BACKEND 四个顶层常量和 main 内唯一 run_id 从 r001 到 r003。恢复这五项后整体 AST 相等；12 个非 main 函数正文逐字节相同；完整差异独立重建与作者 diff 相等，SHA `880b5e331f6dabda551dd62beb5d5daace48a53aff65f51ad1a9e5c2c6ae131f`。未 import 或执行 collector。

复用 collector-validation-r002 已独立通过的 754+17 有限控制，不重跑矩阵。实际源码仍只由原必要观察组合、CLI 整数0、固定两案 schema/caseId/actualResult/primaryFailureStage/cleanup/login/network、fixture、stats 与空 errors 共同决定 candidate。新 `primaryFailureKind` 和诊断快照没有被 collector 消费，不能替代或覆盖原资格；固定四 raw 的逐项 EOF 尝试和有限读窗保持。错口令豁免仍要求完整 FI02 资格，以及已审固定 logger/method/精确三语顶层 DEException 与有限栈续行；初始化 patterns 与 R2 字符级相同。

原 source-validation-r003 的 B01 FAIL 保留；当前有效源码接受来源是 source-validation-r003-repair-r002。本轮已声明面和同类绑定/资格 family 未发现新增阻断。旧 stylelintcache 漂移及因果 Unknown 作为历史风险保留，未重扫、未恢复，也不作为当前行为或独立性证据。

## 下一准确入口与未验证项

root 仍须在外部 runtime 合同/card/admission 中同时绑定：

- request：`df4af59458cac2866156ef2ca0ccec0a287a0e98375148c846f316398ebacc35`；
- collector：`176356fdeec68cefbb55040b3fa2e0a35c8bcc6dd5588b40602529a3016675db`；
- 本次独立 review 与当前实际 sources/controls/inputs。

实际唯一入口为 `/usr/bin/python3 <backend-preparation-output-r003/fixed-host-command.py> <准确request SHA>`。运行前仍要立即核 18347/18348 无 listener、输入未漂移、B 继续 fresh、13 输出仍缺席，以及获准 caller 对双配置/秘密形状/政策的内存核查。本报告不预签未来文件或执行结果。

真实 R3 Vite resolved 配置、模块导入/事件、auth/token/cache/state/新 context、FI02 拒绝、标准 CLI/四 raw/EOF 均未运行；Java raw code/signal、OS owner/全组退出/未来写入及依赖全闭包保持 Unknown。没有 prepare/CLI/Java/Vite/browser/network/signal、安装或构建，也未触碰旧 R1/R2 DB/cache/raw 或 Java 四轨迹。

原 24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo、S041/S046 deferred 及原业务/延期责任保持；不新增 CR25，不关闭 CR、Session 或 Goal。只交三件后停写，父 Goal Stop Gate 由 root 负责。
