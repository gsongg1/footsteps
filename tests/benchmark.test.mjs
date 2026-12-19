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
