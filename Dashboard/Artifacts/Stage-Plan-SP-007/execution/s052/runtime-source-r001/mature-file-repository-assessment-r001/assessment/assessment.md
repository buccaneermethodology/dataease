# 标准Maven file仓库镜像选型评估

结论：**优先准备“自有settings新增独立file repository＋pluginRepository、不设mirror”的同真实SDK一次受控观察。** 本机Resolver静态实现支持保留原central的离线metadata路径，同时让固定缺项尝试独立file源。这比复用central ID的通配镜像更小，metadata身份更清楚。仍不能静态宣称完整闭包、构建成功或直接准入。原设计预审不重开；same-id镜像分析保留作为对照，不作为优先路线。

本lane重新validate/render指定卡，canonical SHA `4b3986dcba7aa943315a927059eeacea85c983399d92876766e765eec6e3fde7`，context validate通过。只读当前设计、14 POM、五次实际日志/记录、必要原cache和私有cache路径/摘要，以及已安装Maven3.9.11/Resolver1.9.24的class常量与方法Code。没有运行Maven/Java、准备、网络、安装、服务；没有改当前root/POM/版本/metadata/原缓存/旧报告；没有读取用户settings/rc/.env或凭据。任务自有空settings仅检查结构与摘要。只写本三件。

## 实际成本与适合复用的部分

五次SDK命令均有记录exit1及真实错误日志；第一轮12个parent/BOM坐标，第二轮2个parent，第三轮mojo-parent:70，第四轮maven-plugins:43，第五轮flatten插件realm的maven-dependency-tree:3.1.1、plexus-utils:3.4.2、maven-artifact-transfer:0.13.1。后面三轮已出现12模块reactor次序，全部仍未compile/install，backend未执行。五次尝试对应初次准备加四轮有限补种，不能写成已有五轮补种或产品构建失败。已核这些已报告本机候选摘要，而不推断整个传递库已齐全。

固定release的POM/JAR路径与正式Maven2布局一致，标准file transporter可按需读取，从而有机会一次处理多层父POM/插件依赖，减少逐项人工协调。无需新resolver、HTTP服务或metadata发布器。但目录式本地cache不能据此等同正式发布仓库。

## -o与file transport：本机实现的准确边界

实际DefaultOfflineController.checkOffline只在protocol/host例外匹配时放行。其 `aether.offline.protocols` 默认从空字符串取值，不默认允许file。单纯保留-o再加file镜像会被offline拒绝；也不必因此直接移除-o。本版本已有标准配置：**保留-o，显式 `-Daether.offline.protocols=file`**。已核Maven会把命令user properties并入Resolver config，FileTransporter支持file协议。

这只对Maven Resolver的remote访问放行file。若采用后文的mirror对照路线，则需以唯一 `mirrorOf=*`、`mirrorOfLayouts=*` 镜像把普通项目与plugin仓库都映射到固定 `file:///Users/xiaomei/.m2/repository/`，不给external:*或仓库ID排除，以免遗留入口。当前SDK POM有fit2cloud-public，super POM/实际日志有central，plugin仓库同样走session mirror selector；不能只镜像项目central。若另有file仓库也会被通配覆盖。保持任务自有-s/-gs、私有HOME/user.home/repo.local/tmp、MAVEN_SKIP_RC和env完整替换。

-o、file例外与mirror不能证明插件代码或OS全部禁网，不能保证插件任意IO只发生在私有根。当前仍按已审POM/既定生命周期收敛副作用。原cache作为transport源仅GET读取；install写的是私有localRepository，当前install/package无deploy目标。不要把file源同时设成repo.local或使用deploy；不读/复制用户settings或整个cache。

## mirror id、已有metadata及版本范围

| 路线 | 本机静态核实 | 本轮可接受的解释 |
| --- | --- | --- |
| 新独立mirror ID，例如s052-local-cache | Enhanced/Simple local repository管理按repository key区分来源；新ID对应新的metadata缓存名。 | 不能自动把maven-metadata-central.xml当新ID数据；file远端请求maven-metadata.xml，原cache中没有。固定版本可取不证明范围可解。 |
| mirror id=central、mirrorOf=* | 实际DefaultMirrorSelector先查exact mirrorOf再查pattern，没有拒绝mirror.id与原repo.id相同的分支；settings validator也不禁止central。session用非repositoryManager的镜像，key仍为central。 | 标准规则允许查找既有maven-metadata-central.xml，无须重命名或改tracking；这只是显式兼容缓存键的alias，真实本轮URL是file。 |
| 把central字样当本轮Central远程下载 | ID不能证明真实transport或上游。 | 不接受。日志/报告必须同时记alias=central、actual URL=file、原cache历史tracking，不能称本轮从公网Central取到或新验证upstream。 |

