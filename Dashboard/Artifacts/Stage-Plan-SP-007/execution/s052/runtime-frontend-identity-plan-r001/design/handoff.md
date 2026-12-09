# 前端隔离与正常身份setup：Design交接

仅Design候选；未实施、准备、运行或读取任何真实口令/Token。卡/context接收端复验通过。请root交另一独立Reviewer审这四件，再等待r002完整实际包的独立有界结论并绑定实际摘要，才发Builder准入。r002候选ref已收，绝不预签其独立通过。

拟定最小写域为4个frontend-identity维护文件及新phase root；后端用另一新空backend子根和已维护cold prepare显式合同输入，保全旧cold DB/log/raw。Vite使用当前私有白名单源树、现有依赖、configLoader runner和定向缓存；原源码不改。

关键源事实不可丢失：私有config/dev.ts必须留下原SHA/精确2target+1port delta/派生SHA，Vite和浏览器websocket是两个实际消费方。不能只wrapper覆写代理就说隔离，不能宣称派生dev.ts与原件全字节相同。AutoImport/Components生成只能落私有树，ESLint/stylelint/Vite缓存都定向私有，禁止默认bundle向共享node_modules/.vite-temp写入。

正常auth在标准Chrome context中调用现有ensureDekey/rsaEncryp/loginApi/useCache，成熟cache序列化与standard storageState；不Node复刻密码、不写Pinia伪身份。现有/#/401只是低副作用bootstrap技术载体；真实userinfo及Store/cache一致不等于编辑器/权限/DEV图表session通过，后者留原gauge。错误口令负控须到真实应用拒绝，网络/环境错误不算成功。

新Jar/后端私有环境、Vite runner/plugin、WS/CORS/正常API、state消费均需未来实际观察；全部结果not_run。未新增CSV/图表/save、通用平台或24外义务，原分母/20处置和所有延期保持。

交付：
- design.md SHA 4cdba9cc874b37de5122171559b71734dd0f77d02b8205fa326946cf053ca948
- completion-contract.json SHA 03d4ad49e7eb73ec1878880ee2366ebbcb3585efa77179485eabf043e5920939
- input-manifest.json SHA 27ce93cae830966178722bc3923710ccbc051c9bf9091d4633ee2344eb452deb

输入白名单2411个当前普通文件；137个直接依赖metadata均可定位，但不将metadata或源SHA检查当运行/完整依赖闭包通过。完整固定路径、公开env、命令模板、正反例/未知、保护和秘密边界见machine contract。设计需要另一独立预审，Builder和最终Validation均不由本Design lane自签。
