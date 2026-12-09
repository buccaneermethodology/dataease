# 详细TCO阅读底表接口

分片是JSON对象：键为m14…m26（root另写m1…m13），值字段固定如下。文案仅依据最新KYM及绑定来源，所有流程展开是建模推断，不冒充产品已执行。

- id：展示编号字符串，如M14；node_id：最新KYM function14；title取KYM原题。
- topic / purpose：完整中文段落，解释谁遇到什么事、得到什么帮助、为什么重要；不含实现进度或测试状态。
- included / excluded：自然句数组，逐条说清经手范围和交给别的M的边界；不重复一份泛化非目标给所有M。
- input / output：自然句数组，一条具体输入或可观察结果一项。
- owner：业务执行方或拟承担方（推断），不是本聊天Agent。
- operation：execute/compare/validate/render/ingest/package/synthesize中的一个，描述能力本身，不表示本轮运行。
- steps：[[短标题,大白话详细说明,[[后续步骤号,转移条件],…]],…]，从1编号。每步说明真实处理、判断及失败/未知处理，建议5–9步。边仅指后续步骤，末端无后继；批量循环在一个步骤内清楚说明，不造死循环。图与Process共享此数组。
- example：复杂分支的完整例子；例子不是运行证据。数字若非源事实，明确“仅为举例”。
- source_statement_refs：至少引用该M的原topic/scope/purpose/input/output/rule1…rule3/example等存在的KYM ID；不写虚构ID。必要的精确政策来源由catalog定点回查，不私自补默认值。
- support_status：inferred。进一步推导的具体步骤均以该标记说明。

root合并reader-data.json顶层接口：schema=quality_tco_reader.v1；title/boundary/kym_ref（path/sha256/revision）；modules为上述对象；profiles为[{id,label,objective,requirement_refs,m_ids,question_refs,description}]，含6切片与1长期总览；statements为最新KYM完整statements；source_catalog与kym_path为workspace相对路径；model_path/coverage_path/status_snapshot字段由root填。每M内部definition单例，多TP placements由renderer派生。长期总览可关联全部26M但明确非执行性愿景，不进入六切片达成分母。

reader/render.py命令：--data <reader-data.json> --workspace <repo> --output-dir <reader>。生成tco.md、tco.html、sources.html、render-report.json。topic/scope/purpose从module同底表读；Scope内有流程图、IPO(Input/Process/Output)和例子。TCO Markdown图为Mermaid，HTML为离线SVG。sources.html展示可深链的KYM陈述和精确来源原文；所有内部anchor经过校验且唯一，source_id区分同名文件。中文HTML以utf-8-sig写入，meta charset=utf-8；相对链接URI编码，不直接把MD/JSON/TXT裸文作为主要点击目标；下载指定UTF8/charset。禁止CDN/fetch或browser本地跨域依赖。HTML必须支持TP、M精确筛选、关键字匹配、展开当前/逐层/收起、hash深链揭开祖先，不借祖先全题匹配而让所有M误命中。

renderer不得私自改业务。若发现语义不一致回报root。无外部浏览器验证时在说明中明确not_observed，静态检查不能升级为已打开通过。
