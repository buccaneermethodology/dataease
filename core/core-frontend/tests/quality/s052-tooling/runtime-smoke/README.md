# S052 标准 Chrome 能力烟测

这是两个技术用例，不验证 DataEase、CR21、保存重开、真实权限或产品视觉。
唯一合同为 `Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-design-r001/resolved-r002/completion-contract.json`。

使用已安装的 `@playwright/test 1.65.1`、`pngjs 7.0.0` 和公开 `channel: chrome`。
browser/context/page 的临时会话与收尾由标准 fixtures 管理，项目只提供同 worker 内的小型 HTTP fixture。
不手管 persistent browser/profile，不连接既有窗口或 CDP，不使用用户 profile。

SM01 打开任务页面，核身份、按钮真实点击 0→1、实际浏览器版本、640×360 PNG 原件与摘要。
SM02 打开 HTTP200 错误身份页，由同一函数拒绝，精确匹配 `S052-SMOKE-IDENTITY_MISMATCH`。
缺浏览器、超时、断连或其它错误不算这个负控成功。截图不自比较，不提供视觉正确结论。

首次执行由 root 在匹配准入下创建新的0700目录：
`Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-browser-r001/run-r001`。
配置只校验这个精确已建目录，worker重复加载时不创建或删除目录。
原目录若已运行则保留证据，失败后先反馈，不自行清空或重复执行。

固定命令从仓库根目录执行：

```sh
S052_SMOKE_ARTIFACT_ROOT=/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-browser-r001/run-r001 /Users/xiaomei/.nvm/versions/node/v24.21.0/bin/node core/core-frontend/tests/quality/s052-tooling/node_modules/@playwright/test/cli.js test --config core/core-frontend/tests/quality/s052-tooling/runtime-smoke/playwright.config.mjs --workers=1 --retries=0
```

保留正常父环境，不输出环境值。若存在 `PW_TEST_CONNECT_WS_ENDPOINT`、
`PW_TEST_REUSE_CONTEXT` 或 `SELENIUM_REMOTE_URL` 任一键（包括空值），配置明确失败；只输出键名。
仅访问任务 HTTP route，其它 page 请求明确拒绝并记脱敏路径。
这不是操作系统级 Chrome 后台网络隔离。

标准 list/JSON 报告、截图/摘要和附件保存在上述目录；`http-events.ndjson` 记录每案自有 HTTP 就绪及关闭。
finally 关闭自己的连接/server，teardown 错误传播到标准结果。
标准 fixtures 的正常结束不是全部 OS 后代或临时 profile 删除的独立证明。
本片不安装、下载、构建或启动产品，不修改现有 webServer/退出见证源，不绕过 TCO file 访问策略。
