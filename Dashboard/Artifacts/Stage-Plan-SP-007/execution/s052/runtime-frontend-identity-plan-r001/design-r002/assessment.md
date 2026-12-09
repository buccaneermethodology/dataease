# Vite 成熟能力选型补充（r002，设计候选）

建议把 Vite 放进标准 Playwright worker fixture，只保留 Java 的标准 webServer；加载配置使用 Vite 默认 bundle，生成的薄 wrapper 用 `.mts`，依赖入口改为真实私有 `node_modules` 与 scope 目录，再逐包链接既有依赖。当前只完成静态选型，所有运行结果仍为 **not_run**，不是修复独立通过。

有效卡 canonical SHA 为 `d31bbd06793a61cc90d318a2fd3afc87c1f20b0b7d953d7a7ae2ca2b3452d6ba`；接收端 validate/render/context 已通过。本目录只写四件，原 r001 四件保持。原 24CR/11QAC/7Sessions、20/24、FI01/FI02、真实 auth/cache/state、私有 dev 两 target 一 port 派生、秘密和业务边界全部保留。没有运行 Node/Vite/测试/浏览器、准备树、安装依赖或读实际凭据。

## 为什么这个候选更小

| 路线 | 代码与生命周期成本 | 当前判断 |
|---|---|---|
| r001 双 webServer、runner、整根依赖链接 | 少一段 fixture，但 runner 不能供应原配置使用的 __dirname；Java 单 owner 退出见证无法直接识别双服务 stop-intent | 不继续；这不是用户新增多服务义务 |
| 双 webServer、默认 bundle、私有依赖入口 | 配置兼容问题可小修，仍需处理第二 CLI owner | 保留备选，当前不选 |
| fixture、runner | 生命周期简化，仍需改 common/pages 的配置兼容 | 不选 |
| fixture、默认 bundle、私有包入口 | 四维护文件内增加一个 worker fixture；已有 prepare 加一层 package links；没有新 manager/loader | 推荐最小修订候选 |
| 复制全依赖、全局 chdir、自研 loader/manager | 扩大复制、全局状态及恢复面 | 当前不需要 |

Vite 公开 API 在当前 6.4.3 声明中提供 `createServer`、`listen`、`close`；这只证明存在。扩读实际实现后，默认 bundle 会按每个原配置文件注入 `__dirname/__filename/import.meta.url`，可保持 common.ts:54 与 pagesConfig.ts:26 的原语义；runner 路线没有这项 bundle 注入，不能只凭 API 存在说原配置可用。修正另一项确定错误：machine wrapper 的 `server.fs_allow` 必须改为 `server.fs.allow`，保留 strict 与精确 allow 列表。

当前 package.json 没有 `type: module`，保留 `.ts` wrapper 会被 Vite 的 `isFilePathESM` 判为 CJS。推荐只把生成的 wrapper 扩展名改成 `.mts`，明确使用成熟 ESM bundle 和现有 ESM 插件入口，既不改生产 package.json，也不为本任务去补 common/pages 的 __dirname。实际插件配置求值和 Node 加载仍未执行。

## 依赖复用与写域

私有 F/node_modules 是真实目录；scope 目录也真实，只对当前已安装的包目录逐项建立显式链接。只读枚举得到 **1127 个 package entry、46 个 scope**，无原 package symlink、无包 realpath 越出原依赖根；其拓扑加 package.json 摘要的 canonical SHA 为 `4823ee59930b3489dda0196e162dc368e83abb788a4cdd177c48a666e9614c5a`。排序和编码算法见 assessment.json；后续完整修订 manifest 必须绑定该快照并在准备前重算，漂移停止。1127 不替代原 137 个直接依赖 metadata，也不等于完整依赖字节不可变证明。

不链接整个 node_modules 或整个 scope；不复制包内容，不链接 `.bin`、共享 `.cache/.vite/.vite-temp/.package-lock.json` 或任何其它隐藏项。用固定 Node 与 CLI 绝对路径，不需要 `.bin`。F/node_modules/.vite-temp 与 .cache 为任务真实目录。Vite ESM bundle 会从配置路径找最近 node_modules，故已知临时文件指向 F 下的 .vite-temp；优化缓存仍用原私有 cacheDir。原 .ts/CJS 分支不会按 ESM 分支写临时文件，不能混称已发生。

AutoImport 的 cache 默认 **false**；当前 common 只给 resolvers，没有启用 cache。源码存在 cache=true 时写 root/node_modules/.cache/unplugin-auto-import.json 的分支，但不能把它说成当前已启用或已写共享目录。初读路径时曾向协调者误报默认缓存，扩读103–105行后已立即更正。本方案保留 cache=false，不为覆盖潜在路径把它打开。AutoImport/Components 的默认 d.ts 落私有 F；ESLint cache 跟私有 cacheDir；唯一 stylelint 项仍用成熟插件并显式 private cacheLocation、cache:true、fix:false，不宽泛禁插件。

