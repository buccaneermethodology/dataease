# S049 两项剩余设计阻断的集中修订

## 身份与范围

独立第二轮报告为pre-review-r002.md及findings-r002.json，同一设计身份已用2/3轮，最后一轮只核本次修订及必要影响。首轮F02/F03与F04源码slot层、N01已设计层接受，禁止重开全量架构选型。输出新design-r003.md、cases-r003.json、source-trace-r003.json与design-repair-output-r002/，旧r001/r002和审查/有效失败原件全部保留。当前仍只设计，生产、原测试、台账均排除写域。

## R2-F01 全部fixture同类冲突

按pre-review-output-r002/structural-audit-r002.json的完整48trace列表处理，并确定性检查全部case/trace/fixture的selector/library/dirty/saveActive/dataPrepareState及受影响slot。case/trace参数与fixture只有一套实际解析规则，在设计端物化差异并重算canonical SHA，harness不得暗中覆盖冻结初态。W08–W10进入真实rich metadata路径、W11为queried picture、W12为实际publishOrigin的g2；其他共享写点遵守声明条件或显式共享规则。dataPrepareState=false观察真实snapshot无W18–W20写入的no-op，不要求不存在的故障命中。保留89原case身份，受影响trace可显式演进，不能为保727/637数值虚造入口。优先共享fixture模板与实际差异的可重建投影，降低4.27MB重复JSON维护成本，冻结输出仍须绑定精确实际fixture。

## R2-F02 补偿形成的文档变化

保留pending/unknown/sent/ACK等保存事实。当前仍为同一owner且已确认保存对应补偿前文档时，后续补偿改变当前文档须登记为新的文档变化，保持dirty并推进恰当代次。owner已替换时不得污染新画布。oracle比较当前文档与保存捕获意图，撤回补偿后owner无条件等于event_after dirty的预设。

保留独立回放两种有限顺序与反证。补偿后ACK受到真实canvasUtils的实时currentIntentDigest保护，不能虚报为已确认缺陷。先ACK北京再补偿上海为r002政策反例及明确支持的同步owner事件，不冒称候选coordinator已运行或真实HTTP可同步插入。新增明确trace验证这两个顺序、当前/替换owner及pending/unknown仍独立，不扩成任意外部代码或任意时钟无限保证。

## 自检、预算与交接

逐两项给disposition/真实来源/轨迹及新旧映射。除必要修订不改已接受策略，版本/依赖/vendor证据和147slot若未变只核摘要。给可复现的fixture语义一致性检查与结构校验，若测试harness未落地明确执行0，不以缺新API或loader失败作业务RED。无新用户审批前置，原24CR/11QAC、S04839/184/53及52前缀、40owner/7shape/9演进/4负控、DEV49/延期边界保持。修订后进行同身份第3轮集中核验，设计通过后方可签发匹配test-harness-only准入，生产仍等待可信RED和独立核对。
