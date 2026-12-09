# S049 runner与重放支持lane接口

## 归属与冻结来源

本lane只维护既有quality runner/inventory/check-runner/replay/create-replay/README与c2旧入口桥及其README共8路径，输出位于test-runner-builder-output-r001。主Builder维护733主入口、registry、真实Store/renderer协调、通知及类型。资源Builder维护resource-harness/resource-traces/c2-current。原24CR/11QAC和733正式分母保持。

语义来源为design-r003、cases-r004及其继承runner_compatibility/cleanup_policy/c2_case_evolution。原56-source投影fingerprint、maintenance hash、extensions_r001 hash与无参validateInventory返回57-source契约保持。新validateInventory(inventory,{version:'s049-v1'})验证extensions_r002，runSuite显式选新版本，默认预期54当前入口。旧52前缀与S048第53项path/argv/顺序保持，新扩展/未知schema/重复path/遗漏与child非零负控有效。

## 调用与执行边界

主registry导出async loadRegistry()及selectTraces(registry,{caseId,traceId})，只读冻结物化输入；主check.mjs支持冻结--case/--trace argv及全包执行。新增主入口的真实装载/业务断言由主lane负责，runner子域可以先验证人工子进程fixture的失败传播和manifest规则，接入真实check后记录当前实际结果。缺主入口或loader属于execution_error，不能作业务RED。

资源c2-current导出async runC2Trace(mapping,registry)，CLI支持冻结--case historical-id --scenario scenario。旧c2默认调用转入现行c2-current全包，直接消费50映射/86冻结现行轨迹，避免经主check历史保护轨迹递归回旧c2。c2-current无参数全包入口由资源lane实现，runner lane只做旧入口版本调度与错误传播。historical-r003模式绑定保全的旧原件与归档源码，旧冻结证据保留。报告中显式记录合同版本及原50/现行86的映射，数值按实际执行验证。

## 维护与重放

子进程非零、signal、timeout和缺依赖完整传播，原默认timeout/caller兼容，新增重型入口若需独立timeout按实测和明确entry metadata处理。重放增量包含实际新增测试、冻结cases/父包/物化器及必要源码，使用仓库相对路径，列依赖版本/来源。新的helper验证使用明确失败通道，Python优化模式不能静默跳过证据检查。README只补当前执行/历史回放的必要说明，旧验收事实完整保留。

支持lane不改src、冻结oracle、主/资源测试文件、类型或历史报告。不把原53旧回归与新733执行计数混为同一分母，尚未具备的全量结果保留待执行。候选、实际命令、负控/干净重放、源SHA与差异交主lane整合，再由独立lane核对RED。
