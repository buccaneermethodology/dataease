"""本次KYM候选编制：只组织来源与说明，不执行产品或修复任务。"""
from pathlib import Path
import json
import datetime
import hashlib
import copy

ROOT = Path(__file__).resolve().parents[4]
B = Path(__file__).resolve().parent
W = ROOT / '.kym-tco/dataease-quality-remediation'
CAT = json.loads((B / 'source-catalog.json').read_text())
SOURCES = CAT['by_key']
OLD = json.loads((W / 'kym/revisions/kym-r006.json').read_text())
LEDGER = json.loads((ROOT / SOURCES['ledger']['original_path']).read_text())


def save(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n')


def source_ref(key, needle=None, end_needle=None):
    s = SOURCES[key]
    lines = (ROOT / s['snapshot_path']).read_text().splitlines()
    start = next((i for i, line in enumerate(lines, 1) if needle and needle in line), 1)
    end = next((i for i, line in enumerate(lines, 1) if end_needle and i >= start and end_needle in line), start if needle else len(lines))
    return {'source_id': s['source_id'], 'turn_ids': [t['id'] for t in s['turns'] if t['start_line'] <= end and t['end_line'] >= start], 'start_line': start, 'end_line': end, 'note': s['original_path']}


def cr_ref(num):
    lines = (ROOT / SOURCES['ledger']['snapshot_path']).read_text().splitlines()
    start = next(i for i, line in enumerate(lines, 1) if f'"id": "CR-{num:02d}"' in line)
    end = next((i - 1 for i, line in enumerate(lines, 1) if i > start and '"id": "CR-' in line), len(lines))
    return {**source_ref('ledger'), 'start_line': start, 'end_line': end}


def node(id_, title, kind='branch'):
    return {'id': id_, 'title': title, 'kind': kind, 'statement_refs': [], 'children': []}


TREE = node('kym', 'KYM', 'root')
NODES = {'kym': TREE}
STATEMENTS = []


def branch(parent, id_, title, kind='branch'):
    n = node(id_, title, kind)
    NODES[parent]['children'].append(n)
    NODES[id_] = n
    return id_


def add(parent, id_, text, refs, *, support='externally_enriched', type_='fact', time='current', title=None):
    if support == 'inferred' and not text.endswith('（推断）'):
        text = text.rstrip('。') + '。（推断）'
    if support in ['unresolved', 'disputed']:
        text = '**【待确认】' + text.strip('*').removeprefix('【待确认】') + '**'
    if title is not None:
        parent = branch(parent, id_ + '_node', title, 'leaf')
    STATEMENTS.append({'id': id_, 'text': text, 'statement_type': type_, 'temporal_status': time, 'support_status': support, 'authority': '本轮用户原意及所引来源；重述不构成新增功能或运行验收', 'source_refs': refs, 'tree_node_ids': [parent]})
    NODES[parent]['statement_refs'].append(id_)
    return id_


for pid, title, children in [
    ('customer', 'Customer', [('customers', 'Customers'), ('users', 'Users'), ('stakeholders', 'Stakeholders')]),
    ('product', 'Product', [('info', 'Info'), ('naming_conventions', 'Naming Conventions'), ('scope', 'Scope'), ('exclusions', 'Exclusions'), ('business_rules', 'Business Rules'), ('documents', 'Documents'), ('problems_unsolved', 'Problems Unsolved'), ('standards', 'Standards')]),
    ('project', 'Project', [('deliverables', 'Deliverables'), ('equipments_and_tools', 'Equipments and Tools'), ('schedule', 'Schedule'), ('team', 'Team')])]:
    branch('kym', pid, title, 'section')
    for cid, ct in children:
        branch(pid, cid, ct, 'section')


# 每条数据只描述一个可单独检查的逻辑点；执行状态在Schedule中另列。
# 编号、名称、CR、Topic、Scope、Purpose、输入、结果、主要逻辑、例子。
FUNCTIONS = [
 (1, '识别同一个快照对象', [1],
  '撤销记录要找到原来的组件，不能因为Vue把对象包了一层，就把它当成另一个组件。',
  '处理普通对象和响应式代理的身份登记与读取；不重写整个状态仓库。',
  '让画布已有的快照保护继续生效，避免明明有记录却找不到。',
  '要登记或查询的组件对象，以及已有快照记录。', '同一个实际对象能命中同一份记录。',
  ['登记和读取都使用一致的身份口径，不能一边用原对象、一边用代理对象。', '身份识别不靠把整个配置转成字符串，也不因两个配置内容相同就合并它们。', '所有调用这套登记和读取逻辑的入口都遵守同一约定。'],
  '同一个组件A被Pinia包装后，再撤销时仍应找到A的快照；另一个内容相同的组件B不能冒充A。'),
 (2, '恢复实际发布的历史组件', [2],
  '编辑者撤销或重做后，恢复出来的那个组件本身还要能继续查询和编辑。',
  '处理历史恢复时的对象复制、发布和生命周期绑定；不增加跨窗口历史同步。',
  '避免画布显示一份对象，保护逻辑却照看另一份对象。',
  '历史快照、待发布组件和查询生命周期信息。', '已发布组件与保护它的生命周期绑定在同一份恢复对象上。',
  ['先准备一份用于发布的恢复结果，后续绑定使用这同一份对象。', '恢复后的检查应针对状态仓库中的实际组件，不能只检查临时副本。', '撤销和重做都要保留原有的查询刷新或仅重绘通知含义。'],
  '过滤值从200改到500再撤销，恢复到200的实际组件应能继续取数；重做后同样能继续使用。'),
 (3, '一次确认查询配置', [3],
  '编辑者确认日期、多选等查询配置时，点一次确认就应按原能力生效。',
  '区分普通配置和窄单选支持的配置；保留原日期、多选、多条件范围。',
  '避免新逻辑接管了它不支持的配置，结果吞掉用户的确认操作。',
  '当前查询组件、编辑后的配置和确认动作。', '配置生效，或者对真正受管的失败给出明确反馈。',
  ['先判断这份配置属于哪种形态，再选择普通确认或受管确认。', '普通配置仍走原本支持它的路径，不能被窄单选规则拦住。', '受管操作失败要有失败反馈，不能静默返回，也不能假装普通路径已成功。'],
  '用户配置日期区间后点一次确认，应看到配置被采用；不需要第二次点击才能生效。'),
 (4, '结算并退役保存请求', [4,14],
  '保存期间继续确认配置或撤销时，每个已发起的保存请求最后都要结束等待。',
  '处理保存请求的登记、结算、退役和迟到响应资格；不新增后端并发写入协议。',
  '避免保存按钮一直忙，或旧请求回来后盖掉新编辑。',
  '一次保存请求、它发起时的编辑版本和后来收到的结果。', '该请求被结算；是否能更新当前画布另作判断。',
  ['请求结束与响应能否应用是两件事：旧请求也必须从等待集合中移除。', '响应能否回写画布内容要核当前资源和编辑版本。唯一狭窄例外是同一新建资源返回经核实的ID：期间继续编辑后可只补必要身份字段，不能覆盖新内容、清掉未保存标记或调用旧成功回调。', '创建、更新、未发送和本地异常都要沿明确路径收尾；共同编排不能把不同结果混成一个成功。'],
  '保存A尚未返回，用户又改成B；A后来返回时应结束A的等待，但不能把B改回A。'),
 (5, '判断是否真的保存成功', [6,14],
  '用户看到“已保存”时，应当有明确的保存成功依据。',
  '区分请求已结算、远端已确认成功、本地回调完成；未知结果不升级为成功。',
  '避免请求虽然结束，却把没有ID或结果不明的创建误报为保存成功。',
  '保存接口结果、返回资源ID以及本地收尾结果。', '明确的成功、失败或未知反馈；成功回调只在已确认成功时发生。',
  ['结算完成只说明请求处理结束，不能直接当作保存成功。', '创建响应缺少必要ID时，不能触发“已保存”回调来掩盖未知结果。', '网络失败、远端结果与本地回调异常分别记录，不能用后一个异常抹掉已经知道的远端事实。'],
  '创建请求结束但响应没有资源ID，应保留结果未知，不能跳转到一个不存在的“已保存”资源。'),
 (6, '完整采用或恢复粘贴配置', [5],
  '用户粘贴过滤配置时，目标要么完整采用，要么在提交失败后恢复原状态。',
  '处理本地准备、发布和部分失败恢复；不是数据库分布式事务。',
  '避免只写进去一部分条件，界面和查询却对不上。',
  '源过滤配置、目标原状态及本次准备好的提交数据。', '完整采用的目标配置，或恢复后的原状态。',
  ['发布前准备完整提交数据，准备失败不能先改状态仓库。', '发布中途某一步失败，按已冻结的恢复边界还原原状态及相关绑定。', '采用完成后的资源清理单独收尾；清理出错不等于要把已经采用的配置再回滚。'],
  '目标原为200，准备粘贴500；若提交中第二个状态写入失败，目标应恢复200，而不是一半200一半500。'),
 (7, '逐项清理组件资源', [7],
  '替换或卸载组件时，一个资源销毁失败不能让后面的资源都留下。',
  '处理图表、地图、图片、富文本等本轮触及的资源、监听和定时器；不承诺操作系统崩溃后的恢复。',
  '减少重复刷新后遗留的监听、定时器和第三方实例。',
  '组件持有的资源清单、销毁动作和晚到资源。', '每项资源都得到应有的清理尝试，失败可定位，重复销毁安全。',
  ['每一项清理单独隔离异常，不把整串操作包进一个遇错就停止的循环。', '先明确资源归谁持有、何时退役，避免晚到结果重新挂回已卸载组件。', '重复清理和失败后再次清理遵守各资源约定，不能只设一个“已死”标志就跳过所有未完成项。'],
  'renderer.destroy抛错后，observer断开、事件解绑和定时器取消仍应继续执行。'),
 (8, '通知身份变化并清理旧状态', [11],
  '登出或切换身份时，旧复制状态应失效，订阅者各自得到通知。',
  '处理前端身份失效和通知异常隔离；不替代真实后端权限判定。',
  '避免第一个监听器抛错后，旧身份的剪贴板和其他状态仍留着。',
  '登出或身份变化事件，以及已订阅的回调。', '身份失效完成，其余通知和清理不被单个回调阻断。',
  ['身份失效不能依赖所有订阅回调都成功才完成。', '逐个通知回调，某个回调抛错时继续处理其余回调，并保留错误信息。', '后续不能因通知失败继续复用旧用户的复制内容。'],
  '三个监听器中第一个抛错，第二、第三个仍应被调用，旧用户复制的500也不能继续被采用。'),
 (9, '选择受支持的粘贴通道', [13],
  '粘贴协调入口需要知道当前组件能接收什么，并把操作交给对应的处理路径。',
  '集中确实重复的能力规则并协调准备、取消与采用；保留renderer分派和metadata协议各自职责。',
  '避免不同入口对同一种组件给出互相冲突的支持判断。',
  '源与目标类型、能力声明和本次操作阶段。', '一致的能力判断，以及明确的准备、取消、采用或失败结果。',
  ['同一条支持规则只有明确的维护来源，调用方实际使用它。', '协调逻辑按阶段传递数据，不能把尚在准备中的值当成已经发布。', '不同职责的类型声明和接收协议不为“集中”而硬塞进一个大注册表。'],
  '同一目标在菜单里显示可粘贴，真正接收时也应使用同一支持依据；不能两处维护两份清单。'),
 (10, '按目标字段重建查询引用', [8,12],
  '复制查询配置后，需要把其中的字段和组件引用接到目标对应对象上。',
  '覆盖原有三个重建入口的共同流程及合理差异；空关联按原模块合同处理，不新增空关联产品语义。',
  '避免空引用引发崩溃，或共同规则在多份代码里逐渐分化。',
  '查询配置、字段关联、目标引用及各入口的支持模式。', '重绑后的独立查询配置，或原合同规定的结构化拒绝。',
  ['共同校验和重建步骤使用共享实现，入口各自保留支持范围和有意义的拒绝顺序。', '原合同允许的整体空转换安全产生空结果；逐条件要求非空引用的情形按明确错误拒绝。', '空输入不能一路通过后，在读取尚未建立的映射时抛TypeError。'],
  '目标引用列表为空时，按该入口已经确定的合同返回空结果或明确拒绝，不能在最后读Map时崩溃。'),
 (11, '比较配置是否真的相同', [9],
  '判断配置是否改变时，对象属性写入顺序不同不应被当成内容不同。',
  '处理既有合法JSON配置对象和数组；不扩展到函数、日期实例等任意JavaScript对象。',
  '减少无意义的拒绝和重复更新，同时保留数组顺序的业务含义。',
  '两份通过原形态校验的配置值。', '按结构得出的相同或不同。',
  ['对象按键和值比较，忽略键的插入先后。', '数组保留顺序：同样的元素换序仍可能代表不同配置。', '真实值变化必须判不同；不能因为想减少误判而放宽合法形态限制。'],
  'a=1、b=2的对象换一种键顺序仍相同；数组[200,500]与[500,200]则不能直接当相同。'),
 (12, '复制出独立的配置数据', [10],
  '复制后的配置应保留合法内容，而且修改副本不能改到源配置。',
  '保留合法自有键、原有约定的原型及嵌套独立性；不变成通用类实例序列化器。',
  '避免特殊键丢失、对象原型改变或两个组件意外共享可变数据。',
  '一份合法配置及其嵌套对象、数组和动态键。', '内容完整且可独立修改的副本。',
  ['合法自有键包括名为__proto__的键；复制不能把赋值误变成修改原型。', '嵌套对象和数组也要形成独立副本，不只复制最外一层。', '复制前后的源输入不变，副本的原型仍符合原合同。'],
  '副本的嵌套值从200改成500，源仍为200；名为__proto__的合法数据键也应保留为数据。'),
 (13, '更新异步查询选项', [16],
  '用户连续刷新、切换、取消或关闭查询组件时，选项状态要跟当前操作对应。',
  '保留纯模型与真实Select组件各自身份和请求适配范围，以共同轨迹约束相同部分。',
  '避免旧响应覆盖新选择，也避免两套相同规则后来各改各的。',
  '刷新、请求返回、取消、关闭、卸载等事件轨迹。', '与当前有效请求和组件身份一致的选项状态。',
  ['晚到的旧请求结果不能覆盖更新后的选项状态。', '取消、关闭和卸载有各自的状态变化及资源边界。', '只在职责相同的部分共享最小逻辑；保留独立预期作对照，不能用同一份实现自证两边都正确。'],
  '先请求A再请求B，B先返回后A才返回，最终仍应保留B对应的选项。'),
 (14, '按需生成诊断详情', [15],
  '维护者展开复制粘贴诊断时能看到当前详情，收起时不反复处理大响应。',
  '处理DEV诊断的修订缓存和两个实际调用方的展开求值；不声称生产提速比例。',
  '避免诊断工具自己不断深拷贝和格式化完整数据。',
  '诊断数据修订、详情展开或关闭事件及当前上下文。', '展开时的新鲜详情，关闭时不发生无谓的重型详情计算。',
  ['轻量元信息与完整响应详情分开读取，计时器不驱动每次完整复制。', '同一修订的详情可复用；修订或所属上下文变化时按合同重建。', '普通编辑入口和图片组入口都要接到展开门，不能只修其中一个调用方。'],
  '收起面板后接纳一份4096×8响应，不应在接下来的受控窗口继续生成整份详情；展开后仍能查看它。'),
 (15, '计算复制内容的剩余有效期', [15],
  '界面显示有效期并决定能否继续使用复制内容时，应依据真实截止时间。',
  '处理当前复制会话的截止时间通知和相关轻量更新；不重新决定产品的有效期时长。',
  '让到期判断准确，同时避免为了显示倒计时反复搬运大数据。',
  '复制内容的截止时间、当前时间和会话身份。', '剩余时间及到期状态。',
  ['使用截止时间计算剩余量，不能靠累计轮询次数猜是否到期。', '旧回调不能替新会话改变有效期状态。', '卸载时清理计时资源；显示倒计时不需要复制完整响应。'],
  '复制会话A被B替换后，A的旧到期回调不能把B提前判成失效。'),
 (16, '观察真实的禁止副作用', [17],
  '声称失败路径没有请求或状态写入的测试，需要真的观察这些动作有没有发生。',
  '覆盖原helper声明的有限请求、Store和快照端口；不声称能拦住任意JavaScript副作用。',
  '避免测试只读fixture里写着“没有副作用”，却从未观察实现。',
  '真实待测helper、失败输入和约定的可观察端口。', '实际计数结果；一旦出现禁止动作，检查失败。',
  ['调用真实待测逻辑，再查看请求、状态和快照端口。', 'fixture预期只说明该期待什么，不能充当实际观察结果。', '用增加意外请求或写入的反例确认检查确实会报警。'],
  '把一条失败路径临时变成会发请求，同一个检查应报失败，而不是仍根据expected=0通过。'),
 (17, '检查类型约束的正反例', [18],
  '维护者需要确认类型限制真的在生效，而不是恰好碰上另一个编译错误。',
  '编译指定见证文件，检查合法正例和仅违反目标约束的负例；不代表全仓类型检查已通过。',
  '避免类型测试假通过，或目标约束被删了也没人发现。',
  '真实TypeScript编译器、合法样例及只差目标约束的反例。', '合法样例可编译；错误样例因目标约束被拒绝。',
  ['维护入口实际纳入类型见证文件，不能只执行运行时测试。', '负例除目标约束外保持合法，避免其他错误把它挡住。', '移除目标约束的反控应使检查失效，从而证明它测中了这条约束。'],
  '去掉一个必需的品牌属性限制后，原本应报错的样例变得可编译，维护检查应识别这次退化。'),
 (18, '调度回归并汇总失败', [19],
  '维护者运行统一入口时，应该知道哪些检查真的跑到了，以及失败有没有被吞掉。',
  '区分当前回归、类型、浏览器和历史RED入口，保留版本清单和退出结果；不自动启动浏览器环境。',
  '避免漏跑检查、历史失败混入当前通过数，或子检查失败但总入口仍绿。',
  '版本化清单、入口参数、依赖和每个子进程的真实结果。', '按清单得到的执行记录、失败分类和可靠的非零退出。',
  ['按明确的清单版本和顺序调度，遗漏、重复或命令变化需要被识别。', '缺依赖、缺fixture、超时、信号和子检查非零都不能被当成成功。', '历史RED与未运行的浏览器项单列，不靠总数把它们混成当前通过。'],
  '某个子检查退出7，即使其他检查都完成，总入口也应非零；记录仍要说明哪些入口实际到达。'),
 (19, '隔离并清理测试环境', [20],
  '同一台机器重复或并发跑检查时，各次运行不应该踩同一个临时文件或污染全局对象。',
  '处理本轮harness的临时目录、挂载、全局属性、定时器和未知导入；不是完整操作系统沙箱。',
  '减少顺序依赖和偶发通过，让错误能在干净条件下复现。',
  '一次测试所建临时资源及它改变的全局状态。', '运行结束或异常后恢复原环境，另一运行不受影响。',
  ['每次使用独立临时目录，记录并逐项清理已创建资源。', '把加载、挂载、断言和清理失败都纳入finally收尾，原错误与清理错误分别保存。', '未知mock导入明确失败，不能偷偷返回空实现使测试继续通过。'],
  '两个进程同时跑同一harness应使用不同目录；第一个卸载抛错后，其余实例和计时器仍要清理。'),
 (20, '复用项目浏览器观察步骤', [21],
  '维护者观察DataEase业务场景时，需要可复用的步骤、明确数据和可信业务预期。',
  '维护当前仍需要的独有场景，复用成熟浏览器能力；不要求重写全部历史108份脚本。',
  '减少复制脚本漏改，也避免稳定地执行了一套方向写反的测试。',
  '有出处的旧场景、测试资源、DataEase操作步骤和预期。', '可独立执行或明确归档的场景映射，以及实际业务观察。',
  ['先判断旧脚本承担的独有场景和取证用途，再决定维护或保留历史。', '页面操作、等待、隔离和报告优先用Playwright Test；项目只补自己的操作与判断。', '先核复制方向、前置状态和恢复值；合成页面测试不能冒充真实DataEase链路。'],
  '源是500、目标是200的粘贴，应先确认场景真的执行了复制；没有复制的权限控制场景不能要求剪贴板已是500。'),
 (21, '分别记录应用退出和清理结果', [22],
  '工具使用者需要知道应用是否失败，以及它启动的资源是否已回收。',
  '区分自然非零、预期停止、超时和管理器错误，只操作自有进程；不新建通用进程管理平台。',
  '避免“清理成功”被误读为“应用运行成功”，也避免误停他人的服务。',
  '受控应用进程、停止原因、真实退出码和资源所有权。', '分开的应用运行结果与资源清理结果。',
  ['先核调用方对外层退出码的约定，保留历史脚本的原含义。', '应用自然非零不能被记录成应用成功；预期TERM或租约结束按已声明策略判断。', '先评估Playwright webServer能覆盖什么，只有实测缺口才补最小逻辑，不能认领现有外部服务。'],
  '应用自己退出1，清理器也确实收完资源，应同时记录“应用失败、清理完成”。'),
 (22, '按明确语义比较图片', [23],
  '维护者比较截图时，需要知道是尺寸不同、像素不同，还是文件字节不同。',
  '区分严格像素、视觉容差和字节比较，图片解码优先成熟库；不自己维护PNG格式平台。',
  '避免尺寸不同却显示0个像素差异，或换库后暗中放宽判断。',
  '两张图片和本次明确选择的比较标准。', '尺寸关系、相等判定和差异说明；错误输入明确失败。',
  ['尺寸不同直接明确不相等，不能把没进入像素循环得到的0解释成完全一样。', '严格RGBA、视觉近似和文件字节相等各用对应方法，不能拿默认容差替换严格要求。', '解码失败不是图片相同；库的能力和残余边界通过选型与实际验证说明。'],
  '120×80与120×81即使重叠区域相同，也必须明确尺寸不等且不相等。'),
 (23, '在两种Python模式下校验证据', [24],
  '维护者用普通Python或优化模式检查观察数据时，错误输入都必须被检出。',
  '处理原证据检查的必要输入和业务判断；保留合法空查询结果与没有观察到数据的区别。',
  '避免python -O移除assert后，错误文件仍输出成功。',
  '有来源的查询、CSV或网络观察输入，以及明确的必要样本要求。', '正确输入的判断或可靠的错误退出，优化模式不跳过检查。',
  ['必要检查使用不会被优化模式移除的显式判断和异常。', '缺文件、坏结构和业务不符合预期分别说明，不能全部变成空成功。', '输入字段必须对应真实观察格式；新增关联ID若是采集附加信息，需要说明来源，不能假装原接口本来就返回它。'],
  '把错误CSV分别交给python和python -O，都应非零退出；不能只有普通模式会报错。'),
 (24, '重新打开已保存的配置', [],
  '编辑者保存并离开后，再打开同一个资源，应拿到保存成功时约定的配置和结果。',
  '验证保存与实际重新读取的连接；本Goal不因此新增真实权限或未经授权的数据库操作。',
  '避免页面内看似保存了，重新进入却丢失。',
  '已保存的资源身份、保存前预期及重新加载的真实结果。', '同资源重开后的配置和查询结果可与保存预期核对。',
  ['先确认保存的是哪个资源，重开也必须是同一个资源。', '当前内存状态或模拟接口结果不能代替离开后从后端重新读取。', '保存失败、响应未知和未保存就恢复的场景分别判断，不能通用地都要求重开500。'],
  '目标从200粘贴成500并确认保存成功后，离开再打开应核对500；若未保存就恢复，应按该场景原预期核对200。'),
 (25, '保留已有地图过滤计算语义', [],
  '地图取数时，聚合与明细都应遵守筛选，方言信息不能在重建中丢失。',
  '识别并复用已有真实Handler+H2及历史真实库保护，评估数据库/Provider/身份缺口；不是新增第25项缺陷。',
  '避免忽略已有回归重复造测试，也避免把一个H2结果泛化到全部生产环境。',
  '地图字段、过滤条件、测试数据与查询上下文。', '按过滤得到的聚合和明细，以及保留的方言上下文。',
  ['生成聚合查询和明细查询时，两条路径都继承原过滤条件及方言信息，不能只过滤其中一条。', '代表行和明细取值仍遵守原查询语义，处理前后的输入配置保持不变。', '已有真实Handler+H2回归覆盖这些逻辑；生产数据库、Provider和真实权限的覆盖边界另外核，不能据此一概宣告已通过。'],
  'H2回归能核聚合、明细过滤和方言继承；它不能单独证明另一个生产数据库及真实权限路径也已覆盖。'),
 (26, '打包可独立重放的回归输入', [19,20],
  '另一位维护者需要拿到同一组源码和fixture，按明确依赖重复运行检查。',
  '交付并核对候选归档的实际字节及依赖；候选包重放不等于纯Git检出或零准备。',
  '避免测试通过依赖原工作区里没交付的隐藏文件。',
  '源码、用例、fixture、摘要清单和明确准备的运行依赖。', '可追溯的重放包，缺项或字节漂移可靠失败。',
  ['复制实际被读到的必要输入，记录其来源和摘要，不用整个Dashboard当隐式依赖。', '在独立目录重放时，fixture来自包本身；已安装依赖的复用必须明示。', 'ignored地图源码、runner、cases和预备后端产物分别说明可取得方式，不能假称全已在Git提交里。'],
  '候选包移走一个实际依赖的fixture后应明确失败；不能偷偷回原工作区读取它再报通过。')
]


def main():
    # 角色来源不足时原位提问；不从说话者或子Agent身份补产品角色。
    add('customers','customer_question','本需求的正式客户是谁？付费方与成果接收方分别是谁？现有资料没有给出完整对应关系。',[source_ref('original')],support='unresolved',type_='question',title='需求发起和接收方')
    add('users','actor_editor','仪表盘编辑者直接配置图表和查询组件，希望粘贴、撤销、确认和保存后，看到的配置与取到的数据对得上。',[source_ref('goal','场景至少包括')],support='inferred',title='仪表盘编辑者')
    add('users','actor_runner','回归维护者运行检查，希望脚本真的检出问题、失败不会被吞掉，而且换个独立目录仍能重复执行。',[source_ref('goal','QAC-08')],support='inferred',title='回归维护者')
    add('stakeholders','stakeholder_question','除直接编辑和跑检查的人之外，哪些业务使用方或质量负责人会受本次修复影响？是否需要他们参与最终确认？',[source_ref('goal','目标、范围与非目标')],support='unresolved',type_='question',title='其他受影响的人')
    add('info','product_context','这次要修的是第三个功能优化Goal留下的代码质量问题。重点是让界面反馈、内部状态、保存结果和检查结论相互对得上。',[source_ref('goal','逐项核实并处理')],title='这次要解决什么')
    add('info','source_boundary','来源提交为becc2c6ea413157b00243b8bbc5d7b5242e5b96f。原审查包含65份生产源、56份前端测试及harness和独有辅助代码；本次重建KYM不等于重新逐行审查这些代码。',[source_ref('goal','来源提交'),source_ref('goal','65 个')],title='材料边界')
    add('scope','snapshot_kind','正文里的行为是应当保障的要求；Schedule里的完成情况是历史材料支持的进展。本次没有重新运行产品，也没有因此扩大历史证据的适用范围。',[source_ref('user'),source_ref('native')],title='怎样读要求和现状')
    add('info','info_release_question','这批修复最终准备进入哪个正式交付版本？现有资料没有给出本轮发布承诺。',[source_ref('goal','不发布')],support='unresolved',type_='question',title='最终交付版本')
    for id_,title,text,key,needle in [
        ('term_disposition','问题处置计数','20/24表示原24项审查发现中已有20项有界处置结论；它不是产品完成了83.3%。','ledger','"closed_count"'),
        ('term_qac','整个Goal的验收条件','QAC指整个Goal的验收条件，CR指原审查发现，Session指执行单元；三者是不同对象。','goal','QAC-01'),
        ('term_m','本轮的单功能编号','M1、M2等编号用于这份KYM的单功能组织；它们不是Session编号，也不自动改写旧TCO的能力ID。','user','Business Rules分支'),
        ('term_tp','本轮的切片Target Profile','Target Profile在本轮表示一个实现切片的候选目标描述，内容包括这片成果的要求和边界。','user','Target Profile的划分'),
        ('term_seam','受控测试边界','受控测试边界是测试中明确替换的接口或平台部分，例如网络返回或DOM适配。','regression_readme','不证明浏览器')]:
        add('naming_conventions',id_,text,[source_ref(key,needle)],title=title)
    add('scope','scope_boundary','原24项发现、11项QAC和7个Sessions都保留。未接线候选模块的自身质量也在范围内，但不会因为修质量就自动接入产品。',[source_ref('goal','逐项核实并处理'),source_ref('goal','QAC-01'),source_ref('stage','调度顺序固定')],title='保持原来的修复分母')
    add('scope','format_override','本轮按用户明确要求，在Business Rules用M编号及TSP组织，并提出实现切片Target Profile。这里是在解释需求，不生成新的TCO Coverage或自动达标结论。',[source_ref('user')],support='source_supported',type_='decision',title='本轮建模约定')
    # 旧长期Profile原样保留；不拿新切片悄悄替换其分母。
    tp_root=branch('scope','target_profiles','Target Profiles')
    legacy=branch(tp_root,'target_legacy','长期方向总览（保留原Profile）')
    for s in OLD['statements']:
        if s['id'] in ['quality_target_identity','quality_target_objective','quality_consistency','quality_maintenance']:
            s=copy.deepcopy(s);s['tree_node_ids']=[legacy];STATEMENTS.append(s);NODES[legacy]['statement_refs'].append(s['id'])
    add(legacy,'legacy_note','这个长期总览沿用上一版，不作为一个新增实现切片。下面六个TP是本轮提出的切片候选，原24/11/7仍单独对账。',[source_ref('user'),source_ref('original','新增长期方向')],support='inferred',title='总览与切片的关系')
    add('exclusions','dev_boundary','真实权限、跨context完整协议、复杂过滤等原延期责任仍在S041–S046；DEV权限桩不能替真实权限验收。',[source_ref('goal','本 Goal 继续采用')],title='原延期功能')
    add('exclusions','no_resume','当前只重建KYM和阅读页，原修复Goal保持暂停；不因这份材料安装依赖、启动环境、修生产代码或发布。',[source_ref('user'),source_ref('native')],title='当前授权边界')
    add('exclusions','history_protection','冻结的历史快照、RED、失败报告和旧验收保持原件；新结论需要新版本与实际证据，不能回写旧记录让它看起来一直正确。',[source_ref('stage','冻结快照')],title='历史材料保留')

    functions_index=[];cr_map={}
    for num,title,crs,topic,scope,purpose,inp,out,logic,example in FUNCTIONS:
        fid=f'function{num:02d}';branch('business_rules',fid,f'M{num} · {title}');tsp=branch(fid,fid+'_tsp','TSP')
        refs=[cr_ref(c) for c in crs] if crs else [source_ref('goal','QAC-03' if num==24 else 'QAC-10')]
        if num==4:refs.append(source_ref('s048_design-r002','已核create ID采纳'))
        for sub,text in [('topic',topic),('scope',scope),('purpose',purpose)]:
            branch(tsp,fid+'_'+sub,{'topic':'Topic：关注什么','scope':'Scope：处理哪些范围','purpose':'Purpose：为什么做'}[sub]);add(fid+'_'+sub,fid+'_'+sub+'_text',text,refs,support='inferred',type_='requirement')
        io=branch(fid,fid+'_io','输入与结果');add(io,fid+'_input',inp,refs,title='输入');add(io,fid+'_output',out,refs,title='结果')
        rules=branch(fid,fid+'_rules','主要业务逻辑')
        for idx,text in enumerate(logic,1):add(rules,fid+f'_rule_{idx}',text,refs+([source_ref('map_regression')] if num==25 else []),type_='rule')
        ex=branch(fid,fid+'_example','例子');extra=[source_ref('tool_steer')] if '500' in example or '200' in example else []
        add(ex,fid+'_example_text','说明性例子：'+example,refs+extra,support='inferred',type_='example')
        functions_index.append({'id':f'M{num}','node_id':fid,'title':title,'cr_ids':[f'CR-{c:02d}' for c in crs]})
        for c in crs:cr_map.setdefault(f'CR-{c:02d}',[]).append(f'M{num}')

    # 以原QAC文字拆原子要求；六个slice是建议组织，不是新增开发承诺。
    raw_qac={}
    for line in (ROOT/SOURCES['goal']['snapshot_path']).read_text().splitlines():
        if line.startswith('| QAC-'):
            cells=[x.strip() for x in line.split('|')];raw_qac[cells[1]]=cells[2]
    profiles=copy.deepcopy(OLD['target_profiles'])
    slices=[
       (1,'047',[16,17,18,19,26],['QAC-08'],'先有可信检查，才能相信后面的修复结果。'),
       (2,'048',[1,2,3,4,5,24],['QAC-02','QAC-03'],'用户确认、撤销和保存后的状态应连得起来；保存重开仍是保留缺口。'),
       (3,'049',[6,7,8,9,25],['QAC-04'],'粘贴要完整采用，失败能恢复，旧资源能逐项退役。'),
       (4,'050',[10,11,12,13],['QAC-05','QAC-06'],'查询副本、引用和异步状态要保持原合同，避免重复实现各自漂移。'),
       (5,'051',[14,15],['QAC-07'],'诊断详情和到期状态保持可用，同时减少诊断自身的重复计算。'),
       (6,'052',[20,21,22,23],['QAC-09'],'维护工具用可复用步骤和真实判断报告结果，通用能力优先复用成熟方案。')
    ]
    reader_profiles=[{'id':'quality_bi_01','title':'长期方向总览','node_ids':['target_legacy'],'statement_ids':NODES[legacy]['statement_refs'].copy(),'m_ids':[]}]
    stage_lines=(ROOT/SOURCES['stage']['snapshot_path']).read_text().splitlines()
    for num,sid,ms,qacs,explain in slices:
        row=next(line for line in stage_lines if line.startswith('| DE-EXEC-S'+sid+' |'));cells=[s.strip() for s in row.split('|')];label=cells[2].split('；')[0];objective=cells[3]
        pid=f'quality_slice_{num:02d}';pn=branch(tp_root,'profile'+str(num),f'TP{num} · {label}（切片建议）');reqids=[]
        add(pn,pid+'_intent',explain,[source_ref('stage','DE-EXEC-S'+sid),source_ref('user')],support='inferred',title='为什么这样划分')
        add(pn,pid+'_functions','关联单功能：'+'、'.join(f'M{x}' for x in ms)+'。共享的单功能仍只保留一个主节点。',[source_ref('user')]+[source_ref('goal',q) for q in qacs],support='inferred',title='包含哪些M')
        reqnode=branch(pn,pid+'_requirements','原要求，按条核对')
        count=0
        for q in qacs:
            # 括号里的分号属于同一句补充说明，不能拆成半截要求。
            segments=[];start=0;depth=0
            for offset,char in enumerate(raw_qac[q]):
                if char in '（(':depth+=1
                elif char in '）)':depth=max(0,depth-1)
                elif char=='；' and depth==0:
                    segments.append(raw_qac[q][start:offset].strip());start=offset+1
            segments.append(raw_qac[q][start:].strip())
            segments=[s for s in segments if s]
            for segment in segments:
                count+=1;rid=pid+f'_requirement_{count}';add(reqnode,rid,segment,[source_ref('goal',q)],type_='requirement',title=f'{q} · 要求{count}');reqids.append(rid)
        if num==2:
            count+=1;rid=pid+f'_requirement_{count}'
            add(reqnode,rid,'显式保存重开',[source_ref('goal','显式保存重开'),source_ref('goal','保存离开重开')],type_='requirement',title='QAC-03 · 保存离开重开')
            reqids.append(rid)
        add(pn,pid+'_boundary','这一切片的完成仍按原QAC和实际验证边界判断，不能用本次KYM生成、Session结束或其他切片通过来代替。',[source_ref('goal','必须保持的行为'),source_ref('user')],support='inferred',title='怎样看达成边界')
        profiles.append({'id':pid,'label':label,'objective':objective,'requirement_refs':reqids,'claim_ceiling':'本轮用户授权按slices提出的Target Profile候选；划分是推断，不是批准的执行顺序或达标结论；原24CR/11QAC/7Sessions保留。','exclusions':['不新增真实权限、跨context或复杂过滤等原延期实施','不因这个Profile生成而关闭原QAC或Session','不把有界组件/CLI证据升级为完整产品或发布验收']})
        reader_profiles.append({'id':pid,'title':f'TP{num} · '+label,'node_ids':[pn]+[f'function{x:02d}' for x in ms],'statement_ids':[],'m_ids':[f'M{x}' for x in ms]})
    save(B/'function-index.json',{'functions':functions_index,'cr_to_m':cr_map,'note':'本轮KYM解释编号，不自动改旧TCO；所有24CR均有映射，M24/M25为原QAC连接或既有保护。'})
    # 文档、问题、工具和执行计划由下一个独立编制步骤补齐。
    return profiles,reader_profiles,functions_index


if __name__=='__main__':
    profiles,reader_profiles,functions_index=main()
    save(B/'authoring-intermediate.json',{'tree':TREE,'statements':STATEMENTS,'profiles':profiles,'reader_profiles':reader_profiles,'functions':functions_index})
    print(json.dumps({'functions':len(FUNCTIONS),'statements':len(STATEMENTS),'profiles':len(profiles)},ensure_ascii=False))
