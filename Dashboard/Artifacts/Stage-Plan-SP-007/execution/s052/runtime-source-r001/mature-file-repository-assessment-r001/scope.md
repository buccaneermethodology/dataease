# 成熟Maven本地file仓库选型的只读核对

当前标准SDK已作5次有限离线尝试，模型进入12reactor但仍补插件realm缓存，尚未compile/install/backend。全部实际missing本机均存在；逐次人工白名单/重绑已产生可见协调成本。用户要求成熟工具优先、只做必要补充，并已授权Goal必要操作。此评估不改变原24CR/11QAC/7Sessions、20/24及原接受条件。

请只读评估标准Maven file:// repository mirror能否替代逐缺项手工复制：用当前私有repo.local、私有HOME/user.home/空global与自有settings/精确env、相同POM/源码/profile和顺序，让Maven标准resolver只从本机原.m2/repository按需读取所需artifact，所有解析/安装写入仍只私有m2。只用标准settings/mirror/CLI，不新写resolver/runner/通用平台，不运行任何Maven/Java/准备/联网安装或改当前root。

必须核具体语义，不凭熟悉Maven泛泛推荐：1. -o通常禁止remote file访问，若移除-o，如何将所有项目和plugin仓库的解析都确定镜像到固定本地file源，说明这只能约束resolver而非OS全部网络；不改POM/版本。2. 原cache不是正式发布repo，metadata多名为maven-metadata-central.xml而非maven-metadata.xml，json-path原[2.9.0,)已有私有metadata/2.9与3.0候选；mirror id/策略如何影响缓存可用性和版本选择，不能静默改版本/伪造metadata或原仓库来源。3. current自有3.2.0 SDK不能从旧global cache代编译/安装，reactor/私有安装及最终Jar SDK SHA必须证明，file镜像是否会破坏。4. 读取原cache不能写它/复制用户settings/rc/凭据/整库，不能偷偷访问XPack实现；实际file请求的artifact来源/版本/摘要如何用正常Maven日志和本轮副本绑定。5. 若不满足，给具体gap，保留当前有限seed路线，不为迁就file镜像再建metadata发布器/小仓库服务器。

只写assessment/assessment.md、assessment.json、bindings.json。核必要本机Maven设置/可读实现或已有资料、当前POM/实际失败、缓存文件名及private metadata；配置只白名单结构/摘要，不读用户settings/rc/.env或输出凭据。结论可为不可用/有条件备选/可准备精确新Design，但不是直接准入。若需要验证才能确定，给同一真实SDK命令的最小有界观察，不新造合成平台或UI测试。本次不联网查询，不让工具缺失扩大范围。
