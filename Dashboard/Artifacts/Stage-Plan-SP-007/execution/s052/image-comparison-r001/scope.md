# 图片比较最小实现切片

归属DE-QUALITY-001 / S052 / CR-23 / QAC-09。操作者要比较两张测试截图；尺寸不同即明确不相等，不能只返回差异像素0。此处处理离线图像，不证明页面渲染或产品。保留原24CR/11QAC/7Sessions、20/24统计。

复用已安装pngjs7.0.0的公开PNG.sync.read/write；只写文件读取、解码结果形态检查、尺寸和RGBA比较的小函数。使用Node原生node:test/strict断言，不另造runner/解析器/结果调度平台。API comparePngBuffers(before, after)及comparePngFiles(beforePath, afterPath)，返回same_dimensions/comparable/equal/different_pixels/sizes。尺寸不同返回false/false/false/null；同尺寸逐RGBA像素比较（不同通道在同像素只记1），字节相等与像素相等分开，透明RGB不归一化，不主动gamma/合成/容差。文件缺失或解码失败抛错，不返回equal。

输入来自原r003纯PNG fixture，配对r004的29条offline_image_contract预期：13个有效比较、10个库/读取拒绝、6个锁版RGBA语义。旧源仅为物化provenance，维护入口只读新包内fixture。6个语义案由成熟库编码，预期RGBA常量来自冻结cases，不由被测函数反算。损坏fixture不重造。原r004 reusable_fixtures_ref指wire，不能用它替代图片来源；本切片显式绑定原r003图片fixture的内容与源摘要，不改冻结r004。

先独立预审本切片、再匹配builder准入。比原设计的webServer spike提前做PNG离线逻辑是独立任务改路：依赖已安装，PNG不依赖浏览器/服务，无减少任何webServer或56场景义务。若成熟库不满足冻结坏输入/严格RGBA预期，保留实际失败和must-have缺口，不放宽预期或自行补PNG语法解析器。

可信RED只复现旧compare脚本对冻结不同尺寸图片输出的含混结果，旧脚本精确字节复制到自有临时目录运行，不改原件、不声称已证明产品误判。GREEN使用同一对图经新比较函数得到equal=false/different_pixels=null。首次全覆盖29案，另补左右输入坏文件对称性及多通道同像素计数。

写域限core/core-frontend/tests/quality/s052-tooling/image/及本证据目录；依赖/锁/business原样，旧历史证据不改。无网络、浏览器、服务、JAR、数据库、生产代码或Git发布。后续真实维护入口接线、全包清洁重放和独立最终对账仍属S052/S053，当前不关闭CR/Session/Goal。
