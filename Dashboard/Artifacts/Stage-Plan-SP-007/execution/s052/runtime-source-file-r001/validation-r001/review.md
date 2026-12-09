# 一次真实SDK候选的独立Validation

**实际SDK产物来源：PASS_BOUNDED_CURRENT_SDK_BUILD_AND_INSTALL。完整候选包：PARTIAL_PENDING_BOUNDED_SOURCE_READER_REPAIR。** 当前1类阻断，9个实例；非阻断0。阻断限定为结构化来源reader的坐标身份，不否定已独立核实的当前SDK编译、产物和安装链。

**Backend可进入Design准备，但新的执行admission应先等待reader在新revision修复并通过短Delta。** 不需要重跑成功SDK。原因是下一准入需要绑定一份没有已知artifact身份错误的来源交接包，而不是当前SDK存在运行安全失败。SDK的20条实际安装链可以保留作为新Design输入；本报告不签backend准入，也不执行后端。

本lane重新validate/render唯一卡，canonical SHA `c4b769723efb3b715a6eacd7e8bc8e3b69cac77474453b53bcdc1cb0fdd4b10f`；context validate通过。Builder卡canonical b8d72fc1...及builder/install两份admission的实际action、target、全部摘要复验通过。审查原Goal/合同/Design/Scope Delta、实际完整16件Builder包、私有日志、源码/安装/生成物与前后保护；未重跑SDK/测试、安装、联网或启动产品。只写本validation三件，不修改原包。

## 已独立核实的合同维度

| 维度 | 本lane独立重算结果 | 证据上限 |
| --- | --- | --- |
| 单次命令与退出 | SDK-command的冻结字段逐项等于合同，env完全替换，私有路径/-s/-gs/-o/file协议/-X均一致。原始退出record为0，与17566行stdout中唯一BUILD SUCCESS和唯一reactor summary相符；stderr为空。实际脚本仅一个Popen，没有重试/backend分支。 | 本lane未重跑，不把record字面0单独当成功；与完整日志、产物和源码链交叉核实。 |
| 12reactor | 从原始日志独立提取dataease、sdk、extensions、四个extensions叶模块、common、api、三个api叶模块，12项全部SUCCESS。 | 根SDK install，不代表backend或产品。 |
| 722当前源 | 原始javac日志8模块计33/51/10/28/134/130/323/13=722。另读8份maven-compiler inputFiles.lst，集合与冻结SDK722 Java精确相等，无缺多。 | 正常编译了完整当前SDK输入；不是七源合成main，也不是只看作者计数。 |
| 20安装链 | 从实际Installing日志独立提取20条，精确等于12 flattened POM＋8 target JAR；每份build output与对应私有installed字节/SHA相等。 | 私有本轮安装物。原global同版旧候选不能替代此链。 |
| JAR内容 | 8个target JAR内全部target/classes条目逐条字节比对相等；各模块40/59/31/42/169/135/329/13条，共818 class，均非空。私有installed JAR再与target SHA相等。 | 结合新根前像、当前编译输入和日志建立来源；不等于业务测试。 |
| 源/缓存/历史保护 | 1169原源和私有副本、559原seed及私有seed、63已知候选、32受保护引用、旧五轮63输出、旧root1745文件前像/后读/当前字节一致。旧root与旧五轮文件集合也相等。 | 不声称全用户cache、mtime或OS全IO都经过前像审计。 |
| 完整库存 | 私有source实际2043文件=1169原输入＋874正常生成；m2实际2571与全清单精确相等；超seed的2012独立分为1470源字节事后对应、522私有resolver/安装生成、20当前reactor安装物，无未分类。 | 1470只证明当前源/副本字节对应，不把全部提升为逐项literal transfer事件。 |
| file事件 | 从实际日志独立重建507组FileTransporter→相邻BasicRepositoryConnector→tracking/.lastUpdated目标，与报告path/source集合精确相等。全部根均为固定本机cache；各源/副本SHA及s052-local-cache成功marker匹配。 | 其中coordinate标签9错，见下表；path/SHA链本身成立。507组不是OS完整访问全集。 |
| 前像/URL/HTTP | 依据before里真正已有的源路径独立重算4个事件有前像、503仅事后对应。完整artifact URL都由标准布局派生，不是literal transfer URL；-ntp下0个Downloading/Downloaded事件，0个实际HTTP离线拒绝消息。 | 只能写not observed，不能写HTTP被实际拒绝或OS全禁网。profile激活由精确activeProfiles与24个实际repo列表支持，没有单独activation命令。 |
| metadata/range | 原与私有metadata-central保持44d9a236...；目录仍只有该XML及sha1，没有独立file metadata key/resolver-status或该范围更新事件。SDK依赖日志有2.9.0、明确managed from2.7.0。 | backend的[2.9.0,)没执行、没选版；不能由SDK固定管理版本推导范围行为。 |
| 权限/settings | 当前2135个目录均0700，无symlink；两settings0600且实际字节精确等于冻结XML；源/生成/缓存写目标保持任务根。 | 源copy2保留自身文件权限，由0700父根保护；不伪称所有文件均0600或OS自动IO沙箱。 |
| 测试/后续 | 从原始日志数出8次Tests are skipped；backend目录无target，没有后端/应用启动证据。 | 测试not_run/skipped，不是通过。S052/Goal未关闭。 |

