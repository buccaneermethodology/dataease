import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
const root=fileURLToPath(new URL('../../../../../../',import.meta.url))
const base=path.join(root,'core/core-frontend/tests/quality/s049-paste-reliability')
const {loadRegistry,canonicalSha,sha}=await import(pathToFileURL(path.join(base,'registry.mjs')))
const {createStoreHarness,drain}=await import(pathToFileURL(path.join(base,'harness.mjs')))
const {createRendererHarness,sleep}=await import(pathToFileURL(path.join(base,'resource-harness.mjs')))
const registry=await loadRegistry()
const paths=['core/core-frontend/src/custom-component/picture-group/Component.vue','core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue','core/core-frontend/src/views/chart/components/js/G2TooltipCarousel.ts']
const sources=[]
for(const relative of paths){const bytes=await readFile(path.join(root,relative));sources.push({path:relative,sha256:sha(bytes)})}
const groups=[['picture/carousel-interval'],['g2-owned/carousel-background-node','g2-owned/carousel-selection-raf'],['g2-legacy/carousel-background-node']]
const observations=[]
for(const slots of groups){
  const traces=registry.traces.filter(trace=>slots.includes(trace.parameters.slot_id))
  const trace=traces[0],fixture=registry.materialized_fixtures[trace.fixture_id]
  let h,s,primary,result
  try{
    h=await createStoreHarness(fixture)
    s=await createRendererHarness({storeHarness:h,fixture,options:{keepCarouselTimers:true}})
    const prepared=await s.prepare()
    if(!prepared.ok)throw Error('CREATION_PROBE_INITIAL_PREPARE:'+prepared.reason)
    if(fixture.library==='picture-group'){
      s.binding.current.value.element.carousel={enable:true,time:5}
      s.binding.current.value={...s.binding.current.value,phase:'active'}
      await drain(h.api)
      result={classification:'frozen_fixture_creation_precondition_conflict',raw_explicit_value:fixture.chart.senior.threshold.enable,actual_value_after_creation_attempt:s.binding.current.value.view.senior.threshold.enable,creation_gate:'!isEditMode && !threshold.enable && urlList.length > 0 && element.carousel.enable',carousel_timer_created:s.snapshot().carouselTimer!==null,threshold_explicit_field_preserved:true}
    }else{
      s.binding.current.value={...s.binding.current.value,phase:'active'}
      await s.proxy.renderChart(s.response)
      await s.snapshot().g2RenderQueue
      s.carouselControls.visible();s.startCarousel()
      for(let index=0;index<500&&!s.carouselControls.state()?.background_present;index++)await sleep(1)
      const state=s.carouselControls.state()
      result={classification:fixture.chart.type==='line'?'owned_family_column_resource_unreachable':'legacy_bar_positive_counterpart',raw_explicit_type:fixture.chart.type,actual_type_after_creation_attempt:s.binding.current.value.view.type,actual_owner:s.snapshot().activeG2Scope?'active_scope':'legacy_no_active_scope',creation_gate:'column背景/selection RAF需isColumnChart或column-mix；SFC active scope入口需ownedLine且type=line',carousel_created:!!state,carousel_visible:state?.visible??null,background_created:state?.background_present??false,selection_frame_count:state?.selection_frames??0,sdk_capability_setup:s.observations.sdk_capability_setup}
    }
    result={...result,trace_ids:traces.map(trace=>trace.id),fixture_id:trace.fixture_id,fixture_sha256:trace.fixture_sha256,raw_materialized_fixture:fixture,fixture_original_unchanged:canonicalSha(fixture)===trace.fixture_sha256,prepare_inputs:s.observations.prepare_inputs,bundle_identity:s.observations.bundle_identity,source_refs:[...sources,...s.source_refs]}
  }catch(error){primary=error;result={trace_ids:traces.map(trace=>trace.id),execution_verdict:'error',error:error.stack}}
  finally{if(h){try{result.cleanup=await h.cleanup(primary)}catch(error){result.cleanup=error.qualityReport;result.error=error.stack}}}
  observations.push(result)
}
const output={schema_version:'s049_resource_fixture_creation_gaps_v1',authority:'冻结cases-r004与原147slot保持',claim_ceiling:'创建可达性与有界SDK/DOM seam观察；原ID和分母不变，缺口不计业务RED',observations}
await writeFile(new URL('./fixture-creation-gap-r001.json',import.meta.url),JSON.stringify(output,null,2)+'\n')
console.log(JSON.stringify(observations.map(({trace_ids,classification,background_created,carousel_timer_created,error})=>({trace_ids,classification,background_created,carousel_timer_created,error}))))
