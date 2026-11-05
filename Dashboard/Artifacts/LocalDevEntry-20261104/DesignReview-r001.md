# 固定开发入口恢复设计独立审查 r001

- reviewed_at：2026-11-05T02:17:15.745564+00:00。
- reviewer/source：`/root/local_entry_reviewer`；不参与候选脚本设计或实施。
- snapshot_id：`LOCAL-DEV-ENTRY-DESIGN-r001`；as_of_state：下列10项输入的当前逐字节摘要，候选未安装，无新运行证据。
- 本交付物第 **1/3** 轮。一次性检查范围、启动链、互斥、限流、暂停、固定端口、既有服务保护、版本与声明边界。
- **裁决：NEEDS_REVISION（需要修订）；1项实现阻断，另有非阻断建议。** 可继续受影响设计/候选修复；当前不准入对外部启动目录的安装。本结论不是运行验证、最终完成或S02产品验收。

## 原任务与结论边界

用户要找回既有固定入口，使数据库、开发服务维持可用并使用最新功能。当前方案沿7070开发前端、8100既有后端、3307/6379原实例恢复；Terminal桥接继承原Documents访问边界。旧app-startup仅RunAtLoad且KeepAlive=false，无法在后来应用退出后重新触发；该静态原因成立，但不证明7070上次退出的根因。

只读核对现有候选、原字节、Goal/Contract/Context/Design；分别运行`/bin/zsh -n`检查两个候选，均exit0。没有启动脚本、服务、UI、HTTP、数据库、修改候选或读取凭据。未来恢复/登录测试不能写成已发生。

## 阻断项与安装前条件

### B01：缺pid的锁目录可永久阻止全部恢复

`candidate/start-dataease.command:14`开始的锁逻辑在`LOCK_PID`为空时直接输出“已有启动任务执行中”并exit0。若shell在mkdir后、写pid前被终止，或写pid失败而尚未注册EXIT trap，留下的目录没有有效pid；其后每次手动/自动启动都会同样exit0。watcher每次虽能开Terminal，仍无法恢复前端。这直接违背DEV03互斥与退出恢复目标。

要求有界等待初始化窗口，并在确认不存在活跃启动者后回收孤儿锁；不能将pid缺失永久等价于有人正在运行。还需防止并发回收者删除已被另一新启动者重建的锁：原`rm -f pid → rmdir → mkdir`三个步骤没有证明持有权。修复时应对锁身份/owner采用一致协议，或用本机已有的可靠锁原语，确保旧竞争者不移除新owner。验收至少覆盖正常同时调用、旧死pid、缺pid孤儿锁三种情形；若用受控夹具，明确它不等于真实启动验证。

### P01 已在本轮读入：候选LaunchAgent物化并语法通过

父Agent在本轮结束前补交候选`candidate/com.xiaomei.dataease.app-startup.plist`。独立读取并执行`plutil -lint`得到OK：原Label不变，ProgramArguments为`/bin/zsh`和服务目录ensure脚本，RunAtLoad=true，KeepAlive=false，StartInterval=30，日志沿原路径。背景程序不直接读Documents或凭据；原安装前缺件已消除。该检查不证明已部署或launchd当前读入新内容，最终需实际安装readback。

## 非阻断建议与必须保留的声明边界

