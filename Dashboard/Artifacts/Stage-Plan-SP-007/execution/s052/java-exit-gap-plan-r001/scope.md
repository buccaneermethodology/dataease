# 真实Java退出结果：只补成熟webServer缺失的可见性与结果绑定

只读Design四件，不写源、不运行、不读密码/Token/配置全文。归属仍S052/CR22/QAC09，原24/11/7和20不变。标准Playwright继续唯一正常启停/信号/超时owner，不新manager/调度器/浏览器平台、不改依赖源码、不改固定toy27包/旧证据。

已有两次真实Java cold运行，标准CLI和请求通过，但实际code/signal均Unknown。成熟源码已核：webServer给launchProcess的log为no-op，onExit仅ready promise，因此额外DEBUG不能恢复底层事件。请先再次核成熟/已有方案覆盖与缺口，优先复用现有observe-fixed-application/application-exit-reporter的原则、标准child_process事件和标准reporter扩展，设计最小真实Java薄观测接线；不能为补一项结果重新开发进程平台。若能不加新helper满足原合同，明确替代证据。

必须绑定当前Jar/Java/私有新root/run id/source SHA与真正child PID，保留exit和close的真实code/signal，不能拿observer/CLI状态冒充Java。薄观察者不得forward signal、重试、扫描/接管进程组；组发送由标准webServer。Java预期TERM可能code143/signal null或code null/signal SIGTERM，与Node toy的code0政策不同。只有原框架本次stop intent先于该真实child退出、无先行故障、实际关闭证据支持才可按窄政策预期停止；意图前早退/非零/TERM、KILL、缺失或坏见证不能借143惯例判成功。框架intent优先复用标准私有日志/回调，须说明来源与时间/因果界限，不声称独立证明OS信号发送者。

实际结果Gate需在标准Test收尾后消费真实终态、并让不被接受的应用退出使最终CLI非零；只写一份报告而CLI仍0不够。明确标准reporter ordering/缺见证/写失败/原spec失败的传播，不依赖内部API或Monkeypatch。已有toy自然7及23记录反控保留，不重复整矩阵/不把toy当Java。验证保持克制：真实Java正常预期停止、实际早退/受控非预期终止及必要Gate敏感反例；若受控TERM来自测试，明确不冒称应用自然退出。固定记录反例重点覆盖143无intent/有intent、child/run不匹配、缺exit/close或坏见证，不能预造运行证据。

本轮只设计可审最小新源/配置接线及测试，后续Builder须等独立预审、r002环境实际独立通过与精确运行准入。全进程组清理/OS全IO/真实权限仍不证明；只给child有界结论，不增加原分母或默认56UI。未来普通业务run可复用本窄补充，避免每次都维护另一套工具。
