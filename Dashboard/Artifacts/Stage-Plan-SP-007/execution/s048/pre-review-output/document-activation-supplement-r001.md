# S048 文档激活身份的追加审查

本补充由root在主报告落盘后提出A→B→A风险触发，属于原39案中document/identity失效义务的入口核实，不新增第40案或扩展产品能力。主报告 `pre-review-r002.md` 原字节保持；双裁决与BLOCKED结论不变。应与P1-01/02同一次Designer修订处理，避免为这一处重新启动全量审查。

## 判断与当前证据

design-r001第37/58行已经规定真实目标/模式/UID/OID变化使应用资格失效，而普通snapshot发布不是切文档。该语义正确，但“capture/send/settle时读当前tuple”只能发现边界时的值差异，不能证明期间从未变化。

反例：capture目标A/身份U，precheck或请求挂起；期间切B/V，再回A/U；发送或ACK时tuple又与捕获相同。如果没有记录中间激活事件的单调generation，旧token可能重新获得发送/当前画布应用资格，违反现有跨文档/跨身份条款。这里是可定位的静态未防护路径，不是本lane已运行的业务复现。

已读取当前入口：

- `dvMain.ts:785` 的updateCurDvInfo直接整体替换dvInfo；`snapshot.ts:140` 的snapshotPublish也调用它，不能按对象引用变化无差别判新文档。
- `user.ts:71` setUser循环直接给this[key]赋uid/oid，`setUid:107`、`setOid:115`也直接赋值；只改某一个setter无法覆盖现有身份入口。
- `user.ts:146` 的clear调用资源/缓存清理，但本段没有给内存uid/oid赋空；不能假定读取getUid/getOid就能观测登出。dashboard的onUnmounted会invalidate，但当前设计没有证明登出时总在请求应用之前卸载。

## 精确最小修订

Designer选择并写明一种局部、同步、不可回退的application activation generation/epoch机制即可，不必引入全局身份框架。

1. 对语义身份tuple（资源/业务类型/保存模式、UID/OID）安装同步`flush:'sync'`观察，或在实际激活/身份入口同步通知owner；**每一次**真实变化都递增私有generation。不能使用默认批处理watch，因为同tick A→B→A也可能只见最后A。
2. capture固定generation，send/application复验；回到旧tuple不能回退generation或重新启用旧token。不得将其与每次确认/undo变动的query tokenGeneration混用。
3. 普通snapshot全对象替换若语义tuple不变，不推进document generation。同document create的已核scalar ID绑定是授权的身份采纳，应由狭窄bind action显式处理，保持该document的资格及后续update，而不是被观察器误判为陌生目标。
4. generation失效只撤销发送/当前应用资格；原请求仍可定位并退役/归档远端结果，unknown账本不清空，不能借generation推进洗掉同scope unknown。
5. 登出若需在本轮保证失效，明确接实际clear/invalidation通知，或给出可检查的先卸载依据。若选user.ts局部hook，须先列精确write scope并补原字节baseline；S049的其他清理异常隔离不在这里顺带重构。若以现有订阅通知实现，也不能仅假定所有通知总成功。

正式验证在现有PRECHECK/INFLIGHT的TARGET、OPTTYPE、IDENTITY六案中增加子轨迹：A→B→A（至少一条同tick）、UID/OID切出再切回、请求期间普通snapshot同tuple恢复、已核create ID绑定。断言旧未发请求不发送、旧已发ACK能退役但不能写当前画布；普通历史/合法ID采纳不错误失活。保持case ID和39案分母，并把静态预期、实际执行和保护性GREEN分开。

该补充不要求CAS、跨进程恢复或新草稿nonce。当前必须补的是原document身份条款可实际工作的同步激活边界，作为下一版本设计与准入的明确条件。
