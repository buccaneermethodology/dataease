# Java collector第2轮两项有限修复交接

当前只交新revision collector与四request修复候选，等待原Reviewer独立第2轮。四个已准备root、八源、敏感variant、原policy/binding/输入包和完整FAIL都保持；没有重prepare、真实root配置/凭据/DB读取、main/inject_once/subprocess、CLI/Java、网络或信号操作。本次不改任何case oracle或fault操作，也不跑296、不重复准备验收。

## B01：strict types与完整before-ready组合

根因是Python bool可等于整数，EARLY分支也只检查expected0等局部条件。新compare_case只消费固定四case必要形状：Gate/terminal/report与exit/close/pair/stats/errors/suites在取字段前有限守卫；code/stat/CLI必须真正int，bool不作为int；pair严格code/signal二键并核exit-close一致，原observed布尔/identity和reason/state组合保持。

EARLY合取四真正非负int0、suites是空列表、errors是非空列表且每项为含匹配成熟webServer early-exit/setup message的object、Gate accepted=false/status=failed/original_status=failed、真实int1/null的exit-close和真int CLI1，以及必需缺配置路径/does-not-exist诊断。错误形状按成熟JSONReporter及已核历史D确定，历史D的raw7不是本轮Java预期。observer自身可返回0，所以成熟setup文本可以是“Process from config.webServer exited early.”；不能强迫setup文本必须写Java1，或从webServer observer code推Java raw。

其它三case保持冻结标准1 pass/其它三计数0但要求真int，errors空列表和suite存在，原Gate/正常环境/允许pair/CLI/fault条件不变。完整source Gate仍独占身份、先行intent/prefix/序列/shutdown合取，本collector不重实现其全部语义。Design语义标签和实际source reason仍沿原请求，不改枚举或预期值。

## B02：失败也保留固定四EOF

新collect_case_evidence先对stdout/stderr/info/error四固定路径逐项尝试，存在/读取/decode/稳定性异常只记录该项并继续；后读记录及做case比较。当前nested shape不符给not_ready，额外比较异常也保留固定类/失败段后继续写host-eof-observations，不能丢掉已读窗口。不输出日志内容或秘密摘要，不能写入文件本身时仍失败而不冒称已凭空取证。

EARLY必须两host输出都存在且稳定；应用info/error尚未创建可合法，不套正常环境零ERROR规则。已存在但不可读/decode/不稳定的应用文件仍无有效EOF，不能冒充“尚未创建”。应用log目录库存读取失败/未知额外日志同样not_ready。普通case仍要求四文件稳定EOF、固定info/error库存和原初始化/通用ERROR零条件。有限读取窗口不证明未来无写、全组清理或OS sender。

## 四request及入口

新script的OUTPUT已指runtime-collector-repair-output-r002，读取新目录control/<case>/execution-request.json。新四request各自只替换collector的path/SHA/bytes及input_refs中唯一旧collector引用，逐对象恢复这两项后精确等于旧请求；binding/policy路径与摘要、CLI/env、expected_identity、root/port、全部expected/oracle/fault控制字段均未改。request-change-proof.json给出实际位置，case-inputs.json给出全部新request SHA及准确future host argv，旧请求未覆盖。

固定宿主接口仍是/usr/bin/python3 新script 固定case_id 该case最终request_SHA，外部digest由root未来runtime卡/admission绑定，request不自带自身SHA，所以无自摘要循环。新script实际SHA生成后才更新四request；不能继续用旧request SHA启动新script。所有新input refs当前非秘密源身份保持，原绑定和variant仍从旧已核路径读取。本轮没执行此接口。

原inject_once函数全文与旧包精确相同：同collector内等待barrier，核actual CLI PID/init/start/run identity、精确OS三节点PPID/argv、无terminal/无framework intent后，仅一次精确Java PID TERM，无组信号/retry/forward。Popen标准CLI、normal owner、fd1fd2独占0600、真实CLI与collector退出区分、故障失败后的标准生命周期等保持；不因修EOF另造manager。

## 实际有限合成核

record-checks.py完整AST解析候选，只把utc/private/record/write/eof/compare/collect等明确helper函数节点放进没有main/inject_once/subprocess/BASE的namespace。所有记录/四raw只在本output自有synthetic-*，0700/0600，finally恢复注入helper并清理，不接触真实四root。

唯一一次驱动1007 checks/1007 pass/0 fail，其中12合法正控：四case字面正例、允许SIGTERM pair和EARLY应用日志缺失子集保持合法。全部1007控制都实际断言四raw尝试、EOF结果落盘及0600。覆盖四stats逐字段bool/float/string/null/missing/负值/失败计数、strict CLI、exit/close/pair及Gate/record/errors/suites坏shape、真实测试执行/错误setup/缺失配置diagnostic；覆盖每raw缺失/decode/mode/symlink，以及逐路径注入read/stability故障、库存与comparison失败。EARLY缺任一host EOF拒绝；应用日志缺失可接受，存在但坏EOF拒绝。反例都从固定字面正例单轴变异，不由实现反算期望。

语法/驱动、原始stdout/stderr、完整控制清单与工具观察窗口均由checks.json绑定；时间是实际工具窗口，不冒充进程纳秒精确起止。首次执行没有失败，没有继续扩case或重复绿测。before.py/after.py及repair-diff.patch为旧collector到新revision完整差异，29条受影响原包/8源/非秘密binding/policy/variant/独立FAIL来源前后逐SHA/bytes保持。没有读实际配置或stat重验四环境，直接沿独立准备已核基线，不把自检升级为独立Validation。

root下一步交原Reviewer短Delta核B01/B02、完整差异、新request绑定与当前合成family。独立通过后分别给精确case runtime准入，才运行已审3＋1，每case一次无自动重试、不重prepare。实际Java/CLI/EOF/TERM/正常环境仍not_run，全组/子孙/OS sender/全部IO继续Unknown。原24CR/11QAC/7Sessions、20/24、CR22 open、S052 doing、S053 todo与全部原业务/延期义务保持，不关闭CR/Session/Goal。交接后停写等待followup。
