import datetime,hashlib,json
from pathlib import Path
root=Path.cwd();base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050';out=base/'builder-output-r001';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();audit=json.loads((out/'source-audit.json').read_text());runs=json.loads((out/'focused-runs.json').read_text());assert len(runs)==8 and all(r['exit']==0 for r in runs)
for row in runs:
 assert sha(out/row['stdout'])==row['stdout_sha256'];assert sha(out/row['stderr'])==row['stderr_sha256']
for row in audit['files']:assert sha(root/row['path'])==row['sha256']
findings=[
 {'id':'CR-08','root_cause':'三个重建器缺少逐condition的非空checkedFields形态检查，空引用可进入build抛错或被计划错误覆盖。','implementation':'共同core在全部字段阶段后、plan阶段前检查每个实际condition的非空关联；整体空转换仍合法。','verification':'96个空/有、支持/越域、计划匹配组合包含于159原函数案；55兼容案含全数组阶段与3整体空转换。两树全部通过。','prevention':'同一固定三模式core及6个跨数组阶段变异见证。','residual_risk':'仅冻结候选支持域；未证明浏览器/持久化或支持域外新语义。'},
 {'id':'CR-09','root_cause':'JSON.stringify把合法对象键插入顺序当作语义差异。','implementation':'数据工具递归按对象键集合和值比较，数组保长度、顺序与重复；入口原JSON验证域保持。','verification':'159案中的三模式键序/值差/额外键与7工具案的数组顺序/重复/类型差异全部通过。','prevention':'三个wrapper共用sameJson，工具对照直接导入真实新模块。','residual_risk':'helper只消费调用方已经验证的JSON数据，不承担输入认证。'},
 {'id':'CR-10','root_cause':'carrier及target的普通对象逐键赋值clone会丢失合法自有__proto__键；target重建公开路径原本掩盖该原语问题。','implementation':'carrier/target真实导入Object.fromEntries数据clone，普通输出原型及每份副本独立。','verification':'carrier公开特殊键案、session.prepareConfirmation及payload/target共4真实调用链案、null原型/共享引用兼容及7工具案通过；5旧fixture入口全部通过。','prevention':'真实确认准备链及特殊自有键、所有可变引用独立断言。','residual_risk':'未把target写成新复现公开缺陷；未证明确认按钮、浏览器或Pinia产品层。'},
 {'id':'CR-12','root_cause':'三重建器复制完整校验/计划/目录/构造规则，同类修复需三处且错误阶段易分化。','implementation':'三个公开wrapper各固定选择ordinary/single/default，共同core完整数组分阶段执行；原类型名和错误union保留，模式值/缺键/节点处理分支明确。','verification':'159函数+55兼容+6跨数组变异见证；公开类型正例及6仅目标约束非法反例；7生产路径eslint、代码prettier及diff检查通过。','prevention':'共同生产导入及固定mode类型，保留旧5入口/52/53/54身份与摘要。','residual_risk':'未扩大原候选模式支持域；完整全项目类型与产品入口由后续承担。'},
 {'id':'CR-16','root_cause':'原组件与纯模型观察层分别存在，缺少完整维护轨迹及独立字面oracle和单侧变异拒绝。','implementation':'新增真实完整Select SFC隔离harness，直接消费冻结60事件轨迹，交集域比较独立模型，组件适配域用字面值/no-op关系，14模型域单轴身份独立构造。Select与模型未修改。','verification':'两树各60/60，46次真实SFC挂载+14模型域；5控制身份/8目标见证，单侧model/SFC、真实current屏障、未知import、expected污染全部被目标指纹拒绝；所有资源清理通过。','prevention':'严格mock声明、真实内部cascade/componentUtils解析、未知import失败、finally卸载/descriptor/计时器/tmp清理。','residual_risk':'SDK/Store/UI/平台工具为显式seam；不证明浏览器视觉、真实网络、服务器持久化或模型全部身份都能映射组件域。'}]
