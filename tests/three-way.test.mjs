import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {brief,compare} from '../skills/footsteps/scripts/trial.mjs'
import {arms,cases,runs,summarize,goalFor} from './three-way/replay.mjs'
import {selectPages,permitted} from './three-way/reader.mjs'

const cli=(cmd,data)=>JSON.parse(execFileSync(process.execPath,['skills/footsteps/scripts/run.mjs',cmd],
  {input:JSON.stringify(data)}))
const goal=goalFor(5)
const source='https://research.nvidia.com/person/example'
const person={id:'p',name:'Example',education:[{school:goal.school,source}],
  experience:[{title:'Senior Research Scientist',company:'NVIDIA',current:true,endDate:null,source}]}

test('public brief withholds private context and source text',()=>{
  const path=goalFor(30)
  const plan=cli('brief',{...path,topics:['Private field'],people:[person],roles:['Private role'],name:'Secret'})
  assert.deepEqual(plan.priorTerms,path.publicSteps)
  assert.doesNotMatch(JSON.stringify(plan),/Private|Secret|Example|Senior/)
  assert.deepEqual(brief({...path,publicSteps:undefined}).priorTerms,[])
  assert.ok(brief({...goal,school:'Unknown',companies:['Unknown']}).stop)
  assert.throws(()=>brief({...path,publicSteps:['contact@example.org']}))
})

test('only requested families permit seniority variants and their actual titles are preserved',()=>{
  const family={...goal,targetVariants:[]}
  const run=changes=>compare({...family,...changes},[person])
  assert.equal(run({roleFamily:false}).matches.length,0)
  assert.equal(run({exactTitle:true}).matches.length,0)
  assert.equal(run({target:'Junior Research Scientist'}).matches.length,0)
  assert.equal(run({target:'Research Engineer'}).matches.length,0)
  const result=cli('trial',{goal:family,people:[person]})
  assert.equal(result.matches[0].title,'Senior Research Scientist')
  assert.match(result.matches[0].question,/NVIDIA/)
  assert.equal(compare(family,[{...person,education:[{school:goal.school,source:'https://unapproved.example/a'}]}]).matches.length,0)
})

test('trial distinguishes supported topics, undated prior roles and dated shared roles',()=>{
  const path=goalFor(30)
  const past={title:path.roles[0],previous:true,source}
  const withPast={...person,experience:[...person.experience,past]}
  assert.equal(compare(path,[withPast]).matches.length,0)
  assert.equal(compare({...path,requireDated:false},[withPast]).matches[0].basis,'partial')
  const detail={topic:'Design',detail:'Designed a circuit',source}
  const background=compare({...path,requireDated:false,topics:['Design']},[{...person,connections:[detail]}])
  assert.equal(background.matches[0].basis,'background')
  const full={...person,experience:[{...person.experience[0],startDate:'2024'},{...past,startDate:'2018',endDate:'2020'}]}
  const match=compare(path,[full]).matches[0]
  assert.equal(match.basis,'role')
  assert.match(match.question,/Research Assistant/)
})

test('page selection avoids repeats and uses at most two URLs',()=>{
  const hosts=['example.org']
  assert.ok(permitted(hosts,'https://example.org/people/one'))
  for(const url of ['https://off.example.org/one','https://example.org/one.pdf','https://example.org/a?b','http://example.org'])
    assert.ok(!permitted(hosts,url))
  const item=n=>({url:'https://example.org/people/'+n,title:'Title',excerpt:'bio',pos:n})
  assert.deepEqual(selectPages({school:'A',company:'B',term:'C'},[[item(1),item(2),item(3)],[item(1)]]),
    [item(1).url,item(2).url])
})

test('new pairs, common official sources, complete budgets and strict gate',()=>{
  const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)))
  const old=[...read('benchmark/cases.json'),...read('holdout/cases.json'),
    ...read('discovery-cases.json').map(o=>[o.school,o.companies[0]])]
  const keys=cases.map(row=>JSON.stringify(row.slice(0,2)))
  assert.equal(new Set(keys).size,25)
  for(const row of old)assert.ok(!keys.includes(JSON.stringify(row.slice(0,2))))
  const seen=new Map()
  for(const row of runs)for(const arm of arms){
    const {hosts}=brief(goalFor(row.id))
    for(const p of row[arm].pages){
      assert.ok(hosts.includes(p.host))
      const k=row.id+'-'+p.page
      if(seen.has(k))assert.deepEqual(p,seen.get(k))
      seen.set(k,p)
    }
  }
  assert.equal(seen.size,101)
  const result=summarize(runs)
  assert.deepEqual(result.scores.map(s=>[s.searches,s.opens,s.current,s.dated]),[[100,45,11,0],[100,43,8,0],[100,44,9,0]])
  assert.equal(result.needed,14)
  assert.equal(result.met,false)
  assert.throws(()=>summarize(runs.slice(1)))
  const excess=structuredClone(runs)
  excess[0].simplified.searches.push('extra')
  assert.throws(()=>summarize(excess))
})
