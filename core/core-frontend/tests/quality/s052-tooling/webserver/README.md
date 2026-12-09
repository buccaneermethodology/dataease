# 标准webServer的有限API能力观察

只使用已锁定的Playwright Test 1.65.1：标准config、request fixture、expect、reporter、webServer和timeout。没有page/browser/截图依赖，不下载Chromium，不运行DataEase、JAR或数据库。

操作者为每次run新建0700临时根目录，通过清洁环境提供S052_RUN_ROOT和固定S052_CASE_ID，在本private包用本地`node node_modules/@playwright/test/cli.js test --config=webserver/playwright.config.mjs`运行。原始标准退出、完整stdout/stderr及根目录中的playwright-report.json都必须保存。未知case直接拒绝，不提供任意命令接口；workers1/retries0/forbidOnly固定。

十个固定case见config。natural_leader_descendant需要S052_LEADER_EXIT分别为0、7，两分支仍归同一个case。ready_and_expected_shutdown、TERM_then_KILL和existing_port额外使用本任务新spawn的独立session sentinel（同fixture的sentinel模式）并在4秒内观察其存活；existing_port传入该sentinel实际端口，不认领产品端口。sentinel最终必须等其自限退出并读回，不向其它进程发信号。

toy及子孙/哨兵自身最多4秒。默认grace150ms，lease案globalTimeout固定500ms，后者含setup：未到ready/blocked阶段不得算lease语义已观察。HTTP403案只使用URL准备分支；其他动态端口case通过标准stdout命名捕获，之后由request验证实际HTTP与固定fixture身份。stdout/URL等待不能当AND。

env案父环境只额外放自造S052_ENV_SENTINEL，预期可观察到合并继承；webServer.env不是环境替换。最外层必须只传PATH/LANG/TZ/TMPDIR和明确任务变量，不输出真实环境值。

标准CLI退出、toy退出意图/exit_event、实际OS退出码、信号和清理证明是不同证据。日志不能独自证明raw OS exit7、SIGKILL或进程组为空。after-ready7即使run0也须记录应用失败/框架归因缺口；parent error或成员不足时保留Unknown。所有进程只观察明确spawn的有限PID/PGID/心跳，不扫描或杀其它进程，不将自限4秒退出当框架即时清组。

本目录是固定能力测量，当前尚未独立实现验收，也不关闭CR22/S052/Goal；完整浏览器、业务维护场景和S053义务仍保留。不得以收到标准报告或采集完成冒充原能力满足。

独立接续候选另用[应用退出维护配置](playwright.application-exit.config.mjs)、[固定直接child记录器](observe-fixed-application.mjs)、[标准reporter补充](application-exit-reporter.mjs)和[固定记录反控](application-exit-reporter.test.mjs)；原测量入口及其历史结果保持。标准CLI命令仅将原config替换为`webserver/playwright.application-exit.config.mjs`；合成反控用`node --test webserver/application-exit-reporter.test.mjs`。实际child结果、标准test计数、本gate决定及最终CLI退出分别读取；缺终态/组清理Unknown不能报完整成功，组KILL可同时杀记录器。实际候选、来源及未完义务见[接续交付](../../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/builder-recovery-r001/exit-witness-contract-r001/resolved-r001/implementation/handoff.md)，不代表CR/Session/Goal验收。
