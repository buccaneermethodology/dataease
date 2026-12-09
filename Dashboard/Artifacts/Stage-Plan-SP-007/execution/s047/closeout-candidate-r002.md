# S047实现与收尾候选

## 当前范围与状态

本交付只处理CR17–20、测试基线与可信入口，包含原65生产路径/56测试归属核对及21案例。当前S047 doing，独立Validation待完成；完整Goal仍doing，24项分母和11QAC不减。未关闭CR、未启动S048。

## 实现变更

Implementation Delta适用：测试脚本/验证入口行为有变化。纯helper从只查fixture.expected变为实际生产导出观察及三污染负控；类型从未默认执行且负例可能无关错，变为compiler4.9.5合法正反例与定点品牌mutation；维护入口固定原49Node+types顺序并追加2工具检查；两harness由固定临时文件/散落恢复改为唯一目录、实例/定时器/descriptor统一finally，失败和并发可验证。G2和maps只更新当前真实port契约，不改生产src或期望。具体前后、19文件和逐份摘要见Builder handoff/delivery文件。

## 证据与限制

[Builder交接](builder-output/handoff.md)、[21案例映射](builder-output/results.json)、[源码候选清单](builder-output/candidate-package-r003.json)与[干净重放结果](builder-output/clean-replay-r003/results.json)。根协调另外保留当前H2 11/11基线与Pinia/历史对象两个有界基线probe，均不代替实际UI或S048修复。Builder的52/52和eslint/diff-check是候选证据，独立审阅须复算并适当复跑，不能只信其summary。

原44/49通过基线和错误参数/陈旧harness失败保留，不改判历史RED/预算。候选字节归档2497份及明确node_modules/jar/classes依赖；不是已提交检出承诺。真实浏览器/SDK、生产DB/真实权限、原S044 deferred及后续状态/保存/发布等仍未验。

## 独立交接与状态输出规则

设计root协调，独立Semantic三轮保留r001/r002失败与r003通过；Builder=/root/s047_builder，未代自己作独立验收。root Closure先补BDD阅读投影，再提交独立Validator。Validation需覆盖原Goal/合同、21cases、19文件实际diff和新文件、原断言、当前状态面、干净候选/负控、范围及post-closeout对账；无权替Builder修代码。

独立报告输出validation/review-r001.md与case-decisions-r001.json，不能提前填PASS。通过后root可依据报告将S047及CR17–20更新为相应有界状态；其余原义务不变，再产生新Loop state/receipt继续S048。报告若阻断则沿匹配修复/复验继续，不能结束Goal。最终Goal全量独立审查/收尾仍在S053。

## BDD、知识库及完整差异边界

已同步[BDD阅读卡](/Users/xiaomei/Documents/projects/dataease/tests/bdd/readable_cards/de-quality-s047-test-infrastructure.md)，依据21案例与维护清单；[适用性记录](bdd-sync-r001.json)。项目没有BDD运行器或Session registry工具，不宣称相关程序化校验通过。无canonical产品规则变化，KB不改；Dashboard当前只表达进行中/候选。

本任务外的build-kym/build-tco及TEST系列任务并发改动保留，见validation/worktree-at-submission-r001.json；不纳入本次修复成果或回退。无依赖安装、应用重启、业务库写、暂存/提交/推送。

## 语言与继续规则

正文与标题中文，英文status/verdict均有中文解释，Closeout language由独立审阅检查。完整Goal余项仍需执行，最新Stop Gate即使有效也只能按当前证据CONTINUE，不能把本Session候选当GOAL_COMPLETE。

Closeout language verdict: PASS（中文标题与状态解释已齐；该结论仅限语言格式，实际检查日志见validation/closeout-language-r002.log，不是S047或Goal验收通过。）
