# S049完整独立审查F01与r008集中修复接续

## 当前状态

先读本文件，再按需读control-handoff-r011.md的完整版本/历史/最终披露。DE-QUALITY-001 / SP-007 active，无预算，S049继续。S047/S048累计10/24、唯一QAC02关闭保持，S050–S053未启动。最新state/receipt为r056，valid/CONTINUE/final_allowed=false，authority root固定SHA42cd0d50c56bb46e5674f8f7d1e9b2a9da05e767d554790a1527d2477fbdc088。当前没有root活动运行句柄。完整r007733的10358已终态收取，不能再poll。

## 必须继续的两lane

/root/s049_builder已经获新生产集中修复任务，唯一提示production-map-refresh-repair-package-r001/prompt.md，canonical card SHAaec4b1b11df55a58c28495edc36c41cf0afb771df7d1f4094b14a088f77f4853，准入production-map-refresh-repair-r001-admission.json，target repo://dataease/SP-007/S049/production-map-refresh。写域仅ChartComponentG2Plot.vue、tests/filter-copy-mvp-maps/check.mjs和新production-map-refresh-repair-output-r001。原317/14S049测试/其它五旧入口/两G2纯runner/原case-fixture/旧output/Skill/状态只读。需修F01三个窗口并补map-refresh-cases-r001.json的35个分列身份和附加控制，交完整r008/五件/精确测试archive/diff/读回后停写，不默认再跑733。若实际其它生产helper依赖，先给具体证据让root补匹配范围，不能自行写。

/root/s049_runner_builder仍做formal两原G2 runner oracle适配。唯一提示legacy-oracle-adapter-package-r001/prompt.md，canonical SHAe877496aceb08c14fcea1fd63f400306791d28b33b1d02fe57ea627832642196。只写原g2-render-ownership/check.mjs、reentrant-replace-check.mjs、确需实际使用的tests/quality/s049-legacy-policy支持目录及legacy-oracle-adapter-output-r001。生产/地图入口/14S049/其它旧source均只读。新card/admission已验，baseline-bindings已出。最新消息固定r007实际helper23/23、HV10/10、component6主+8supp及全部子情境均exit0，正在补callback this/args/return/throw保真和反例及最终snapshot。HV003实际8registration/16callback phase/7nested完成返回/5batch已核，HV009同一inner函数两真实item/scope严格不同。初轮AST guard/换行和G2OWN022 parent标签接线错误原件保持，22/23→纠正为23/23，不改生产。尚未交最终五件，不据消息验收。

已经通知formal testBuilder，原生产作者现修r008只动G2Plot+maps/check，和其两pure runner无写交叉。它继续固定r007归档隔离测试，不混主树实时r008。保护读回如见这两个外部path变化需记录root已声明另一owner的版本，不能假称主树仍r007或覆盖外部更改；原冻结r007与旧archives保持。最终root统一r008和正式tests正常54入口。

/root/s049_validator已交首轮完整实现独立四件并停写，当前idle。下一次应给匹配r008/最终formal tests/正常54证据的窄Delta，复用完整r007源审查未变部分、核F01修复/同family/新增tests与5source约束重绑。实际closeout后再最终状态绑定。当前属于实现审查序列首轮，不重置旧架构/八条oracle2/3轮预算。

## 完整独立审查已确认唯一F01

validation-implementation-r001四件已root重算绑定。review SHA b47380d1d5a8836a1ae8725d87d0666c3ae539b41a2f17d85d13a13ed82346c2，findings SHA8cb193ebdbfcba4db630238f67c0cdec26dc86577403bc292f129380be8021f9，case-decisions SHA718f7e266f33103da489d427265e260e62f22dd1eb550fe3c9689cc68b789780，read-manifest SHAdd05027a885bff16344b470d4d0c6df804d4b28d06c7612dd3b467e9a5885b92。全部22生产/3421行、六生命周期测试1178行、八旧维护683行已审，2334源/14+10测试归档匹配，完整733当前23322source引用涉及55文件逐源匹配。五source约束production/dev-flag-false/unknown/deny/all-allow原expected false均获r007独立接线支持；独立抽跑八原轨迹（DEV5、ACK先于补偿、同键ABA外写、真实user.clear）valid/ok/pass，source_drift=[]。CR11/13当前有界支持，CR05/07/QAC04受F01阻断，关闭集合未扩。

