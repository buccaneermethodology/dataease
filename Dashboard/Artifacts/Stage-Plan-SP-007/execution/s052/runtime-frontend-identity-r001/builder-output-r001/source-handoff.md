# 前端身份四源码候选交接（source only）

只实现四个新维护源并完成静态自核，未执行prepare/Vite/Java/Chrome/Playwright或真实auth。phase root仍不存在，没有实际包链接、backend配置/DB/秘密、auth-state。源码候选不是独立验收或运行通过；原24/11/7和20/24、CR22/S052/Goal保持。

成熟路线严格按resolved-r003：默认bundle+.mts wrapper、真私有node_modules/scope+1127逐包链接、精确dev两target+port、server.fs.allow与私有cache/env/cwd、标准worker fixture公开createServer/listen/close。主/cleanup双错用固定AggregateError；Vite内部allSettled/半初始化/全资源Unknown不隐藏。

prepare模块普通import无动作；--check-inputs只读。未来--prepare只创建私有frontend和非秘密backend/frontend controls，不创建backend根/配置/DB。新backend仍须root按所生成显式binding调用现有prepare-owned-config，再按实际front binding SHA封runtime请求/准入。README明确新root、环境、端口、sources及秘密规则。

FI01/FI02都走真实401bootstrap、实际encryption/login/useCache、标准storageState；不写Pinia或造JWT。错误口令需一次真实POST/200/dekey及当前backend错误分支精确译文，无token或任意异常不足。自有origin/WS标准直连、意外业务写abort失败，报告只给method/path无query和白名单布尔/计数；密码/Token/dekey/state与其派生摘要不进入六件。

启动ERROR0取任何auth负例前的完整当前启动日志窗口；真实wrong-password的DEException合法写ERROR，不伪称全程ERROR0。最终完整stdout/log EOF及所有初始化指纹须root运行collector/独立Validation补核。主动scope常量不当实测计数。

当前config是唯一直接Java标准webServer，Java raw依然Unknown，无占位helper import/mock gate。未来最小接线只在唯一webServer.command与reporter顺序，须等待另一lane真实接口/源和3+1结果，经精确新合同/完整diff/准入后接入，不猜文件名/API或先签raw通过。

三个Node语法检查和只读输入核验通过，safe import/缺binding/错binding path/无action拒绝均通过，actual phase不存在。静态检查不是Vite配置求值或插件/浏览器/真实认证运行。具体argv/exit/stdout在static-checks.json；源前像不存在、完整新文件diff、after SHA与保护引用在source-manifest/complete-diff。

本lane停写。下一步root核实际四源和六件，再分别给准备/运行精确准入；实际结果经独立Validation，不关闭原任何CR/Session/Goal。
