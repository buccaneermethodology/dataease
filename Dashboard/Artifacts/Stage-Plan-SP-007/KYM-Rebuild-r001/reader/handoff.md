# KYM 离线阅读器适配交接

本 lane 只写 `KYM-Rebuild-r001/reader/`，角色为候选阅读页 Builder；不修改 KYM 模型、原 Goal、产品代码、旧证据或发行版。已复验任务卡 SHA256 `e74c9a75aaccbe973bd9ccba7d0a72666b39f65d3096be5486ae5aabc3bd02ed`，并消费本包 `admission.json`，builder 准入通过。

## 能力来源和改动

用户参考的 `icf_aibspm/kb/candidates/aibspm-clock-consistency-b/生成思维导图.py` 和 `方案B-KYM-思维导图.html` 已有完整的 CSS、原生 details 树、搜索、主分支过滤及引用 dialog。这些能力满足本次阅读器的大部分需求，直接适配，不新造通用阅读/测试平台，不引入依赖，不在运行时读取参考项目，也未复制参考项目的业务模型或正文。

`render.py` 保留该页面的视觉结构和原生 details/dialog；改为接收本次 JSON、Markdown 和 `source-catalog`。按 `by_source_id` 精确绑定 manifest、snapshot、原始路径，复算快照 SHA256 并核验 manifest/source_id 与引用行号。来源文件同名不会靠 basename 猜测对应关系。

`reader_index.profiles` 接收 `id/title/node_ids/statement_ids/m_ids`，`modules` 接收 `id/node_ids/statement_ids`。节点种子覆盖其明确子树；M 身份向自身逻辑子节点传递，跨切片仍使用相同内部 ID。`function01` 到 `function26` 保留为内部 ID，附加 M1 到 M26 搜索别名。切片筛选只沿显式 TP/M 关联显示正文和必要祖先路径，不继承普通祖先标题，不自动把全局问题归给每个切片。

首次实际接线时，profiles 的 `m_ids` 使用 M16 等展示编号，而 modules 的 `id` 使用 function16 等内部编号，renderer 按原接口严格拒绝未知 M，未输出半成品。已在阅读器中增加唯一的 `functionNN` 与 `M整数` 显式别名归一；重复展示编号和真正未知的编号仍拒绝，不改模型或 catalog。

默认仅打开一级主分支。页面支持再展开一层、展开可见节点、全部收起、复位视图、主分支/待确认/推断/切片过滤及 M 精确身份搜索。无 JavaScript 时仍可逐层点击原生 details。未知正文加粗且醒目标注，推断正文追加“（推断）”；节点正文不做省略、clamp 或裁切。

JSON、Markdown、引用段落与引用全文内嵌于页面；dialog 通过 `textContent` 显示，提供全文下载。普通 HTML 输入统一转义，内嵌 JSON 中 `<` 转成 `\u003c`，防止 `</script>` 闭合脚本。页面不引用网络资源或 CDN，输出 UTF-8 BOM。

## 命令接口

从仓库根目录运行，catalog 中的文件路径相对于仓库根目录：

```sh
python3 Dashboard/Artifacts/Stage-Plan-SP-007/KYM-Rebuild-r001/reader/render.py \
  --model <候选JSON路径> \
  --source-catalog Dashboard/Artifacts/Stage-Plan-SP-007/KYM-Rebuild-r001/source-catalog.json \
  --markdown <CLI生成Markdown路径> \
  --output Dashboard/Artifacts/Stage-Plan-SP-007/KYM-Rebuild-r001/reader/KYM-思维导图.html \
  --report Dashboard/Artifacts/Stage-Plan-SP-007/KYM-Rebuild-r001/reader/render-report.json
```

## 当前验证范围

Python AST 和内嵌 JavaScript 语法检查通过。`static-checks.json` 记录 13 项 renderer 构造样例检查：同名来源分离、摘要漂移拒绝、原文回读、脚本闭合转义、节点 HTML 转义、未知粗体、推断后缀、M1/M10 身份区分、BOM、JavaScript 语法、无外部网络资源、Profile 接受 M 展示编号别名、未知 M 编号拒绝。

另外从实际模板提取过滤函数执行 6 项定向检查：M1 匹配 M1、M1 拒绝 M10、M10 匹配 M10、TP1 允许显式关联、TP1 拒绝无关联的全局内容、TP1 拒绝 TP10，均通过。这只验证函数的身份比较，不覆盖完整 DOM 或浏览器交互。现有依赖中未发现 jsdom/linkedom/happy-dom，未安装替代库。两个新文本文件的 `git diff --no-index --check /dev/null <file>` 未报告空白错误；退出码 1 表示与空文件存在差异。

这些是 Builder 静态与构造样例证据，不是独立审查、真实浏览器验证或产品测试。同聊天已发生浏览器 file 地址策略拒绝，不能换浏览器、起服务或用裸 CDP 绕过；本 lane 未执行这些动作。实际浏览器中的中文显示、点击、过滤交互和下载效果均保留 `not observed`，需要在允许的宿主入口后另行验证。

## 实际候选渲染结果

已使用 `.kym-tco/dataease-quality-remediation/kym/drafts/goal-rebuild-r001.json` 与 CLI 生成的 `kym/views/goal-rebuild-r001.md`，以及本包 `source-catalog.json`，生成 `DE-QUALITY-001-KYM-思维导图.html`。当前模型 SHA256 为 `15b8dda3d1e20c39e809f2c973d6a836bba59bd8cab2b953fd7494a0c187d648`；HTML SHA256 为 `012c94c71de1d34bfad9981faa99828c0e85e44c4ca87c64499e251383b85170`。本次已吸收主作者对 QAC05 括号内完整句、TP2 原 QAC03“显式保存重开”完整要求、规则叶子合并及 TP1 局部问题归属的集中修正。模型、Markdown 或 catalog 变更后，必须重新渲染和核验，不能沿用本次绑定。

`render-report.json` 记录 413 个非根节点、354 条陈述、98 份来源、446 次引用、14 项待确认、26 个 M 和 7 个 Profile（长期总览加 6 个切片）。模型使用草稿 r007，并未正式入库为 revisions/r007；页面明确标注“重建候选”“原 Goal 仍暂停”与“候选包审核仍阻断”。JSON 校验及 CLI Markdown 渲染通过不能升级为 CLI 完整候选包就绪或独立审查通过。

`actual-package-checks.json` 对成品执行 18 项静态检查，均通过：全部树 ID 唯一且完整、每个标题全文一致、陈述全集及每条正文完整一致、全部待确认加粗、全部推断后缀明确、全部来源内嵌、98 份来源全文逐份一致、Markdown 与 JSON 内嵌一致、引用精确绑定 source_id 且行范围有效、仅一级初始展开、候选/暂停/包审核边界可见、无标题截断 CSS、BOM、7 个 TP 的 M 集合全部精确、成品 JavaScript 语法正确。

问题归属也在该报告逐条列出。`customer_question`、`stakeholder_question`、`info_release_question`、`raw_review_question`、`problem_whole`、`schedule_dates_question`、`team_owner_question` 不归任何切片；7 个局部问题只归其显式切片（其中 `problem_delivery` 归 TP1），未泛化为每个 TP 的问题。长期总览不被当作新增实施切片。

剩余风险为真实浏览器交互/视觉/下载未观察，以及 CLI 候选包审核仍阻断；后者由主作者保存的审核报告与用户格式授权解释，不由 HTML lane 改发行版或改树绕过。当前声明上限是“候选阅读页已生成，实际输入及静态完整性检查通过”；本次交接不代表原 Goal 恢复、产品验收或完整外部候选包就绪。
