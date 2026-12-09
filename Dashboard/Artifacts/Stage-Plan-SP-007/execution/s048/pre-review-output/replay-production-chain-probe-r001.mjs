import { createRequire } from 'node:module'
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
const root = process.cwd()
const frontend = path.join(root, 'core/core-frontend')
const req = createRequire(path.join(frontend, 'package.json'))
const { build } = req('esbuild')
const {parse,compileScript}=req('@vue/compiler-sfc')
const feature = path.join(root, 'Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01')
const fixture = JSON.parse(await readFile(path.join(feature, 'QuerySingleSelectCarrierFixtures-r001.json'), 'utf8')).cases[0].input
const clone = value => JSON.parse(JSON.stringify(value))
const constants = names => names.split(' ').map(name => `export const ${name} = {label:{color:'probe'}};`).join('\n')
const mocks = {
  '@/utils/utils': `export const deepCopy = value => JSON.parse(JSON.stringify(value)); export const nameTrim = value => { value.name = value.name.trim() }`,
  '@/views/chart/components/editor/util/chart': constants('BASE_VIEW_CONFIG DEFAULT_COLOR_CASE_DARK DEFAULT_COLOR_CASE_LIGHT DEFAULT_INDICATOR_NAME_STYLE DEFAULT_INDICATOR_STYLE SENIOR_STYLE_SETTING_LIGHT') + ' export const getViewConfig = () => ({});',
  '@/views/chart/components/editor/util/dataVisualization': constants('DEFAULT_CANVAS_STYLE_DATA_DARK DEFAULT_CANVAS_STYLE_DATA_LIGHT DEFAULT_CANVAS_STYLE_DATA_SCREEN_DARK') + 'export const BASE_THEMES={light:{},dark:{}}',
  '@/hooks/web/useEmitt': `export const useEmitt = () => ({emitter:{emit(){}}})`,
  '@/utils/eventBus': `export default {emit(){},on(){},off(){}}`,
  '@/views/chart/components/js/panel': 'export default {}',
  '@/views/chart/components/js/panel/types': 'export const ChartLibraryType = {}',
  '@/custom-component/component-list': 'export default [];' + constants('COMMON_COMPONENT_BACKGROUND_DARK COMMON_COMPONENT_BACKGROUND_LIGHT defaultStyleValue ACTION_SELECTION BASE_CAROUSEL BASE_EVENTS COMMON_TAB_COMPONENT_BACKGROUND_DARK COMMON_TAB_COMPONENT_BACKGROUND_LIGHT COMMON_TAB_TITLE_BACKGROUND MULTI_DIMENSIONAL') + 'export const findBaseDeFaultAttr = () => ({})',
  '@/utils/viewUtils': 'export const checkIsSameDs=()=>false; export const viewFieldTimeTrans=x=>x',
  '@/store/modules/appearance': 'export const useAppearanceStoreWithOut=()=>({})',
  'element-plus-secondary': 'export const ElMessage={error: (...args)=>globalThis.__s048Probe.messages.push(args)}; export const ElMessageBox={}',
  '@/hooks/web/useI18n': 'export const useI18n=()=>({t:x=>x})',
  '@/utils/componentUtils': 'export const filterEnumParams=x=>x; export const filterEnumParamsReduce=x=>x; export const filterParamsOptions=x=>x',
  '@/views/chart/components/js/formatter': 'export const formatterItem={}',
  '@/custom-component/v-query/QueryUtils': 'export const checkFilterRemove=()=>{}',
  '@/api/visualization/dataVisualization': 'export const appCanvasNameCheck=x=>globalThis.__s048Probe.check(x); export const dvNameCheck=x=>Promise.resolve({data:"success"}); export const saveCanvas=x=>globalThis.__s048Probe.save(x); export const updateCanvas=x=>globalThis.__s048Probe.save(x); export const checkCanvasChange=()=>{}; export const decompression=()=>{}; export const findById=()=>{}; export const findCopyResource=()=>{}',
  '@/api/visualization/linkage': 'export const getPanelAllLinkageInfo=()=>{}',
  '@/api/visualization/linkJump': 'export const queryVisualizationJumpInfo=()=>{}',
  '@/views/visualized/data/dataset/form/util': 'export const guid=()=>"probe-content"',
  '@/components/visualization/component-background/Types': 'export const ShorthandMode={Uniform:"uniform"}',
  '@/utils/changeComponentsSizeWithScale': 'export const changeRefComponentsSizeWithScalePointCircle=()=>{}',
  '@/hooks/web/useCache': 'export const useCache=()=>({wsCache:{get:()=>null,set(){},delete(){}}})',
  '@/utils/ModelUtil': 'export const isDesktop=()=>false'
}
const componentPath=path.join(frontend,'src/custom-component/v-query/QueryConditionConfiguration.vue')
const source=await readFile(componentPath,'utf8')
const {descriptor}=parse(source,{filename:componentPath})
const compiled=compileScript(descriptor,{id:'s048-design-probe'})
for(const name of ['more_v','icon_add_outlined','icon_drag_outlined','icon_visible_outlined','de_pwd_invisible','dv-folder','icon_dataset','icon_delete-trash_outlined','icon_warning_filled','icon_info_outlined','icon_edit_outlined']) mocks['@/assets/svg/'+name+'.svg']='export default "probe-icon"'
for(const name of ['./CustomSortFilter.vue','./QueryCascade.vue','@/components/empty-background/src/EmptyBackground.vue','@/custom-component/v-query/TreeFieldDialog.vue','@/custom-component/v-query/ConditionDefaultConfiguration.vue','vuedraggable']) mocks[name]='export default {render:()=>null}'
Object.assign(mocks,{
'@/views/visualized/data/dataset/form/CreatDsGroup.vue':'export const Tree={}',
'@/api/dataset':'export const enumValueObj=()=>Promise.resolve({data:[]}); export const getDsDetailsWithPerm=()=>Promise.resolve({data:{}}); export const getSqlParams=()=>Promise.resolve({data:[]}); export const listFieldsWithPermissions=()=>Promise.resolve({data:[]}); export const getDatasetTree=()=>Promise.resolve({data:[]})',
'@/utils/attr':'export const fieldType={}',
'@/components/icon-group/chart-list':'export const iconChartMap={}',
'@/components/icon-group/field-list':'export const iconFieldMap={}',
'@/config/axios/service':'export const cancelAllRequest=()=>{}'
})
mocks['@/views/visualized/data/dataset/form/util.js']=mocks['@/views/visualized/data/dataset/form/util']
mocks['element-plus-secondary']+='; export const ElSelect={render:()=>null}'
const temp = await mkdtemp(path.join(os.tmpdir(), 's048-design-chain-'))
try {
  const output = path.join(temp, 'probe.cjs')
  const entry = `export {dvMainStoreWithOut} from './src/store/modules/data-visualization/dvMain'; export {snapshotStoreWithOut} from './src/store/modules/data-visualization/snapshot'; export {canvasSaveWithParams} from './src/utils/canvasUtils'; export {toRaw,isProxy,createRenderer,h,nextTick} from 'vue'; export {default as QueryConfirmation} from './src/custom-component/v-query/QueryConditionConfiguration.vue'`
  const bundle = await build({stdin:{contents:entry,resolveDir:frontend,loader:'ts'},bundle:true,write:false,platform:'node',format:'cjs',plugins:[{name:'explicit-boundaries',setup(b){b.onResolve({filter:/.*/},args=>{if(Object.hasOwn(mocks,args.path))return {path:args.path,namespace:'port'};if(args.path.startsWith('@/'))return {path:path.join(frontend,'src',args.path.slice(2))+'.ts'};});b.onLoad({filter:/QueryConditionConfiguration\.vue$/},()=>({contents:compiled.content,loader:'ts',resolveDir:path.dirname(componentPath)}));b.onLoad({filter:/.*/,namespace:'port'},args=>({contents:mocks[args.path],loader:'js'}));}}]})
  await writeFile(output,bundle.outputFiles[0].text)
  function setup() {
    delete req.cache[req.resolve(output)]
    globalThis.__s048Probe={messages:[],check:async()=>({data:'success'}),save:async()=>({data:'server-id'})}
    const api=req(output), dv=api.dvMainStoreWithOut(), snapshot=api.snapshotStoreWithOut()
    dv.updateCurDvInfo({id:null,pid:'folder',dataState:'prepare',contentId:'old-content',name:'Probe',type:'dashboard',optType:null,status:0})
    dv.setComponentData([{id:'query-1',canvasId:'canvas-main',component:'VQuery',innerType:'VQuery',propValue:[],cascade:[],style:{width:550}}])
    dv.setDataPrepareState(true)
    dv.beginQuerySingleSelectSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true})
    dv.registerPendingQuerySingleSelect(dv.componentData[0])
    function confirm() {
      const before=dv.querySingleSelectLifecycleState()
      const prepared=dv.prepareQuerySingleSelectConfirmation({component:dv.componentData[0],queryRoot:clone(fixture),outerRoot:clone(dv.componentData),componentId:'query-1',expectedRevision:before.revision})
      if(!prepared.ok)throw Error(`PREPARATION:${prepared.reason}`)
      return dv.commitQuerySingleSelectConfirmation(prepared,before.revision,{replaceRoot:root=>dv.setComponentData(root),select:component=>dv.setCurComponent({component,index:0}),publishEvents(){}})
    }
    confirm()
    return {api,dv,snapshot,confirm}
  }
  const results=[]
  {
    const {dv,snapshot}=setup()
    snapshot.recordSnapshot('first')
    dv.componentData[0].style.width=580
    snapshot.recordSnapshot('second')
    const before=dv.querySingleSelectLifecycleState()
    snapshot.undo()
    results.push({id:'S048-PINIA-UNDO-BASELINE',before_phase:before.phase,after_phase:dv.querySingleSelectLifecycleState().phase,index:snapshot.snapshotIndex,width:dv.componentData[0].style.width,allows:dv.querySingleSelectAllows(dv.componentData[0]),read_design:dv.readQuerySingleSelectDesign(dv.componentData[0])})
  }
  {
    const {api,dv}=setup()
    let callbacks=0
    const response=await api.canvasSaveWithParams(null,()=>callbacks++)
    results.push({id:'S048-CREATE-SCALAR-BASELINE',callbacks,response,dvInfo:clone(dv.dvInfo),owner:dv.querySingleSelectLifecycleState()})
  }
  {
    const {api,dv,confirm}=setup()
    let resolveCheck, callbacks=0, requests=0
    dv.appData={datasetFolderPid:'folder',datasetFolderName:'probe'}
    globalThis.__s048Probe.check=()=>new Promise(resolve=>{resolveCheck=resolve})
    globalThis.__s048Probe.save=async()=>{requests++;return {data:'server-id'}}
    const completion=api.canvasSaveWithParams(null,()=>callbacks++)
    if (!resolveCheck) throw Error(JSON.stringify({state:dv.querySingleSelectLifecycleState(),messages:globalThis.__s048Probe.messages,dv:dv.dvInfo,root:dv.componentData}))
    confirm()
    resolveCheck({data:'success'})
    await completion
    results.push({id:'S048-PRECHECK-CONFIRM-BASELINE',callbacks,requests,owner:dv.querySingleSelectLifecycleState()})
  }
  {
    const {api,dv}=setup()
    const renderer=api.createRenderer({createElement:()=>({}),createText:()=>({}),createComment:()=>({}),setText(){},setElementText(){},patchProp(){},insert(){},remove(){},parentNode:()=>null,nextSibling:()=>null})
    api.QueryConfirmation.render=()=>null
    const vnode=api.h(api.QueryConfirmation,{queryElement:dv.componentData[0]})
    renderer.render(vnode,{})
    const state=vnode.component.setupState
    const condition=clone(fixture.propValue[0]); condition.multiple=true; condition.defaultValueCheck=false; condition.defaultMapValue=[]; delete condition.defaultValue
    state.fields=[]
    state.conditions=[condition]
    state.dialogVisible=true
    state.confirmClick()
    await api.nextTick(); await api.nextTick()
    results.push({id:'S048-COMPONENT-MULTIPLE-CONFIRM-BASELINE',dialog_visible:state.dialogVisible,current_multiple:dv.componentData[0].propValue[0].multiple,messages:globalThis.__s048Probe.messages,owner:dv.querySingleSelectLifecycleState()})
    renderer.render(null,{})
  }
  {
    const {api,dv,snapshot}=setup()
    snapshot.recordSnapshot('one')
    const prepared=dv.prepareQuerySingleSelectHistory(api.toRaw(snapshot.snapshotData[0]),dv.dvInfo)
    if(!prepared.ok)throw Error(`HISTORY_PREPARATION:${prepared.reason}`)
    let events
    dv.commitQuerySingleSelectHistory(prepared,{moveIndex(){},publishSnapshot:value=>{events=snapshot.snapshotPublish(value,true)},publishSelection(){},publishEvents:()=>events?.()})
    results.push({id:'S048-HISTORY-PUBLISHED-ROOT-BASELINE',phase:dv.querySingleSelectLifecycleState().phase,allows:dv.querySingleSelectAllows(dv.componentData[0]),read_design:dv.readQuerySingleSelectDesign(dv.componentData[0]),same_selected_raw:api.toRaw(dv.curComponent)===api.toRaw(dv.componentData[0])})
  }
  await writeFile(path.join(root,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/pre-review-output/replayed-production-chain-baseline-r001.json'),JSON.stringify({scope:'真实Pinia+生产dvMain/snapshot/canvasUtils；API及样式/环境外部端口显式控制，无浏览器/后端/业务库；另挂载实际配置SFC并调用其真实confirmClick；非完整DOM/浏览器。不是S048独立验收或完整正式RED。',ports:Object.keys(mocks),results},null,2)+'\n')
  console.log(JSON.stringify(results,null,2))
} finally {
  delete globalThis.__s048Probe
  await rm(temp,{recursive:true,force:true})
}
