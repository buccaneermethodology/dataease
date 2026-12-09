# S050 隔离复制依赖修复候选

本轮只给S048 QUALITY-EXTENSION的隔离复制Set新增一行 `core/core-frontend/src/custom-component/filter-copy/query-json-data.ts`。这是carrier当前真实静态import依赖；完整原文件减去这一行后与冻结before逐字节相同。所有断言、fixture、expected、数量、演进及历史RED协议均保持。唯一修改文件为 `core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs`，生产与原21候选文件全部保持摘要。

卡、执行包及匹配builder / repo://dataease/SP-007/S050/copy-dependency-repair准入在写前复验。before SHA为 `77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09`，after SHA为 `e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc`。单文件差异见single-file.patch。esbuild实际静态闭包确认所有源均在扩充集合；包依赖crypto-js由原明确node_modules链接提供，无隐藏fixture或缺依赖后备。

同一自有隔离树、同一真实session子入口，缺helper退出1并观察精确 `Could not resolve ./query-json-data`；仅复制真实helper后退出0。该缺依赖运行单独记execution=error / behavior=not_evaluated，不冒充产品语义RED。隔离树finally删除。

S048 QUALITY-EXTENSION定向退出0；完整39案全部GREEN。两次原报告都读回九个演进负控非零、正常40个saved-owner内部案例及creation_regression.status=0、historical_red_mapping_rejected=true。39和内部40是不同层分母，均未改动。原九负控的断言及历史RED责任保持。当前进程结束后没有新增遗留S048临时目录。

保护性复跑S050三个入口和check-runner均退出0：225重建案、五旧fixture入口、六阶段变异见证、60异步轨迹、五控制身份/八见证、类型正例及六目标非法反例、旧54/新57与失败传播保持。单文件prettier --check通过。真实argv、cwd、起点、耗时和退出见runs.json，各stdout/stderr按原始字节绑定。

末检保存before原件、原21候选及其它22个保护卡引用的摘要。本lane无生产写入、状态更新、Git写入、安装、服务或业务库操作。最初自有静态闭包断言误把已声明node_modules的crypto-js当复制源，已按明确包依赖边界更正并重新实际bundle；并无产品或fixture修复。

本三件交付后停写。root应把原21文件候选加本单文件delta合成22文件现态，重新生成含修复字节的replay包，统一运行完整57及S049733后交独立Validation，再承担BDD/状态与收尾。本轮未重复完整长矩阵，也没有改变任何发现处置或Session/Goal状态。
