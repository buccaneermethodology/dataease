# 原CSV与三业务oracle前置：正常UI设计候选

本片只补最小fixture，不实施、不读取当前准备环境、不运行。原30行19列CSV、200/14行/6761与500/8行/5093、56场景映射及24CR/11QAC/7Sessions、20/24均保持。三个expected/action_contract摘要已从规范business-scenarios-r004逐项重算，与原PRIVATE-H2绑定一致；历史ID只按原binding_policy重绑，原值/方向/axis/enum/default/null/完整树不改。

## 正常UI链与可定位入口

1. 真实身份先独立通过，沿正常菜单数据源或源码入口 `#/data/datasource?opt=create`。动态菜单由正常路由生成器提供；缺失/拒绝即停，不注入router/Store。Excel向导用 `.ds-type-list .db-card` 按当前`common.local_excel`可见文本定位，下一步后仅对新建`.excel-detail input[type=file][accept='.xls,.xlsx,.csv']`唯一匹配调用标准setInputFiles原CSV。
2. ExcelDetail上传真实multipart的file/type/editType/id，upload成功只产生sheets。选原sheet/19列，经正常命名dialog保存：组件清data/jsonArray、Base64真实sheets，新建删除id并取正常pid。等待datasource/save成功后回读真实dsId/getTables/preview，不以HTTP200替代engine提取及30行19列。
3. 数据源“创建数据集”实际push `/dataset-form?datasourceId=<actual>&tableName=<actual>`。拖`.list-item_primary[title='<actual tableName>']`到原DatasetUnion，tableField按真实目录产生currentDsFields；保存按钮→命名dialog→createDatasetTree。当前UI构造nodeType/name/orgRoot/pid/union/allFields/isCross；不要照旧文档猜mode/type或手造字段ID。原生拖放目标/虚拟列表可靠性须首次DOM确认。
4. 用正常`#/dashboard?opt=create`创建独占资源。DbToolbar图表菜单中`[data-id='UserView&gauge']`或原所需`UserView&bubble-map`正常点击；DatasetSelect选本任务dataset。gauge一个SUM(amount)指标；bubble-map区域province与SUM(amount)，正常UI选中国地图；History合法类型/源图外部fixture仍须真实绑定。componentId和query chartId分别记录，不假定相同。
5. 编辑器“结果过滤”的`.tree-btn_secondary/.tree-btn`打开`.filter-tree-cont`。根AND，先amount logic/gt/200或500，再添加OR关系，关系内shop enum六店原序。用AuthTree正常“添加条件/关系”、FilterFiled真实字段下拉/数值input/枚举checkbox和确认，禁止page.evaluate改Store。提交树和服务器回读的defaults/null可能不同，必须完整保留并独立冻结，不能自行补齐/删字段。
6. 诊断与业务按钮已有稳定testid：chart-filter-copy、chart-filter-paste、chart-filter-copy-diagnostic；正常保存按钮和历史undo/redo沿原源。所有CSS/role选择器都只是源码候选，首次count=1、可见且正常使能后才能操作，不用nth/force兜底。具体API、来源行、停点见同目录contract。

字段目录必须沿datasetTree/get/details、datasetField/listByDatasetGroup和chart/listByDQ双路回读。CalculateFields对originName有Base64编解码；wire与语义字段分列。owned-fixture只映射19列到新fieldId/dataeaseName/deType/summary，以及新ds/deTableName/dataset/resource/component/chart ID；不抄179…/752…/f_历史值。源CSV及全部新Long身份保持字符串/原wire。

## 最薄复用与分账

继续用已审Playwright Test、同ownedVite worker、真实身份/context/cache/Store与现有等待/断言，不新造Vite/Java/browser manager。当前guardedContext会无条件拒绝upload/dataset/canvas写，整spec import还会注册FI测试，所以它**尚不能直接跑业务**。未来最薄候选是在同spec/同worker惰性增加原fixture setup与原3业务family；原FI调用保持默认identity策略。必须先独立审最小diff与显式identity/setup/business策略，不预签兼容。

setup只在精确新实例允许正常UI对应的uploadFile、datasource/save、datasetTree/create与必要基线canvas保存；其它mutation、快照写、所有外部origin仍拒绝。不得全放行POST/API。findById默认source=main；MAIN_EDIT可能恢复快照并写库，不能冒充只读last_saved。setup账本封口后每场景新business窗口，不能把额外业务save藏在setup。

原动作继续独立：gauge target200→source500 copy/paste，6761→5093，正常save1/成功1，重开保存500/clip空；History 200→500→undo200→redo500，save0，动作前绑定服务器last_saved，拒草稿重开后比同resource/target/type/完整树，clip只按原规定观察；save-failure基线bubble-map200，paste500后一次保存发送前abort，尝试1/HTTP成功0、800ms原窗口无成功toast/loading释放、不重试，重开原200完整树/空clip。场景UI恢复与owner回收另账，所有失败/原raw/DB保留。

## 原bubble-map资源前置

隔离数据目录不能假定拥有镜像内置地图。源码getGeoJsonFile会把缺文件转空FeatureCollection，不能拿空图当成功。原save-failure仍需bubble-map，不能换类型绕过。

公开正常链为`GET /api/map/156/156.json`→DeMvcConfig先私有data/map覆盖、再data/map-origin回退；Dockerfile的公开来源是主仓`mapFiles`。当前`mapFiles/156/156.json`为582522 bytes、SHA `99adfeded5223848bbe37a0a12f8023e11ee12161c7800521c27db42fdeac275`，35个Polygon/MultiPolygon要素含江苏/浙江/广东。后续资产准备卡的最小候选仅将此文件绑定复制到批准ownedBackendRoot/data/map-origin/156/156.json，0700目录/0600文件；本轮不复制、不跑installer、不搬全库或XPack。实际UI若请求其它area须逐项列公开源再准入；HTTP/geometry/渲染缺任一则not_ready。外部tiles/fonts请求不放行。三原oracle没有新增Picture前置，不补造图片场景；主题静态资源缺失只记录具体公开URL/来源再最小准入。

## 首次有界观察与未知

本设计独立预审、最薄源Delta独立核、准确操作卡与身份实际验收后，首次仅做一次CSV→一个Excel ds→一个dataset→一个新资源两原生图的setup，不copy/paste或执行业务save。捕获DOM唯一性、正常完整安全shape、19字段映射、native200/500树、基线setup保存/主表回读与原聚合；任一shape/归属/类型/闭包/网络/额外写不符立即停，保留失败，不猜DTO或自动重试。先独立冻结这份正常shape与映射，才分别准入原3业务场景；它不新增产品场景。

本lane未验证R2身份、实际菜单/locale/选择器、CSV提取/数值类型、合法图表/原生树、私有静态资源、CJS懒加载、真实三oracle/最终EOF/全资源。History/源图具体类型及树序列化差异需上述观察解决。standalone Java四轨迹不代验本FI caller。S053、真实权限和原延期保持；不关闭CR/Session/Goal。

