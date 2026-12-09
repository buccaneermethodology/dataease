# S052 辅助工具维护与证据可靠性：独立核查设计

用户已启动DE-QUALITY-001并要求独立检查原始指令。S047–S051的20/24及最终独立绑定已完成；原24项、11QAC、7Session、DEV49和S041–S046延期边界保持。本Session负责CR21–24/QAC09。root只控制收尾，独立Design→预审→匹配准入Builder→独立Validation。请先核实旧判断及当前源码/调用方，不把root线索当oracle。

## 贯穿使用情境和目标

维护者从干净环境选一个仍需维护的观察场景，显式给fixture/目标/输出，独立运行并能分清应用失败、预期停止、证据不成立与工具执行错误。历史脚本、RED和冻结取证原件保留。不是把180文件全改写；逐文件/独有场景必须有维护、历史归档或明确未覆盖原因，纯字节重复保留映射。180文件/168种字节只是目录清点，不是独有场景数。不能一律因为在历史目录就跳过独有逻辑，也不强制每个历史修订成为维护API。

## 四项需核实的实际契约

CR21：108个JS多为AsyncFunction(page,browser,fs,runtimeErrors)函数体，依赖globalThis.lifeArtifact或s02Select、固定ID/字段/标签/输出槽位、共享request/response/pageerror监听/截图。沿真实使用入口、结果和版本差异找当前独有观察场景，以参数化公共driver、明确fixture/context/schema/错误/输出/退出及清理契约承接仍需维护部分。历史axis/固定槽位有证据用途，不改原件。特别核查当前S051诊断pre只在details展开后存在，新driver通过正常UI展开读取，不能假设旧pre永远存在或调用私有组件代替产品路径。监听解绑、finally、重复执行、缺fixture/目标/输出、请求乱序和失败结果须有可信正反例。若用平台seam须明确观察层，不冒充真实业务/真实浏览器。

CR22：watch_runtime-r001.py保留0700私有根、0600配置、JAR哈希、xb日志、自建且只管理自身process group等已有保护。现末尾外层0可能仅表示回收成功，已有result.returncode，历史并非已证误判成功。先查所有消费者，再冻结新维护入口：自然零/非零/信号，预期stop/TERM/lease，manager error与清理失败分别表达应用结果和回收结果，自然失败可靠传播。复现用自有临时根与真实Python子进程，严格声明命令工厂seam；不为RED启动真实JAR或业务库。不打开任意命令执行/宽松root等新产品入口。

CR23：compare_png-r001.py为stdlib RGB/RGBA、8bit/non-interlaced、PNG filters0–4。尺寸不等跳过diff但different_pixels=0，已有sizes，未证明消费者误判。新维护明确same_dimensions/equal/不可比较，尺寸不等必不相等。分清compare命令和equality gate的退出码（差异不自动等同执行错误），损坏/不支持格式须可靠失败，普通Python/-O都适用，保留合法格式语义。先查消费者是否需要兼容字段。

CR24：check-ui-csv/check-map-stable使用assert，-O可跳过。旧checker直接写历史evidence，禁止在旧目录执行。需要RED时仅镜像自有合成fixture目录，记录且严格限定root定位变换与旧字节摘要。新维护用显式检查/异常、非空匹配样本要求，但合法查询空结果不一律失败；核wire响应、真实CSV聚合/代表行、过滤树、save/load/hard reload原语义，缺文件/字段/不匹配/空观察必须拒绝。历史普通Python结果不因优化风险失效。其余Python授权/prepare/config_guard只读评估，禁止执行真实授权或准备数据库。

## Design交付与可信反例

交中文Design、machine-readable frozen cases、source-trace，并在自有design-output下交180文件的逐项来源/引用/内容与独有场景处置映射、明确维护清单和旧新关系。cases须原CR/QAC→维护者场景→系统规则→正例/最小反例/边界→oracle/evidence，按稳定ID连接，不按case数冒充目标完成率。冻结新维护入口/API/fixture/error/exit/cleanup/只写输出边界。每个声明准备可执行same-identity RED、正负控及成功/失败指纹；execution/import故障不当业务RED。工具观测测试要执行真实维护实现，不只断言自己的mock常量。

已有58入口、原733/290、S04839/184及九拒绝、S049 trace、S051203记录/202id/新增4图片组子案和2负控等各分母保持。只给受影响面最小可信验证；不默认重跑未变长矩阵。新增维护入口需明确inventory与replay依赖、路径、顺序、退出码、干净检出和可用能力。不能因项目无playwright包断言所有浏览器能力不存在；必要时设计允许自有fixture/platform适配，并标清真实浏览器/产品/权限未验证。无需安装依赖。当前已有SymbolicMapFilterRegression，不新增第25缺陷，数据库/真实权限具体缺口留S053。

## 写域与边界

仅design-r001.md、cases-r001.json、source-trace-r001.json和design-output-r001/可写；tmp仅自有隔离探针并finally清理。不得改生产/现有测试/历史工具/冻结证据/Dashboard台账状态/Progress/Skills；不得安装、启动服务、业务库或Git写。设计可执行自有Python子进程与合成fixture探针，需所有权/清理保障。三件齐备停写，报告成立性、旧事实更正、范围映射、反例和限制，不能声明修复或Session完成。独立预审最多3轮集中发现，换revision不重置预算。
