# S052 私有后端首片冷启动

本目录只提供固定双配置准备、标准 Playwright `webServer` 配置和单个 request-only 案例。
实际 Jar、Java、Node、CLI、端口18347、私有根和启动argv绑定在
`runtime-private-binding-r003/completion-contract.json`，摘要漂移立即拒绝。

先用绑定Node执行 `prepare-owned-config.mjs`，仅允许尚不存在的新任务根。
准备器生成新随机H2用户名及密码、两个字节相同的私有配置，并预建两个空秘密JSON。
JSON作为合法YAML交给现有Spring解析。28项策略中两个默认秘密键省略，由应用正常生成；
不复制模板凭据。配置与秘密文件0600，目录0700，失败目录和新库保留。

唯一运行入口是合同中的标准Playwright CLI命令。配置在真正CLI进程设置umask0077，
Java通过标准webServer继承；Java环境由合同的`env -i`重建。
标准webServer是唯一启动及停止owner，禁止复用已有监听。

案例只GET `/de2api/model` 与 `/de2api/user/info`，无浏览器、CSV、fixture或业务保存。
不记录完整响应、请求头或凭据，不录trace/HAR/视频/截图；标准报告及应用日志只留私有根。
应用启动会对新空库执行正常初始化和迁移，因此request-only不等于无副作用读取。

HTTP200和社区用户响应不单独证明私有进程身份或真实权限。
Jar/本次PID/端口/profile/文件/迁移必须关联核对；准备文件不证明运行成功。
标准停止意图、Java实际code/signal、shutdown和监听消失分别记录；不可见时保留null/Unknown，
不得由Playwright CLI0或旧Node toy填补。本片失败不自动重试或修产品，后续auth/CSV/UI另卡。
