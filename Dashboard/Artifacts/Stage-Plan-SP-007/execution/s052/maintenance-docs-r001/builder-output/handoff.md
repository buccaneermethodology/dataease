# S052维护入口与BDD阅读投影交接

本次是**4文档Builder候选，待独立验证**，不改任何实现/验收oracle/执行状态。新增S052 top README与中文BDD卡；quality README核源码后澄清s051-v1/default58与独立S052入口，旧S050/57只作为历史阶段；BDD index只新增一条S052当前链接。原24CR/11QAC/7Sessions、20/24与S052/S053/Goal未完保持。

卡canonical SHA为e17fe00e1d59c06fdffb4114e8c63d473a22156863afab79e2b37dd25aae0802，接收端validate/render、context和最终匹配admission均通过。首次误用README单文件作为target被ADMISSION_TARGET_MISMATCH拒绝，未发生写入；随后按原admission的repo root target复验通过，再开始编辑。没有增加或猜测授权。

## 最终变更及理由

S052 top README链接四个现有子README、各自独立报告与唯一Progress，列出现有依赖/命令/API和判读边界。明确compare-png.mjs只有导出API，没有直接CLI；未虚造npm脚本或runner分组。Chrome原run-r001已有证据且当前config只接受其精确根，不能直接覆盖重跑；新的执行需新revision/配置与匹配准入。旧子README中阶段性的“尚未独立验收”和94/130等演进叙述仍保留，顶层通过来源链接解释后续接收，不回写旧失败。

BDD卡以五组中文给定/当/那么解释：普通/-O必要结构优先和可靠非零、PNG尺寸/RGBA、toy ready后自然7与reporter失败传播、Unknown/有界正常stop、标准Chrome正反控。Python每轮158 CLI、27+3=30图片断言另2宽容观察、toy23合成记录反控和8+RED+敏感共10次实际固定运行（CLI0三/CLI1七）、Chrome2技术case分别记载；Chrome保护口径为3786记录/3785不同路径。均为已有证据引用，不冒称本轮运行，不签真实JAR/POM/CSV通过。

quality README只改过时“当前”别名、必要历史标题和一个S052入口段，全部原56/52/53/54/57历史分母、源码fingerprint/命令/限额/历史语义保留；run.mjs、inventory、package/锁及全部子README未变。BDD index原文为完整前缀，只在末尾新增S052一行。

## 实际核验

只读文本/JSON确认runSuite显式选择s051-v1；按inventory现有可执行group与maintenance项重算默认58，S052路径不在其中。现有test:quality四脚本逐字可核，没有执行runner或导入其测试入口。

完整4-doc差异由实际before副本/原缺失状态重算；30个本地链接（21个新增行链接）全部存在，8个命令/模块路径存在。git diff --check无诊断；未跟踪文档另做git diff --no-index --check，exit1仅为有差异且stdout/stderr均空，未冒充测试exit0。UTF8读取和所有行无尾随空白通过。34个现有工具源/依赖/四子README/runner/inventory/产品package及9卡引用前后摘要不变。before原件位于本目录before/，原before-manifest未回写。

没有运行任何测试、服务、浏览器、数据库、构建、网络或安装；未触当前Maven私有root/并行Design、生产/测试代码或冻结证据。当前源码构建/私有产品环境进度只链接Progress，不由这些文档补记通过。原56/真实业务/POM/spec/QAC08/DEV49/已有SymbolicMap数据库/Provider/真实权限缺口和S053完整包均保留。

请独立Validator核本次4文档完整before-after、来源/链接/真实命令及声明上限，再给本阅读投影的有界裁决；不必重跑无变化158/30/toy/Chrome/default58矩阵。Builder不自签独立验收或CR/Goal完成。

## 交付摘要

- `core/core-frontend/tests/quality/s052-tooling/README.md`：`d8b6e8c086c38d031468201af5b9ea00760e921d228e2091e154433dd1068214`
- `core/core-frontend/tests/quality/README.md`：`0df17570c997b3e52c6f93d64486d24674301b956eac07f4555e6e56a86cfe74`
- `tests/bdd/readable_cards/de-quality-s052-tooling.md`：`5de69de1d3e8f65cfe5b754d6c3728c787feda738663231ffee9667d5a6b844a`
- `tests/bdd/README.md`：`2fb1129065b79cec802ce2613e6acfa731673970227473a5b5b8f5f40b2c0068`
- `result.json`：`32e6a8ec122483f30d0cacfc4226bef3def9e027087f7a5aa6b5e2ecef22000c`
- `bindings.json`：`f73471ab62a79b9bc1fbfff1c2115f111e499ae481dd1a8e00f658caf3d31128`
- `complete-diff.patch`：`4b0afe1975b633d055d70e9c66ec2b114897debc44c611ab944b29ce3ebf6a43`
