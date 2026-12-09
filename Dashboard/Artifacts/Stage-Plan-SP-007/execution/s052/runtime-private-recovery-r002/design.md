# 私有引擎初始化的最小配置恢复

首轮真实CLI/接口通过，但日志的引擎初始化错误阻止后续fixture准备。根因是Design给dataease.path.engine配置jdbc:h2:file:形式，而当前H2配置模型的既有安全校验拒绝file:片段。恢复采用原引擎默认同族的jdbc:h2:/绝对路径形式；不修改生产安全策略、源码、POM或Jar。

旧run-r001、秘密配置、数据库、四源full patch和原错误全部保留，新run-r002/新随机凭据执行一次。维护fixture改为显式合同路径/摘要以避免硬编码旧Design；仍只有原四小源，不造新进程或测试平台。原APIcase身份保持，新修订补读取实际engine记录并核初始化错误，不以端口或model200代就绪。引擎文件缺失只报观察；Java原始终态不可见仍Unknown，不能关CR22。

实际Builder须等首轮独立审查和本Design预审的真实报告并绑定准入；当前只Design不执行。
