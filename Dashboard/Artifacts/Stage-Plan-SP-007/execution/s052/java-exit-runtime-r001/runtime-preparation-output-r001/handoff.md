# Java真实3＋1：仅准备交接

当前只交四个真实case的实际输入准备与固定宿主命令，没有运行Java、Playwright CLI、网络或信号。原r002源码已由原Reviewer独立PASS；本准备不是四条轨迹通过，也不把source/296合成绿当Java raw实证。原backend五件保持冻结，本次先收到followup再进入独立写域，没有回写前端backend任务。

## 四新case与一次准备

J-NORMAL/normal-r001/18357，J-EARLY/missing-required-config-r001/18358，J-UNEXPECTED-TERM/controlled-term-before-intent-r001/18359，J-SENSITIVITY/sensitivity-private-copy-r001/18360。四根在首次操作前均不存在，lsof有限快照四端口无可见listener，未预留端口；运行时collector还会只读确认对应port。

每case的config-policy与binding放在本output/control/<case>，不提前创建会被原prepare拒绝的新root。复用合法r002 policy，只对当前planned paths/key值精确reroot，engine保留jdbc:h2:/abs，metadata保留jdbc:h2:file:/abs。每case只调用一次原prepare-owned-config，四次均exit0；实际argv/cwd/非继承env/起止/stdout/stderr单列，无重试。原28映射核为26实际配置键加两个省略秘密策略，双配置内存相等，随机H2账号/口令形状正确，credentials起始{}，DB/cache/logs/work-null空，真实目录0700、普通文件0600、无symlink。秘密不打印、不入包、不单项摘要，库存只列路径/种类/权限。没有把已存在正常配置当J-EARLY必需缺失文件：EARLY真正Java argv固定改为必需且不存在的required-missing.yml，其余Java/Jar/home/tmp保持固定。

binding的java_exit为已独立通过source接口，八源SHA全部取当前r002；host运行精确五键PATH/TMPDIR/DEBUG/两binding，框架marker由未来真实CLI添加，当前不人工注入。Node/Java/Jar/CLI和五项成熟source/锁摘要固定。run-init必须先于webServer；host stdout/stderr分别O_EXCL0600预开空文件，constructor核fd1/fd2身份和零长度。所有见证、fault/host回执互斥新写，不复用旧run。

敏感case只在私有root下java-exit-reporter.variant.mjs复制Reporter并将唯一`return { status: gate.status }`换为`return { status: result.status }`。variant.before/after、完整单点patch和实际variant SHA均绑定，原维护源不动；其它case不允许variant。副本仅node --check，未求值或执行。新collector仅ast.parse，未import或运行。

## 固定宿主接口（未来另卡准入）

唯一接口是 `/usr/bin/python3 <本目录>/fixed-host-command.py <四固定case_id之一> <该case最终execution-request SHA256>`，完整逐case argv已在case-inputs和bindings给出。没有任意命令/runner/caller入口，request固定在output/control/<case>/execution-request.json，外部精确摘要由root写入匹配runtime卡/admission，避免自摘要循环。宿主采集器核request/input/source/tool/control后只Popen一次标准CLI，cwd=repo，argv只playwright.java-exit.config.mjs --workers=1 --retries=0，env严格五键。标准webServer独占正常等待/组TERM/timeout/KILL，collector不接管正常进程管理。

NORMAL与EARLY仅Popen/wait/采集。故障两case在同一collector内有限等待ready-barrier，CLI提前结束或固定240秒窗口内未见barrier则不注入；0.05秒只读等待不是服务重试。出现后核init/start/barrier的run/case/root/binding/source/target identity与实际Popen CLI PID相同，observer/child角色不同、start父PID链正确，collector path/dev/ino等于init、没有terminal且当时stderr无framework stop。再仅用/bin/ps -ww -p三个指定PID读取实际CLI→observer→Java父子关系及三者完整绑定argv，CLI父PID还须等于当前collector。身份不符不发信号，不扫组/认领其它服务。全部核验通过后写fault-intent，唯一一次os.kill(JavaPID,SIGTERM)，再写actor/UTC/run/PID/signal receipt；不发组、不forward、不retry，不依赖模型下一工具调用抢30秒窗口。故障核验/操作失败也等标准CLI自身生命周期结束，不新增kill兜底。macOS查询到发送之间的PID复用/内核sender时序仍Unknown，不假装OS原子身份保证。

CLI实际返回码与collector退出码分列：后者0只表示符合该固定case预期，负例真实CLI1可以对应collector0；不能把脚本0填成Playwright0或Java0。最终stdout/stderr/info/error有限完整EOF读取核dev/ino/size/mtime稳定，不输出内容/摘要；缺坏init/start/terminal/gate等保持缺失，不补raw。初始化错误与正常环境单列；EARLY是预期无效配置环境，须实际raw1/null及缺失配置路径/does-not-exist诊断，不称环境就绪或业务缺陷RED。正常/fault环境需要四文件可读/稳定、固定info/error日志库存和无初始化/通用ERROR；这不是全IO、全部未来写入或完整组清理证明。标准JSON与真实CLI状态原样保留，不手改统计。

## 源码reason与Design语义标签

| case | Design语义 | 实际源码reason允许枚举 | CLI预期 |
|---|---|---|---|
| J-NORMAL | expected_java_stop_observed | expected_java_stop_observed | 0 |
| J-EARLY | early_natural_nonzero_rejected | JAVA_PAIR_REJECTED | 1 |
| J-UNEXPECTED-TERM | unaccepted_exit_without_prior_framework_intent | TERM_OBSERVATION_NOT_UNIQUE 或 NO_VALID_PRIOR_FRAMEWORK_INTENT | 1 |
| J-SENSITIVITY | failure record remains | 同上两种无先行intent拒绝 | 0 |

后两case宿主只TERM Java，不TERM observer；正常常见记录是term数组空，实际reason可能为TERM_OBSERVATION_NOT_UNIQUE，不能伪造Design语义文字是源码literal。若真实输出不同，保留不符/Unknown，不自动改期望、改源或重跑。NORMAL要求原standard passed、有效先行prefix/seq/143-or-TERM/exit-close和shutdown合取；EARLY要求真实1/null；fault/sensitivity要求真实143/null或null/TERM但Gate落failed、spec标准计数1 pass，敏感只移除最终传播、Gate不提升。API/环境/Java raw/Gate/CLI/host比较各层分开。

## 保全与下一步

5074项非秘密源/旧交付/control/tool前后逐SHA/bytes实际一致，包括刚交前端backend五件、原private三源、toy27、r001 FAIL/r002源码证据与实际8源。旧cold两根和新frontend backend共138项stat前后一致，未读其秘密/DB或单项摘要，stat不等于全内容证明。原stylelintcache历史漂移仍Unknown，未恢复，也不在本Java行为输入中。

root下一步消费五件和四个request，独立核实际binding/variant/操作接口，然后分别给精确case action/target/runtime admission，才执行已审3＋1，每case一次无自动重试。没有browser/前端业务扩跑，没有关闭CR22/S052或Goal；原24CR/11QAC/7Sessions、20/24与全部未完成/延期义务保持。全组/子孙、OS sender/全IO、前端caller兼容和业务验收均不因这四根已准备而升级。本lane交后停写。
