# 最小运行设计解析稿 r002

本稿由root作为Design协调角色，按独立预审B01集中修正；旧独立Design及FAIL原件保留，不追认其已经准入。实际实现仍交独立Builder，另一Validator核验。当前未运行、未实现，不改变原24CR/11QAC/7Sessions、20/24和延期。

唯一当前实施对象仍为RUNTIME-SMOKE四个新文件和固定两个技术用例。完整可执行合同见completion-contract.json，原3570源/214依赖清单继续按实际摘要引用；产品后续片不是本次准入范围。

首片采用标准Playwright Test browser/context/page fixtures，use.channel=chrome、headless、640×360、scale1、workers1/retries0；项目只写小node:http fixture，worker内127.0.0.1:0及两条固定页面。标准框架提供临时profile、测试context隔离及浏览器收尾，不自行launchPersistentContext，不传profile路径，不连接已有窗口/CDP。

撤回的仅是Agent派生承诺：逐case独立persistent browser、profile位于证据根、逐case必须证明browser断连/profile删除。这不是删除原用户义务。身份正确、真实按钮0→1、实际Chrome版本、PNG原件/摘要/640×360，以及同核验函数拒绝HTTP200错误身份的具体指纹保持不变。截图不自比较、不升级视觉或产品结论。

为保持标准fixtures实际为本地新会话，config入口拒绝存在PW_TEST_CONNECT_WS_ENDPOINT、PW_TEST_REUSE_CONTEXT、SELENIUM_REMOTE_URL任一键的执行环境。只查键存在，不读取或打印值，不扩建环境管理器。项目finally只关闭自己的HTTP资源，主错误与teardown错误走标准失败；不声明操作系统全部后代或profile删除已被独立观测。

首片固定命令/目录/2case和写排除全部见完整合同。若本机Chrome确不兼容，保留失败再以锁版标准下载路线另立准入；不自动安装、换浏览器或读用户profile/TCO file。首片不启动产品/JAR/H2/Vite，也不关闭CR21/Session/Goal。

后续CURRENT-SOURCE仍用隔离源码树正常SDK/backend Maven和当前Vite DEV；按独立预审N01补充任务自有-s/-gs，私有repo.local不等于settings隔离。未来占位路径须在对应卡中固化，不是当前可执行命令。PRIVATE-H2逐路径/迁移/新端口边界保持。后续业务仍为三个独立身份：gauge一次正常保存重开；history零保存；save-failure一次尝试零成功，不拼改oracle。

原seed Unknown现有新增静态来源：fixture-seed-readback-r001.json绑定原30行CSV、原Source/Oracle/Plan，基础5列逐值一致，独立计算14行6761和8行5093。未导入私有环境，私有ID/字段/API/保存重开仍未知。该补充不改变原业务期望，也不阻首片。

本轮Delta只需核B01标准fixtures和撤回承诺、远程/复用控制、N01后续settings及新摘要；不重做未变3570源码、56身份或图片/离线矩阵。所有实际结果保持not_run。
