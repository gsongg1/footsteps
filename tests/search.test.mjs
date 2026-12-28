import {test} from 'node:test'
import assert from 'node:assert/strict'
import {search} from '../skills/footsteps/scripts/search.mjs'

const request={sourceHosts:['example.org','studio.example.org','college.example.org'],school:'UBC',schoolAliases:['The University of British Columbia'],roles:['Data Analyst','AI PM'],target:'PM',companies:['Cedar'],asOf:'2026-12'}
const person=(id,roles=[],extra={})=>({id,name:id,education:[{school:'UBC'}],experience:[
  {company:'Cedar',title:'PM',startDate:'2025-03',endDate:null},
  ...roles.map((title,i)=>({title,startDate:String(2015+i*2),endDate:String(2016+i*2)}))
],...extra})
const result=(people,changes={})=>search({...request,people,...changes})
const ids=r=>r.matches.map(m=>m.id)

test('the same shortlist reverses when the user changes paths',()=>{
 const people=[person('Jules',['Sales','AI PM']),person('Rowan',['Data Analyst','AI PM'])]
 assert.deepEqual(ids(result(people)),['Rowan','Jules'])
 assert.deepEqual(ids(result(people,{roles:['Sales','AI PM']})),['Jules','Rowan'])
})

test('only eligible current roles, school alias accepted, no silent widening',()=>{
 const other=person('other',request.roles,{education:[{school:'UVic'}]})
 const missing=person('missing',[],{education:[]})
 const alumni=person('alumni',[],{education:[{school:'The University of British Columbia'}]})
 const past=person('past'); past.experience[0].endDate='2026-02'
 const wrong=person('wrong'); wrong.experience[0].company='Cedar Labs'
 const title=person('title'); title.experience[0].title='Product'
 assert.deepEqual(ids(result([other,missing,past,wrong,title,alumni])),['alumni'])
 const fallback=result([other,missing])
 assert.equal(fallback.group,'other')
 assert.deepEqual(ids(fallback),['other'])
 assert.deepEqual(ids(result([other],{incomplete:true})),[])
})

test('orders dated steps, separates gaps and reversals, excludes overlaps',()=>{
 const a=person('a',['AI PM','Data Analyst'])
 const b=person('b',['Data Analyst','Ops','AI PM'])
 const c=person('c',request.roles); c.experience.reverse()
 const d=person('d',request.roles);d.experience[1].endDate='2018'
 const r=result([d,b,a,c])
 assert.deepEqual(ids(r),['c','b','a'])
 assert.deepEqual(r.matches.map(m=>[m.count,m.direct]),[[2,1],[2,0],[1,0]])
 assert.deepEqual(r.matches[2].pairs,[[1,0]])
 assert.equal(result([d]).matches[0].count,0)
})

test('deduplicates URLs, rejects identity conflicts, self and uncertain dates',()=>{
 const x=person('x');x.linkedinUrl='https://ca.linkedin.com/in/someone/?trk=1'
 const duplicate={...x,id:'y',linkedinUrl:'https://www.linkedin.com/in/someone'}
 const conflict=person('conflict',[],{hit:{name:'Someone Else'}})
 const undated=person('unknown');delete undated.experience[0].endDate
 const self=person('self',[],{linkedinUrl:'https://www.linkedin.com/in/me/'})
 const r=result([duplicate,x,conflict,self,undated],{selfUrl:'https://linkedin.com/in/me'})
 assert.deepEqual(ids(r),['x'])
 assert.equal(r.matches[0].url,'https://www.linkedin.com/in/someone')
})

test('approved title groups apply to prior and current roles with grounded questions',()=>{
 const p=person('A',['Data Analyst','AI Product Manager'])
 p.experience[0].title='Product Manager'
 assert.equal(result([p]).group,'none')
 const m=result([p],{equivalents:[['PM','Product Manager'],['AI PM','AI Product Manager']]}).matches[0]
 assert.equal(m.count,2)
 assert.match(m.question,/Data Analyst.*AI Product Manager/)
 assert.equal(m.title,'Product Manager')
})

import {execFileSync} from 'node:child_process'
test('reranking the film demo keeps fictional provenance',()=>{
 const r=JSON.parse(execFileSync(process.execPath,['skills/footsteps/scripts/run.mjs','design','Camera Operator']))
 assert.equal(r.fictional,true)
 assert.equal(r.group,'other')
 assert.equal(r.matches[0].name,'Remy Ford')
})

test('web evidence can establish a current job with no start, never a chronology',()=>{
 const source='https://example.org/team/ash'
 const p=person('ash',request.roles)
 p.experience[0]={title:'PM',company:'Cedar',current:true,endDate:null,source}
 p.education[0].source=source
 const r=result([p],{mode:'web'})
 assert.equal(r.matches[0].school,'UBC')
 assert.equal(r.matches[0].count,0)
 assert.deepEqual(r.matches[0].sources,[source])
 assert.equal(r.matches[0].url,source)
 delete p.experience[0].current
 assert.deepEqual(ids(result([p],{mode:'web'})),[])
})

test('web claims need evidence, separate school citations and no injected links',()=>{
 const p=person('a',request.roles)
 const work='https://studio.example.org/about'
 const school='https://college.example.org/profiles/a'
 p.experience[0].source=work
 const find=()=>result([p],{mode:'web'})
 assert.deepEqual(ids(find()),[])
 p.education[0].source=school
 assert.equal(find().matches[0].count,0)
 p.experience[1].source=work
 p.experience[2].source='javascript:alert(1)'
 assert.equal(find().matches[0].count,1)
 assert.deepEqual(find().matches[0].sources,[work,school])
 p.experience[0].source='http://invalid.local'
 assert.deepEqual(ids(find()),[])
})

test('a hard school restriction never returns a fallback',()=>{
 const p=person('a',[],{education:[{school:'Another College'}]})
 assert.deepEqual(ids(result([p],{schoolOnly:true})),[])
})

test('a requested role family can include a senior title without equating the earlier roles',()=>{
 const p=person('p',['Staff Research Scientist'])
 p.experience[0].title='Staff Research Scientist'
 const base={target:'Research Scientist',roles:['Research Scientist']}
 assert.deepEqual(ids(result([p],base)),[])
 const r=result([p],{...base,targetVariants:['Staff Research Scientist']})
 assert.equal(r.matches[0].title,'Staff Research Scientist')
 assert.equal(r.matches[0].count,0)
})

test('an explicitly former role is ineligible even if it lacks an end date',()=>{
 const p=person('p')
 p.experience[0].current=false
 assert.deepEqual(ids(result([p])),[])
})
