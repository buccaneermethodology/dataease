import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

function methods(filename, names) {
  const source = ts.createSourceFile(
    filename,
    fs.readFileSync(filename, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  const found = new Map()
  const visit = node => {
    if (ts.isMethodDeclaration(node) && names.includes(node.name.getText(source))) {
      const name = node.name.getText(source)
      if (found.has(name)) throw new Error(`AMBIGUOUS_ACTUAL_STORE_METHOD: ${name}`)
      found.set(name, node.getText(source))
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return names
    .map(name => {
      if (!found.has(name)) throw new Error(`MISSING_ACTUAL_STORE_METHOD: ${name}`)
      return found.get(name)
    })
    .join(',\n')
}

export function actualStoreSource(frontend) {
  const actions = methods(path.join(frontend, 'src/store/modules/data-visualization/dvMain.ts'), [
    'setLastViewRequestInfo',
    'setViewDataDetails',
    'setViewOriginData',
    'setPureCanvasViewDataInfo',
    'setViewPageInfo',
    'setViewInstanceInfo',
    'withFilterPasteDocumentEdit',
    'markQuerySingleSelectDocumentEdited'
  ])
  const snapshot = methods(
    path.join(frontend, 'src/store/modules/data-visualization/snapshot.ts'),
    ['recordSnapshotCache']
  )
  return `
import {reactive} from 'vue'
import {createQuerySingleSelectLifecycleOwner} from '@/custom-component/filter-copy/query-single-select-session'
import {filterPasteSnapshotQueue} from '@/custom-component/filter-copy/mvp-filter-paste-coordinator'
export function attachActualStore(env) {
  const querySingleSelectLifecycle=createQuerySingleSelectLifecycleOwner()
  const actions={${actions}}
  const labels={setLastViewRequestInfo:'last',setViewDataDetails:'details',setViewOriginData:'origin',setPureCanvasViewDataInfo:'pure',setViewPageInfo:'page',setViewInstanceInfo:'instance'}
  for(const [name,label] of Object.entries(labels)) {
    const actual=actions[name]
    actions[name]=function(...args) {
      env.writes.push({setter:label,id:args[0],value:args[1]})
      return actual.apply(this,args)
    }
  }
  Object.assign(env.dv,actions)
  const dvMainStore=env.dv
  const dataPrepareState={get value(){return env.dv.dataPrepareState}}
  const snapshot=reactive({cacheViewIdInfo:{snapshotCacheViewCalc:[],snapshotCacheViewRender:[]},snapshotCacheTimes:0,${snapshot}})
  const record=snapshot.recordSnapshotCache
  snapshot.recordSnapshotCache=function(type,viewId='all',ownEditToken) {
    env.snapshots.push([type,viewId])
    return record.call(this,type,viewId,ownEditToken)
  }
  return snapshot
}
`
}
