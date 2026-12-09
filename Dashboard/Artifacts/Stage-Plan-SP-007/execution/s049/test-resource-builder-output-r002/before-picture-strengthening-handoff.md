# S049 资源测试 r005 整合交接

## 本轮贡献

接收卡为 `test-resource-package-r002-r002/card.json`，摘要为 `364371185900b2fee7db2bd896f1fbd2587f9d9365163bd9019a05374c8b8aa9`。已复验卡与资源 Builder 准入。本轮消费 r005 的 89 case、733 trace、147 slot、51 fixture，修改范围落在 `resource-traces.mjs`，共享工厂和 C2 文件保持原内容。

两条静态 picture 轨迹逐项读取 `creation_setup`，用原 candidate→active watcher 创建 5000ms interval。真实 API request 与 chart query observer 均为零，双卸载顺序各命中原 clearInterval 两次。停止后 timer 变量仍保留已停止对象，报告明确记录这个状态。

四条 owned-line 轨迹走明确的条件缺席分派。实际 owned scope 存在，轮播可见和 resume 后连续采样400次，目标资源缺席，真实资源释放 API 为零，两种顺序均完成 dispose/unmount，旧代重复清理未改变同 container 下一代。它们均与同顺序 legacy-bar 轨迹保持绑定，四条正向对应各实际命中两次资源释放表达式。

## 实际定向结果

`focused-results-r001.json` 绑定当前六源，24条实际结果为16条行为失败、4条条件缺席通过、4条匿名 timer 映射缺口。六条既有 driver 修复全部保持 execution ok，四条 slider 仍为精确 callback/capture 注册后的必需解绑缺席，未注入异常和未证明两轮重试。

四条 richtext 匿名 timer 均由真实双击事件链建立，处置后晚到 callback 各执行一次，原 guard 阻断副作用，活动阳性控制仍可触发编辑行为。用户可见失败未观察，释放入口、故障注入及重试映射继续显式为 gap，未使用 paragraphTimer 代理。

八项负控全部拒绝受控错误并完成清理，三个Node语法检查和三源定向ESLint退出0。24条定向资源轨迹的临时目录均已删除。

## 稳定源码

| 文件 | SHA-256 |
| --- | --- |
| resource-harness.mjs | 3b128113b23af3e164fe28f81ac0a41f5c74bc2bc72dfe55374f5a2c6000f158 |
| resource-traces.mjs | 6a2bad7a741e2a24d46a7e91e06560bf96d7a007bc16302f97f5c042cf0bbc6e |
| c2-current.mjs | c7ecc19b1a266316dc8366866c15313332eaf099553c6ce0246b07ef6deccf6e |

源码已停止写入并交给主 Builder 启动正式733。377资源分区等待从该次同源正式结果逐ID读回，当前未混入旧版本结果。

## 输入与证据边界

`baseline-bindings.json` 对14条生产baseline逐SHA读回均相同。新卡固定输入中唯一漂移为主 Builder 在获准写域为 `check.mjs` 增加 error.observations 保留，当前SHA为 `1de9a3705862385a6b9e0f6bed5b8036158ed799d920672a3f63f51cea2cb24c`。expected与observed均保留，不能声明所有卡引用零漂移。旧partial输出已按卡摘要核对，保持原字节。

当前证据执行真实SFC、helper及同bundle Vue/Pinia/Store，SDK、DOM、图片解码与资源扫描使用已声明seam。完整733、同源377分区、独立RED核证、真实54回归及生产准入的最终结论仍由后续对应证据决定。

## 需独立核对的既有比较限制

原通用 `rendererSlot` 的 `no_new_generation_mutation` 使用 handle.instance 与 destroyCount 比较。picture 的 handle.instance 为 null，因此该比较对 picture 下一代状态的证明力有限。静态 picture 的实际创建、5000ms timer、零查询、双顺序原 clearInterval 命中及停止对象留存均单独记录。正式733运行期间已保持源码冻结，这项限制交给独立核对与主Owner处置。

冻结三源后已追加 `picture-next-generation-probe-r001.json` 补充实际观察。两种顺序均从相同F5创建并采用下一代，实际建立独立5000ms interval。重复旧代 dispose/unmount 后，下一代 pictureAlive 仍为 true，timer 身份保持、继续运行、query 仍为零、effects不变，随后下一代自身清理正确停止timer。探针逐SHA核对六源前后完全相同，两个真实scope均完成清理。该补充证据与正式733行分开索引，可供独立Validator补足此谓词的观察。
