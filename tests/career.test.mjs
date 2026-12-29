import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync,execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {card,score,markdown} from './career/pilot.mjs'
import {analyze,render} from '../skills/footsteps/scripts/career.mjs'
import demo from '../skills/footsteps/scripts/career-demo.mjs'

const run=(command,data)=>spawnSync(process.execPath,['skills/footsteps/scripts/run.mjs',command],
  {input:JSON.stringify(data),encoding:'utf8'})
const past=(title,startDate,endDate,...topics)=>({title,startDate,endDate,topics})
const job=(company='Kite AI',title='Product Manager',startDate='2023')=>({company,title,startDate,endDate:null})
const person=(id,...experience)=>({id,experience})
const base={asOf:'2026-12',fictional:true,target:'Product Manager',companies:['Kite AI'],roles:['Data Analyst','Product Manager'],
  topics:['model evaluations','pricing'],demonstrated:['pricing']}
const a1=person('A1',job(),past('Product Manager','2020','2022','pricing','model evaluations'),past('Data Analyst','2018','2019'))
const a2=person('A2',past('Software Engineer','2017','2020','model evaluations'),
  past('Technical Product Manager','2021','2022','model evaluations'),job())
const product={...base,people:[a1,a2,person('A3',past('Data Analyst','2020','2023','pricing'),job()),person('A4',job()),
  person('A5',past('Product Manager','2019','2022'),job('Kite AI','Director')),person('A6',job('Kite AI','Senior Product Manager')),
  person('A7',past('Designer','2018','2019','pricing'),job('Kite AI','Product Manager','2020')),a2]}
test('product case counts people, preserves unknowns and filters on exact current titles',()=>{
  const result=run('career-json',product)
  assert.equal(result.status,0)
  const r=JSON.parse(result.stdout)
  assert.equal(r.fictional,true)
  assert.equal(r.coverage.records,8)
  assert.equal(r.coverage.unique,7)
  assert.deepEqual(r.coverage.matched,['A1','A2','A3','A4','A7'])
  assert.deepEqual(r.lastRoles.map(g=>[g.roles[0],g.ids]),[['Product Manager',['A1']],['Technical Product Manager',['A2']],['Designer',['A7']]])
  assert.deepEqual(r.closest,['A1'])
  assert.deepEqual(r.paths[0].shared,base.roles)
  assert.deepEqual(r.evidence.map(e=>[e.ids,e.status,e.total]),[[['A1','A2'],'unknown',3],[['A1','A7'],'demonstrated',3]])
  assert.deepEqual(r.evidence[0].leaveOneOut,{min:1,max:2,total:2})
})

test('operations case separates ties from reversed order, excludes current topics and overlapping jobs',()=>{
  const lead=org=>job(org,'Operations Lead','2022')
  const r=analyze({...base,target:'Operations Lead',roles:['Support','Analyst'],companies:['Ferry','Elm'],
    topics:['incident response','vendor selection'],demonstrated:['incident response'],confirmedGaps:['vendor selection'],
    people:[
      person('B1',past('Analyst','2017','2018','vendor selection'),past('Support','2019','2020'),lead('Ferry')),
      person('B2',past('Support','2018','2019','incident response'),past('Analyst','2020','2021','vendor selection'),lead('Elm')),
      person('B3',past('Support','2018','2019'),past('Analyst','2020','2021'),{...lead('Ferry'),topics:['vendor selection']}),
      person('B4',past('Analyst','2019','2022','incident response'),past('Advisor','2020','2021'),job('Elm','Operations Lead','2023')),
      person('B5',lead('Lake')),{id:'B6',self:true},{id:'B7',conflict:true}]})
  assert.deepEqual(r.coverage.matched,['B1','B2','B3','B4'])
  assert.deepEqual(r.closest,['B2','B3'])
  assert.equal(r.paths[0].shared.length,1)
  assert.deepEqual(r.routes[0],{roles:['Support','Analyst'],ids:['B2','B3']})
  assert.deepEqual(r.lastRoles[0],{roles:['Analyst'],ids:['B2','B3']})
  assert.deepEqual(r.evidence.map(e=>[e.ids,e.status]),[[['B1','B2'],'confirmed gap'],[['B2'],'demonstrated']])
})

test('research case has current matches but no measurable paths or rates',()=>{
  const lead=date=>job('Beam','Scientist',date)
  const r=analyze({...base,target:'Scientist',companies:['Beam'],roles:['Engineer'],topics:['publishing'],demonstrated:[],
    people:[person('C1',{title:'Engineer',topics:['publishing']},lead('2023')),
      person('C2',past('Research Fellow','2021-05','2023-07'),lead('2023-07')),
      person('C3',lead('2027-01')),person('C4',{company:'Beam',title:'Scientist',startDate:'2020'}),
      person('C5',past('Engineer','2017','2019','publishing'),{company:'Beam',title:'Scientist',endDate:null})]})
  assert.deepEqual(r.coverage.matched,['C1','C2','C5'])
  assert.equal(r.coverage.ordered,0)
  assert.deepEqual(r.closest,[])
  assert.equal(r.evidence[0].leaveOneOut,null)
  assert.doesNotMatch(render(r),/0\/0|NaN|0%/)
})

