# S050 源绑定维护 Builder 候选交接

本次七维护路径已固定并完成定向自验。结论仅为Builder候选，不是独立验收或Session/Goal完成。原24/11/7、290/733/57及原S04839/184分母保持；当前发现处置与Dashboard状态未由本lane修改。N01残余沿既定后续责任保持。

首次写入前复验card、workflow包和匹配builder / repo://dataease/SP-007/S050/source-binding-maintenance准入，核七路径前像和22父候选。card canonical SHA为d9f16e0b9d50ba7fb85c84eaf632de80b0f230490f1b868c6dac27212c005b1f。固定演进record由prototype按raw字节复制，SHA保持2f99a7d1ff4efe971594d5298e5e7df4e8f492b2be425dcdfa71ec0e00e6bee1；23原oracle未修改。

局部解析器只识别原77f257…及获准e15344…两个版本，新版必须按固定record/原件/before manifest/patch/授权出处及唯一一行插入逐字节重建。父registry/readback仍为77f257…，observations分别记录父身份和实际执行身份。source_refs仅返回本次实际源码及持久证明来源，控制临时树不进入读集。checkChild原S048分支先运行真实相邻维护helper上的23控制；成功再执行原子入口，错误sourceRefs沿executeTrace传回原run，退出2且不冒充业务RED。readTestSources覆盖新增helper、record和controller三资产。

N02采用持久输入先读取、mkdtemp raw路径保留、realpath与后续初始化在try/finally中的所有权边界。以最终controller原字节在自有副本直接移走真实helper，仍抛原ENOENT；仅重定位内置tmpdir父目录作观察，前后均空、零新目录。自有复制树及tmp父目录均删除。缺helper路径没有用健康cleanup=true替代实测。

| 定向验证 | 当前树 | 空树 |
|---|---|---|
| 维护控制独立CLI | 23/23 | 23/23 |
| 实际S049正常CLI指定trace | 先23/23，再39案/184子轨迹/九拒绝；exit0 | 同左 |
| actual source_refs | 唯一S048路径为e15344…，12引用逐项匹配，source_drift=[] | 同左 |
| 原S048 QUALITY-EXTENSION入口 | exit0，原演进/历史RED责任保持 | 同左 |
| 原S050三入口 | 225重建、60异步/5控制、类型正例/6负例通过 | 同左 |
| runner | 原54/当前57及失败传播保持 | 同左 |

两树共14组正式定向命令全部exit0，真实argv/cwd/开始时间/实测耗时和输出SHA在current-runs.json与replay-runs.json。每次S049报告total_registry=733、selected=1；没有执行完整733。23控制和两路由见证独立计数，不并入原分母。三新维护模块的Prettier/Node语法、Python无产物编译及git diff --check通过。

最终格式后实际维护helper的raw SHA为9deb1fb2788058a62d1c4456f38e06fa6a67954fff5df9a5be63c863341c2026。自有weak-tree仅将UNKNOWN_BYTES和EXACT_ONE_LINE两处demand改true，弱helper SHA为ef197ab357034f5865a299a114bb24c8686b8db533a1934f7360ace05f50c739；S048实际输入为同一非法换行SHA152324c9e622415ef43918ab2fcef66df3734cd3b1bc8c1d6b016e3857e456eb。unhooked与hooked共用完全相同helper/input/record/cases：未接线public run通过真实39链并exit0；已接线public run在第4控制SB-004-UNKNOWN-BYTE:MISSING_REJECTION拒绝，前3通过、exit2、execution=error、business_red=false，子入口未启动。两次source_drift为空，shared registry父对象前后相同。全部运行时refs绑定到当前永久副本；未接线check的旧字节另存variant-sources/check-unhooked.mjs，避免覆盖后混用摘要。原设计弱化证据继续保留；本次绑定的是最终落地实际UUT。

重放追加冻结13文件组，旧r005和S050组逐对象保持。源树与空树都调用实际维护解析器并逐项核actual refs。完整2581文件源/副本/manifest摘要一致，归档SHA为4bacd42f5e0e21393f53d3b25b54c7a288906873156e6144d3f8314ddcd85046。10拒绝控制覆盖缺组、错schema、漏项、错声明摘要、实际证明缺失、实际维护record缺失、证明/record字节漂移、实际helper缺失和未知实际源；各自恢复后健康结果相同，自有探针树删除。

完整七路径before/after及差异在source-audit.json和candidate.patch。末检22父快照均保持，父22中仅准入的3维护路径更新，其余19实际文件保持；27份冻结交付、31份保护卡引用、52份保护source-trace引用逐SHA匹配。生产7路径、S048单行、原registry/materializer/fixture/readback/expected/历史证据只读。无Git写入、安装、服务、业务库或状态更新。

三件交付后本lane停写。root需将父22和七路径delta合成26文件现态，复算完整候选并统一执行完整57/733，再交独立Validation及BDD/状态/收尾。当前自验不能替代这些后续责任。
