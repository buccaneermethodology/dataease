# S048 创建回归依赖版本演进的有界实施补充

原Goal授权修复全部24项及受影响测试，S048需保持默认完整回归。已批准navigationSave同轨迹语义映射改变当前session测试字节；旧saved-canvas-owner harness仅在执行40案例前将创建回归依赖锁死为旧SHA，故当前suite 52/53、该40案尚未执行。此为受影响调用方的必要维护，不新增产品功能/第25项发现，不重开历史验收，不缩分母；实施写域从23增为24（只新增当前saved-canvas-owner.test.mjs）。其他任务与原冻结历史/Contract/cases不改。

## 精确边界

- 保全当前harness原字节，新增写路径仅core/core-frontend/tests/filter-copy-query-saved-canvas-owner/saved-canvas-owner.test.mjs。
- 原QuerySingleSelectSavedCanvasOwnerImplementationContract-r003.json及Cases-r004.json原样保留；原4项dependency的旧SHA均保留。只允许旧session测试那一项从2c58be150c8575636b55627fc1949f1beaf943cd5c562ad0e7be7c72825c6f03映射至当前已核字节bf7ccfc72d1f6aed19f734d6f7e62c80c377bc6a10d446d3b138c2bf45c23ce8，其他3项冻结fixture严格原值。
- 只在mode=green且实际SHA与旧锁不同时读取精确版本化演进记录。记录可放在已允许的S048 fixtures-r001.json内的独立字段，不新增注册表；记录的canonical SHA或等价精确tuple固定在维护harness中，不能编辑记录就任意放行新代码。
- 记录包含唯一path、old/new SHA、原测试字节备份路径/旧SHA、原合同SHA、scope来源（本Goal/implementation-clarification及匹配新card的路径与SHA）。这些是范围/字节沿革证据，不冒充人类签发批准。全部来源可读取并逐SHA核对，缺项/路径或任何SHA错误均非零。
- 历史red行为、40case IDs/顺序/断言/API shape self-tests、纯owner生产源、原创建回归执行命令与清除force env规则均不变。green仍实际执行当前session回归，不能仅接受新SHA而跳过它。
- 结果同时报告旧锁和实际新SHA/演进来源，不把更新后的依赖声称为旧合同原字节相同。
- 原56/52有序fingerprint和完整52前缀保持，S048扩展在其后；独立候选必须复制演进记录真正读取的原字节/来源，不能偷用主工作区或只写文件存在。

## 正反验证

正常映射时原40案和当前创建回归实际执行零退出。对缺记录、依赖改一字节、wrong old/new SHA、wrong scope来源/原字节、未知第二映射分别负控非零；在候选副本/内存做，不改冻结原件。保留本次52/53 identity失败与所有后续记录。新记录不改变未知结果/旧导航映射本身的行为oracle，独立Validator仍核当前实际diff和全部39子轨迹。
