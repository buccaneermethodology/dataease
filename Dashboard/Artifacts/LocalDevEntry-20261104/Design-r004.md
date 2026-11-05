# 固定开发入口恢复设计

本任务由当前用户要求恢复既有长期开发环境授权。固定入口为 http://127.0.0.1:7070/#/workbranch/index。沿用 MySQL 3307、Redis 6379、后端 8100、专用 dataeasev3 和原凭据。应用运行模式仍为 standalone，不能代替真实权限验收。

## 已定位问题

当前 MySQL、Redis 和后端仍运行；7070 无监听。旧 app-startup 只 RunAtLoad，KeepAlive=false，没有定时检查；其启动进程正常退出后，后来前端退出不会补起。前端上次退出的根因未知。8100 的静态首页与脚本 HTTP200 不构成登录页真实可用证据。

## 最小变更

1. 更新既有 start-dataease.command：保留 Terminal 的 Documents 访问边界，系统shlock原子PID锁互斥（回收死进程锁）、不重复启动占用端口，前端改为直接调用本项目 Node/Vite，固定 7070 并 strictPort，保留 dev 模式、现有 lint、DEV 验证开关及代理。
2. 新增 ensure-dataease.command 到既有服务目录：应用均监听时立即退出，缺应用端口时桥接 Terminal；启动限流120秒（时钟回拨时重置等待），watcher也用shlock互斥，支持 autostart.paused 显式暂停。数据库和缓存仍由原 KeepAlive 服务维护，脚本不重建数据或更改凭据。
3. 更新原 app-startup LaunchAgent，RunAtLoad+StartInterval=30，执行 ensure；不使用 KeepAlive=true 不断拉起 Terminal。
4. 检查登录、数据集读取、S02仪表盘和开发复制按钮；受控结束本轮新启动的 Vite，观察 watcher 恢复；执行两次健康检查确认不新增实例。

## 最新代码的边界

Vite 从当前工作区读取前端源文件，改动由 HMR/刷新生效，不自动拉取远端。现有后端进程运行已构建 jar，本任务不自动编译/替换 jar 或停止可能被其他任务共用的后端；Java 源码不热更新。不得宣称全部 Java 源码与现有运行 jar 一致。若确认具体新功能缺少后端实现，形成精确增量后再安排受控构建更新。

## 验证与回退

只对本轮新启动的前端做退出恢复实验，不终止既有 Java/MySQL/Redis。浏览器自动化读取本机安全配置用于登录，只输出布尔与非敏感业务计数，不保存密码/Token/登录存储。浏览器只读取数据和资源，不保存/变更业务数据。已有登录服务、启动脚本和环境指南的写前字节位于 before/。回退恢复原文件并重新加载 app-startup；不会删除业务数据。休眠、关机或用户未登录期间不保证可访问；完整重启周期未实测。

本任务使用项目 sge-governed-checkpoints；主 Agent 负责设计、实施和收尾，独立 Agent 按同一交付物最多三轮、每轮一次查全复核。原 S02 已冻结 AC/证据不变。

## 首轮修订与准确边界

B01已在candidate-r002改用系统shlock，安装前需完成孤儿/死PID/活跃持有者锁检查。候选plist已物化并plutil通过，P01已由reviewer补读消除。每30秒仅检查应用端口缺失，实际恢复另有120秒限流及启动时间；不自动修复仍监听的HTTP404或卡死。不盲杀进程。autostart.paused只暂停自动恢复，不停止服务或阻止手动启动。新增open-dataease.command为用户双击的一键恢复并打开固定入口，后台watcher不反复打开浏览器。

## 最终候选 r003 的锁机制修订

本机shlock实际测试无法回收空/死PID文件（失败原件保留），因此未安装r001/r002。r003改为Python标准库fcntl.flock内核排他锁，锁文件永不删除，文件内容不作为owner；进程退出或被杀由内核释放。三个命令start/ensure/open共用dataease-service.py，LaunchAgent直接运行ensure，Terminal运行start以继承既有Documents访问。子服务close_fds=True不继承启动锁。真实锁与watcher替身检查9项通过（lock-and-watcher-checks-r003.json）。仅candidate-r003为待安装版本，上文旧手工/shlock方案为历史。

## 真实恢复失败后的 r004 修复

运行时发现原Terminal默认交互shell出现oh-my-zsh更新提示，消费启动命令的首字符，导致Users/...相对路径不存在；原浏览器连接拒绝保留。r004新增DataEase-Recover.terminal与DataEase.terminal，设置RunCommandAsShell=false直接执行系统Python的start/open，watcher改打开恢复profile，完全不修改用户.zshrc。后台不访问Documents，Python仍由Terminal托管。只部署candidate-r004。
