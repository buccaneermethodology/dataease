# 单Java退出缺口Design交接

本lane只写本design目录四件，没有写实现、运行Java/Playwright/测试、安装/构建/发信号，未读秘密值、DB或运行配置全文。已重新核成熟源码、公开reporter接口和旧候选；toy27与当前private四源摘要保持。

选择标准webServer为唯一正常owner，Node内置direct-child事件薄observer补真实Javaexit/close，公开Reporter constructor在当前版本已证明的启动前时点发布run-init，onEnd在teardown后收紧最终CLI。精确源码行号和SHA见input-manifest；不使用onBegin作前置屏障、不调用内部onConfigure、不改依赖或monkeypatch。

framework intent从本run直接落盘的标准私有stderr提取；constructor核主CLI fd2同inode，observer TERM回调仅保存当时可见前缀，禁止晚到intent回填。接受的是来源/观察顺序关联，不独立证明OS sender。真实Java143/null或null/SIGTERM与完整exit-close/身份/先行意图合取；0政策不从toy继承，坏/缺/早退或写失败使passed非零。全组始终Unknown。

拟5新增小文件＋README追加，原prepare/baseconfig/private-startup和toy27不改。只计划3真实Java轨迹＋1私有Gate传播敏感副本，不执行旧23全矩阵；受控外部TERM必须如实标注，不能冒称自然退出。

适用范围固定单Java webServer，标准stop文本不带service name，多owner拒绝/Unknown。多webServer只属可选实现风险，不是原Goal新增must-have或分母，不等待或开发多服务平台。

r002实际独立环境报告c94344da...已绑定，仍明确JavaUnknown。下一步由root交本四件独立预审；通过后再绑定实际实现SHA、新root/端口/argv与builder/runtime准入。当前不能启动或按模板自签准入，不能宣布真实Java退出见证完成。

来源重算与JSON读回属于机械自核，不是独立预审。原24CR/11QAC/7Sessions、20/24、S052 doing、S053 todo及延期保持。本Design交付后停写，等root推进。

四件中的三个被引用摘要：

- Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/java-exit-gap-plan-r001/design/design.md — SHA256 `91f1bc8a2849375c9cbd3ae41fb876261f8ef8c1f10d671abadfb8823401d9ed`，11325字节。
- Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/java-exit-gap-plan-r001/design/completion-contract.json — SHA256 `9ff17280c0fe74c88b22b4ba7f308ba6dccc12f1688b08a8fc7926de43a34568`，19736字节。
- Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/java-exit-gap-plan-r001/design/input-manifest.json — SHA256 `2e5054875417e36a4e788bdeae515e891430a427a697304fb5eaa5f4f7843bb5`，18330字节。
