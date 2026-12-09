# 独立测试依赖准备结果

已通过标准npm生成锁，按四个精确版本及SRI逐项核对，npm ci禁用scripts成功后执行标准npm shrinkwrap。没有手填依赖闭包。实际安装4包，无额外包：@playwright/test/playwright/playwright-core 1.65.1（Apache-2.0），pngjs7.0.0（MIT）。归档安装总文件字节19,714,218；不含浏览器，目录/锁开销另计。LICENSE/NOTICE原字节副本在本目录；pngjs只带LICENSE，没有NOTICE，不据此补造。

[结果与保护字节](result.json)、[锁核对及首次网络失败](lock-readback-r001.json)、[准入范围](scope.md)。重试前的网络DNS/TLS/timeout失败保持记录；最终依赖安装成功不意味着框架、PNG、进程、浏览器或产品通过。

维护包位于core/core-frontend/tests/quality/s052-tooling。生产package、原quality/run.mjs及business12文件摘要不变。未启动服务、下载浏览器或改历史证据。后续先建立图片小切片/标准webServer能力检查匹配准入，再推进仍未闭合义务；不关闭CR21–24/S052/Goal。
