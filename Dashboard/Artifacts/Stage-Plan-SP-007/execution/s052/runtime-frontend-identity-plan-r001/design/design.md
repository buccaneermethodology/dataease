# 当前私有前端与正常身份setup：最小设计候选

本片只准备“当前源码前端可在自有服务上加载、真实社区登录能产生正常缓存、另一个标准浏览器context能由应用bootstrap消费同一身份”的最小路径。它不创建CSV、数据集、图表或画布，不运行copy/paste/save，不签编辑器/真实权限或任何CR完成。原24CR/11QAC/7Sessions、20/24、原56映射及gauge1/1、history0、save-failure1/0和延期全部保持。

当前只交Design四件，没有准备文件树、安装依赖、运行Vite/browser/登录或读取实际任务秘密。已validate/render卡及context，canonical SHA `c2060c99de49db98e00063ed01089acf49dae3d55a7ea67ea76742f1169c05bd`。r002完整Builder候选现可定位，摘要已绑定；其API三组/环境恢复为作者候选事实，独立Reviewer仍在核验，不预签通过。下一Builder必须先取得该实际有界独立报告，再经本Design独立预审和匹配准入。

## 一次私有双服务，保全旧冷启动

固定新phase为execution/s052/runtime-frontend-identity-r001/run-r001，内含backend与frontend、cache/control/env-empty/home/tmp/evidence/auth-state。后端另一个新空根backend，采用已恢复的28键/短engine URL/新随机凭据/{}、同Jar/Java与18347，不restart冻结的cold run-r001/r002，不复制它们的DB/log/配置/密码。复用已维护的prepare-owned-config.mjs显式合同path/hash；只生成本phase非秘密backend-policy/binding控制输入，未来execution-request与admission绑定其实际摘要后才执行，不再造配置工具。新根已有或端口18347/18348被占用就停止，另分revision，不清旧证据。

标准Playwright webServer数组管理后端和Vite，reuseExistingServer=false、两者180秒启动/TERM10秒，标准browser/context/page使用公开Chrome channel。后端新进程仍必须独立满足model/userinfo/engine记录与初始化错误gate；不能借前轮r002的运行结果声称新环境ready。真实Javacode/signal不可见继续Unknown，不造manager/信号观察平台。

## 当前Vite的输入与写域

input-manifest冻结当前src/public/config/types全部普通文件与明确14个根入口/配置文件。采用白名单逐文件复制/复验SHA，既包括当前ignored/untracked源码，也不把它描述为纯Git检出。排除node_modules内容、测试/构建产物、.env*、.npmrc、旧日志、根auto-imports/components.d.ts和cache；绝不读取.env.dev.local或用户rc。依赖仅显式链接现有frontend/node_modules，137个直接依赖metadata当前均可得，关键工具/插件实现另绑SHA；这不证明整个OS或依赖目录永不写。

common.ts以process.cwd()决定alias/G2 adapter与LESS源，故Vite cwd必须是私有frontend，不能只从原树换端口。复用原common/dev/pages和插件栈；不调用原npm dev、build:flush或任何build/install。生成私有config/vite.identity.config.ts作薄wrapper，启动固定Node+已装Vite6.4.3，`--configLoader runner --mode dev --host127.0.0.1 --port18348 --strictPort`。runner是Vite当前标准实验模式，静态可用不代表实际加载已通过；不因失败静默退回会写共享node_modules/.vite-temp的默认bundle。

cacheDir/envDir明确落phase，空envDir只用三项公开环境VITE_API_BASEPATH=/api、VITE_VERSION=0.0.0、VITE_FILTER_COPY_DEV_VALIDATION=true，NODE_ENV=development，真实DEV模式不伪造。AutoImport/Components默认d.ts落私有cwd；ESLint按现有插件取私有cacheDir；精确一项vite:stylelint用同已装插件、保留cache:true并显式cacheLocation到私有cache/fix:false。原common/G2业务插件不改，不大范围禁lint；缓存或加载不兼容保留失败而不是修改生产/自动修复。

