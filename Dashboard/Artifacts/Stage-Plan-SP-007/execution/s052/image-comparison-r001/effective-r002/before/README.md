# 严格RGBA图片比较：当前为部分候选

comparePngBuffers和comparePngFiles使用锁定pngjs7.0.0解码。尺寸不同明确same_dimensions=false、comparable=false、equal=false、different_pixels=null；同尺寸逐像素比较RGBA，透明RGB和alpha也参与，不使用视觉容差。文件读取和解码异常直接传播。接口返回sizes，仅说明两图尺寸，不把它当业务结果。

当前运行：node --test --test-reporter=tap core/core-frontend/tests/quality/s052-tooling/image/compare-png.test.mjs（仓库根目录）。fixture为本目录独立副本，运行不读Dashboard/旧MVP。依赖在父独立private包，使用npm-shrinkwrap固定；本次依赖已安装，不下载浏览器或运行服务。

**目前该命令故意保留当前合同的2个真实失败，不能作为已全绿维护入口。** 原29案加3边界=32测试，实际30通过/2失败，0 skip/todo。short_scanline和trailing_scanline_bytes的must-reject断言未改，但库接受它们。这个小函数不是PNG格式验证器；同步库宽容不能由比较输出形态守卫识别。旧尺寸含混问题的新结果已明确不相等；没有接入默认58调度或修改历史脚本。

两例原义务来源正由独立设计修正处理，未生效前保留失败和当前未完成，不悄悄改oracle。成熟库解析、CRC/filter等职责不在本项目重写。当前不能声明CR23/S052/Goal完成，也没有验证真实截图或页面。
