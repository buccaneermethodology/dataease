# 固定开发入口恢复最终独立验证 r002

- reviewed_at：2026-11-05T02:45:19.030831+00:00。
- reviewer/source：`/root/local_entry_reviewer`；未参与启动器实现、安装、浏览器driver或恢复实验采集。
- snapshot_id：`LOCAL-DEV-ENTRY-FINAL-r004`，本轮显式rebaseline到`FinalSnapshot-r002.json`所引用的`Closeout-r002.md`；旧快照和旧收尾原字节均保留。
- 本交付物累计第 **2/3** 轮；首轮设计B01等旧发现不改历史，修复按本轮实际最终交付判定。本轮发现全部一次列出，没有机械凑第3轮。
- **裁决：PASS_WITH_BOUNDS（在本机固定开发入口、当前前端源码及进程退出补起范围有界通过），DEV01–DEV05共5项有界通过，新增阻断0。** 可接纳该受审实际落地包并进入结果绑定/Stop Gate；此报告不预判尚未生成的Gate通过，不宣称生产就绪、真实权限、全量最新Java实现、全功能或完整关机重登录验收。

## 原任务、接收端入场与本轮更正

原用户要找回每次可用的固定本地入口，维持数据库与开发服务，并使用最新功能。最终入口为 http://127.0.0.1:7070/#/workbranch/index；服务仍是3307/6379/8100/7070原拓扑。Goal/Contract五要求没有改写；“最新”只接纳当前工作区Vite前端及本次实际可见的S02开发控件，后端既有jar及Java不热更新已在当前指南与Closeout明示，不能把运行旧jar表述成全源码自动同步。

接收端先对`FinalReviewCard.json`以canonical SHA `4d5aec1b590447f44337f5bb90563f9e258f66edc3b130691e8d3dd5d143106f`实际validate/render，均exit0，完整消费只读复核命令。随后本轮审查发现旧Closeout“实际只部署r004”的历史措辞不准确：r003确曾安装并启动失败。父Agent另存Closeout-r002，仅更正该句；独立diff确认其它正文不变、旧字节保留，重新建立完整baseline，未重置评审预算或功能测试分母。

补充卡r002第一次接收端validate/render均失败：`full_baseline must not bind a parent snapshot`；未当作入场通过。修正为另存`FinalReviewCard-r003.json`，canonical SHA **8113167e83eaee3757495f271b6b864bfdb800180d1f50fe68e687a1a585b305**，接收端再次validate/render均exit0，parent=null，工作目录./、唯一写域本报告、DEV01..05、实际身份与受限claim全部一致。发送端另有一次expected摘要误填仅按其自报保留，不冒称本lane观察；本lane确实观察的r002结构失败如上。

## 原要求逐项判定

| 原要求 | 判定 | 独立核对的实际证据与上限 |
| --- | --- | --- |
| DEV01 固定7070真实入口 | 有界通过 | 读取driver、6项browser-checks和全部API元数据，并实际查看最新控件截图：真实管理员登录返回code0、路由/workbranch/index、数据集/data/dataset与tree code0/count1、S02 findById及4条chartData/getData均HTTP200/code0、图表canvas4，选中图表后复制/粘贴控件可见。未亲跑第二次UI或证明全部交互；控件当前unknown禁用是开发权限默认状态，不冒充真实权限通过。 |
| DEV02 原环境保全 | 有界通过 | 恢复原件前后8100=81808、3307=731、6379=738不变；独立当前lsof仍同三PID，7070=23956。最终启动器仅缺端口时启动原jar/Vite，不写凭据或数据库配置，无重建数据动作。没有把PID不变扩大为全数据库内容逐字节审计。 |
| DEV03 退出补起/互斥/幂等 | 有界通过 | driver以app-last-start归属与命令核验，仅SIGTERM本任务新前端21528；实际记录端口确实消失，新23956在13.901484秒后出现；未kickstart应用来冒充自然周期，旧三PID不变。两次健康ensure无新前端或autostart桥接记录。独立复跑真实r004锁和替身watcher9项全通过。只证明本次自然恢复及有限协议，非所有崩溃/HTTP卡死/重启周期。 |
| DEV04 当前源码与版本边界 | 有界通过 | 最终Python用项目Node直接运行本工作区Vite，dev、127.0.0.1、7070、strictPort和原lint均保留，未安装依赖或拉远端；浏览器copy控件挂载1且截图可见paste。后端沿既有jar、不自动编译；未声称全Java源码/build一致。 |
| DEV05 保全、说明、独立核对 | 有界通过 | 62个原快照输入逐项SHA一致，补充Closeout-r002摘要一致，6件外部交付与候选逐字节及权限一致；before原启动文件与指南可读；Dashboard/debugging_env.md新增固定入口/限制与实际代码相符。当前实际安装r004、r003失败史保留；首轮无card的过程缺口没有被事后补卡追认为合规。结果槽位使用本报告和固定原五要求，不影响原S02。 |

