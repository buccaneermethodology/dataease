import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import path from 'node:path'
import vm from 'node:vm'
const repo=process.cwd()
const out=path.join(repo,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/legacy-oracle-adapter-output-r001')
const require=createRequire(path.join(repo,'core/core-frontend/package.json'))
const ts=require('typescript')
const hash=value=>createHash('sha256').update(value).digest('hex')
function tokens(text) {
 const scanner=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,text)
 const values=[]
 for(let token=scanner.scan();token!==ts.SyntaxKind.EndOfFileToken;token=scanner.scan()) values.push([token,scanner.getTokenText()])
 return JSON.stringify(values)
}
function inspect(name,text) {
 const file=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 const functions={};const assertions=[];let fixture
 for(const statement of file.statements) {
  if(ts.isFunctionDeclaration(statement)) functions[statement.name.text]={sha256:hash(tokens(statement.getText(file))),line:file.getLineAndCharacterOfPosition(statement.getStart(file)).line+1}
  if(ts.isVariableStatement(statement)) for(const decl of statement.declarationList.declarations) if(decl.name.getText(file)==='fixtures') fixture=decl.initializer.getText(file)
 }
 function walk(node) {
  if(ts.isCallExpression(node)&&/^(assert\.|sameErrors$|assertErrors$)/.test(node.expression.getText(file))) assertions.push({text:node.getText(file),signature:tokens(node.getText(file)),line:file.getLineAndCharacterOfPosition(node.getStart(file)).line+1})
  ts.forEachChild(node,walk)
 }
 walk(file)
 return {functions,assertions,fixture}
}
const rows=[]
for(const name of ['check.mjs','reentrant-replace-check.mjs']) {
 const relative='core/core-frontend/tests/g2-render-ownership/'+name
 const before=await readFile(path.join(out,'baseline',relative),'utf8'),after=await readFile(path.join(repo,relative),'utf8')
 const baseline=inspect(name,before),current=inspect(name,after)
 const available=current.assertions.map(row=>({...row,used:false}))
 const mapping=baseline.assertions.map(row=>{
  const found=available.find(item=>!item.used&&item.signature===row.signature)
  if(found) found.used=true
  return {baseline_line:row.line,baseline_assertion:row.text,status:found?'exact_AST_token_preserved':'requires_explicit_evolution_mapping',current_line:found?.line??null}
 })
 const functions=Object.entries(baseline.functions).map(([name,value])=>({name,baseline_sha256:value.sha256,current_sha256:current.functions[name]?.sha256,exact_AST_token_preserved:value.sha256===current.functions[name]?.sha256}))
 const row={path:relative,baseline_sha256:hash(before),candidate_sha256:hash(after),functions,baseline_assertion_calls:mapping.length,exact_preserved_assertion_calls:mapping.filter(x=>x.status==='exact_AST_token_preserved').length,assertion_mapping:mapping}
 if(baseline.fixture) {
  row.fixture_AST_tokens_unchanged=tokens(baseline.fixture)===tokens(current.fixture)
  const serialized=vm.runInNewContext('JSON.stringify('+baseline.fixture+')',Object.create(null))
  row.fixture_identity_sha256=hash(serialized)
  row.fixture_ids=JSON.parse(serialized).map(f=>f.id)
 }
 rows.push(row)
}
await writeFile(path.join(out,'original-assertion-preservation-r001.json'),JSON.stringify({method:'TypeScript AST scanner tokens exclude whitespace and comments; exact preservation is mechanical identity evidence; changed assertions require semantic mapping',rows},null,2)+'\n')
for(const row of rows) console.log(JSON.stringify({path:row.path,baseline_assertions:row.baseline_assertion_calls,preserved:row.exact_preserved_assertion_calls,changed:row.assertion_mapping.filter(x=>x.status!=='exact_AST_token_preserved'),fixture_AST_tokens_unchanged:row.fixture_AST_tokens_unchanged,fixture_identity_sha256:row.fixture_identity_sha256,unchanged_functions:row.functions.filter(x=>x.exact_AST_token_preserved).map(x=>x.name)}))
