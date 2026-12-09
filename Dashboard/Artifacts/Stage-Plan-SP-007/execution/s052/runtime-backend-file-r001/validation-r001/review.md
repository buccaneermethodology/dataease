# 当前backend正常desktop包的独立Validation

**结论：PASS_BOUNDED_CURRENT_BACKEND_PACKAGE_SOURCE。阻断0，非阻断0。** 当前boot包的源码、正常编译/打包、当前SDK及依赖来源链已独立核实，可作为PRIVATE-H2首片另卡匹配准入的实际输入；本报告不签运行准入，不启动应用，也不是运行/前端/测试或产品验收。

唯一卡canonical SHA `7dc42de2b6afb6207677a46c6d888c28909a1ba5259d51c59acb2a2570ba234d`，接收端validate/render/context复验通过；Builder卡及builder/install admission的action/target/摘要均通过。沿原SDK完整基线与有效reader修复Delta继承未变语义，SDK只做必要保护hash读回。只读本次完整冻结候选与实际文件，没有重跑Maven/SDK/backend/测试/服务，只写本validation三件。

## 实际构建与来源

| 合同维度 | 独立核实的事实 | 当前上限 |
| --- | --- | --- |
| 命令与隔离 | BACKEND-command冻结字段逐项等于合同，package -Pdesktop仅一次；-o、仅file协议、-X、-s/-gs、private HOME/tmp/m2、完整替换env保持。实际settings字节与冻结文本相等，0600；2694目录均0700，无symlink。 | 写域/Resolver配置不是OS全部IO沙箱。 |
| Maven结果 | 原退出记录0，与5884行stdout中的唯一BUILD SUCCESS一致，stderr空。脚本仅一次Popen，没有SDK重跑/backend重试/补种分支。 | 退出、日志与实际产物交叉核实，不单凭作者result。 |
| 当前编译 | compiler inputFiles集合精确等于419个冻结backend Java＋63个本轮QueryDSL Java，共482；原始javac也报告482。APT、build-helper、flatten、antrun及desktop空dist move逐条可定位。 | 一次Tests are skipped；没有前端业务产物。 |
| 正常打包 | 两次Boot repackage均是实际POM生命周期日志。最终确有boot CoreApplication.jar和plain core-backend-3.2.0.jar；两条.original仅日志瞬时rename，最终不存在，不捏造摘要。 | 无clean、旧Jar补class或合成main。 |
| boot/plain字节 | boot的1159条目中946个文件逐项SHA/大小重算，与清单集合精确相等、无重名。611个target类/资源逐条与boot/plain字节相等，其中598 class；plain实际614文件。manifest的Main-Class=PropertiesLauncher、Start-Class=io.dataease.CoreApplication。 | class/API存在与来源相符，不等于运行方法已通过。 |
| 内嵌依赖 | 229个lib逐项实际比对：228份私有m2 artifact＋1份正常loader-tools内嵌jarmode。8当前SDK嵌入/target/私有installed字节三方一致；原20 SDK链40引用保持。99 Boot loader class与正常loader-tools内嵌现代loader相等。 | license-sdk仍是外部binary，不冒充当前源码。 |
| 关键API链 | 主类、DataVisualizationServer/manage、repository/snapshot等6个backend class，加当前common/api-base内3个SDK class，共9关键条目实际字节重算一致。 | 保存/权限/事务/重开行为均待后续运行。 |
| 实际范围 | 原范围[2.9.0,)保持；实际dependency tree、classpath及BOOT-INF/lib均为json-path3.0.0。原/私有central metadata前后SHA44d9a236...保持；file metadata缺失及fit2cloud两条offline拒绝有原日志，私有resolver-status仅独立file key。 | 不误用SDK managed2.9.0；内部version→repo映射/系统调用未直接跟踪，不补结论。 |
| file来源 | 从原始日志重建195 transporter观察→263实际artifact tracking目标，允许batch复用，不强行一一。263坐标全部从实际路径重算一致；262源/私有字节与成功marker一致；1个DmDialect6 POM两边确实缺失，lastUpdated及warning存在。 | 263事件无源前像，成功项只事后对应；URL派生非literal transfer。没有标准HTTP实际transfer观察，不宣称OS全网隔离。 |
| 库存增量 | 私有实际集合由4618到6015，精确新增1397=source681＋m2714＋logs2、改1、删0。新m2独立分为524源字节对应＋190正常Resolver文件，无未知。671小文件前像解码hash有效，861后读有效。唯一改1是私有error_prone_annotations tracking增加file成功marker，未删原成功行。 | 正常生命周期变化明确列出，不回写旧SDK历史snapshot。 |
| 输入与历史 | 原1169/私有1169、原559/63候选、32保护、旧五轮/旧root、SDK raw/有效reader/修复Delta和40链的当前保护摘要均通过。 | 不等于全用户cache/mtime审计。 |

实际可消费boot包为 `runtime-source-file-r001/run-r001/source/core/core-backend/target/CoreApplication.jar`，SHA256 `0bce5ec4ed0dbdd1ce2c9da3146543521625d3717829355ec1df45c0c0248003`，166574936字节。plain包SHA256 `73bdcb25d39c82ac3e90fcfb0cec03f716b685ddcc78f9bc76094406f51d38ff`，8626788字节。后续首片须固定实际boot字节，不使用同名旧包或作者计数替代。

## Collector失败与资源上限

collector-observation-error.json保留初次后处理守卫失败：它把所有artifact lastUpdated目标都要求源/副本存在，遇到真实缺失DmDialect6.pom后停止。该失败在Maven成功之后，与package exit0分列。随后只读取既有raw与产物，把262成功和1缺失尝试正确区分，没有造POM或重跑Maven。当前完整报告与实际路径/marker/字节重算一致，既不抹掉初次采集失败，也不把它混为构建失败。

14个原资源有13个打包。12个与源码字节一致；application.yml的变化精确等于正常Maven将@profiles.active@、@project.version@替换为已冻结desktop、3.2.0，target/plain/boot字节相等。sql/sqlTemplate.stg确实没有进入target/plain/boot。独立实读公开SQLProvider与SqlTemplate，三处直接调用为STGroupString(SqlTemplate.PREVIEW_SQL)，模板为Java字符串；明确范围搜索公开core-backend/src/main/java及SDK非target Java，只找到SQL_TEMPLATE常量定义，未找到直接stg文件loader。因此仅记录打包事实及后续资源使用上限，不能先验认定核心查询故障、要求改POM或增加缺陷分母。动态反射、专有扩展与实际查询未核，不宣称跨扩展可用。

## PRIVATE-H2首片与未完成义务

当前正常包来源可供PRIVATE-H2首片另卡匹配准入。由root冻结本报告、上述Jar SHA、私有配置/DB与迁移边界、loopback、最小env、启动/终止和观测要求，再按新卡执行。本lane不启动任何服务；当前没有证明配置安全、应用启动、数据库迁移、API、seed导入或真实保存重开。

原24CR/11QAC/7Sessions、20/24、CR21–24开放、S052 doing、S053 todo及N01/延期责任保持。56家族、维护入口/BDD、QAC08、DEV49和最终独立验证/Stop Gate等全部原义务继续。正常backend包来源通过不替代产品与Goal完成条件。
