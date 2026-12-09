# R2 Design 路径修复的第2轮短增量预审

## 两项独立裁定

**Design Freeze Validity：PASS_BOUNDED_RECOVERY_DESIGN_FREEZE。** 当前resolved-r002完整修复原B01的5个活动路径及manifest引用传播，可以作为后续R2设计冻结输入。首轮失败原件继续保留，不回写为通过。

**Implementation Entry Readiness：READY_TO_ISSUE_SEPARATE_SOURCE_ONLY_CARD_AND_ADMISSION。** 设计层面已具备形成下一source-only精确卡与准入的条件；本报告不直接授予Builder写入、准备或运行许可，不预签尚未产生的新源码/派生配置/binding/request/collector。root实际另发卡/admission后，才进入四源实现。

本轮0阻断、0非阻断、无待答问题。原 `S052-FI-R2-DESIGN-PRE1-B01` 为 `resolved_in_current_design_revision`。这是同Reviewer第2轮短Delta，继承首轮完整语义/成熟来源基线，不重新启动审查或抹去历史。

## 实际修复与同family

| 活动字段 | 当前独立核得目标 |
| --- | --- |
| contract `/dependency_reuse/node_modules_link/private_real_node_modules` | R2/frontend/node_modules |
| contract `/dependency_reuse/node_modules_link/private_real_hidden_cache_dirs/0` | R2/frontend/node_modules/.vite-temp |
| contract `/dependency_reuse/node_modules_link/private_real_hidden_cache_dirs/1` | R2/frontend/node_modules/.cache |
| manifest `/private_frontend_root` | R2/frontend |
| manifest `/public_environment/envDir` | R2/env-empty |

五项目标与首轮finding中expected精确一致。当前contract.paths.frontend_root、私有node_modules、两hidden dirs、manifest私有根互相一致；manifest envDir与contract.paths.envDir一致。当前loader源码SHA保持不变，verifyPrepared:224仍展开hidden_cache_dirs；新数据使该guard检查R2创建的隐藏目录，不再把旧R1目录当新准备结果。这只是消费路径静态确认，没有实际运行prepare。

独立遍历两JSON全部字符串叶子，含R1运行根的leaf恰好只剩3项：contract `/recovery_policy/immutable_R1`；manifest `/semantic_source_refs/34/path`、`/optimizer_recovery/metadata_ref/path`。三项内容与首轮历史列表精确一致，后两项仍指失败R1公开metadata，不能改成R2尚未产生的metadata。Jar/source-file快照、旧实际partial及其它历史证据继续保持原身份。

## 摘要传播和实际差异

接收卡canonical SHA `12fd3d52e883bcb938c280c1a815b6f5f9e1e1eb60ae4965963d404278593c37`，validate/render/context通过；12个卡来源精确通过。resolved design-manifest中的6个输出引用及旧design-manifest引用共7个SHA/bytes通过。

新contract SHA `b3d6898849e9e1b29b17f08f1404a0973d4eae8fadcd19bc51237c2267ec64a5`；新manifest SHA `8538737517491904d503650ea201adcbf970d5871755fd04b4658224d3750742`。contract.input_manifest_ref确实指resolved-r002/input-manifest.json，实际SHA/1267320 bytes精确对应，没有仅相信path-resolution自报。

Reviewer独立深拷贝新两个JSON，仅还原这5个活动字段和contract.input_manifest_ref，结果与首轮两个JSON完全深度相等。3份prose（design/reuse-selection/handoff）与原冻结件逐字节相同。path-resolution陈述因此得到独立重算支持；未发现范围/authority/判据、输入分母或其它运行政策变化。

首轮旧五件及FAIL由既有精确冻结ref核实保留；当前四维护源SHA仍与首轮一致，包括实际loader。没有改Design/source/R1，也没有重扫6000输入或重跑754/1007。

## 继承的通过面、未知与下一步

首轮成熟Vite6.4.3 typed experimental noDiscovery→client显式optimizer且不走project冷scanner的核查继续有效；139个R1候选ID、common8、标准concat147/140、原插件/G2 optimizer/.mts/dev/cwd/fs/worker及私有cache政策完全未变。原FI01/FI02真实API、认证、cache/Store、HTTP/transport失败、网络0失败门槛、秘密保护与固定异常enum计划未变；future request/collector外部双摘要方案无额外改变。139不是137依赖metadata或1127包分母，清单存在不证明闭包足够。

新冷R2是否真正解决两FI、实验性选项实际兼容、新源码及派生wrapper/binding/request/collector、R1原始浏览器异常因果、本FI caller Java raw/OS/全资源边界仍未验证。原R1源码快照/失败/raw/DB/cache继续冻结；不借standalone Java3+1预签本caller。

root可另发精确source-only四源卡/admission，先保存修前字节，再实现并独立核源码；其后分别准备新前端/backend、绑定最终request与collector两份实际摘要并精确运行准入、真实FI01/FI02及独立实际核。各阶段状态单列，当前Design通过不替代后续任何一层通过。

原24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo、S041/S046 deferred保持；无新CR25，不关闭Session/Goal，不发布。本轮只交三件并停写，父lane继续原Goal。
