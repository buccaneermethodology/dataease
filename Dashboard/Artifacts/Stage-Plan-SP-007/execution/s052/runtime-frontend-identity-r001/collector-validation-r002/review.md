# Collector 三项修复的第2轮独立增量审查

## 当前结论与范围

**PASS_BOUNDED_COLLECTOR_REPAIR_AND_SYNTHETIC_CONTROLS**：当前新 collector 的三项有限修复及无服务合成控制通过独立增量审查。原三项阻断在当前 revision 中均为 `resolved_in_current_collector_revision`；本轮新增阻断0、非阻断0、待答问题0。旧失败原件保持，不回写为通过。

本轮是同一 Reviewer 的第2轮 Delta Review，唯一对象是新 collector `0d669b9211095301814d7afbb2b30e78637d53cf9473d540c688ece5ac6f0d91`。检查没有进入真实运行阶段；当前结论不能作为 FI01/FI02、Java、真实EOF、权限或产品验收通过。runtime card/admission 仍由 root 单独精确绑定，本报告没有授予实际运行准入。

## 输入身份、差异与复用边界

接收卡 canonical SHA `f27209e89d80b9f25718664d61be1530bb5c098b50b76970a4f8f4afdc3a03c0`，validate/render 和 context validate 通过；17个卡内来源引用精确重算通过。Builder admission 的 action/target 及全部引用复验通过，Builder bindings 的23个文件引用 SHA/bytes与当前一致。

从 `before.py` 与 `after.py` 独立重建 unified diff，与交付 `repair-diff.patch` 逐字节相等，SHA `91ccd2d37c00427861e1fdaa3186340e6b43a74feb5e98013521bd36f1e6a912`；before与旧collector相等，after与当前候选相等。保护 before/after的12个引用完全相等，且审查前及复跑后与当前实际SHA/bytes相等。

复用上轮 `backend-validation-r001/bindings.json` 的准备、来源及5996个固定非秘密输入引用完整基线，本轮不重新准备或再次全域扫描。上轮后端结论 `PASS_BOUNDED_BACKEND_PREPARATION_STAT_AND_NONSECRET` 保持其stat与非秘密范围；28策略/26键/双配置及随机账号秘密形状仍是作者内存报告，没有提升为Reviewer直接秘密读回。旧108项stat、5001保护、链接元数据等也只复用原证据。历史 `.stylelintcache` 变化原因仍为Unknown，不恢复、不用作运行或独立性证明。

## 三项修复与同类审查

| 原发现 | 本轮独立判断 | 证据与限制 |
| --- | --- | --- |
| B01 必要观察组合未进入candidate | 当前revision已解决 | `validate_observations`检查固定schema/caseId、strict bool、非负strict int、primaryFailureStage与cleanup、FI01成功和state/context、FI02真实拒绝且无token/cache成功、固定network及HTTP计数、fixture、report stats和空errors；完整FI02资格同时控制日志豁免与总candidate。完整浏览器业务断言继续由已绑定spec承担。 |
| B02 坏shape或库存异常短路四raw/EOF | 当前revision已解决 | 四观察read状态可失败；所有当前消费容器均有限守卫；inventory有独立try；固定四路径逐一尝试，坏路径仍保留失败行，最终EOF在证据目录可写时落盘。合成缺/坏JSON、null/非dict、缺日志目录、库存异常、单raw缺失/权限模式/symlink、坏编码、注入读取PermissionError均拒绝且保留四行。 |
| B03 整block错误豁免过宽 | 当前revision已解决 | 对照实际GlobalExceptionHandler、LogUtil和logback格式，只认固定logger、method、精确三语message及匹配顶层DEException，续行仅普通栈和有限省略。其它logger/method/顶层/嵌套cause/Suppressed/unknown/mixed/init拒绝。三语两种合法header及带ANSI/WebServer前缀正例仍通过。 |

已核实际writer的字段语义、类型、case写入和finally行为；本轮没有另造完整业务验证器。`teardownRequestFailureCount`和`websocketCount`作为当前writer允许的非负计数，不擅自强加为零；FI01第二context的dekey也保持当前合同的允许范围。严格CLI返回码仅接受整数0，bool、float、字符串、null、非零均拒绝。

