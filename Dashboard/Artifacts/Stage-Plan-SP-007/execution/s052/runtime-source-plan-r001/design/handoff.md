# CURRENT-SOURCE 设计交接

本片交齐design四件，可进入独立预审，尚未构建或获得实施准入。唯一入口为同目录`completion-contract.json`，精确文件/缓存/工具链/argv/env见`input-manifest.json`，操作及来源边界见`design.md`。卡片canonical SHA：`43810361f834d8575628e11e744b4fbe21eff25fada2d6e3150830d5f5a70784`。

最小路线已固定：全新`runtime-source-r001/run-r001`任务根，1169当前源输入（14 POM、SDK main722、backend main433），私有m2/HOME/tmp/空-s/-gs，Maven3.9.11与JDK21.0.12.1；先正常根SDK install，再独立backend package -Pdesktop。仅隔离树建空前端dist供desktop资源move，前端仍走后续当前Vite DEV。不用七源javac合成main或旧Jar，不复制target/static/Q、用户配置、XPack或全m2。

初始依赖为128坐标、502已存在白名单文件；不是完整有效模型或传递依赖承诺。全部生命周期插件JAR/POM已有，嵌套模型/传递库/plugin realm仍由标准离线Maven实际判定。已具体保留DmDialect6的POM缺失、json-path范围metadata及2.10.0 JAR缺失；后者不是要求所有候选都下载。ehcache jakarta按已读Boot BOM为3.10.9，不能误用root无classifier的3.10.8。

已核Maven真实mavenrc/MAVEN_ARGS/jvm.config入口，固定`MAVEN_SKIP_RC=1`与显式env字典，不继承JVM/Maven注入变量；原repo无.mvn。任务source不复制.mvn；user.home、repo.local、user/global settings均私有。没有读取任何用户rc/settings/.env、凭据或真实外部配置值。

未来Builder入场先复验全部输入；源码或toolchain漂移反馈root重绑，不默用。标准离线失败保全具体missing坐标，逐坐标从本机补已有缓存；缺真实artifact再走单独依赖来源/下载准入，不静默联网、升级、造POM或修改旧Jar。编译错误另交独立修复，不缩当前源分母。

成功的可声明上限为“当前SDK/backend正常构建来源候选”。需实际SDK安装物、backend class/BOOT-INF/lib/资源、正常Maven日志及最终包与源码绑定；tests明确skipped。`sqlTemplate.stg`当前POM资源包括规则可能不打包，需按实际条目保留该上限。真实启动、私有H2/迁移/配置、当前前端、ID/字段/数据导入/API和业务保存重开均未由本片证明。

本轮只写这四件，未写产品/测试/退出候选或执行Dashboard现态，未运行Maven、Java、浏览器、服务、安装或网络。已冻结退出候选27源保持；Chrome smoke实际2/2和seed找到作为既有事实，不重做、不升级成DataEase通过。原24CR/11QAC/7Sessions、20/24、N01/延期、CR21–24未闭合及S053责任保持。
