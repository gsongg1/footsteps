import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cases,exercise,score,promptFor} from './benchmark/compare.mjs'

test('each held-out destination gets a role and a path request with bounded, distinct queries',()=>{
  assert.equal(cases.length,50)
  assert.equal(new Set(cases.map(promptFor)).size,50)
  assert.equal(cases.filter(x=>x.intent==='path').length,25)
  for(const input of cases){
    const queries=exercise(input)
    assert.ok(queries.length<=8 && queries.length>=3)
    assert.equal(new Set(queries.map(q=>q.toLowerCase())).size,queries.length)
  }
})

test('paired scoring retains misses and never reports a result for a missing comparison or denominator',()=>{
  const hit={returned:2,verified:2,overlap:1,incorrect:0,seconds:21}
  const miss={returned:0,verified:0,overlap:0,incorrect:0}
  const one={id:1,footsteps:hit,chatgpt:miss}
  assert.equal(score([one]).lift,null)
  assert.equal(score([one]).complete,false)
  const r=score([one,{id:3,footsteps:miss,chatgpt:{...hit,verified:1,incorrect:1}}])
  assert.equal(r.footsteps.coverage,0.5)
  assert.equal(r.footsteps.overlap,0.5)
  assert.equal(r.chatgpt.incorrect,0.5)
  assert.equal(r.lift,1)
  assert.throws(()=>score([one,one]))
  assert.throws(()=>score([{...one,chatgpt:undefined}]))
  assert.throws(()=>score([{...one,id:2}]))
  assert.throws(()=>score([{...one,footsteps:{...hit,verified:3}}]))
})

import {execFileSync} from 'node:child_process'

test('one upload covers the exact prompts and separates related searches',()=>{
  const text=execFileSync(process.execPath,['tests/benchmark/run.mjs','pack'],{encoding:'utf8'})
  const batches=text.split(/^## Batch \d+$/m).slice(1)
  assert.equal(batches.length,10)
  const prompts=batches.flatMap(batch=>{
    const rows=batch.trim().split(/\n\n/)
    assert.equal(rows.length,5)
    assert.equal(new Set(rows.map(line=>cases[parseInt(line)-1].school)).size,5)
    return rows
  })
  assert.deepEqual(prompts.sort(),cases.map((goal,index)=>(index+1)+' '+promptFor(goal)).sort())
})

test('resume skips completed misses and retains partial, missing and unsourced cases',()=>{
  const rows=[
    {id:1,status:'complete',people:[]},
    {id:2,status:'partial',people:[]},
    {id:3,status:'complete',people:[{name:'Uncited'}]},
    {id:4,status:'complete',people:[{name:'Person',title:'Role',employer:'Studio',school:'College',
      evidence:[{claim:'Bio',url:'https://example.org/bio'}],gap:'Unknown',overlap:'Unknown',question:'Why?'}]}
  ]
  const pack=execFileSync(process.execPath,['tests/benchmark/run.mjs','resume'],{input:JSON.stringify(rows),encoding:'utf8'})
  const ids=pack.split('\n').filter(l=>/^\d+ /.test(l)).map(line=>parseInt(line)).sort((a,b)=>a-b)
  assert.equal(ids.length,48)
  assert.deepEqual(ids.slice(0,3),[2,3,5])
  assert.doesNotMatch(pack,/Uncited|example.org\/bio.*Why\?/)
})

test('the assisted replay checks all budgets and separates dated paths from role eligibility',()=>{
  const result=JSON.parse(execFileSync(process.execPath,['tests/benchmark/run.mjs','replay'],{encoding:'utf8'}))
  assert.equal(result.cases,50)
  assert.equal(result.webSearches,0)
  assert.equal(result.slots,223)
  assert.equal(result.ceiling,227)
  assert.deepEqual(result.path,{originalChat:1,originalSkill:2,chat:3,skill:8,shared:8,chatCases:2,skillCases:7})
  assert.deepEqual(result.role,{originalChat:25,originalSkill:27,chat:25,skill:32,shared:3,chatCases:15,skillCases:15})
})
