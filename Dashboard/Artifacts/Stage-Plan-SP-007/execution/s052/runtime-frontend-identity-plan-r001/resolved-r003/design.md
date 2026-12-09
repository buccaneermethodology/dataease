# 最小前端身份Design修订：成熟默认bundle与标准worker fixture

原r001四件及首轮FAIL保持。当前完整合同按选型assessment修订：Vite默认bundle，生成.mts明确ESM并保留原common/pagesConfig __dirname语义；真私有node_modules及46scope目录/1127包条目链接，.vite-temp/.cache不链接共享缓存。原2411源、137直接metadata、两target+port派生和FI01/FI02/auth/secret原义不变。

标准CLI cwd为私有frontend，不chdir。只有Java保留标准webServer；Vite由标准worker fixture调用成熟公开createServer/listen/close，明确create/listen与可见close错误传播、内部allSettled和半初始化未知；public listening=false不是所有资源清理。所有调用仍not_run，不能只凭API存在或当前后端先验宣布身份通过。

server.fs.allow为真实嵌套字段。wrapper.config只保留可传给Vite的类型数据，proxy从私有dev继承，build策略与plugin说明单列，避免把文字占位当可执行配置。原源码不改。

这仍是原Reviewer第2轮：loader/依赖入口/lifecycle变更扩读相应事实，不重置首轮；B01/N01只提修复候选。Java raw终态薄补充另需真实独立交付，单Java owner不等于已验证退出。实际prepare/源码/新root/secret/CLI须后续精确Builder准入。
