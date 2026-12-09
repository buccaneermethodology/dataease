# CURRENT-SOURCE 独立Design预审（首轮全基线）

Design Freeze Validity：**PASS_WITH_MINOR_FIX**（边界与固定路线成立，保留1项非阻断精度整理）。Implementation Entry Readiness：**READY_FOR_MATCHING_MINIMAL_ADMISSION**（可以由root给独立Builder签发摘要、action、target均匹配的新准入；本报告不是准入，也不是构建成功）。当前阻断0，非阻断1。

本lane按唯一卡 `pre-review-card.json` 接收，canonical SHA `7189a6a7979cacafecf7db92b3db35b90570d7a89126977dd026370a537aa196`；重新validate/render及context validate通过。审查当前四件设计及其实际输入、14 POM和Maven真实脚本；仅在pre-review写本三件。未执行固定准备脚本、Maven、Java、安装、网络、服务、浏览器或产品；未读取用户settings/rc/.env或外部真实配置值。仓库资源只列路径/摘要，不输出配置值。工作区既有大量修改保持，未暂存、提交或回退。

## 已核覆盖与裁定依据

| 面 | 本lane实际核验 | 结论及上限 |
| --- | --- | --- |
| 精确输入 | 1169源码/POM/main资源、502 seed、5 toolchain、8 required_refs，共1684行逐项重新读字节SHA/大小及普通文件/非symlink；全部相符。另复验卡/context/四件/scope/Goal。 | 是本次静态来源绑定，不是构建产物证据。 |
| 源码闭包 | 独立枚举SDK与backend的实际POM及src/main，排除target/static/dist/flattened和两份DS_Store，合并根/core父POM，得到1169；与清单集合精确相等。14 POM、722 SDK Java、419 backend Java、14已跟踪资源。保存API saveCanvas/updateCanvas、Spring CoreApplication和server实现均包含。 | 无七源合成main、旧target/static/Q、前端或XPack实现替代。所有当前主源码进入正常编译路线，不声明逐行审计1141份Java业务逻辑。 |
| 14 POM与生命周期 | 核parent/module/dependencies/build/profile。根仅聚合sdk；sdk三个子树及其叶模块均齐；core父仅解析，单独backend -f不执行前端聚合。显式desktop使同POM默认standalone失活，保留substitute，只含本profile H2；distributed及其排除不启用。 | 与维护者当前架构相符。SDK install之后才可backend package，不预设有效模型或编译结果。 |
| 正常生成物 | 根flatten在process-resources，更新私有flattened；backend apt/build-helper在generate-sources生成并加入QueryDSL源。desktop antrun在generate-resources move隔离空dist到static，Boot repackage正常执行。 | 全部生成/移除限已知私有路径，不clean原树。空dist只支持后端来源构建，不冒充前端。 |
| 测试语义 | 两命令maven.test.skip=true；backend Surefire另有skip=true。 | 构建即使成功也只说明构建，不能记作测试通过。 |
| 固定准备argv | 对JSON解码后的真实argv[3]做ast.parse；检查Path/相对路径拒绝、普通文件/非symlink/SHA、逐项copy2、目标独占、复制后SHA、固定root新建、settings O_EXCL 0600；生成settings的AST常量与合同两份内容完全相等，XML解析成功且无子配置。 | 无运行副作用。已绑定路径无绝对/..目标、无重复；source/seed解析后均在各自源根内。1684项摘要目前无漂移。保留N01中间目录mode精度。 |
| Maven真实入口 | 读固定3.9.11 libexec/bin/mvn。31–45行rc入口由MAVEN_SKIP_RC=1关闭；182–183行MAVEN_BASEDIR决定jvm.config位置；216行MAVEN_ARGS不继承。直接JAVA_HOME，固定PATH，不经brew默认Java选择；不继承MAVEN_DEBUG_OPTS/MAVEN_CONFIG/JVM注入变量等未列env。 | repo当前无.mvn；复制清单不带.mvn；source固定且无新增jvm.config/maven.config/extensions.xml。工具链5项绑定通过，release为Homebrew 21.0.12.1；不声称完整JDK/Maven二进制闭包已静态验收。 |
| 实际环境与settings | 两JSON commands完全相等、两条env_inherit=false且同一固定字典；HOME、user.home、repo.local、TMPDIR/java.io.tmpdir、cwd、-s/-gs均指私有根；两settings为有效空XML。两步-o/-B/-ntp固定，第二步以第一步实际成功与本轮SDK安装物为前提。 | 原用户settings/rc未读，用户m2只作白名单读取，不是写目标。env必须以完整替换字典传入，不能把键更新到继承环境。正常日志与退出仍待实际执行，不把静态路径检查称作OS沙箱保证。 |
| 128坐标/502初始缓存 | 每个坐标existing_files均存在对应精确seed行；JAR/POM/checksum/_remote.repositories及json-path原metadata逐文件绑定，不整目录，不携带lastUpdated/resolver-status/settings。除license-sdk外没有旧dataease自有SDK安装物。 | 明确只是初始白名单。直接/嵌套BOM、传递依赖、plugin realm最终按标准离线Maven判断，允许真实非零日志驱动有限本地补种；不要求预建resolver或go-offline平台。 |
| 具体依赖限制 | DmDialect6仅已有JAR、POM缺失，不造POM；json-path保持源码[2.9.0, )，缓存metadata含2.9.0/2.10.0/3.0.0，2.10.0 JAR缺失不要求下载全候选。Boot BOM ehcache3.version=3.10.9，classifier jakarta独立于根无classifier 3.10.8键。 | 由真实标准离线解析决定warning/block/实际范围版本，不预判成功，不偷换版本、repository来源标记或旧二进制。license-sdk是已有外部binary，不冒充本轮源码。 |
| 产物与资源来源 | 合同要求本轮SDK target与私有m2安装物相等、最终boot包manifest/classes/保存API链/BOOT-INF/lib/资源与源摘要绑定。sqlTemplate.stg在输入但不在POM includes。 | 实际Jar名、资源过滤/打包、依赖版本与class字节必须执行后读回；未产出前全为required/not_run。旧0e9840 Jar不能参与替换class或提供运行来源。 |

