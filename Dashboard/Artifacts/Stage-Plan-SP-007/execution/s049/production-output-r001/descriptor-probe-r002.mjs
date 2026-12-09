import assert from 'node:assert/strict'
const events=[]
function guard(target,key){
 const descriptor=Object.getOwnPropertyDescriptor(target,key)
 let writes=0
 let value=descriptor?.value
 const supported=!descriptor||descriptor.configurable
 if(!supported)return {supported:false,restore(){}}
 Object.defineProperty(target,key,{configurable:true,enumerable:descriptor?.enumerable??true,get(){return descriptor?.get?descriptor.get.call(this):value},set(next){writes++;events.push(next);if(descriptor?.set)descriptor.set.call(this,next);else value=next}})
 return {supported:true,restore(){const current=descriptor?.get?descriptor.get.call(target):value;if(descriptor){Object.defineProperty(target,key,'value'in descriptor?{...descriptor,value:current}:descriptor)}else if(writes)Object.defineProperty(target,key,{configurable:true,enumerable:true,writable:true,value:current});else delete target[key]}}
}
const data={value:'old'};const original=Object.getOwnPropertyDescriptor(data,'value');const dataGuard=guard(data,'value');data.value='next';data.value='other';data.value='next';assert.deepEqual(events,['next','other','next']);assert.equal(JSON.stringify(data),' {"value":"next"}'.trim());dataGuard.restore();assert.deepEqual(Object.getOwnPropertyDescriptor(data,'value'),{...original,value:'next'})
const missing={};const before=Object.hasOwn(missing,'value');const missingGuard=guard(missing,'value');const during=Object.hasOwn(missing,'value');missingGuard.restore();
const fixed={};Object.defineProperty(fixed,'value',{configurable:false,writable:true,value:'old'});const fixedGuard=guard(fixed,'value');assert.equal(fixedGuard.supported,false)
console.log(JSON.stringify({configurable_data_aba_observed:true,data_descriptor_final_preserved:true,missing_key:{before,during,after:Object.hasOwn(missing,'value')},nonconfigurable_writable_supported:false,scope:'plain JS descriptor probe, production not patched'}))
