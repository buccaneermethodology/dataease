# S051 独立语义预审第1轮

你是独立Semantic Reviewer，审查当前Design/cases/source-trace及实际最小RED。用户已启动DE-QUALITY-001并要求先核原指令；原24/11/7与19/24、DEV桩和延期边界保持。仅CR15/QAC07进入本Session，S050已独立最终完成。设计作者已交齐停写，root复算source-trace的111项path/SHA均匹配，未修改源码/测试。root复算只是确定性预检，你须独立核原意和语义，不采信自报替代判断。

## 必查全基线

同时给Design Freeze Validity和Implementation Entry Readiness两个独立verdict。读取原Goal/QAC、当前3件、probe-r002正式RED/原r001探索、controls、runner基线、真实hook/clipboard/editor及调用/测试关系。覆盖全部22来源断言、47相关生产API位点、10受影响测试及完整12 case族，不能把12族当12已跑。按原AC→用户情境→系统保障→反例/边界/oracle核四对象及连接；同类残余、未查理由、Scope Delta及声明上限均报告。

独立复跑最小RED/计数正控及unknown-import/load恢复，确认execution_ok=true、目标指纹、同合成4096x8数据、同原details片段/真实hook/Vue生命周期和声明平台seam。计数窗口为受控单调时钟1000ms，不能说成真实浏览器或性能benchmark。查instrumentation是否只观测、source锚点是否严格，旧probe锚点在新代码消失时必须执行故障，后续adapter必须绑实际源且保留C01语义。capture必要clone和公共getter防御副本需正控，failure cleanup/global/Pinia证据真实，不把执行故障当业务RED。

查metadata的含义/类型、版本推进的接纳/拒绝/异常部分更新、生命周期、payload不外泄和旧getter兼容是否足够明确可实现；查每hook两层cache的完整键、source深变、同op多响应/settle、target/session/revision/TTL失效、重复无关通知、关闭/重开及卸载。明确稳定context的同版本复用与target/session清空缓存的不同条件，避免不可能同时满足的计数约束。重型缓存不能由全局changed驱动或巨大JSON键掩盖成本。

TTL按deadline通知，动作guard继续实时拒绝过期/非法时间；A旧timer不能影响B新复制。250ms原callback还做sync/readIdentity，缓存单侧变化不是Store watch，需保持该身份同步。核cacheUtil.ts/user.ts真实invalidate路径、resource sessionScope与面板所有权。保持DEV启用、权限/身份拒绝优先级、token/createdAt/revision、copy/paste/query/publish及原API/持久化/事件。现有测试直接读取diagnostic.value不能为配合UI懒加载改空expected。

审查C01–C12是否冻结到足以实现和独立验收的具体子输入/oracle，必要场景覆盖API/兼容/错误/异步/timer和原hook/模板接线。设计12族如果缺子场景枚举或oracle，指出具体位置与风险，不能由Builder自行定义目标预期。给最小安全实现阶梯与完整交付可执行验证入口，保持原57和旧52/53/54、733/290、39/184/九拒绝、23/10分母和版本。新58扩展若维护必须沿实际runner schema，检查现有timer seam、loader/复制闭包/重放/失败传播，不因当前可见就假定干净副本可用。字段树预索引评估按实际证据和原义务判断，SD候选不是已批准新增功能。

本轮首个失败后继续穷尽全部面，列全阻断、非阻断、已核无问题、未查理由、同类残余、所需修复和修后准入预测。非阻断整理项只有不改变oracle/allow-deny/拒绝顺序/业务写入或权限才可PASS_WITH_MINOR_FIX。不得因还可更严自动新增无限阻断。

## 写域、轮次与交付

这是S051同一设计身份第1/3轮，后续revision/card/rebaseline不重置。仅pre-review-r001.md、pre-review-findings-r001.json、pre-review-output-r001/index.json及自有目录内隔离probe可写。源码、测试、3件设计、台账、Dashboard/Progress、旧证据只读，不替Design/Builder修复。不安装/服务/业务库/Git写操作，不跑无差异长733。报告三件交齐后停写。pre-review不是执行准入、修复或Session完成。