## 集中发现与最小实施范围

唯一非阻断项 `S052-CURRENT-SOURCE-PRE1-N01`：设计“目录0700”若解释为所有深层目录，宽于 `Path.mkdir(parents=True, mode=0700)` 的Python语义。中间目录受默认mode和继承umask影响；固定准备未设置umask。新root与明确顶层目录仍为0700，外层私有性没有被此项破坏。建议作者限定文字承诺，或显式umask 0077并重绑；如选修改入口，做确定性短复验即可，不重开完整预审，也不将其升级为当前固定离线尝试阻断。详情见findings.json。

root可准入的最小范围：在尚不存在的固定run-r001内执行绑定的私有准备；按原清单复制；以固定替换env执行标准离线SDK install；成功并绑定本轮SDK后执行backend package -Pdesktop；保全完整stdout/stderr、argv/env键、真实退出/时点及实际生成物/来源；失败立即停止该序列。依赖缺失时保留错误阶段和精确GAV/type/classifier/extension/repo ID，只盘点相应本机坐标；新增有限seed须追加manifest并重新匹配准入，不能本卡自动扩权。本机真正缺失另交root来源/下载卡。编译/API/资源问题另卡修复，不退回旧Jar或缩小源分母。

当前设计不需要先证明全部离线依赖闭包、不需要自建resolver/runner、不需要未来GREEN才可准入。接收本报告不能直接启动Jar、数据库、Vite或业务浏览器，不能写原源码/用户cache、改版本、联网、复制XPack或执行Git交付。

## 未核及后续责任

本lane未执行准备、版本命令、两步Maven和任何生成物检查；未验证完整有效模型/依赖/plugin realm、实际class/资源/Jar、测试或启动。它们是Builder真实日志与随后独立Validation义务。未逐行语义审计所有当前Java与仓库配置，不读取外部用户配置；PRIVATE-H2/迁移/loopback/minimal-env、当前Vite、私有ID/字段/API、真实seed导入及保存重开仍待后续卡。已找到种子不等于已导入或业务已通过。

退出27包既有独立结论不重开、不外推；完整group cleanup/raw SIGKILL等原边界保留。完整56家族、CR21–24、CR23/24维护入口/BDD整合、QAC08、DEV49、S053及最终独立验证/Stop Gate继续。原24CR/11QAC/7Sessions、20/24与所有原Goal完成条件保持，当前未关闭S052或Goal。
