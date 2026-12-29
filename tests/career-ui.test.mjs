import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import {build} from '../career-ui/build.mjs'

const html=build()
const code=html.match(/<script>([\s\S]+?)<\/script>/)[1]
// Exercise the bundled engine before the first DOM call.
const model=code.split('const $=id=>')[0]
const {sample,analyze,advice,parseHistory,restore,projectFile}=vm.runInNewContext(
  model+'\n;({sample,analyze,advice,parseHistory,restore,projectFile})')

test('offline file is reproducible, parses and pins its inline assets',()=>{
  assert.equal(build(),html)
  new vm.Script(code)
  assert.match(html,/default-src 'none'/)
  assert.match(html,/connect-src 'none'/)
  assert.doesNotMatch(code,/fetch\(|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|indexedDB/)
  for(const tag of ['script','style']){
    const body=html.split('<'+tag+'>')[1].split('</'+tag+'>')[0]
    const hash=createHash('sha256').update(body).digest('base64')
    assert.ok(html.includes(tag+"-src 'sha256-"+hash+"'"))
  }
})

test('fictional overview traces the suggested exercise to an actual match',()=>{
  const r=analyze(sample())
  assert.equal(r.paths.length,7)
  assert.equal(r.coverage.unique,8)
  assert.equal(r.closest.join(','),'P1,P3')
  assert.equal(r.coverage.uncertain[0].id,'P8')
  const a=advice(r)
  assert.equal(a.title,'Run a model evaluation')
  assert.match(a.why,/5 of 7/)
  assert.ok(r.closest.includes(a.id))
  assert.equal(a.steps.length,3)
})

test('the selected topic and self assessment change the suggested task',()=>{
  const d=sample()
  d.confirmedGaps=[]
  d.demonstrated.push('Model evaluations')
  assert.match(advice(analyze(d)).title,/Check.*pricing/)
  assert.match(advice(analyze(d),'Product analytics').title,/Show your work/)
  d.confirmedGaps.push('Pricing research')
  assert.equal(advice(analyze(d)).title,'Compare three pricing plans')
})

test('paste accepts mixed date precision, deduplicates topics and flags a bad line',()=>{
  const jobs=parseHistory('2021-01 – 2022-10 Analyst | SQL, sql\n2023 to 2024 Lead')
  assert.equal(jobs.length,2)
  assert.equal(jobs[0].topics.length,1)
  assert.throws(()=>parseHistory('2020-2021 Analyst\n2022-15 – 2024 Lead'),/line 2/)
  assert.throws(()=>parseHistory('2021–2023 <b>Analyst<\/b>'))
})

test('incomplete timelines are editable but never drive recommendations',()=>{
  const d=sample()
  d.people=d.people.slice(-1)
  assert.equal(advice(analyze(d)),null)
  const {data}=restore(projectFile(d,'',[]))
  data.people[0].experience[1].endDate='2024-01'
  data.people[0].experience[0].startDate='2024-02'
  assert.match(advice(analyze(data)).why,/only complete profile/)
})

test('a saved project retains the plan selection, checklist and all path counts',()=>{
  const d=sample()
  const next=restore(projectFile(d,'Customer interviews',new Set([0,2])))
  assert.equal(next.focus,'Customer interviews')
  assert.equal(next.completed.join(','),'0,2')
  assert.deepEqual(analyze(next.data),analyze(d))
})

test('rejects changed formats, invalid profiles, unsafe labels and invalid progress',()=>{
  for(const alter of [d=>d.format='x',d=>d.people[0].experience[0].current=false,
      d=>d.people[1].id='P1',d=>d.target='<img>',d=>d.focus='No match',
      d=>d.completed=[3],d=>d.people[0].experience[1].topics='SQL']){
    const d=JSON.parse(projectFile(sample(),'',[]))
    alter(d)
    assert.throws(()=>restore(JSON.stringify(d)))
  }
})
