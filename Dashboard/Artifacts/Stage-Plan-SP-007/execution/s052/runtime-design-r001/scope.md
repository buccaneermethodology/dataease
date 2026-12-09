# 后续最小浏览器与隔离产品运行设计

这是原DE-QUALITY-001 / S052的Design步骤，不是新Goal，不启动运行。用户已授权本Goal必要操作，继续遵守独立Builder/Validation职责。原24CR/11QAC/7Sessions、20/24和S041–S046延期保留。

在现有只读环境评估基础上，设计最少可实施的下一步：优先系统Chrome公开channel的任务独有烟测；复用Playwright Test，以DataEase业务POM/fixture/spec补CR21维护入口；为原QAC03保存离开重开和必要受影响类型准备私有H2/JCache运行方案。保留56旧新映射，不扩成默认56全新UI回归。先选择一条能实际跑通的原关键链路，随后按影响核定增量验证，不能以helper通过代产品通过。

只写本目录design/下设计文件，不写生产/测试/配置实现，不启动任何browser/JAR/DB/cache，不构建安装联网，不读用户profile/实际配置/无关凭据，不触碰正在实施的exit见证。必要源码读取使用白名单结构和摘要，避免输出配置字面量。

必须交付：design.md，completion-contract.json（下一有界Builder的实际文件/路径/固定命令/正反例/清理边界/非目标），source-and-runtime-inputs.json（完整必需源码及已有依赖摘要，unknown保留），handoff.md。不要重复大段既有报告。

重点：1.烟测用现有成熟框架/固定任务HTTP页面，查Chrome实际版本、交互、截图和正常清理；不访问旧TCO file页面；只证明浏览器能力。2.当前前端现有依赖/启动入口与任务新API代理；不升级生产依赖。3.真实后端当前来源闭合的最省成本路线：旧JAR仅历史依赖，可否复用S047显式javac覆盖当前七个生产Java源和必要SDK再以标准classpath运行；如不能给具体原因及正常最小Maven路线，不改二进制或偷换当前源码。4.私有JVM home/work/null/config/metadata/engine/cache/log/资源目录、新loopback端口、迁移/调度/外连边界与自有fixture准备恢复，必须逐项落地设计，不能仅称desktop隔离。5.CR21小型业务辅助入口、现有冻结业务预期和清晰运行说明；先一条原500/200复制粘贴/撤销/保存重开链路，实际类型依据影响和DEV49来源而定，不自动新增全量UI平台。6.无新实现时RED只定义未来观察及可信失败fingerprint，不预造运行结果。

声明上限：最小可执行设计候选；不签准入、不关闭任何CR/Session/Goal。若需新增依赖/产品修改/不满足原义务，列具体差异与替代，不自行扩大或缩减。
