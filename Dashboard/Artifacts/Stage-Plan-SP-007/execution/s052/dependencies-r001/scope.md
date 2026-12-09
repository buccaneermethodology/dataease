# 独立测试依赖准备

继续已授权S052成熟工具路线；仅在private测试包准备精确@playwright/test1.65.1、pngjs7.0.0及标准npm-shrinkwrap，不修改生产package/全局锁/旧58/已冻结business。先npm生成标准锁，逐已知SRI核对，再npm ci忽略安装脚本，最后npm shrinkwrap与已安装许可/版本回读。Chromium下载、Playwright运行/任何服务、JAR/数据库/产品场景不在此安装准入内。

前置来源是第2轮safe-next-slice的独立依赖/spike切片及第3轮已冻结成熟工具职责；此处只做其中依赖准备，不把包安装当框架/进程/RGBA或产品通过。未知可选传递依赖须实际记录，不把原4包元数据冒充完整安装闭包。

所有输出/缓存限本测试包、自有0700 tmp缓存和本证据目录；忽略scripts，明确跳过浏览器下载。只通过官方registry/npm标准命令，网络受限按宿主审批恢复，不绕过策略。许可、体积与锁实际回读后再开始相应独立实现/验证；生产/XPack/用户服务不接触。