链接的包真实路径仍位于原依赖根，传递依赖可能通过自身路径读取或自行写文件。上述只证明已识别的根写路径安排，不是 OS 强制隔离、全 I/O 或全部依赖不写的证明。保留原源/关键依赖摘要保护，并由未来实际运行报告真实观察上限，不为补全全部 I/O 新造平台。

## 生命周期、失败传播及其上限

标准 CLI 的 cwd 改为私有 F，固定 env 带原三项公开 VITE 值、NODE_ENV=development、私有 HOME/TMPDIR 等；不读用户 env，不调用全局 process.chdir。已安装 Playwright worker 的 fork 不另传 cwd，继承 CLI cwd；fixture 在 import/config 求值前再断言 cwd===F，使 common 的 process.cwd、LESS/G2/alias 保持正确。

两案显式请求同一 worker fixture，fixture 内动态 import 公开 `vite`，依次 await createServer、listen、use，finally 在拿到 handle 时 await close。Java 仍由唯一标准 webServer 管理；真实 Java 终态薄接线的独立设计与实际集成另外绑定，少一个 webServer 只解除其多 owner 适用冲突，不等于已经观察 Java 正常退出。workers1、retries0、repeatEach1、fullyParallel=false、maxFailures1，避免第一案失败后为第二案重启 worker/Vite 来续跑同一新根。fixture timeout180秒，原case120秒/global480秒保留；不声称原 Vite 子进程10秒TERM策略仍适用于进程内 fixture。

create/listen 的可见 rejection 直接成为 setup 失败，close 的可见 rejection/timeout 直接成为 teardown 失败；不 catch 后继续 use 或返回成功。setup/test 错误和 cleanup 错误并存须一并保留，设计草图不作为已实现异常处理。Vite transform 可能转为 HTTP500/overlay/logger，并不会自动让 create/listen reject，因此 FI 的真实模块加载、页面/请求失败和 bootstrap/auth 断言仍必要；环境异常不能作为错误口令拒绝成功。

尤其不能把“await close”说成所有错误自然传播：Vite close 的实际实现内部使用 Promise.allSettled，可能吸收 watcher/ws/environment/http-close 的 rejection。候选只在 close 正常返回后读公开自有 `httpServer.listening===false`，没有正常返回/仍监听则失败；不把这个布尔升级为所有资源、子进程或全组已清理。若 createServer 在返回 handle 前已半初始化后抛错，fixture 没有 handle 可 close；标准 worker 的失败/终止是有限保底，仍不预签 Vite 所有半初始化资源清理。崩溃/timeout 后 close 未观察就保留未知，不添信号 manager。

## 版本兼容与后续对账

固定 Node24.21.0 的当前可执行文件 SHA 与原 manifest 相符。本轮不执行 `--version`；已核 Vite6.4.3、Playwright1.65.1、plugin-vue6.0.10、plugin-vue-jsx4.2.0、esbuild0.25.12、stylelint6.3.0插件及 lint/less 的 package engine 范围均容纳该 Node。没有 engine 的包不能凭空说兼容。版本范围满足不等于所有传递依赖、配置、插件、Vite API、Chrome或真实auth运行通过。

精确 JSON Pointer 候选差异在 delta-candidate.json，未修改原合同。已收到并引用原独立 Reviewer 正式首轮报告（review SHA `22cbdd7b2b48b47f7701c4f5352332e2d77b3da6099e8a36edd6ca763c8fb391`、findings SHA `590ceba9aff2938fd8359c908a27ce17736470ead8931834b5c7f480c71dc041`）：B01 是 runner/__dirname 静态阻断，N01 是 fs_allow 生成表达的非阻断整理，均不是已发生运行失败/越界。本候选分别提出 bundle.mts/私有依赖入口与 nested fs.allow/未来 resolved config 核验；两项仍为 proposed_not_independently_fixed。下一步由root冻结完整修订 Design/manifest/合同并交原 Reviewer **第2轮 delta**，不重置首轮；独立预审仍由另一人承担。本候选不实施、不授权准备/运行、不代签修复通过，也不把单 Java owner 或原 r002 私有环境有界通过升级成 CR22/S052/Goal 完成。

未来 resolved config 核验保留 strict/deny；allow 比较规范化后的精确原允许根，必要时只承认 Vite 标准 client 目录的源码规定追加，不把依赖父级 workspace 默认根当作通过。当前原依赖根已包含 Vite client，正常无需额外放大集合。