- N01：**30秒是检查间隔，不是最大恢复时间。** watcher另有限流120秒，Terminal调度、数据库等待、Vite启动还需要时间；最近一次恢复后再次退出可能先等待限流。Goal/文档/最终答复须称“每30秒检查，恢复有120秒限流”，不得许诺30秒内恢复。
- N02：**watcher仅检测端口缺失。** HTTP404、API错误、Vite错误覆盖层或进程卡死但端口仍开，都不会触发恢复。这对“退出后补起”的有界合同可接受，最终必须明示；若要扩大为持续业务健康，需要另定错误判据和安全恢复规则，不能盲杀占端口的非本任务进程。
- N03：当前时钟回拨时`CURRENT_EPOCH >= LAST_EPOCH`不成立，会跳过限流，每30秒可能再次开Terminal。建议对未来时间戳/回拨定义恢复策略；一般正常时钟路径不因此阻断当前方案。
- N04：pause文件仅阻止后续watcher，不会停止已经在运行的应用，手动执行start也不看pause。文档应明确“暂停自动恢复”与“停止服务”的区别；恢复后最多等待剩余限流。
- N05：`kill -0`只证明pid存活，未核对属于启动任务，极端pid复用会把无关进程认作owner；可与B01统一增加owner/身份校验，不能无依据终止活跃pid。
- N06：后端复用既有jar不等于最新Java实现。最终实际检查须以“工作台登录+读取数据集+S02资源/开发复制入口”证明可用，并准确说明前端当前工作区源码/后端既有构建。若具体已交付功能需要新后端而运行失败，应补精确增量再验证，不能通过文字边界宣称用户所需最新功能已齐备。
- N07：`curl -f`只检查HTTP状态；defaultLogin若返回业务错误或HTML兜底也可能exit0。它可以作为启动粗就绪检查，不能替代DEV01浏览器和业务读取。最终必须独立检查实际响应形状和页面可操作性。

## 已检查无问题与未检查

已查：原用户意图、原四服务与固定7070路由、旧RunAtLoad缺补起机制、Terminal bridge/TCC分工、只启动缺失端口/不重启已有8100、前端直接本地Node/Vite且`--host127.0.0.1 --port7070 --strictPort`、未绕过lint或自动安装/拉远端、原后端配置路径未变、MySQL/Redis不由新脚本重建、pause位置、正常数值时间戳限流逻辑、stdout/stderr沿既有日志、两个zsh语法exit0、写前原件存在。

未查：真实Terminal调用、LaunchAgent重载/执行、原数据库与后端业务身份、登录及完整页面、实际Vite/HMR、退出恢复、各脚本当前安装权限、完整关机重登录、休眠唤醒、后端源码与jar逐字节构建一致性。未查原因是本轮限定只读设计审查，且运行/部署尚未提供。

本委派未附可接收端复验的lane card canonical digest，不能声称已满足项目完整G11/执行准入。父Agent应在实施前绑定实际Topology、DesignReview和admission，在后续正式验证交接提供卡及摘要；这里的10项read manifest只绑定本轮独立设计认知，不替代card或admission。

## 准入建议

修复B01、部署时核对P01实际读回、保留上述边界并验证准确admission后，可实施这次有界入口恢复。第2轮应一次检查实际安装差异、浏览器登录与业务读取、受控新前端退出恢复、健康幂等调用、外部配置readback、说明文档及最终diff；无需为设计文字再机械单独消耗一轮。仍不得提前判当前交付完成。

## 输入清单

| 路径（相对本任务目录） | SHA-256 |
| --- | --- |
| UserRequest.txt | `c6754d9fa9fd1ffa4fdf8ecf58886a48af9b2fd643cc72d1fcfa382f97c6b6fd` |
| Goal.json | `d6165a16e99fcb5e167e8541a4e3e11ec949cbf087f6f640821abee035f4c286` |
| Contract.json | `0653325a57d7d9ddab07aea9b6beb7297ef2c54a5532978b1e719a7c21e47667` |
| Context.json | `97d7a94ea80f3fb2bcf42f73fe10ae7698cd6508ce65e834208ad76aebd298a1` |
| Design.md | `6e27300f79d0bad6c905cd2b70912f0b7ea214745b123801e5b0121fffdcf801` |
| candidate/start-dataease.command | `5e1fa29406565bc2607233a6b8ce5d3ac789bacb1257f7aa254a0e87dacb933f` |
| candidate/ensure-dataease.command | `73ba789a643ab57961fa4c2f292c88724940b8d7e103e30ffb09acd2a88c70e3` |
| before/start-dataease.command | `ccca66b475bd7f73f72114b31371a7262321b9c16be3c762152f9b82c48a7f56` |
| before/com.xiaomei.dataease.app-startup.plist | `772eb7037d800174b518b7a237ab684d1edca8e858bb0d32b2d4061d2997f386` |
| candidate/com.xiaomei.dataease.app-startup.plist | `0abef1d763102902f109170898c45ee9ef3964142b8d06781e663ed493308df5` |
