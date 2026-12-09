# 当前源码隔离构建的精确入口设计

这是S052原Goal后续CURRENT-SOURCE的Design，原24CR/11QAC/7Sessions和20/24不减，不是新Goal或S053提前验收。退出候选由另一Validator核验中，不改其27源/结果。首片Chrome smoke实际2/2，仅为能力，不替代当前产品。

仅写本目录design/四件：design.md、completion-contract.json、input-manifest.json、handoff.md。只读必要当前源/POM/脚本/已存在Maven依赖的artifact/POM，不读用户settings/.env/真实配置/凭据，不联网、安装、构建或启动任何程序/服务，不写产品或生成二进制。

把已审runtime resolved-r002 CURRENT-SOURCE路线落实为最小可执行Builder合同：精确任务私有源码树/构建输出/m2/空白-s/-gs及环境输入；源码复制清单排除target/dist/生成static/用户配置/XPack专有实现；SDK正常root install再独立backend package -Pdesktop，前端使用后续当前Vite DEV，不聚合前端、不build:flush、不clean原树。核真实POM插件与可能读取/复制的根文件/资源，生成QueryDSL/flattened及tests skipped事实不冒充行为通过。不要只重复3570泛源清单，给本片实际闭包与精确准备/构建/核验命令。

优先使用既有成熟Maven与本地依赖，无新通用resolver/runner/build平台。可只读盘点本机repository的本片需要artifact/POM/插件/BOM，禁止读settings凭据；给初始有依据的复制白名单及缺项策略。不要盲目复制整个m2、XPack实现或全磁盘；不因离线缺项静默联网。私有m2所有写入不触用户cache；未来精确固定输入和准入才执行。可提出分阶段的有界源码复制/离线尝试，用真实缺失坐标补已有缓存，不预造成功或先要求完美全依赖证明。

本片输出只声明当前SDK/backend运行产物来源与后续可用依赖，不声明前端构建/测试通过/产品验收。旧Jar0e9840只历史依赖。源码来源绑定必须涵盖保存API/Spring/controllers/SDK/资源/配置，不能再用S047七源合成main冒充整应用。原TeaMaterialExtended种子已找到，见fixture-seed-readback-r001.json；不要以其为理由启动产品或跳过私有ID/字段/API核验。

冻结后给root集中风险/未覆盖/最小下一步，先独立预审再匹配独立Builder准入，不签准入或改CR/Session状态。
