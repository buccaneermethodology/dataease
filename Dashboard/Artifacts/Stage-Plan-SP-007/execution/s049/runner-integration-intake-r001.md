# S049 r005 重放输入整合

## 本轮任务

Runner F01/F02已独立Delta有界通过，六条输入更正已独立核证。主Owner已实际切r005并核89/733/51及冻结canonical摘要。当前replay-inputs仍只列旧s049_frozen_inputs_r001，完整干净包需要追加r005真实传递依赖与S048最终计数读回。本轮由原Runner Owner在原8路径范围内维护，主/资源写域只读。

先读取当前registry/实际load路径、r005物化器的parent/inherit规则与S048 compact读取，沿实际调用收齐cases-r005/source-trace-r005/materialize-r005及其父输入、S048-final-count-readback等必要文件。保留旧输入组与历史来源，明确新输入组/schema/hash/缺失/重复/错误来源的失败规则，现有scope不含新增注册表或依赖。派生fixtures由tests扫描纳入，仍要验证真实读取依赖与生成方式，不能仅凭路径存在声称干净检出可用。

实现最小输入清单/重建支持与说明，实际用新replay创建独立副本，核副本只使用包内材料和明确既有node_modules，可加载r005 registry的89/733/51、源/fixtures canonical摘要及S048读回。原8路径兼容返回57/58、默认54、旧52前缀/53rd、stdin/eval/file/symlink导入与失败传播继续保持。不要重跑完整733或把局部包检查升为完整RED。

完整733耗时/输出尚待主Owner实测。此轮先完成重放依赖，不凭猜测调全体timeout/buffer。收到实际测量后root另给匹配输入，原52/53默认保持。本轮source稳定后立即交主Owner冻结首个完整测量候选，避免与其运行并发改run/check-runner。

## 交付与边界

新输出目录test-runner-integration-output-r001保存handoff/results/baseline-bindings/candidate-files和实际diff、逐条依赖新增来源、干净副本argv/退出/摘要/清理。旧归档、首轮失败、RV1/RV2报告和partial候选原样保留。当前主/资源仍在整合，给本轮实际身份，不预造完整733/54/C2或生产准入。

生产、冻结cases/物化器及历史只读，不安装/服务/业务库/Git状态变更，不扩大写域，不关闭CR/QAC/Session/Goal。只读Git允许。若干净重建发现其他真实依赖遗漏，在原replay维护范围内补齐并保留失败。新生产模块不存在导致类型结构gap不由Runner虚造源码绕过。