F01 P2位于G2Plot约1140–1161，关联649–703/1110–1137/1614–1700。普通L7独立mapL7Timer未被cleanup捕获。L7/L7Plot两个ordinary callback在drawChart await前后均无代次/卸载资格门，直接myChart=await结果，旧callback/resetLoading可通知后继，已captured的cleanup不会捕获晚到资源。

独立18序列17见问题、1取消对照正常。pending timer三L7退役后新Scene destroy0，L7Plot map-polygon pending timer能取消。7fixture draw真实创建结果但gate返回，dispose/unmount后释放，晚到新Scene/Plot全destroy0。7fixture首返回持有、第二先采用、再放首，callback顺序second/first，首覆盖后继，最终真正后继SDK destroy0，原scope仍terminal。探针完整源码/拼装/fixture/原始结果都在findings JSON，tmp脚本本身已清理，能按原字节重建。

真实L7Wrapper可能新wrapper复用旧Scene，空容器/尺寸也可返回旧Scene空config wrapper；部分无area/geo返回undefined或旧Scenewrapper。不能对每wrapper再次destroy同Scene。既有public getScene可做实际owner身份，晚到/当前/已退役/空分别处理，SDK一次及unknown/有限第一方预算保持。真实renderChart入口使普通map代次失效，切到G2/另一map library也覆盖。原MVP采用后普通刷新同family修复，不接通原延期通用跨context功能。

root implementation-review-root-disposition-r001.json已接受，map-refresh-cases-r001.json冻结35身份（3窗口×7fixture，pending/late各handle_only与unmount_only，successor_first最终退役）及共享Scene/空结果/跨library/旧metadata/晚到SDK错误/第一方两轮控制。原317与原89/733/147分母保留，新回归另列并影响maps真实exit，不改frozen合同或从actual造expected。当前仅两写域，尽量原maps load加显式测试gate与补充循环复用实际SFC/handler，避免复制harness。

## r007完整运行与旧元数据更正

r007 archive7d34ba32b6a5e09721e0fda7af09c27d05b367f840051f38d8924213e176b3fa，2334源。root完整production-full-r007-r001已89case/733trace/51fixture/147slot、733valid/ok/pass、44policy通过、exit0、source_drift=[]、tmp删除，run bf9e81fc-2912-4852-b247-a6f01e5911f7，test fingerprintcf6820...。原r007源审查显示新增map窗口未在原733内，二者原件保持。新r008要重新同源验证，最终正常默认54包括完整733，可不额外重复一个相同733run。runner新S049入口有单独大限额，旧53默认120s/16MiB保持。

八条oracle r003及component18更正全记录在r011。当前formal oracle为legacy-policy-candidate-r003.json SHAd4faab5574a383bbf6ada9ada19396466a64d21fda61c0f782e5be2491c77721，八条语义区与独立第2轮支持r002完全相等，唯一确定性更正无源component18。版本化inventory SHA7299fb738356d7f22db3643ddee35cd5d0b974616fcbdde49f4150fe81ae6f4f记录当前6主+8supp+全部subcase，旧r002四主，原ID/义务保持，无删case。首轮root/reviewer曾盲继承18，本轮已明确纠正，最终须披露。

## 下一步与最终披露

收r008修复五件和正式oracle五件，逐字节重核/测试快照，处理成立问题，冻结实际组合，从正常54入口完整跑（包括733）及必要types/BDD，给独立窄Delta。更新原24台账/CR处置、QAC/验证handoff、实际closeout与Dashboard，再独立最终状态绑定和StopGate，S049完才S050。不能因当前阶段等候或压缩context结束Goal。

Dashboard七面最新D029/readback-r014与state/receipt-r056已同步F01/r008修复，原10/24/QAC02保持。source约束r007独立支持在r008delta后重绑。

最终答复须说明formatter旧tmp提前消费覆盖晚近代码及按保全来源恢复全量重验（production-output-r001/format-recovery-r001/record.json），未派发Tiny准入误指已派发前改正并保留记录，component18无源计数及纠正，G2失活选既有paste_cancelled的实现选择。SymbolicMap既有真实Handler+H2/历史真实库证据，S053按DB/Provider/身份/场景评估具体缺口，不能泛称缺回归。保护其它任务.codex/skills修改，无安装/升级/Git写操作/擅自服务业务库。必要隔离服务验证按实际授权判，不把阶段卡限制永久化。无registry工具不作程序化注册表声称。memory只读，最终唯一citation用MEMORY.md262–274与thread01a1b02f-dfe1-7b72-b738-2ca0b44692df。
