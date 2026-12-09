# 最小CSV前置Design的独立预审

**Design Freeze Validity = PASS_BOUNDED_DESIGN（当前设计范围和行为边界可冻结）；Implementation Entry Readiness = READY_TO_FORM_BOUNDED_SOURCE_DELTA_ADMISSION（可为最薄源码增量拟定准确Builder卡，尚未发准入）。fixture setup/runtime仍未准入。** 阻断0、非阻断0、待答问题0；未来运行前置不伪装成当前Design缺陷。

本片服务原CSV正常UI导入及三个业务oracle的前置准备，不增加产品场景或替代原56映射。Reviewer为原backend Builder `/root/s052_independent_builder`，本CSV Design由另一lane编写；本审查没有审自己的backend包、读取当前R2私有配置或运行结果。卡canonical SHA `29c51ba6…` 的validate/render/context通过，9项卡引用与manifest 8 required/44 source/4 seed引用逐项SHA匹配；必要typed DTO、主表/镜像调用与许可文档另列bindings。

## 实际独立核得结果

原CSV以UTF8 BOM重读为30行19列。amount>200且shop六枚举为14行6761；>500同枚举为8行5093。三场景expected/action_contract六个canonical SHA逐一匹配规范r004与原PRIVATE-H2，source原件亦匹配；56场景身份分母保持。没有执行历史JS或拿计算结果冒充产品查询。

正常链有源码依据：真实Excel multipart upload→sheets→清data/jsonArray后Base64 save；实际表拖放→guid/tableField/currentDsFields→union/allFields/create；正常图表data-id、DatasetSelect与字段目录。gauge限一个指标轴；bubble-map限区域维度和指标各一个。route/selector只是源码候选，动态菜单、唯一性、实际字段类型及正常DTO仍须真实观察；不通过注入Store/旧ID/猜DTO补齐。

native树复核覆盖FilterTree、RowAuth/AuthTree/FilterFiled和后端FilterTreeObj/Item/DynamicTimeSetting。AND根添加相反OR关系、gt与六店枚举可沿正常UI表达；UI会带timeValue、空字符串/对象并删除部分field，而typed DTO声明field/valueType及六个dynamicTime字段。设计同时保留原生请求和typed回读、禁止自行补null/删键/排序，边界成立；真实序列化全树尚未观察。

**原source/History具体type仍为Unknown。** 三原JS只有numeric目标gauge和失败恢复目标bubble-map的明确事实；source/History使用外部选择helper，没有明确类型证据。同一历史target ID跨文件复用不能证明运行时type，不能靠新建图回读反推原类型。当前产品源码可确认合法轴和创建入口，无法补出该历史fixture事实；设计已要求业务前绑定或停，不构成当前设计阻断。

同worker复用计划成立，尚未实现兼容：当前ownedVite为标准worker fixture，配置1 worker/0 retry；guard仍无条件拒绝upload/dataset/canvas mutation，整体import还会注册FI。最薄扩展须保持identity默认拒绝，setup仅显式本实例请求，business精确save/abort，不得全放POST、复制manager或把受控abort当一般网络豁免。

分账保持gauge1/1、History0、save-failure1/0与发送前abort/800ms原窗口。另核当前findById默认source=main、request默认resourceTable=core；**dashboard实际重开显式snapshot/main-edit，后端可执行dvSnapshotRecover写库**。主表last_saved应另按准确正常reader取得；编辑重开与快照副作用须另账/精确允许，不可伪作只读基线或藏额外save。

地图最小来源有证：getGeoJson→/map/156/156.json，后端先map后map-origin，Dockerfile COPY主仓mapFiles；156.json摘要/582522 bytes与35个Polygon/MultiPolygon及三省实核。getGeoJsonFile缺失会回退空FeatureCollection，故HTTP/geometry/渲染缺一即not_ready。后续只单文件精确私有资产卡，不复制全库/XPack/用户资源。本轮无复制/发布；根LICENSE是附条件GPLv3，本预审不扩大公开/再分发权利。

## 源码入口与后续必要条件

可继续拟定**最薄同worker源码Delta**的独立Builder card/admission，绑定本设计、当前R2四源、原oracle及明确写域；产出后另独立核identity默认deny、显式identity/setup/business phase、owned身份/seed/请求族、保存账本及错误/cleanup传播。当前没有这份Delta，不声明源码兼容已通过。R2真实身份尚无本卡提供的独立实际通过证据，不妨碍只读设计及单独准入的源码工作，但阻止setup真实写入。

第一次setup运行还须：真实身份和环境owner独立通过；准确runtime/资产卡；一次新CSV/ds/dataset/资源两图，仅setup保存并留账；DOM/正常shape/19字段/native200-500全树/聚合与主表基线独立冻结。未解决source/History原类型、未知闭包或额外写即停，不能进入对应业务案。此后原三oracle各自另准入；Java raw、全组/全部IO仍Unknown，不能借standalone Java四案补齐。

全9维已完成，没有首阻断即提前停；无当前合同内必修或需额外扩大范围的hardening。未核域是实际DOM、菜单权限、上传/引擎数据、UI/typed wire、静态资源HTTP/渲染、真实兼容Delta和三业务运行；原因是本卡只读且未知已明示，不能算observed pass。

本lane仅三件审查报告，未改设计/源码/准备/历史；无prepare、产品/CLI/browser、网络、DB/秘密、构建、安装或信号。24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo、延期与父Goal/Stop Gate责任保持。交后停写。
