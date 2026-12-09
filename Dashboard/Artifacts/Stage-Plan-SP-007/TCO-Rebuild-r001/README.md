# 第三个Goal代码审查修复的详细TCO候选

归属DE-QUALITY-001 / DE-QUALITY-BI01 / SP-007。本轮只基于最新KYM草稿r007解释功能与逻辑；原修复Goal仍暂停，20/24项有界处置和原24CR/11QAC/7Sessions不变。

## 阅读入口

- [离线阅读压缩包：解压后打开tco.html](tco-offline-reader.zip)
- [按TP展开的TCO树形HTML](reader/tco.html)
- [TCO Markdown](reader/tco.md)
- [离线来源HTML](reader/sources.html)
- [本轮收尾与限制](closeout.md)、[独立最终审查](validation/final-review.md)
- [任务贡献和前后状态伴随页](progress-preview-final/progress.html)、[伴随Markdown](progress-preview-final/progress.md)

HTML与sources.html放在同一目录即可离线使用，无CDN、fetch或本地跨域请求。点击来源进入UTF-8 HTML包装页，保留中文原文和行号，不把裸TXT/MD/JSON作为主要阅读目标。两页均含UTF-8 BOM和meta charset；下载另明确charset。静态链接/编码与模板行为检查通过不能代替真实外部浏览器实开验证，本轮后者仍未观察。

## 这份TCO怎样组织

6个实施切片加原长期总览共7Profile，保留25条KYM源要求。共有26个独立M、179个步骤、224条转移条件；共享M在不同TP下展示完整内容，但底层只有一份定义。每M先有详细Topic/Scope/Purpose，Scope内包含流程图与IPO；Process按图中同一步骤和条件逐项解释，复杂分支有例子。流程展开全部标为推断，不等于已新增运行。

长期总览列26M便于看全貌，其中M9是上下文关联；长期两要求当前直接映射25M。M9在TP3/TP4具体要求中承担粘贴通道与共同协调责任。TP1共享M20对应浏览器入口要求，TP4共享M4/M6/M9对应保存与粘贴共同协调规则；没有为这次关联新增源要求。

旧15项能力到新26M的关系见[显式投影台账](projection-ledger.json)。原不变能力保留内部ID；history/save/dispose/query/diagnostic/regression六个聚合能力保留同ID为组织组，再展开独立孩子。组不计能力分母。旧模型、旧Coverage及历史progress原件只读，拆分不算产品实现进度。

## 模型与证据边界

[新v4模型](../../../../.kym-tco/dataease-quality-remediation/tco/models/quality-rebuild-r001.json)与[Coverage提案](../../../../.kym-tco/dataease-quality-remediation/tco/proposals/quality-rebuild-r001.json)引用最新r007草稿。[详细阅读底表](reader-data.json)是本轮解释性展开的结构化输入。v4的scope仍只存边界，图/IPO是阅读投影，不把Coverage状态塞进TSP。

26M的112条具体输入/输出要求逐项记录。相关已有保护最高记为test_bound；M20–24仍为design_only，M25仅保留producer_checked。已有报告只在各自边界使用，不把拆分后的所有步骤当成新运行。原N01未修、S052两个业务合同阻断、真实权限延期、保存重开缺连接、已有地图Handler+H2和历史真实库材料均保留。每M的当前证据及剩余工作另列，用具体事项解释。

progress沿用原快照及35历史推进项/原子义务和完整事件前缀，新增25条KYM来源条款和1项文档贡献。这是不同账本用途，不合为60项产品需求。该快照生成时文档贡献为partial（已生成，待独立最终收尾），随后实际裁决另见独立最终报告；原产品处置不前移。新after.report=null，整体Met/Gap未知，不手算官方结果。

## 工具检查与当前缺口

CLI及项目Skill发行标记0.4.6，doctor和host-preflight通过。模型与Coverage的JSON结构检查通过；人类可读语言审计通过；TCO语义审计0错误、3项需人工判断的提示。提示涉及M16、M23、M25是否只是产物，实际各有输入、处理动作和可观察结果，处置依据由独立审查给出。

完整CLI检查有两种实际阻断：模型/Coverage验证和官方tco-preview报缺kym/revisions/kym-r007.json，最新输入尚为草稿；package尝试则先触发PACKAGE_PROTECTED_READ_FORBIDDEN，打包器拒绝把Dashboard位置的projection-ledger.json当作可绑定读取对象。两项条件分别保留，不把打包器的实际错误改称缺revision。本轮不复制草稿伪造revision、不改CLI或Skill、不退回旧KYM冒充最新。实际失败记录保留，人工阅读HTML不冒充官方tco-preview。external-run因上游不齐未运行，不声明可消费或已批准。

来源冻结与复验绑定103项原始输入，包括前轮98项、最新KYM与本轮用户原文等。注册的source_byte_integrity_only只执行旧来源字节校验，不证明本轮26M行为，也不产生新的runtime升级。没有运行产品、数据库、前后端服务、修复测试或安装依赖。
