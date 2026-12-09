# S049 创建门输入补丁的独立核证

## 原意、历史与本轮任务

用户要求先仔细核查原指令与旧审查。S049正式测试阶段发现六条冻结输入与真实资源创建条件冲突。Designer已交cases-r005、source-trace-r005和design-input-patch-r001，root纯物化读回六条差异、51fixture和733registry摘要一致。候选仍待独立原意及可达性核证，Builder尚未消费新版。

有效采用恢复、G-OWNER/G-SAVE/G-WRITE、compensationEdit、adapter和有界清理政策继续继承design-r003。原架构预审三轮历史与预算完整保留。本任务是实际运行新证据触发的窄输入重基线，不重开架构审查、不新增产品支持，也不缩减原24CR/11QAC/七Session。源码未修，完整733可信RED和生产准入仍待后续。

## 独立核对范围

逐值比较旧r004与新r005，独立物化89case/733trace/147slot，确认原ID/顺序/argv保持、其余727trace不变、旧50fixture值不变，只有静态picture轮播专用fixture新增。核验六条一对一处置、source-trace、147创建证据分类、registry/fixture/argv的真实摘要，以及13负控的实际失败与优化模式退出。

沿真实Component.initCarousel核两条picture的静态threshold=false、preview、candidate→active、urls、carousel配置与正常watcher创建，保留旧queried其他支持。核四条owned-line背景/selection RAF的caller确只line、资源创建门确只bar或含bar混合图，真实owned scope/缺席及两个卸载顺序的实际释放API0，保留legacy-bar同顺序正向故障与重试义务。判断改成条件缺席是否符合原用户目标，不能仅凭Designer自报或改expected求绿。

四条slider原fixture/oracle不改。独立核原函数真实注册同target/callback/capture、完整正常处置后同callback留存、匹配remove调用0和同API阳性控制。严格限定required_release_not_attempted、hit0和exception_injected=false，只证明未解绑；before-effect与两轮重试仍待修后验证。未创建、错误loader、定位失败、提前终止等继续execution_error。核vendor/DOM seam边界和不提升成浏览器内存泄漏证明。

richtext setEdit/editCursor被旧driver alias到paragraphTimer的问题须明确保留原slot义务、返还Builder修派生映射，不能冒充两timer已有可信覆盖。其他140项历史观察仅作为来源，不被本输入包晋升为完整RED。UNMANAGED原正确phase=unmanaged/saveActive=false保持，源自旧误读的疑点已经撤回。

## 实验、写域和结论

可以在独立tmp重建/复制probe并复跑或自行编写最小独立验证。原probe/audit默认输出指向Designer目录，禁止原地执行其写输出路径。执行前检查argv和输出位置，将报告写入本lane目录或独立tmp，保全原件。读真实生产创建门与调用方、probe注入是否只观察原函数，以及本次实际装载harness版本。若依赖源变动，绑定本次起止摘要，补足读集或报告待证，不能把不同版本证据混计。不得修改生产、Builder源码/交付、冻结输入、台账或历史报告。禁止安装、服务、业务库和Git状态变更，只读Git允许。

输出input-validation-r001/review-r001.md、findings-r001.json、read-manifest-r001.json以及独立probe和日志。按固定Validation提示、guard与完整发现检查，不在第一项发现后止步，给全部阻断/非阻断/未检及理由、当前合同与证据身份。CG输入缺失如实skipped。本轮有界结论只允许判定新输入能否交Builder消费，不宣称733实际完整RED、生产修复准入、CR/QAC/Session或Goal完成。

## 稳定探针依赖快照

主/资源Builder可能继续修driver，本轮使用input-validation-source-snapshot-r001/manifest-r001.json绑定的六文件快照。root在读取和归档后逐字节确认起止一致。建议独立解包原完整2536文件r002，逐份核原manifest，再叠加probe-source-six-r001.tar.gz六文件，复制本轮Designer输出目录及cases-r005/source-trace-r005到独立树同相对路径，仅链接明确既有frontend/node_modules。探针默认加载旧r004 registry，再显式构造与r005摘要相同的新静态fixture，这是待核的实际路径，不能当作正式r005全733执行。

核探针真实依赖、四个生产创建门源码与当前/原归档身份一致，以及六文件快照与历史探针实际版本的差异。独立重放以快照字节作源，记录实际版本，不把仍变化的工作区替换归档。创建probe和absence probe在临时树输出，原Designer目录只读。本快照只提供probe必要依赖，正式完整测试候选仍由Builder后续整合。
