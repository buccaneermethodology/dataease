# 图片小函数实现候选交接

本次实际实现只新增image下5文件。pngjs接管解码，比较小函数约50行；27继承断言+3边界实际30/30，0skip/todo。两scanline原字节仍由独立观察读取，当前库均接受；不计guard pass。原29案/旧32测试的30过2失败/完整四文件源码保全，effectiver002/before及原archive均可复原。

[完整有效合同](completion-contract.json)绑定原合同/Patch及独立第2轮来源裁定；本轮按有效匹配准入，不仅使用Patch片段。修正理由是派生来源+用户重规划授权+原保障不变+风险知会，不能泛化成库测试失败就可退役要求。尺寸/透明RGB/alpha/像素计数及8错误例均保持；错误例补左右对称。

[作者结果](result.json)、[源码清单](implementation-manifest.json)、[完整delta](effective-source.patch)、[源码包](image-source-package.tar.gz)。源码包不带node_modules或浏览器，依赖由包及标准锁声明；仅证明源码和固定依赖可复用，不声称纯Git检出已通过。business12/生产package/默认run与依赖锁保护保持，未改旧历史证据或默认58入口。

仍需独立实现/当前Dashboard增量完整读回；不关闭CR23/S052/Goal。之后继续标准webServer能力/业务维护入口及原S053义务。当前2格式宽容是明确边界：不可用本函数验证不可信PNG合法性；并非证明所有成熟库都如此。
