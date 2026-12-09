import {createHarness,clone,drain} from './scratch/candidate-r002/core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs'
import {writeFile} from 'node:fs/promises'
const results=[]
for(const mode of ['managed','legacy'])for(const asyncFault of [false,true])for(const faultKind of ['string','response-object','timeout-message']){
 let h
 try{h=await createHarness();const c=h.setup({managed:mode==='managed'});let rejected;const logs=[];const before=console.error;console.error=(...args)=>logs.push(args)
 try{const fault=faultKind==='string'?'local failure':faultKind==='response-object'?{response:{},message:'local failure'}:Error('local timeout of unrelated operation');const e=c.api.canvasSaveWithCompletion(null,()=>{if(asyncFault)return Promise.reject(fault);throw fault});try{await e.publicCompletion}catch(e){rejected=e}const terminal=await e.terminal;results.push({mode,asyncFault,faultKind,rejected,terminal,messages:clone(c.port.messages),console:logs,pending:c.dv.querySingleSelectLifecycleState().pending})}finally{console.error=before}
 }finally{await h?.cleanup()}
}
for(const kind of ['multicond-unknown-display','multicond-invalid-deType','multicond-numeric-display','multicond-unknown-field','multiple-unknown-field']){
 let h
 try{h=await createHarness();const c=h.setup();const q=clone(c.dv.componentData[0].propValue);if(kind.startsWith('multicond'))q.push({...clone(q[0]),id:'q2'});if(kind==='multicond-unknown-display')q[0].displayType='not-known';else if(kind==='multicond-invalid-deType')q[0].field.deType='1';else if(kind==='multicond-numeric-display')q[0].displayType=1;else q[0].unknownCandidateField='reject';if(kind.startsWith('multiple')){q[0].multiple=true;q[0].defaultValueCheck=false;q[0].defaultMapValue=[]}const m=c.mount(q);m.click();await drain(c.api);results.push({kind,dialog:m.state.dialogVisible,conditions:clone(c.dv.componentData[0].propValue),messages:clone(c.port.messages),events:clone(c.port.events),state:c.dv.querySingleSelectLifecycleState()})}finally{await h?.cleanup()}
}
await writeFile(new URL('./independent-counterexamples-r001.json',import.meta.url),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2))
