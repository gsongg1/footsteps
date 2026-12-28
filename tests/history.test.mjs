import {test} from 'node:test'
import assert from 'node:assert/strict'
import {search} from '../skills/footsteps/scripts/search.mjs'
import {next} from '../skills/footsteps/scripts/next.mjs'
const goal={sourceHosts:['example.org'],intent:'path',school:'Harbour',companies:['Cedar'],roles:['Research Assistant','Engineer'],mode:'web'}
const source='https://example.org/cv'
const job=(title,startDate,endDate)=>({title,startDate,endDate,source})
const person=(id,...past)=>({id,name:'Example '+id,education:[{school:goal.school,source}],
  experience:[{...job('Scientist','2024-02',null),company:'Cedar'},...past]})
const ra=job('Research Assistant','2016','2020')
const intern=job('Engineering Intern','2018-05','2018-09')
const engineer=job('Engineer','2021','2023')
const run=(...people)=>search({...goal,people}).matches

test('a contained internship preserves a dated appointment but cannot supply a second step',()=>{
  const [one]=run(person('a',ra,intern))
  assert.equal(one.basis,'role')
  assert.deepEqual(one.prior,['Research Assistant'])
  assert.equal(one.count,1)
  assert.equal(run(person('a',ra,{...intern,endDate:'2021'}))[0].count,0)
  assert.equal(run(person('a',ra,{...intern,title:'Engineer'}))[0].count,0)
  const [sequence]=run(person('a',ra,intern,engineer))
  assert.equal(sequence.count,2)
  assert.equal(sequence.direct,0)
})

test('partial evidence needs an explicit prior job or a shared boundary month, never upgrades to a sequence',()=>{
  const partial=person('a',{title:'Engineer',previous:true,source:'https://example.org/work'})
  const boundary=person('b',job('Engineer','2022','2024-02'))
  const matches=run(partial,boundary,person('z',ra))
  assert.deepEqual(matches.map(m=>[m.basis,m.count]),[['role',1],['partial',0],['partial',0]])
  assert.equal(matches[1].partial.reason,'missing dates')
  assert.ok(matches[1].sources.includes('https://example.org/work'))
  assert.equal(matches[2].partial.reason,'same month')
  assert.match(matches[1].question,/Engineer/)
  assert.deepEqual(run(person('x',{title:'Engineer',source}),person('y',{title:'Engineer',previous:true}),
    person('z',job('Engineer','2022','2024-03'))),[])
  const req={...goal,people:[partial],want:1,tried:['"at Cedar" "Harbour"']}
  assert.equal(next(req).strategy,'history')
  assert.equal(search({...req,requireDated:true}).matches.length,0)
})

test('searches from a public focus back to a dated CV, keeping private history local',()=>{
  const planner=(extra={})=>{
    const tried=[],steps=[]
    while(tried.length<5) {
      const step=next({...goal,...extra,tried})
      if(step.stop)break
      steps.push(step)
      tried.push(step.query)
    }
    return steps
  }
  const steps=planner({publicFocus:'Robotics'})
  assert.match(steps[1].query,/^"Robotics" "Harbour" "Cedar".*CV.*resume/)
  assert.ok(steps.some(s=>s.query.includes('present')))
  assert.doesNotMatch(JSON.stringify(steps),/Research Assistant|Engineer/)
  const defaults=planner()
  assert.match(defaults[1].query,/CV.*resume/)
  assert.doesNotMatch(JSON.stringify(defaults),/Research Assistant|Engineer/)
  const step=next({...goal,people:[person('a')],tried:[defaults[0].query]})
  assert.match(step.query,/Harbour.*Cedar.*CV.*resume/)
  assert.doesNotMatch(step.query,/Example a/)
  assert.equal(next({...goal,tried:[defaults[0].query],people:[person('a',ra)],want:1}).stop,'enough')
})

test('two approved terms take separate queries, with an early stop and a hard budget',()=>{
  const input={...goal,publicSteps:['Analyst','Writer'],limit:6}
  const tried=[]
  for(let i=0;i<6;i++)tried.push(next({...input,tried}).query)
  assert.match(tried[1],/^"Analyst".*CV/)
  assert.match(tried[5],/^"Writer".*present/)
  for(const q of tried) assert.doesNotMatch(q,/Analyst.*Writer|Writer.*Analyst|Research Assistant|Engineer/)
  assert.equal(next({...input,tried}).stop,'budget')
  assert.equal(next({...input,tried:tried.slice(0,1),want:1,people:[person('a',ra)]}).stop,'enough')
  for(const bad of ['Analyst',[],['A','B','C'],['a@b.com'],['https://example.org']])
    assert.throws(()=>next({...input,publicSteps:bad}))
})

test('concurrent past jobs can explain a connection without producing an ordered match',()=>{
  const record=person('a',ra,job('Engineer','2019','2022'))
  const [m]=run(record)
  assert.equal(m.basis,'partial')
  assert.equal(m.partial.reason,'concurrent roles')
  assert.equal(m.count,0)
  assert.equal(search({...goal,people:[record],requireDated:true}).matches.length,0)
  assert.deepEqual(run(person('b',job('Engineer','2022','2024-03'))),[])
})

test('multiple people at one employer share a single history lookup',()=>{
  const people=['a','b','c','d'].map(id=>person(id))
  const input={...goal,people,tried:['"at Cedar" "Harbour"']}
  const step=next(input)
  assert.equal(step.strategy,'history')
  input.tried.push(step.query)
  assert.equal(next(input).strategy,'timeline')
  assert.equal(next({...input,dry:2}).stop,'stalled')
})

test('partial results keep looking for dates until the evidence or stop rule is met',()=>{
  const input={...goal,people:[person('a',{title:'Engineer',previous:true,source})],
    want:1,tried:['"at Cedar" "Harbour"']}
  input.tried.push(next(input).query)
  assert.equal(next(input).strategy,'timeline')
})

test('quick mode budgets extra employers, respects explicit limits and prioritizes dated sources',()=>{
  function queue(opts) {
    const tried=[]
    while(tried.length<10) {
      const step=next({...goal,quick:true,...opts,tried})
      if(step.stop) return tried
      tried.push(step.query)
    }
    assert.fail('Quick search exceeded its ceiling')
  }
  assert.equal(queue({intent:'role',target:'Engineer'}).length,4)
  assert.equal(queue({}).length,5)
  assert.equal(queue({limit:2}).length,2)
  const academic=queue({companies:['University of Glasgow'],publicSteps:['Postdoctoral Fellow']})
  assert.equal(academic.length,6)
  assert.match(academic[2],/site:gla.ac.uk.*filetype:pdf/)
  assert.equal(queue({companies:['One','Two','Three']}).length,8)
})
