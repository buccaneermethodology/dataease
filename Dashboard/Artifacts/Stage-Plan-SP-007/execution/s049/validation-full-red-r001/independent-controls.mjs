import {loadRegistry,canonicalSha} from "/var/folders/l1/r6bpxxvj087bgky2q98zlqvh0000gn/T/s049-full-validator-ngvhp5mj/core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs";
import {executeTrace,aggregateC2Rows} from "/var/folders/l1/r6bpxxvj087bgky2q98zlqvh0000gn/T/s049-full-validator-ngvhp5mj/core/core-frontend/tests/quality/s049-paste-reliability/check.mjs";
import {writeFile} from 'node:fs/promises';
const registry=await loadRegistry();
await writeFile("/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/validation-full-red-r001/materialized-registry-r001.json",JSON.stringify(registry,null,2));
const ids=[
'S049-ADOPT-W01','S049-ADOPT-W06','S049-ADOPT-W10','S049-ADOPT-W18','S049-ADOPT-W22',
'S049-OWNER-UNMANAGED','S049-OWNER-PREPARE-OFF','S049-NOTIFY-BUSINESS','S049-IDENTITY-CLEAR','S049-RECEIVER-HANDLE',
'S049-POSITIVE-G2','S049-HARNESS-RELIABILITY','S049-TYPE-STAGES','S049-RUNNER-VERSION'
];
console.log(JSON.stringify({case_ids:registry.cases.map(x=>x.id),selected_ids:ids.filter(id=>registry.cases.some(x=>x.id===id))}));
const selected=ids.flatMap(id=>registry.traces.filter(x=>x.case_id===id).slice(0,id==='S049-HARNESS-RELIABILITY'?2:1));
const rows=[];
for(const trace of selected){const row=await executeTrace(trace,structuredClone(registry.materialized_fixtures[trace.fixture_id]),registry,{context:{runId:'independent-full-red-control-r001',testSourceFingerprint:'independent-frozen-1ed903'}});rows.push(row);console.log(JSON.stringify({id:row.id,execution:row.execution_verdict,behavior:row.behavior_verdict,classification:row.evidence_classification,violations:row.violations?.map(x=>x.predicate),error:row.error?.message}));await writeFile("/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/validation-full-red-r001/independent-controls-r001.json",JSON.stringify({rows},null,2));}