### 必须包含的私有dev派生差异

原config/dev.ts SHA和完整私有派生SHA都在manifest。精确两处`http://localhost:8100`改为`http://127.0.0.1:18347`，一处`port:7070`改为18348；只改私有副本，保留原件、完整patch和派生绑定，不宣称私有副本全字节等于原源。

这一步同时服务两个真实调用方：Vite代理与src/websocket/index.ts。后者在MODE=dev时直接import config/dev并取proxy[API_BASEPATH].target；只覆写wrapper的server.proxy会漏掉浏览器SockJS直连8100。本设计因此不靠wrapper独自声称隔离，也不修改生产websocket或mock成功。

## 正常身份：复用实际模块与成熟序列化

首个技术载体为现有`/#/401`静态无业务页，不是HTTP401拒绝测试。router包含该路由；permission guard仍真实执行model、appearance/font、userinfo、menu和interactive bootstrap，路由生成后其原静态路由可被pathValid识别。它不证明编辑器或菜单权限可用。避开workbranch是因为该页面初始化直接searchMarketRecommend；不为身份setup触发模板市场，也不改生产路由。其它bootstrap请求可能有私有缓存/audit副作用，按真实观察记录。

浏览器内以标准page.evaluate只作API setup调用：动态import实际served的encryption.ts/ensureDekey/rsaEncryp、api/login.ts/loginApi及useCache。由新backend自有凭据在运行时取pwd到内存，真实dekey与现有Axios/HMAC/错误处理照常走；不在Node重写AES/RSA，不手造Token/dekey，不手写web-storage-cache的c/e/v格式。

正确登录返回真实token/exp后，使用真实useCache只写user.token/user.exp/user.time(Date.now())，不调用Pinia setter伪造uid/oid/model。随后标准storageState保存到任务0600私有文件，关闭context；新context载入该state，重新进入相同真实app，由应用正常setUser/bootstrap取得userinfo并消费cache。只读Store和cache比较uid/oid/token/time，返回存在/一致布尔；社区exp=0合法，不错误要求正数。

另一个fresh context只做一次错误新任务密码反例，同一dekey/login路径，要求已到应用并无token；Vite缺失、超时或断连是setup失败，不能当拒绝成功。desktop本来可无token进入并setUser，故可达/uid1与登录成功分开。当前configHandler在desktop路径提前返回、不加入X-DE-TOKEN；本片不声称所有请求都实际携token或验证JWT，只证明正常登录产出和state消费。DEV复制session还需编辑route/resource/chart，留到原gauge观察；不得为此新增图表或写Store。

## 验收、秘密与交接

冻结两案FI01/FI02见machine contract。成功需正常模块/API/token产生、真实bootstrap身份、标准state新context一致；反例需真实应用拒绝而非任意异常。原源漂移、私有派生不匹配、旧8100目标、模块缺失/加载失败、backend init error/身份不一致均记not_ready，不用页面可见或标准CLI0吞掉。

只记录必要origin/method/path及白名单布尔，移除query，绝不保存auth body/header、token/dekey/密码/state内容或其派生摘要。trace/HAR/截图/视频关闭；page回调捕raw Axios错误只给固定指纹，不让凭据出现在测试错误或附件。标准context/browser关闭，服务由框架停止，旧和新失败证据保留；auth-state/config/DB留0600私有，不进入源码包/公开报告。外部origin请求阻止并按范围记未知或失败，不mock成功；已知业务写API误触则中止并失败，正常本地POST读查询不被机械等同业务写。

实际Vite runner/plugin兼容、正常bootstrap请求清单、SockJS/CORS、真实auth错误信封与状态消费均not_run。源/依赖manifest存在只是准备可得性；不证明frontend启动、auth/DEV会话、产品或跨平台通过。下一步交另一Reviewer审四件，绑定r002实际独立报告和完整输入/派生/执行请求后，再给独立Builder精确4新源及新phase写域；root另协调r002收证，本lane不触其输出。
