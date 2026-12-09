# Java退出薄接线第2轮源码修复交接

当前状态是Builder修复候选，等待原Reviewer第2轮独立验证。首轮独立FAIL仍有效保存，本lane不自行把B01/B02升级为独立关闭。本轮没有准备真实Java运行root、配置、凭据或DB，没有执行Java、Playwright CLI/服务/browser、网络或信号。实际3＋1运行和真正CLI传播仍not_run，Java raw保持Unknown。

## B01：最小环境兼容修复

根因是将宿主env-i五键集合直接用作Reporter构造时完整环境，漏掉成熟runner在createReporters之前必加PLAYWRIGHT_TEST=1。修后宿主PATH、TMPDIR、DEBUG、两binding键仍逐项精确值校验；constructor另外必需PLAYWRIGHT_TEST=1。BROWSERSLIST_IGNORE_OLD_DATA可缺失，存在仅允许true，其来源是固定common/index.js的transformHook cache miss赋值，未声称每次必有；已把该成熟文件SHA 640dae1b3000215f9152c2f33c2d380eb67635e59aec63b4c0c99a9558fd5992加入固定验证与run identity。

平台键另算：固定Node以仅PATH的有限env运行，实际观察darwin、uid501、__CF_USER_TEXT_ENCODING=0x1F5:0x19:0x34，原始观察摘要另存platform-env-observation.json。constructor只在该平台/uid接受这个精确值，也允许缺失；此键未归因于Playwright，也未泛化成任意CF值。切换host/uid/locale后的其它值会fail closed，需要另核，不提供通用平台环境旁路。其余env仍拒绝，包括reporter/UI/watch/remote/NODE_OPTIONS/凭据类注入。实际运行宿主输入仍须严格五键，并由root精确collector/admission另约束；运行内合法值检查不独立证明每个变量的OS来源。

30项实际Reporter constructor控制包含4个合法组合（可选Browserslist/平台键），26项拒绝（必需marker缺错/空值、可选项错误/空值、host五键逐项缺失/错误，以及9项额外env）。每项仅spawn固定Node，host子进程实际输入五键，子进程内模拟已核runner marker赋值、替换测试argv后直接new实际Reporter；不执行runner/CLI。合成binding和空0600 fd1/fd2限builder-output临时目录。构造器实际发布init或拒绝均断言，argv/env/umask恢复、无child-start/配置、finally清理均断言。这是实际constructor谓词控制，不是实际Playwright/Java入口成功。

## B02：冻结时钟类型修复

根因是regex.test/BigInt/Date.parse在比较前发生隐式数值转换。现在四事件统一先要求monotonic_ns为十进制字符串，at为与writer Date.toISOString()一致的规范ISO字符串；随后才执行原seq递增、monotonic递增、墙钟不倒退检查。数字、null、布尔、对象、数组、空值及非法格式不会被强制转换接受。真实writer和143/null、null/SIGTERM允许政策未变，不改原非passed不升级原则。

反控逐一变异start/TERM/exit/close，每位置11个monotonic_ns变异和12个at变异，合计92项纯判定加92项真实0600文件runGate；每项文件Gate都实际读取记录、断言拒绝并原子发布failed。两合法退出对与原82轨迹仍通过。测试覆盖原冻结字符串/ISO约束，不造新时钟平台。

H01 array-like term与H02 falsy spawn_error仍按独立报告作为非当前必需后续观察，本轮不改、不新增must-have或第三/第四阻断。

## 验证、保全和文件

固定Node5源语法检查5/5通过，最终296项=原82＋92纯判定＋92文件Gate＋30constructor，296 pass/0 fail/exit0。第2轮最初294项也保留在attempt-001-*，补齐可选键空值控制后最终296项另存；没有改写原r001的67/82结果。当前记录清单synthetic-cases.json、实际argv/env/起止/exit及原始日志由record-tests-result.json索引；合成临时目录均finally清理。

本轮只有java-exit-reporter.mjs、java-exit-reporter.test.mjs与README追加发生变化。修前六源在before/、修后六源在after/；source-manifest.json逐源绑定，complete-diff.patch是r001当前源到r002当前源的完整修复diff，cumulative-source-diff.patch另提供最初空新源/README原件到当前源的完整累计差异。README保留修前完整前缀和最早2500字节原件。原private三源/toy27/已装锁/原成熟源/工具/Jar40项保持，加新核common文件共41项保护记录；原builder-output-r001和source-validation-r001的46个既有文件摘要保持。未读取旧秘密/DB内容，不据此扩称重核了所有旧秘密文件。

## caller接口与下一入口

新binding的java_exit接口保持首轮八源source_sha256、run/case、固定派生java、collector_path/stdout_path及仅J-SENSITIVITY精确variant，root取本轮实际source SHA。除修正已核环境派生项之外，固定工具/Jar、端口18357–18360、root规范路径/权限、cwd、CLI argv、单owner、config/spec选择、fd1/fd2空文件与bigint dev/ino以及最终status传播全部保留。**不支持任意caller**：当前argv仍只允许playwright.java-exit.config.mjs，frontend-identity自有config/spec、其它cwd/VITE环境或argv不能直接import/拼接后称兼容。具体前端caller须root在本单Java3＋1实际验证后另封最小source/argv/env/spec delta、review和准入；本轮没有为其放宽。

下一动作是原Reviewer消费r002六件及原FAIL，按同一候选第2轮审查B01/B02与完整diff/原目标。独立源码通过后才由root冻结各真实case的新root/端口、实际binding/source SHA/argv/env、宿主collector fd与runtime卡。未准备敏感副本或实际端口/DB。全组/子孙、OS signal sender和OS全IO/网络、多服务归属保持Unknown。原24CR/11QAC/7Sessions、20/24及CR21–24 open、S052 doing、S053 todo与S041/S046延期保持，不关闭CR22/Session/Goal。本lane交后停写。