原和私有json-path的metadata-central字节相同，SHA `44d9a236e8c7256bd5582e440a455b31542dab8e8452a226090140b73f26f67e`，其中有2.9.0、2.10.0、3.0.0等版本。两边都没有正式远端名maven-metadata.xml。私有2.9.0与3.0.0有JAR/POM，2.10.0无JAR；历史_remote.repositories均是central。源码仍是 `[2.9.0, )`，不得静默钉2.9或把metadata裁成“现有JAR版本”。

关键风险不是selector是否接受same-id，而是更新判定。实际DefaultVersionRangeResolver.getVersions构造maven-metadata.xml，并为远端请求设置deleteLocalCopyIfMissing=true；DefaultMetadataResolver既查私有cached file，也走offline/update检查；ResolveTask有远端缺失时删除私有旧metadata的标准分支。当前私有json-path没有resolver-status.properties，DefaultUpdateCheckManager无有效lastUpdated时有发请求路径，不能凭“metadata已存在”保证不更新。放行file后，原cache缺maven-metadata.xml可能暴露缺项，并可能使私有旧缓存失去可用性；这是待观察的真实标准行为，不是本轮已发生的事实。不要仅靠重用central ID断言语义不变，也不要为规避它改名/造metadata或伪造仓库来源。

本轮没有实测任何更新策略，不建议把未核的updatePolicy/never/-nsu技巧当确定修复；此类额外策略须由新Design明确固定并评估，不能在Builder临场加选项。若真实SDK不触及json-path范围，本次观察就不能回答backend这一部分。

## 当前SDK与实际来源

当前12个reactor坐标在global cache都有同版旧候选，而私有m2尚无本次install物。file镜像确实会令它们成为可读取源；标准mirrorOf只筛仓库ID，不提供按group/artifact排除的allowlist。正常完整reactor依赖顺序仍应优先当前构建，镜像本身不等于必然借旧SDK，但也不能拿镜像旧3.2.0当作完成。

继续要求：完整当前12模块reactor install实际成功；每份当前target与私有installed POM/JAR分别SHA相等并保留源码/编译日志；backend随后实际嵌入SDK SHA与本次安装物相等。若日志出现自有reactor 3.2.0从file读入，单独报告其用途并核是否进入实际依赖，不能掩盖。dataease-license-sdk仍是当前POM规定的既有外部binary例外，不冒充源码。仅“文件相等”不能独立证明编译来源，必须结合当前源码及正常完整构建链。

本轮来源分三层记录：历史tracking说此前来自哪个repo ID；本轮标准日志显示从哪个file路径获取；读取后的私有副本与原file源的SHA一致。镜像不读取原_remote.repositories来替它证明upstream，不能凭日志“Downloaded from central”单独宣称Central来源。file源与私有写目标分离，原cache内容/目录项保护按本次实际访问集读回。允许按需访问的缓存域会从502精确文件扩为标准resolver请求的文件，属于需要明确冻结的DesignDelta；不能声称原allowlist未变，也不能顺便读取XPack实现或其他用户配置。

## 更小的优先方案：独立file仓库，不镜像原仓库

在任务自有settings中新增一个活动profile `s052-local-cache-read`，同时声明普通repository和pluginRepository，两者ID均为 `s052-local-cache`、URL均为 `file:///Users/xiaomei/.m2/repository/`，release启用、snapshot关闭。普通与plugin仓库是两个声明面，不能只加其一。**不配置任何mirror，不替换central/fit2cloud的ID或URL；保留-o并显式-Daether.offline.protocols=file。** 没有修改原metadata或tracking，也无需发布metadata。

这一路线的关键行为已核实际class方法Code：

