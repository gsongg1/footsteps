import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {schoolFor} from '../skills/footsteps/scripts/catalog.mjs'
import {brief,compare} from '../skills/footsteps/scripts/trial.mjs'
import {publicPlan} from '../skills/footsteps/scripts/sources.mjs'
import {cases,tasks,focused} from './directories/plan.mjs'
import {summarize,results} from './directories/replay.mjs'

const goal={school:'UBC',companies:['Meta'],target:'Engineer',roles:['Analyst']}
const trial={...goal,includeDirectories:true}

test('directories are opt-in, scoped to the original institutions and never inferred from records',()=>{
  const plan=brief(trial)
  assert.deepEqual(plan.directoryHosts,['ai.meta.com','www.sauder.ubc.ca','www.cs.ubc.ca'])
  assert.deepEqual(publicPlan(trial),publicPlan(goal))
  assert.deepEqual(brief(goal).hosts,publicPlan(goal).hosts)
  assert.deepEqual(brief({...trial,includeDirectories:'true'}),brief(goal))
  assert.deepEqual(brief({...trial,people:[{sourceHosts:['example.org']}],directoryHosts:['example.org']}),plan)
  assert.deepEqual(brief({...trial,school:'Unknown'}).directoryHosts,['ai.meta.com'])
  assert.ok(!brief({...trial,companies:['Google DeepMind']}).hosts.includes('research.google'))
  assert.throws(()=>brief({...trial,sourceHosts:['*.ubc.ca']}))
  assert.throws(()=>brief({...trial,sourceHosts:Array.from({length:10},(_,i)=>i+'.example.org')}))
})
test('only exact directory evidence survives trial scoring',()=>{
  const person=source=>({id:'p',name:'Example',education:[{school:'UBC',source}],
    experience:[{title:'Engineer',company:'Meta',current:true,endDate:null,source:'https://ai.meta.com/people/example'}]})
  const url='https://www.cs.ubc.ca/alumni/example'
  assert.equal(compare(goal,[person(url)]).matches.length,0)
  assert.equal(compare(trial,[person(url)]).matches.length,1)
  for(const bad of [url+'?token=1',url+'#read','https://cs.ubc.ca/x','https://www.cs.ubc.ca.example.org/x',
    'https://www.cs.cmu.edu/x','https://www.cs.ubc.ca@other.example/x']){
    assert.equal(compare(trial,[person(bad)]).matches.length,0)
  }
})
test('fresh pairs, constrained two-query plans and no credit for partial careers',()=>{
  const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)))
  const key=([school,company])=>schoolFor({school})[0]+' | '+company
  const prior=[...read('benchmark/cases.json'),...read('holdout/cases.json'),...read('three-way/cases.json'),
    ...read('discovery-cases.json').map(x=>[x.school,x.companies[0]])].map(key)
  assert.equal(new Set(cases.map(key)).size,12)
  for(const row of cases)assert.ok(!prior.includes(key(row)))
  for(const t of tasks){
    assert.equal(new Set(t.queries).size,2)
    const plans=focused(t)
    assert.equal(new Set(plans.map(x=>x.host)).size,2)
    assert.ok(plans.every(({host,q})=>t.expanded.includes(host)&&q.startsWith('site:'+host+' ')))
  }
  assert.equal(new Set(results.records.flatMap(r=>[...r.base,...r.expanded,...r.focused])).size,results.verdicts.length)
  assert.deepEqual(summarize().map(r=>[r.role,r.path,r.partial]),[
    [[],[],[17]],[[6,9],[],[17]],[[2,6,7,8,9,11,12],[],[]]
  ])
})
