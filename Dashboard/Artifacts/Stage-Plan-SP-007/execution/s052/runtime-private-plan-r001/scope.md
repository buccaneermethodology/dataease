# 私有H2启动与最小业务fixture的精确设计

继续原DE-QUALITY-001/S052 Design，不是启动或新Session。原24CR/11QAC/7Sessions和20/24保持；独立source-build Design由另一lane准备，勿碰其产物。Chrome标准2技术case已有独立有界支持，不再运行或设计烟测。

仅写design/下design.md、completion-contract.json、input-manifest.json、handoff.md。基于已有readiness及resolved-r002后续PRIVATE-H2/CR21路线，核必要真实代码/API/启动配置，给下个独立Builder可执行的最小隔离启动/fixture准备合同。当前不实现/构建/启动/联网/安装，不读取用户实际配置/账号/token/数据库，不输出配置中的任何秘钥/IV/口令常量。所有配置读取只白名单语义/必要键名和摘要，不复现旧E03输出偏差。不读取复制XPack专有实现。

重点1：具体私有JVM home/work/null/ConfigUtils固定配置+Spring配置/metadata和engine不同H2文件/cache/log/所有资源路径、新loopback端口、profile=desktop/迁移调度/可能外连。只引用当前source-build未来产物作为占位依赖，不把旧JAR当当前源码，不在本片更改产品。必须设计有效配置/目标文件/监听/迁移的实际回读与只清理自己资源的规则，复用标准webServer/fixture/既有退出见证，不写新manager。

重点2：沿当前公开SDK/API/核心server/substitute确认新空库的社区本地身份/认证入口与本Goal DEV权限桩能否正常进入编辑器；只读源码推断不能报实际可用，不得访问当前用户/已有服务或借旧Token。真实权限仍延期；不要改鉴权绕过接口。精确列出未来冷启动和新自有账号/资源的可观察前置、失败指纹及未知。

重点3：原30行TeaMaterialExtended-r001.csv/Source/Oracle已找到，基础列一致且200/500静态重算6761/5093。核普通产品CSV导入/自有数据源/数据集/字段目录/新仪表板的实际入口，列私有fixture创建及ID映射、完整RowAuth树构造/读取途径，不能用page.evaluate写Store替代真实动作，不对历史ID直接写。允许正常API只做setup/readback；业务copy/paste/undo/save走真实UI。原gauge正链一次save后重开500，history零save与save-failure1/0仍独立，不拼改oracle。setup写入与业务save计数分账，明确失败恢复/私有资源回收。无法只读确定的交互值保留Unknown并给首次安全观察，别凭猜测补平台。

输出应精确可落地且尽量短：未来配置key与路径映射、既有入口与调用方、最小步骤/正反例/清理边界、写排除及下一匹配Builder范围。当前只Design候选，先独立审再准入，不关闭CR/Session/Goal。不要再生成泛化工具矩阵或把56映射变成默认56UI全跑。
