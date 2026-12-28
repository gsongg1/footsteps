import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {plan} from '../skills/footsteps/scripts/discovery.mjs'
import {search} from '../skills/footsteps/scripts/search.mjs'

const goal={sourceHosts:['example.org'],intent:'path',mode:'web',school:'UBC',schoolAliases:['University of British Columbia'],
  companies:['Cedar AI'],roles:['Data Engineer','Product Manager'],topics:['Biology','Product management']}
const cli=(input,...args)=>JSON.parse(execFileSync(process.execPath,['skills/footsteps/scripts/run.mjs',...args],{input:JSON.stringify(input)}))

test('path discovery covers each employer without leaking personal context or requiring a job title',()=>{
  const input={...goal,companies:['Cedar AI','Lake','lake'],directories:{Lake:'lake.example.org/team'},name:'Private Name'}
  const {discovery,followUp}=cli(input,'plan')
  assert.equal(discovery.length,2)
  assert.match(discovery[0],/Cedar AI.*UBC/)
  assert.match(discovery[1],/site:lake.example.org\/team.*University of British Columbia/)
  assert.ok(followUp.some(q=>q.includes('Cedar AI') && q.includes('University of British Columbia')))
  const all=[...discovery,...followUp]
  assert.equal(new Set(all).size,all.length)
  for (const q of all) {
    assert.doesNotMatch(q,/undefined|null|product|data engineer|biology|private name/i)
    assert.match(q,/UBC|University of British Columbia/)
  }
  for (const bad of [{intent:'role'},{intent:'typo'},{target:'PM'},{targetVariants:['PM']}]) {
    assert.throws(()=>plan({...input,...bad}))
  }
})

const work='https://example.org/team'
const school='https://example.org/alumni'
const bio='https://example.org/projects'
const record=(id,title='Research Lead')=>({id,name:'Fictional '+id,
  education:[{school:'UBC',source:school}],
  experience:[{title,company:'Cedar AI',current:true,endDate:null,source:work}]})
const tissue={topic:'Biology',detail:'Built a tissue imaging pipeline',source:bio}
const product={topic:'Product management',detail:'Led an API product team',source:work}

test('the same pool produces different role and path answers with honest evidence',()=>{
  const pm=record('a','Product Manager')
  const scientist={...record('b'),connections:[tissue]}
  const people=[pm,scientist]
  const role=cli({...goal,people,intent:'role',target:'Product Manager',schoolOnly:true})
  assert.deepEqual(role.matches.map(m=>m.id),['a'])
  const path=cli({...goal,people})
  assert.deepEqual(path.matches.map(m=>m.id),['b'])
  const [match]=path.matches
  assert.equal(match.count,0)
  assert.equal(match.basis,'background')
  assert.deepEqual(match.connections,[tissue])
  assert.ok(match.sources.includes(bio))
  assert.match(match.question,/biology/i)
  assert.equal(path.coverage.noOverlap,1)
  assert.equal(path.coverage.eligible,1)
})

test('a dated sequence beats a single role, then distinct supported topics break ties',()=>{
  const dated=record('z')
  dated.experience[0].startDate='2024'
  dated.experience.push({title:'Data Engineer',source:bio,startDate:'2018',endDate:'2020'},
    {title:'Product Manager',source:bio,startDate:'2021',endDate:'2023'})
  const single=structuredClone(dated)
  single.id='y'
  single.experience.pop()
  const one={...record('a'),connections:[product,product,{...product,source:bio}]}
  const both={...record('b'),connections:[product,tissue]}
  const people=[one,both,single,dated]
  const r=search({...goal,people})
  assert.deepEqual(r.matches.map(m=>[m.id,m.basis]),[['z','sequence'],['y','role'],['b','background']])
  assert.deepEqual(r.matches[2].connections,[tissue,product])
  assert.deepEqual(search({...goal,people:[...people].reverse()}),r)
  const reranked=search({...goal,roles:['Editor'],topics:['Product management'],people})
  assert.deepEqual(reranked.matches.map(m=>m.id),['a','b'])
  assert.equal(reranked.matches[0].connections.length,1)
})

test('unverified, generic, unrelated or conflicting leads never fill a path shortlist',()=>{
  const good={...record('b'),connections:[tissue]}
  const invalid=[{topic:'Biology',source:bio}, {...tissue,source:undefined},{...tissue,source:'https://www.linkedin.com/in/example'},
    {...tissue,topic:'Cooking'},{...tissue,topic:'UBC'},{...tissue,topic:'Cedar AI'}]
  const people=[{...record('a'),connections:invalid},{...good,id:'self',self:true},
    {...good,id:'conflict',conflict:true},{...good,id:'no school',education:[]},
    {...good,id:'elsewhere',education:[{school:'Other',source:school}]},
    ...[{title:''},{current:false},{company:'Another'},{source:null}].map((overrides,i)=>(
      {...good,id:'job'+i,experience:[{...good.experience[0],...overrides}]}))]
  const r=search({...goal,topics:[...goal.topics,'UBC','Cedar AI'],people})
  assert.equal(r.group,'none')
  assert.deepEqual(r.matches,[])
  assert.equal(r.otherSchoolQueries,undefined)
  assert.equal(search({...goal,people:[...people,good],incomplete:true}).matches[0].id,'b')
})

test('a background alone works for a new graduate and ambiguous mode changes fail closed',()=>{
  const input={...goal,roles:[],people:[{...record('b'),connections:[tissue]}]}
  assert.equal(search(input).matches[0].basis,'background')
  for(const bad of [{intent:'unknown'},{intent:'role'},{topics:[]},{target:'PM'},{topics:'Biology'}]){
    assert.throws(()=>search({...input,...bad}))
  }
})

test('the offline path demo explains why a different title is relevant',()=>{
  const result=cli({},'path-demo')
  assert.equal(result.fictional,true)
  assert.deepEqual(result.matches.map(m=>m.basis),['sequence','background'])
  assert.deepEqual(result.matches.map(m=>m.count),[2,0])
  assert.equal(result.matches[1].connections.length,1)
})

test('a requested public field can narrow discovery without sending the comparison history',()=>{
  const request={...goal,publicFocus:'bioinformatics',roles:['Private job']}
  const result=plan(request)
  assert.match(result.discovery[0],/bioinformatics/)
  assert.ok(result.followUp.some(q=>!q.includes('bioinformatics')))
  assert.ok(result.followUp.some(q=>q.includes('bioinformatics')&&q.includes('University of British Columbia')))
  assert.doesNotMatch(JSON.stringify(result),/Private job|Product management/)
  assert.throws(()=>plan({...request,publicFocus:['tag1','tag2']}))
})
