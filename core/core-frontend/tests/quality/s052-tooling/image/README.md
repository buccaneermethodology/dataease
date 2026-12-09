# 受控测试截图的严格RGBA图片比较

comparePngBuffers和comparePngFiles复用锁定pngjs7.0.0解码。尺寸不同明确same_dimensions=false、comparable=false、equal=false、different_pixels=null；同尺寸逐像素比较RGBA，多通道变化在一个像素只计1。透明RGB和alpha都参与，不合成背景、不归一化或使用视觉容差。文件读取/库报告的解码异常直接传播。接口返回sizes便于诊断。

仓库根目录运行维护断言：

```sh
node --test --test-reporter=tap core/core-frontend/tests/quality/s052-tooling/image/compare-png.test.mjs
```

独立观察已知解码宽容（不计为断言通过）：

```sh
node core/core-frontend/tests/quality/s052-tooling/image/observe-decoder-tolerance.mjs
```

27条继承断言加3项边界，共30项必需测试。原29个身份及fixture全部保留，其中short_scanline/trailing_scanline_bytes两个Agent自研格式拒绝派生项，经独立来源审查与已授权成熟工具重规划显式退役为宽容性观察。**原29+3全跑的30过2失败、旧合同和完整源码保留在Dashboard的image-comparison-r001，不回写成原合同通过。** 新维护断言不把两个观察计为已拒绝；它们仍读取原字节记录实际解码结果。

已知限制：该版本库会接受这两份像素数据长度损坏输入，并返回正常形态RGBA。小函数不是通用PNG合法性验证器，不用于不可信上传文件校验。错误保护覆盖缺文件、签名、CRC、chunk截断、缺IHDR/IEND、错误filter和无效zlib等固定代表例；不宣称任意坏PNG都能拒绝或其他成熟库都存在同样限制。

运行只读本目录fixture，依赖父private包及其标准npm-shrinkwrap，不读旧MVP或Dashboard。无浏览器/服务。当前尚未接入默认58入口，未验证实际页面截图、全维护场景或产品；CR23/S052/Goal不由本目录测试通过自动关闭。