## 源码与真实外部交付核对

最终6件：服务目录`dataease-service.py`、`start-dataease.command`、`open-dataease.command`、`DataEase.terminal`、`DataEase-Recover.terminal`，以及原LaunchAgents中的`com.xiaomei.dataease.app-startup.plist`。逐件实际读取外部文件，与candidate-r004比较字节，6/6一致；Python和两个.command为0700，两个Terminal profile及plist为0600，均匹配FinalInstalledReadback。环境指南为仓库内唯一原有文档变更；原`.codex/config.toml`修改排除，本lane未触及它。

- Python `exclusive_lock`对同一永久锁文件使用真实`fcntl.flock(LOCK_EX|LOCK_NB)`，文件内容不参与owner判断，不unlink；持有进程结束由内核释放。`spawn`的`close_fds=True`不让子服务持有启动锁。
- start锁覆盖依赖等待和缺端口启动；不结束占端口进程，不自动切7071。后端只在8100缺失时使用原jar、原standalone配置；本轮没有触发该分支终止/重启既有后端。
- ensure独立内核锁；数据库/缓存未监听则退出并由原KeepAlive负责；pause在前；健康双应用端口直接退出。限流stamp在桥接前落盘，120秒抑制重复；时钟回拨重置stamp并等待。
- 新LaunchAgent实际ProgramArguments为系统Python、服务脚本、ensure，RunAtLoad=true、KeepAlive=false、StartInterval30。两个Terminal profile实际RunCommandAsShell=false，分别直接执行Python start/open，继承原Terminal的Documents访问，不经过个人交互shell。未改变.zshrc或全盘访问设置。
- 两个.command实际`zsh -n`均exit0，Python `ast.parse`通过，3个plist/profile实际`plutil -lint`均OK。这是语法/结构检查，不冒充运行验证。
- 本lane独立再次验证admission-r004，action=builder/target=local-dev/dataease-7070及五引用摘要一致，exit0；没有从该静态准入推导运行成功。

## 独立机制复跑与已有真实恢复分层

独立在自动清理的临时目录执行实际r004函数，没有导入写入__pycache__、没有调用真实start/ensure服务交互。锁使用真实内核；watcher端口、时钟与Terminal调用用显式替身，运行如下9项全部通过：fresh_lock、concurrent_owner_excluded、empty_orphan、dead_pid_content、killed_owner_released_by_kernel、healthy_no_terminal、paused_no_terminal、missing_application_one_bridge_with_throttle、clock_rollback_restarts_throttle。被终止的只是本lane自建临时持锁子进程，不是任何应用/数据库。

真实恢复原件：stop_at `2026-11-05T02:33:32.395555+00:00`，recovered_at `02:33:46.297039+00:00`；独立相减13.901484秒。该时长只属于本次观测，不构成恢复SLA。恢复driver输出的4项均通过；当前只读lsof也支持新前端23956和旧三PID保持。没有重复运行真实退出测试、launchctl或UI。

浏览器原件6项全通过、pageerror为空；实际API列表里两种路径404共有3次响应（hmac/info两次、authentication/status一次），当前Closeout准确按“两个接口”表述，没有声称零API错误。登录、数据集和4次真实取数成功证据与截图共同支持此次操作入口，不以homepage200或canvas存在单项替代。driver只读取凭据用于登录，不输出pwd/token或存储认证快照；本lane未读取秘密文件。

## 首失败、首轮发现与剩余限制