当前声明family中未发现未解决同类阻断。这是有限合同结论，不是通用日志解析平台、任意文件系统错误穷尽或真实fixture已验证。证据目录不可写时不可能凭空生成EOF文件，collector仍须失败；该物理边界没有被绿色控制掩盖。

## 独立合成执行与可复核结果

使用精确命令入口 `/usr/bin/python3 -`，其文件SHA `aaf3651cbe841014665bdddc7dbf6deed97512e72a748af6d0c5c1c52c747090`、118864 bytes，与固定request的解释器引用一致。实际报告Python 3.9.6，`sys.executable`为CommandLineTools内对应路径。没有仅用PATH上的另一Python替代未来绑定解释器。

Reviewer在自身写域创建临时镜像，原字节复制以下三文件并核SHA：新script `0d669...`、driver `b8d1cc...`、旧request `d84477...`；保持driver兄弟目录布局，使`HERE`只落Reviewer镜像。执行核心为：

```python
with contextlib.redirect_stdout(stdout):
    env = runpy.run_path(str(mirror_driver), run_name='__main__')
assert mirrored_result.read_bytes() == author_result.read_bytes()
```

原driver正文未改。它只从候选AST加载已声明FunctionDef；没有执行候选top-level imports、路径常量、main或subprocess。合成目录中确实创建观察JSON及四raw，并执行当前helper；没有访问真实B、数据库、秘密、网络、端口、进程或信号。每个文件控制核返回判定、固定四路径、EOF四行及0600输出；其中故障raw的行是失败观察，并不冒称EOF成功。

原754项独立复跑：754通过、0失败，其中736个实际合成文件控制、18个纯日志控制。生成结果139540 bytes，与作者结果逐字节一致，SHA `10ff24bd63d43197b06be138a205a8a2c8251a0d6082c79e38a2d81ad8da3b96`。合法当前协议与三语日志正例仍通过，避免“一律拒绝”伪修复。

另行追加17项独立控制，全部通过，单独计数：7种非法CLI返回码；1个ANSI/WebServer前缀合法文件正例；4种非strict-True豁免开关；4个raw各自非法UTF-8；1个对全部raw注入PermissionError的控制。追加13个文件控制及4个纯日志控制，不回写或冒充原754用例身份。

首次Reviewer wrapper的清理断言误将 `synthetic-check-results.json` 也纳入 `synthetic-*` 不得存在范围，导致自有harness断言失败。该时原754及追加控制已执行，候选没有失败；finally已移除自有镜像。修为只检查临时目录后，以相同754身份复跑通过，未改候选/driver/源，不增加review轮次，也不将两次执行相加。第二次开始、结束实际时间及逐项追加控制名见bindings；未按mtime估计耗时。两次均finally清理；最终不保留镜像和临时合成树。

## 当前实际准入所需绑定与未核项

旧request `d84477eacbad6d2308b47049b8747cf37f01b2ca7e38bd6bf2d0e5aa2ffb21a6` 内collector描述与inputref仍指旧script `2419dc...`，这是明确保留的历史，不是当前新script的描述或身份。新script固定读取旧request，仅接受该精确SHA；当前main不按旧collector描述加载脚本，源码差异中标准CLI、精确env、fd独占0600及结果分列保持。未来root必须在新runtime卡/admission中额外绑定当前新script完整SHA与本轮报告/结果，并指定实际reader/caller使用新实现。不得只用旧request的自带旧script引用声称新脚本已准入。

本轮未执行真实标准CLI、Java、Vite、Chrome、auth、state及真实四raw/EOF；未核OS全组退出或未来写入。Java薄helper仍未在这个实际caller中集成，raw code/signal保持Unknown，不能引用其它lane的Java3+1工作提前签收。若root另做该集成，必须针对新caller重新绑定并验证。

原24CR、11QAC、7Sessions、20/24已关闭分母保持；CR21–24仍open，S052仍doing，S053仍todo，不新增CR25，不关闭CR/Session/Goal。上轮regex转义暂疑已撤回，不是finding，不要求改原request pattern。本轮三件只是独立子lane交付，父Goal的Stop Gate及最终收口由root负责。