## 唯一问题：来源reader的9个坐标标签

`S052-FILE-SDK-VAL1-B01`：file-access-and-source-bindings.json的507项中498个coordinate与Maven2实际tracking目标一致，9项不一致。9项都误用了紧邻前面的Resolving artifact行；批量JAR解析时，最近这行不一定对应后续传输/跟踪目标。实际私有路径、source_after、derived URL、tracking marker和源/副本SHA均已独立重算，彼此一致，所以这是结构化身份关联错误，不是9个二进制损坏。

索引为JSON数组零基索引；日志行为原始stdout的一基行号。完整精确路径、SHA和JSON Pointer见findings.json。

| 数组索引 | transporter日志行 | 当前错误coordinate | 按实际tracking路径推导的正确coordinate |
| --- | --- | --- | --- |
| 124 | 1097 | `org.slf4j:slf4j-api:jar:1.7.5` | `org.apache.maven.shared:maven-dependency-tree:jar:3.1.1` |
| 135 | 1320 | `org.codehaus.plexus:plexus-xml:jar:3.0.1` | `org.apache.maven.resolver:maven-resolver-util:jar:1.9.22` |
| 304 | 3290 | `org.aspectj:aspectjweaver:jar:1.9.25.1` | `org.apache.calcite:calcite-linq4j:jar:1.35.0` |
| 317 | 3562 | `org.apache.commons:commons-lang3:jar:3.12.0` | `org.codehaus.plexus:plexus-interpolation:jar:1.26` |
| 332 | 4104 | `org.codehaus.plexus:plexus-utils:jar:4.0.2` | `org.ow2.asm:asm:jar:9.8` |
| 349 | 4545 | `org.ow2.asm:asm:jar:9.9.1` | `org.apache.maven.surefire:surefire-api:jar:3.5.6` |
| 371 | 4820 | `com.github.luben:zstd-jni:jar:1.5.5-11` | `org.apache.maven.shared:file-management:jar:3.1.0` |
| 497 | 10173 | `org.opensaml:opensaml-soap-impl:jar:3.4.6` | `org.hibernate.validator:hibernate-validator:jar:8.0.3.Final` |
| 506 | 12494 | `com.github.jai-imageio:jai-imageio-core:jar:1.4.0` | `org.springframework.data:spring-data-ldap:jar:3.5.12` |

不得在本lane覆写原包。原Builder应在新repair revision中，以实际私有tracking目标的Maven2布局推导坐标；保留原字段、9条纠错映射、旧raw日志、旧result和本次SDK。重核整个507同family，而非只替换9个字符串；重新绑定新reader及受影响result/handoff。修复不涉及源码、版本、metadata或安装物，不能为它重跑SDK。

修复后只需短Delta：全507坐标/路径/URL/tracking一致、9条旧→新映射可追溯、原日志/源码/20安装链未变化、修复报告引用准确。无需重开完整SDK编译或重新执行产品验证。通过后即可把修复包及本次实际SDK链交root用于新的backend准入。

## 当前边界与剩余义务

本次当前SDK正常构建与安装来源已经独立核实，来源reader仍需有界修复，因此不对整个原候选包给无条件PASS。未观察到旧自有reactor binary的file事件，私有自有tracking均为本轮local install标记；结论仍以上述当前source/compile/20链为依据，不以“没看到旧访问”代替来源证明。

backend package、范围解析、最终boot JAR嵌入SDK、资源及后续配置/私有H2/迁移/当前Vite、ID/字段/API/seed导入、业务保存重开、56家族与维护入口/BDD、QAC08、DEV49、S053及最终独立验证/Stop Gate均未由本包完成。503事件前像、literal transfer URL、真实HTTP拒绝、OS全IO审计不补结论。退出包与旧五次失败保持；原24CR/11QAC/7Sessions、20/24、CR21–24开放及全部原Goal要求不变。本lane已交完整发现和未核域，不关闭任何CR/Session/Goal。