1. `Utils.checkOffline` 仅在session offline时调用controller；controller的file协议例外只放行file，HTTP central仍抛RepositoryOfflineException。
2. `DefaultMetadataResolver.resolve` 的391–402字节区间由RepositoryOfflineException catch覆盖。在405后的处理，若已找到localFile，给result设置 `metadata.setFile(localFile)`，随后跳回请求循环；只有localFile不存在才设置离线missing异常。此路径**不进入后面的更新请求/ResolveTask**，因此原central cached metadata即使无resolver-status也可沿offline fallback使用，不因新增file的404被删。
3. 新file仓库使用独立repository key，其远端仍请求maven-metadata.xml；缺失/negative记录/可删的旧副本属于 `maven-metadata-s052-local-cache.xml` 等私有文件，不是central key。原cache只被读取，不被这些negative记录写回。
4. `DefaultVersionRangeResolver.getVersions` 按各repository请求metadata，并把读出的版本加入map；新增repo缺metadata的异常不直接抹除其他repo已有版本。每个版本保留首次贡献它的repository映射。若file无发布metadata，不能凭版本子目录新增版本；central cached metadata仍可贡献其原有版本全集。`resolveVersionRange` 按原约束筛选和排序，不钉旧版。
5. 版本到repo的映射也带有限制。DF/BF collector均调用VersionRangeResult.getRepository(version)，再经 `DependencyCollectorDelegate.getRemoteRepositories`；该方法对RemoteRepository返回singleton。ArtifactResolver也有指定repo后收窄路径。因此**不能承诺range在central选定某版后，缺失该版JAR/POM必然回落file**。当前初始私有seed中json-path 2.9.0/3.0.0的JAR与POM俱在，而2.10.0 JAR缺失；标准最终实际选版、冲突调解和descriptor解析仍待真实执行，不把这些存在性当作整个backend闭包证明。

对没有指定range归属的固定missing坐标，标准repository候选列表可保留HTTP仓库离线失败并继续file，正适合当前插件realm固定坐标缺项；具体模型/插件列表与请求顺序要在一次真实SDK日志中核，不从静态规则直接写成功。后续若有新的范围、SNAPSHOT或源里根本没有的JAR，仍保留精确失败，不改版本/metadata来迁就方案。

这使中央历史cache与本轮file取用的来源能够明确分列，不需要central alias。file协议例外本身不限制到一个目录，且不约束插件任意网络IO；当前已核14POM只有既有HTTP仓库。若实际后续出现别的file来源，应保存并返回root，不能声称本方案是OS路径或网络沙箱。不要临场增加未冻结的忽略仓库选项。

## 最小下一步建议（尚未执行）

可由root另建精确Design和匹配准入，做**一次同真实SDK install的受控观察**，沿用同1169源、14 POM、版本、已有四轮有限seed和正常12模块reactor目标。使用新私有观察root并绑定其source/m2/HOME/tmp/control/logs；不覆盖当前run-r001或历史失败。新user settings只含上述活动profile，在repository与pluginRepository中分别增加独立id的固定file URL，**没有mirror**；global settings仍空。完整env替换及两settings权限延续。SDK命令保留原-o/-B等，明确增加-Daether.offline.protocols=file；如需看到Resolver实际repository/transport，另在该新卡明确一次-X，日志留私有，不继承任何用户配置或凭据。

不新增help/go-offline/合成probe/平台；只运行正常SDK install这一条，不自动重试、接着backend或加工metadata。记录真实退出/完整stdout/stderr、活动profile与实际普通/plugin仓库列表、实际file路径、缺项阶段、私有新增文件SHA及源对应SHA、原源/cache访问集保护。前后绑定json-path metadata与有无resolver-status、任何新增/删除情况。按真实SDK结果分别报告固定插件依赖是否越过第5次缺项、有没有实际触及范围、实际选版、旧自有SDK是否被读作依赖，以及是否compile/install。

若本机缺文件、metadata或来源不满足，保留非零/Unknown和当前有限seed路线；不为file选型补造发布metadata、小server或resolver。SDK成功也只证明该命令，backend package必须待新的顺序入口；后续范围/最终Jar/产品仍另验。本建议不是执行授权，也不签新准入。

原24CR/11QAC/7Sessions、20/24、CR21–24、S052/S053及全部产品余项保持；退出包结论和旧设计报告不重开。本报告没有构建或产品GREEN。