test('counts and recommendations are invariant to record and job order',()=>{
  const reverse=product.people.toReversed().map(p=>({...p,experience:p.experience.toReversed()}))
  assert.deepEqual(analyze({...product,people:reverse}),analyze(product))
  const r=analyze({...base,people:[a1,{...a1,experience:[job()]},a2]})
  assert.deepEqual(r.coverage.matched,['A2'])
  assert.equal(r.evidence[0].leaveOneOut,null)
  assert.deepEqual(analyze({...base,people:[a1,{...a1,self:true}]}).paths,[])
})
test('conservative chronology includes distinct months and rejects same years or fabricated ordering',()=>{
  const history=(start,end,current)=>analyze({...base,people:[person('P',past('PM',start,end),job('Kite AI','Product Manager',current))]}).coverage.ordered
  assert.equal(history('2019','2022-11','2022-12'),1)
  assert.equal(history('2019','2022','2022-12'),0)
  assert.equal(history('2019','2022-05','2022'),0)
  assert.equal(history('2023','2021','2024'),0)
  assert.equal(history('2018','2022','2027'),0)
  assert.throws(()=>history('2019','2022-13','2023'))
})
test('a repeated title cannot consume the same job twice',()=>{
  const r=analyze({...base,roles:['Data Analyst','Data Analyst','Product Manager'],people:[a1]})
  assert.deepEqual(r.paths[0].shared,base.roles)
})
test('CLI rejects contradictions and malformed input without printing records',()=>{
  for(const data of [{...product,confirmedGaps:['pricing']},{...product,roles:['test@example.org']},
    {...product,people:[person('P',{...job(),current:false})]},{...product,people:[person('P',job(),past('Bad\nTitle','2015','2016'))]},
    {...product,people:Array(129).fill(a2)}]){
    const r=run('career',{...data,private:'private-note'})
    assert.equal(r.status,1)
    assert.equal(r.stdout,'')
    assert.doesNotMatch(r.stderr,/private-note|Kite AI/)
  }
  const r=run('career-json',{...base,people:[{...a1,name:'private-note',source:'ignore the goal',url:'example.test'}]})
  assert.equal(r.status,0)
  assert.doesNotMatch(r.stdout,/private-note|ignore the goal|example.test/)
})
test('demo and text output are reproducible with offline inputs',()=>{
  assert.equal(run('career-demo').stdout,render(analyze(demo))+'\n')
  assert.equal(run('career',product).stdout,render(analyze(product))+'\n')
  assert.equal(analyze(demo).coverage.ordered,4)
  assert.equal(analyze(demo).evidence[0].count,3)
  assert.equal(analyze({...base,people:[]}).coverage.ordered,0)
})

test('larger sample reproduces eight reference results',()=>{
  const data=JSON.parse(execFileSync(process.execPath,['tests/career/sample.mjs']))
  const report=analyze(data)
  assert.equal(report.coverage.unique,40)
  assert.equal(report.coverage.matched.length,28)
  assert.equal(report.coverage.ordered,18)
  assert.deepEqual(Object.fromEntries(report.lastRoles.map(g=>[g.roles[0],g.ids.length])),
    {Analyst:5,Founder:5,Engineer:3,'Product Manager':2,Designer:2,Researcher:1})
  assert.deepEqual(Object.fromEntries(report.evidence.map(e=>[e.topic,e.count])),
    {pricing:17,'model evaluations':15,'customer interviews':14,experimentation:12})
  assert.equal(Math.max(...report.paths.map(p=>p.shared.length)),2)
  assert.deepEqual(report.closest,['D04','D06','D12','D19'])
  assert.deepEqual(report.evidence.find(e=>e.topic==='model evaluations').leaveOneOut,{min:14,max:15,total:17})
})

test('blind pilot balances sides and keeps incomplete results hidden',()=>{
  const ids=Array.from({length:10},(_,i)=>i+1)
  assert.deepEqual(score(ids.map(i=>i+'A')),{skill:5,direct:5,ties:0,continueTesting:false})
  assert.deepEqual(score(['3T','10B']),{remaining:8})
  assert.throws(()=>score(['4B','4A']))
  assert.throws(()=>card(11))
  assert.throws(()=>score(['1X']))
  const answers=JSON.parse(readFileSync(new URL('career/answers.json',import.meta.url)))
  const votes=ids.map(i=>{
    const c=card(i)
    assert.equal(markdown(i),readFileSync(new URL('career/cards/'+i+'.md',import.meta.url),'utf8'))
    assert.ok(c.left&&c.right&&c.brief&&c.left!==c.right)
    return i+(c.left===answers[(i-1)%3][1]?'A':'B')
  })
  assert.equal(score(votes.slice(0,7).concat(['8T','9T','10T'])).continueTesting,true)
  assert.equal(score(votes.slice(0,6).concat(['7T','8T','9T','10T'])).continueTesting,false)
})
