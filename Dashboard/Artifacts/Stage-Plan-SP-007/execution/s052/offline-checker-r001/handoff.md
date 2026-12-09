# 离线证据检查器实现候选交接

本切片按独立第3/3轮给出的READY_FOR_BOUNDED_OFFLINE_SLICE及匹配admission实施，仅使用Python标准库。新增business/evidence_check.py、标准unittest、README及三份冻结fixture副本；没有改产品、默认58入口、生产package、旧脚本或任何冻结预期，没有安装或启动服务。

实现直接读真实request/body字符串、original/url、sceneId和保存/读取id，逐mark窗口配对及完整树比较；Symbolic所有匹配query、CSV Decimal聚合、代表ID/店/CSV坐标及聚合额检查。明确异常使普通/-O均可靠返回0/1/2。固定模式必须包含全部必查mark及至少两个独立组件，选择表不能删除分支/关闭聚合来缩小检查。

已实际运行普通宿主、优化宿主及从源码包解压到独立临时目录的干净重放，均exit0。每轮94个冻结CLI调用+10个选择范围守卫，重复运行不计新增独立场景。具体组/代表/保存读取索引与冻结oracle比较；错误反控检查实际原因，unmatched_mark只允许同一窗口load/query不足两种原因。

原反例在baseline-observations-r004/legacy-python-optimization-r001.json：相同原源/输入普通1而-O0，root按通过的合同记录RED资格。新UUT在相同wrong_amount/O输入返回1，前错后对的完整capture不会因最后query正确而漏检。独立实现验证仍须复核RED资格与新GREEN，作者不自签独立通过。

第一轮实现矩阵发现两项自身过度假设：真实detail未投影经纬度、driverFailures是已恢复操作说明。现按真实投影由CSV id核坐标，driverFailures只输出capture_notes_count，pageErrors/errors与缺响应仍拒绝。冻结ZIP/manifest/oracle未变，未靠改期望消除失败。首次失败工具输出没有完整持久化，确切失败计数/时点保留未知，不补造。

源码包business-source.tar.gz及implementation-manifest.json绑定六个新增文件。重放不挂旧MVP/Node依赖/业务配置；原历史捕获仅作为离线payload兼容性输入。实现不证明UI选择/硬刷新、真实数据库/权限、图片、进程管理或全S052。当前为Builder候选，CR24也未由作者自行关闭；原20/24及24CR/11QAC/7Sessions保持，等待独立验证。
