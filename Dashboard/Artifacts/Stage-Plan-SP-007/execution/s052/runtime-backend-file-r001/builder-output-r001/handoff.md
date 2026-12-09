# 单次当前backend正常desktop打包交接

本卡精确package -Pdesktop仅执行一次，exit0，session52712已结束无live。没有重跑SDK、重试、补种、改源码/POM/版本/metadata或启动应用/数据库/浏览器。实际固定argv/env/settings与-o＋仅file保持。

编译输入列表集合精确为419个冻结backend原Java＋63个本轮QueryDSL生成Java，共482。APT、build-helper、flatten、正常antrun空dist move、两次Boot repackage均在原始日志中可定位。一次Tests are skipped，测试未运行。

最终CoreApplication.jar为166574936字节，SHA0bce5ec4ed0dbdd1ce2c9da3146543521625d3717829355ec1df45c0c0248003；manifest指PropertiesLauncher和io.dataease.CoreApplication。target/classes的611文件（598class＋13资源）与boot和最终保留的plain core-backend-3.2.0.jar逐项字节一致。229个嵌入lib中228个与私有m2对应，1个jarmode工具与正常spring-boot-loader-tools内嵌Jar一致；99个loader class也与其正常内嵌loader一致。8个当前SDK逐一与原已核target/installed SHA相同。主类、saveCanvas API/请求、实现、manage、repository、实体class已实读；存在与字节绑定不等于业务测试。

原始日志先后写两次repackage及两个.original瞬时rename；运行结束这两个.original路径均不存在，实际留下CoreApplication.jar及plain core-backend-3.2.0.jar。报告给实际产物SHA，不编造消失的.original摘要。

JsonPath范围已触达，tree/classpath和最终嵌入Jar一致为3.0.0；原范围[2.9.0,)未改。原/私有metadata-central都保持44d9a236...，独立file发布metadata不存在且产生negative/resolver-status；fit2cloud metadata的HTTP offline拒绝消息实际两条。没有标准实际HTTP transfer；这些离线拒绝消息不等于访问公网。内部version-to-repository映射与OS读取系统调用没有完整跟踪，不升级结论。

14份源资源中13份实际打包，sql/sqlTemplate.stg不在target/两个Jar。当前核心SQLProvider44/79/158使用new STGroupString(SqlTemplate.PREVIEW_SQL)，SQLConstants的SQL_TEMPLATE仅常量定义；未找到当前公开核心直接加载stg文件需求。因此缺资源是打包事实，不能先验写成运行故障，不改POM、不新增缺陷分母。空前端dist正常move了1个空目录，无前端业务交付。

195个FileTransporter关联263个实际artifact tracking目标（连接可批量复用），坐标全部按目标Maven2路径推导，避免旧最近Resolving标签错误。262个成功目标原file/私有SHA及成功marker对应；1个com.dm:DmDialect:pom:6为确实缺失尝试，标准warning未阻本次package，其已有JAR来自seed，不等于完整descriptor闭包。另有1个JsonPath file metadata negative，不能混成成功artifact。263新目标均无本轮前像，只分列事后对应/缺失。-ntp无literal transfer事件，derived URL不是字面传输URL；非OS完整I/O/全禁网证明。

原1169源、原559seed、63候选、32保护、旧五轮/旧root、SDK/reader/raw与40个SDK源安装引用全部SHA保持。私有root运行前4618文件，后6015；新增1397（路径分类见result），改1个error_prone_annotations2.36.0私有tracking，删0；671个原metadata/tracking小文件已保留原字节。正常私有变化单列，所有目录700/settings600。后处理首守卫把Dm缺POM目标误当成功字节目标而停止一次，保留collector-observation-error；随后分类成功/缺项收集，不是Maven失败或重试，原source-before-after未覆写。

本包是当前正常backend desktop包及来源链候选，待独立Validator；编译/打包不是测试、启动、UI或产品通过。后续配置/迁移/私有H2/当前前端/保存重开等另卡。原24CR/11QAC/7Sessions、20/24、CR21–24开放、S052 doing、S053 todo及N01/延期保持。完成交回root后停写。
