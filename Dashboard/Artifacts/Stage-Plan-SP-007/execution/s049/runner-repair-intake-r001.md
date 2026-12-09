# S049 Runner首轮独立发现的集中修复

## 当前授权与范围

本阶段仍为test-harness-only。原24CR/11QAC、733轨迹与后续Session义务保持。原Runner8候选已经独立首轮全基线核对，validation-runner-r001报告为partial，F01/F02两项P2阻断均有真实反例。修复交原Runner Builder，主/资源lane继续其原范围。新产物放test-runner-repair-output-r001，旧归档/报告/失败/8基线保留。

## 两项代码修复

F01按design-r002第103行及独立legacy-extension负控修。旧无参/显式s048-v1输入中已存在extensions_r002时，核schema/hash/重复等同一规则，返回仍57/原序/末项S048。真实旧输入缺新扩展时兼容保持；显式s049-v1要求新扩展存在，返回58/默认54。共享最小校验逻辑，不能让两版本规则分化。实际覆盖schema/hash/与原清单或maintenance重复、遗漏、未知version等正反例，两版本分别观测，原S048冻结断言不改。

F02修run/check-runner两个可导入模块的entry guard，stdin/eval导入无文件系统错误和自检副作用，文件/符号链接CLI继续正常执行。当前主check同型位置已交主Builder修；如有简单可复用的安全入口helper，可在你已授权8路径内导出并与其协调，无需新通用模块。实际从不同cwd跑stdin/eval/file/symlink，并观察stdout/自检临时目录/退出，保留原反例。

## 交付与证据

新candidate-files/baseline-bindings/finding-dispositions/handoff/results给两项逐条结论、实际diff、全8源前后SHA、源码/冻结输入零漂移、正负控和定向lint/类型/语言检查。旧r001/r002完整包与C2结果原样保留。新包中主/资源可能仍在变，必须明确其当时源身份和实际执行/未执行，不能把较早54业务RED套到另一个源码包。统一当前C2/54/733的整体证据仍由主整合承担，不为8路径修复预造全GREEN。

当前120秒默认与完整733时长仍待实际测量；若主整合测得新入口需要独立timeout metadata，按实测另给针对性输入，不凭猜测扩大所有入口timeout。

独立复核下一轮为Runner实现的集中Delta Review，设计语义3轮记录继续保留。本次不涉及oracle/产品规则/清理政策改动，production src、冻结cases/物化器、S048资产、历史与其他Builder写域只读。只读Git追溯允许，Git状态变更、安装服务和业务库仍排除。

N01台账阶段摘要由root在下一全包基线时更新并刷新相应上下文，原关闭集合10/24及QAC02保持。N02包内ESLint配置边界如实保留，新增复现声明需匹配实际配置与依赖。两项不会代替F01/F02修复或完整RED独立核对。