B01旧手工锁问题已由内核锁与独立真实机制测试关闭；旧DesignReview不改字节。shlock的空/死PID两项失败原件保留；r003曾实际安装但Terminal默认交互shell吞首字符导致7070未起，connection-refused原件保留；r004通过专用非shellTerminal修复。初次浏览器路由判据曾把仍在workbranch当数据集成功、dashboard canvas0失败；最终driver改按真实dataset路由及正确页面入口再核，旧失败不删，也不被说成首次全绿。Closeout-r002已修复本轮发现的安装历史措辞；无剩余阻断。

仍未验证：完整关机重登录/休眠唤醒、后端崩溃恢复、所有HTTP/业务卡死自愈、所有功能或49类型复制粘贴重验、真实多用户权限、所有最新Java源码与jar、真实手工双击DataEase.terminal的独立第二次操作、全部数据库内容前后比较、实际回退。原合同已明确的有界恢复、旧后端与本次只读业务检查可接纳，不据此扩大完成范围。

## 最终状态面、完整差异与后续槽位

`FinalSnapshot-r002.json`保留62项原输入并增补当前Closeout引用；两者全部独立复算。完整外部交付分母6件、仓库文档1件、任务执行材料及观测task目录明确；不是只看git tracked diff而漏掉外部配置。原S02冻结材料不在写域，本lane未发现该目录差异；未进行全仓历史语义审计。原`.codex/config.toml`既存修改排除；主Agent报告清理了其本轮导入产生的缓存，不作为交付功能。

canonical KB与产品BDD不适用的理由是本次只改变本机启动/恢复与环境说明，不引入产品规则或维护型产品用例；不声称程序化Session registry校验。CompletionRule、CompletionPredicate、AuthorityRoot已读：固定原五要求、独立证据和无未批准范围差异等终态条件，摘要链一致。这里审的是当前候选与下游绑定规则，尚未生成的结果state/receipt不被宣称已验证；主Agent应仅写预声明结果槽位、绑定本报告及当前Closeout，运行Gate后只读回读。受审源码/文档若再实质改变须重新绑定，不能沿用旧摘要。

## 关键输入摘要

完整62项逐文件摘要、6件外部文件清单见受审FinalSnapshot-r002和FinalInstalledReadback；关键追溯如下。

| 路径（相对任务目录） | SHA-256 |
| --- | --- |
| UserRequest.txt | `c6754d9fa9fd1ffa4fdf8ecf58886a48af9b2fd643cc72d1fcfa382f97c6b6fd` |
| Goal.json | `d6165a16e99fcb5e167e8541a4e3e11ec949cbf087f6f640821abee035f4c286` |
| Contract.json | `0653325a57d7d9ddab07aea9b6beb7297ef2c54a5532978b1e719a7c21e47667` |
| FinalReviewCard-r003.json | `cd50c0711670dfea6fe56e84b61e5ea6eb8c3db6cdb71871a178788205fd47a2` |
| FinalSnapshot-r002.json | `fbbe672b57da841f821bdd65a4459281a386860cec58d209ee72350b5e523ec7` |
| Closeout-r002.md | `5b22ada9124025cd3a34867fce0fef3f9067edd312dff5e7823adb53cef353e0` |
| FinalInstalledReadback.json | `c7b3d4228ee08835a50c22a977c04c1619c623111ae539b0d14fb4357912031d` |
| browser-check.cjs | `4070ea14a98384d91554c960a5683c7eca409cab3e289b2a2701f997799b12aa` |
| browser-checks.json | `5e2b7ef6604a92aceb482b8c64b4ae9772e884e88a6b33088d422869311c623d` |
| recovery-check.py | `40a3a5c54302d6b4e07238815a26cbb72223f853d1ec4712439aebbc9f1abb0d` |
| recovery-checks.json | `2fcc54022103833e9455dccf51a8b76f7de3523bfe24a10ae0f1df12a90f036b` |
| lock-and-watcher-checks-r003.json | `47b4e3ebc6d6449edeef46c98b8b21ced5effa86379caeed2b4d6ec52c67aa39` |
| CompletionRule.json | `6f9c3feb5c300daf211db0b6aed2b0b2d2eb099d12e6fdd7c17b79034f5e0c3f` |
| CompletionPredicate.json | `8e377e895d2da1df872c250e7eaa9c36b3cd52abe3d0724237c46c922e93940e` |
| AuthorityRoot.json | `76f52478cc94836ee91e271d6f0b44f58a5f1cbe5c118a0c6adfd81db6060b3e` |