for item in findings:item['terminal_candidate']='implemented_and_self_checked_pending_independent_validation'
summary={}
for tree in ['current','replay']:
 rebuild=json.loads((out/(tree+'-s050-query-rebuild.stdout')).read_text());obs=json.loads((out/(tree+'-s050-query-observation.stdout')).read_text());types=json.loads((out/(tree+'-s050-query-types.stdout')).read_text());runner=json.loads((out/(tree+'-check-runner.mjs.stdout')).read_text());assert rebuild['passed']==225 and obs['passed']==60 and len(obs['controls'])==5;summary[tree]={'rebuild':{'total':225,'passed':225,'functions':159,'compatibility':55,'tools':7,'integration':4,'old_fixture_entries':5,'stage_mutant_witnesses':6},'observation':{'total':60,'passed':60,'component_mounts':46,'model_only':14,'controls':5,'control_witnesses':8,'all_cleanup_passed':all(r['actual'].get('cleanup',{}).get('cleanup_errors',[])==[] for r in obs['results'])},'types':{'positive':types['positive'],'target_negative_cases':len(types['negative'])},'runner':runner['s050']}
refs=['source-audit.json','candidate.patch','focused-runs.json','static-checks.json','replay-manifest-r002.json','replay-controls.json','replay-source-r002.tar.gz']+[r[k] for r in runs for k in ['stdout','stderr']]
records=[{'path':str((out/name).relative_to(root)),'serialization':'raw_bytes','sha256':sha(out/name),'bytes':(out/name).stat().st_size} for name in refs]
results={'schema_version':'de_quality_s050_builder_results_v1','at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'session_id':'DE-EXEC-S050','lane':'builder','verdict':'candidate_self_checks_pass','admission':{'path':str((base/'builder-admission-r001.json').relative_to(root)),'sha256':sha(base/'builder-admission-r001.json'),'action':'builder','target':'repo://dataease/SP-007/S050/implementation'},'card_canonical_sha256':'cc1455d6b65452411af66d82cf8911b4f7cbe7123e832f26db2514e87dc7370d','frozen_case_identity_count':290,'summaries':summary,'findings':findings,'runs':runs,'candidate_sources':audit['files'],'evidence':records,'preservation':{'frozen_delivery_records_recomputed':141,'unique_frozen_delivery_paths':audit['frozen_delivery_unique'],'protected_card_refs_recomputed':28,'before_snapshots_unchanged':True,'Select_and_model_unchanged':True,'old_tests_not_modified':True},'scope':{'production_paths':7,'new_test_directories':3,'maintenance_files':6,'candidate_file_count':21,'state_files_modified_by_builder':0,'git_writes':False,'install_or_service_or_business_database_actions':False},'exploration_corrections':[{'issue':'workflow_entry --repo . returned REPO_INVALID','resolution':'absolute repo path passed; no writes before matched admission.'},{'issue':'new common-core initial positive type witness reported inferred fixedFields and narrowed envelope diagnostics','resolution':'explicit existing JsonValue dictionary and validated envelope cast; final positive and six targeted negative diagnostics passed.'},{'issue':'first replay archive preceded root-requested README current/historical wording correction','resolution':'r001 replay retained as preliminary; r002 contains final README and all2568 source/candidate raw SHA match.'}],'claim_ceiling':'仅S050五CR/QAC05/06贡献的实现候选和Builder定向自验；不等于独立Validation、Session/Goal完成、全57/733运行、浏览器/持久化/真实权限或发布。','not_run':[{'item':'default57 suite and S049733 long matrix','owner':'root','reason':'冻结入口明确由root在候选固定后统一运行，Builder不重复长矩阵。'},{'item':'independent Validation and final state binding','owner':'独立Validation/root','reason':'Builder无独立判定或状态写入职责。'},{'item':'whole-project Vue types/browser/save-reopen/server/database/real permissions/DEV49','owner':'原Session/S053责任','reason':'本lane候选支持域与隔离证据上限。'}],'next':'Builder停写；root统一运行完整57/733、匹配独立Validation并承担BDD/状态与收尾。'}
(out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
handoff='''# S050 Builder 实现候选交接

当前七生产路径、三个新增测试目录和六维护文件的候选已固定，21份交付文件均在准入写域。Builder定向自验通过，当前状态为“实现候选、等待独立Validation”；五CR、QAC05/06及Session/Goal未由本lane关闭。用户原24/11/7、14/24与QAC02/04分母和状态保持。

卡canonical摘要为 `cc1455d6b65452411af66d82cf8911b4f7cbe7123e832f26db2514e87dc7370d`。card、执行包及action=builder / target=repo://dataease/SP-007/S050/implementation的admission在首次写入前验证。builder-before原件在实施前逐字节核对；末检复算r001/r002交付141记录、28份受保护卡引用及全部before快照，均保持。Select、纯模型、session/dvMain及旧测试只读。

实现把三公开wrapper收敛至固定三模式共同core，保留原类型、错误union、全数组分阶段优先级、整体空转换和模式值/缺键差异。新增数据工具以对象键集合比较、数组保序及保重复，以Object.fromEntries保合法特殊自有键和普通原型；carrier/target真实导入该clone。CR16只新增真实SFC/独立模型维护轨迹，未改生产组件或模型来求GREEN。

| 定向入口 | 当前树 | 空重放树r002 |
|---|---:|---:|
| 重建：159原函数+55兼容+7工具+4集成 | 225通过 | 225通过 |
| 原5个fixture入口 | 全部退出0 | 全部退出0 |
| 跨数组阶段坏变异 | 6目标见证拒绝 | 6目标见证拒绝 |
| 冻结60异步轨迹 | 60通过，46真实挂载/14模型域 | 同左 |
| 冻结5控制身份 | 8目标见证均拒绝 | 同左 |
| types | 合法正例+6目标非法反例通过 | 同左 |
| registry/runner | 旧54逐项一致，新57；增量4变异及3子失败传播通过 | 同左 |

真实argv、cwd、退出、观测起点和耗时见focused-runs.json。八组最终定向命令全部退出0。新异步入口刻意触发的未知import控制执行错误单独标为execution=error/behavior=not_evaluated；其stderr为控制预期，不冒充语义RED。其余控制都执行正常并由目标断言拒绝。完整SFC使用真实setup/watch/Promise/生命周期；SDK、Store、UI与平台工具为明确mock，内部cascade-utils、componentUtils和新增helper真实解析。所有finally卸载、descriptor恢复、计时器和专属tmp清理通过。DOM视觉、真实网络、Pinia产品集成和服务器持久化未被该层证明。

当前主runner显式s050-v1/default57；原s048-v1/s049-v1、原56来源、52/53/54身份及S04920分钟/256MiB限额保留。README顶部给出当前入口，旧阶段分别标记。replay-inputs追加独立冻结S050组和290身份；create-replay源/副本双核。最终使用replay-manifest-r002.json、replay-source-r002.tar.gz及replay-tree-r002，2568文件源/副本/manifest摘要一致。五个负控分别拒绝组遗漏、声明摘要篡改、identity篡改、实际字节漂移、实际fixture缺失，最后均恢复原字节。首份replay仅因随后README文字修正而被r002取代，保留作过程记录。

七生产路径定向eslint、全部变更TS/MJS的prettier --check和git diff --check均通过，argv在static-checks.json。actual-before至candidate的完整差异为candidate.patch，逐文件前后摘要在source-audit.json和candidate-manifest.json；本lane没有暂存、提交、推送、安装、服务或业务库操作。最初common-core类型推断问题及workflow_entry相对repo参数错误均已在结果中保留更正说明。

下一责任由root承担：以本候选固定字节统一执行完整57和S049733长矩阵，匹配独立Validation核五CR/QAC贡献及全部原意，随后处理BDD、Dashboard和收尾。Builder未重复长矩阵，也未修改状态台账。若验证要求修复，请先给新匹配卡/准入；本lane交付三件后停写。
'''
(out/'handoff.md').write_text(handoff)
manifest={'schema_version':'de_quality_s050_builder_candidate_manifest_v1','at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'session_id':'DE-EXEC-S050','serialization':'raw_bytes','files':audit['files'],'outputs':records+[{'path':str((out/name).relative_to(root)),'sha256':sha(out/name),'serialization':'raw_bytes'} for name in ['results.json','handoff.md']],'frozen_inputs':[{'path':str((base/name).relative_to(root)),'sha256':sha(base/name),'serialization':'raw_bytes'} for name in ['builder-before-r001/manifest.json','builder-admission-r001.json','cases-r002.json','design-r002.md','source-trace-r002.json','design-output-r001/fixtures-r001.json','design-output-r002/fixtures-compatibility-r002.json']],'frozen_preservation':results['preservation'],'claim_ceiling':results['claim_ceiling'],'next':results['next']};(out/'candidate-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'sources':len(manifest['files']),'runs':len(runs),'case_identities':290,'outputs':[{'file':name,'sha256':sha(out/name)} for name in ['handoff.md','results.json','candidate-manifest.json']]}))
