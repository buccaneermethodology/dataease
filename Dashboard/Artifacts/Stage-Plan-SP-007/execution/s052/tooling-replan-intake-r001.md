# S052 成熟工具优先的选型核对与新设计

用户最新指令见tooling-steering-source-r001.md，是本lane直接authority。此前r002已交齐但未进行第二轮预审，原r001/r002/首轮失败保留。原24/11/7/56家族与正确业务方向继续；20/24不变。你是原Design作者，当前仅重规划，不实现UUT/安装依赖/启动服务或数据库/Git写。root已读取官方资料和仓库包/锁文件事实；你须独立评估，不照抄root偏好。

## 先做成熟能力选型矩阵

每行写成熟方案及官方来源、可直接复用的职责、项目必须补的最小业务逻辑、明确不自研的部分、实际依赖/版本核查状态、验证入口和剩余风险。默认浏览器为Playwright Test，Page/Context、自动等待/断言、fixture setup/teardown、网络事件/route、超时/并行/报告/trace均使用框架，不能重新造observer平台、通用Page adapter/clock/scheduler/runner/result协议。只建少量DataEase Page Object/业务函数，例如选图、展开details再读pre、复制粘贴、字段轴、DEV权限端口、undo/save/reopen，以及fixture数据/账号/资源归属和明确业务断言。不要只是把旧自研模块换名为Playwright。

场景按标准spec/参数化测试表达，保留源审计41方向与20更正、role3×2、field九reason/abort、stock排序/日期、numeric/S2/picture/history/date/region probe等独有语义。优先复用r002已纠正的纯业务数据和oracle，不能把框架fixture等同后端数据隔离。真实应用E2E、真实浏览器但合成页面的helper契约测试、离线业务数据验证三层明确，不得把后两者冒充DataEase产品链通过。环境缺少时明确未运行/依赖未具备，不以skip、假Page或通过mock补齐产品证据。

PNG不再由项目维护解析/CRC/过滤器。评估pngjs解码、Playwright内置截图比较；pixelmatch仅在离线视觉差异确需独立功能时直接引入，已有框架可用能力不重复加依赖。三种语义分开：字节相等用Node Buffer等标准能力；解码像素严格相等优先成熟decoder+标准buffer/很小的业务比较；视觉近似才用有明确阈值的截图/pixelmatch，不能用默认阈值放宽原strict检查。阈值0也不能未经验证就称RGBA字节相等，AA/alpha/透明RGB需具体例。尺寸不同显式不相等，坏输入不得成功。新方案不承诺自行验证完整PNG语法；库支持/格式边界和残余风险标明，不为保留旧未通过设计派生案例强建解码器。原图/证据不更新或改写，禁止自动接受新snapshot。

进程先按官方webServer对照启动/ready/gracefulShutdown/process group/reuseExistingServer/env/timeout；它的ready/403响应不是JAR身份或业务隔离证明。核指定版本的文档/源码或计划小型隔离spike，区分文档能力和本地实测。只保留必要JAR摘要、0700/0600 config、固定loopback/显式fixture归属/最小env及应用自然失败vs预期关闭/租约语义；不能未经对照重建完整进程管理框架。自然leader带同组子孙、unknown/身份漂移、父SIGKILL等先列风险/原must-have缺口及验证动作，不假称webServer自动解决。若确需极小launcher/preflight，说明框架缺口和成本/边界；不提前实现。测试JAR之外可用真实Python/Node子进程进行未来隔离控制，不启动真实业务库。

CSV/查询检查保留小型业务函数，使用成熟断言/标准csv/Decimal或现有解析能力，不手写CSV解析/新调度框架；可保留Python stdlib小函数+成熟unittest/Playwright调用，或选择证据充分的JS方案，不为统一语言引入无收益移植。CR24普通/-O、非空匹配样本vs合法零行、HTTP/code/resource/save-load/hard reload完整语义仍需闭合，不能因为换框架就消失。

## 依赖与风险

当前前端未声明且不能解析@playwright/test/playwright/pngjs/pixelmatch；无上述4种锁文件，根.gitignore忽略package-lock.json。Docker中de-playwright-api是远程截图API部署配置，不是现成Test runner，不启动privileged容器，也不据镜像名推断npm版本。官方metadata读取曾传输失败；隔离npm view（无安装/脚本、空配置、tmp清理）经纠正setup后返回DNS ENOTFOUND。精确版本、发布包许可证、体积/Chromium下载仍Unknown。候选项目许可证只能作为线索，实施前必须复核所选release并锁定，不能运行浮动latest安装。

提出最小依赖布置方案：沿当前前端直接devDeps还是独立private测试package+标准锁，给具体影响及可检出/复制闭包；避免升级生产依赖或重建全锁。可以考虑不受现全局package-lock忽略影响的标准npm-shrinkwrap，不自动修改全局ignore/强制跟踪。选最小可维护方案，不新增全局注册表。缺依赖限制规划/验证声明，但不妨碍完成选型；实施入口须另行满足匹配准入及必要权限。此lane不安装。

残余风险单独JSON，每项有ID、证据/Unknown、触发/影响、owner、分类（原must-have未闭合/执行依赖/非阻断残余）、近期动作/验证、是否需用户决定和当前处置。用户允许先记录并知会，不能把记录当原must-have已修、静默批准延期或抹掉原分母。不要为非阻断第三方边界造无限自研补丁。

## 新设计与既有材料映射

交tool-selection-r001.md、完整design-r003.md、cases-r003.json、source-trace-r003.json、residual-risks-r001.json和design-output-r003/交接索引。设计给最小文件/API/依赖/标准命令/数据/环境/失败传播/迁移顺序与验收，不写平台实现。保留旧259/299记录；新路线按义务/场景逐项映射到保留、复用、替换、退役或明确未覆盖原因，不为保留数量而重建被框架覆盖的基础设施。原始业务case身份尽量沿用，变更有原源/用户新指令反证。核心23旧行为观察等固定原输入不改，未来同语义GREEN保持其原目标。自研解码器/adapter专属工程case可退役但需理由/责任落点，不能混为原24义务减少。

首轮B01–B05/N01逐项说明在新责任分工下如何闭合或待验证；不把r002作者自检当独立pass。该重大工具路线调整为显式rebaseline，已用第1轮不重置，下一次为第2/3轮（新路线影响面完整审查+未变源/业务Delta复用）。方案应便于用户理解一条500→200粘贴/撤销/保存例子，明确框架/业务/未验证三者。完成后停写待独立预审，root继续父Goal；本lane不关闭CR/Session或签发安装/Builder准入。
