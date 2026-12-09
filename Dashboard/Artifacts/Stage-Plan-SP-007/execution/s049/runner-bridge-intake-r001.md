# C2 旧桥输出在16MiB默认下的真实失败修复

## 依据与本轮修复

最终1ed903冻结包的真实默认54已结束，旧首入口tests/c2-refresh-disposal/check.mjs因ENOBUFS/SIGTERM失败，旧其余52入口exit0，新第54完整733正常结束exit2。此前主从末尾进度推断“旧53全0”有误，实际results及原失败保留。

主已只读定位桥默认s049-v1把当前紧凑约8.8MB C2 JSON再次JSON.stringify(...,null,2)，缩进膨胀超旧16MiB上限。请原Runner Owner在原8写域仅作必要的紧凑序列化修正，保留全部字段、值、顺序和退出语义，不扩大旧buffer/timeout，不删结果详情或绕过当前C2。默认桥包含当前业务RED时真实退出1，显式historical-r003才是冻结旧合同，不把默认桥退出1误报执行故障或通过。

先读真实suite失败与原桥源码、主的流式诊断，实际观察原pretty体量和退出。最小移除pretty缩进并验证JSON语义等价、完整字段保留。使用真实executeEntry默认120秒/16MiB捕获修后旧入口，需无error/signal、stdout可完整JSON.parse并匹配50映射/86/current与历史声明，真实业务失败退出正确传播。保留已有新S04920分钟/256MiB及helper override、所有指纹/命令/旧52前缀/第53和重放依赖字节。旧52其余入口不因这一行格式修正重新定义。

## 交付

新test-runner-bridge-output-r001四件、实际最小diff/前后8SHA、前后字节/JSON等价依据、真实旧默认捕获argv/cwd/exit/error/signal、必要定向lint与来源保全。若主原始流式诊断未完成，先读现有失败并保留结论边界，可自行在独立tmp/输出目录流式读取原冻结桥，不覆盖其原件。不要重复整套733/54，主后续按实际变更和独立验证要求安排最小且有意义的重验。

源码稳定立即发停写SHA，文档收束并行，避免已完成后不回现态。生产/主资源/冻结oracle/历史只读，不安装服务业务库Git状态变更。此修复只解决运行基础设施，588分类失败的可信性仍由当前独立全包核证，未授权生产修复或关闭CR/QAC/Session/Goal。
