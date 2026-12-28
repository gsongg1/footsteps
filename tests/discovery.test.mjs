import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {plan} from '../skills/footsteps/scripts/discovery.mjs'
import {search} from '../skills/footsteps/scripts/search.mjs'

const goal={school:'UBC',schoolAliases:['University of British Columbia'],target:'Software Engineer',companies:['Anthropic']}
const run=(input,...args)=>JSON.parse(execFileSync(process.execPath,['skills/footsteps/scripts/run.mjs',...args],{input:JSON.stringify(input)}))
const query={sourceHosts:['example.org'],...goal,mode:'web',roles:['QA Engineer','Backend Engineer'],asOf:'2026-01',companies:['Fictional Labs']}
const team='https://example.org/team'
const bio='https://example.org/education'
const history='https://example.org/work'
function record(id) {
  return {id,name:'Fictional '+id,education:[{school:goal.schoolAliases[0],source:bio}],
    experience:[
      {title:goal.target,company:query.companies[0],startDate:'2024',endDate:null,source:team},
      {title:'Backend Engineer',startDate:'2021',endDate:'2023',source:history},
      {title:'QA Engineer',startDate:'2019',endDate:'2020',source:history}
    ]}
}

test('the search plan excludes personal details and keeps the school in every initial query',()=>{
  const request={...goal,companies:['Anthropic','Example','Cedar'],name:'Secret Name',roles:['Private Job'],selfUrl:'https://example.org/private'}
  const {discovery,followUp}=run(request,'plan')
  assert.equal(discovery.length,3)
  for (const company of request.companies) {
    for (const campus of [goal.school,...goal.schoolAliases])
      assert.ok([...discovery,...followUp].includes('"'+company+'" "Software Engineer" "'+campus+'"'))
  }
  for(const q of [...discovery,...followUp]) {
    assert.match(q,/UBC|University of British Columbia/)
    assert.doesNotMatch(q,/secret|private|example\.org/i)
  }
  assert.throws(()=>plan({...goal,companies:[]}))
  assert.throws(()=>plan({...goal,companies:['A','B','C','D']}))
  assert.throws(()=>plan({...goal,school:'""'}))
})

test('rank supported transitions, exclude partial leads and report the evidence gaps',()=>{
  const first=record('z'),second=record('a'),unknown=record('unknown'),past=record('past'),missing=record('missing')
  second.experience.pop()
  delete unknown.experience[0].title
  past.experience[0].endDate='2025'
  past.experience.unshift({title:'Designer',company:query.companies[0],current:true,endDate:null,source:team})
  delete missing.education[0].source
  const r=run({...query,people:[unknown,past,missing,second,first]})
  assert.deepEqual(r.matches.map(m=>m.id),['z','a'])
  assert.equal(r.matches[0].direct,1)
  assert.deepEqual(r.matches[0].sources,[team,bio,history])
  assert.deepEqual(r.coverage,{reviewed:5,unverifiedJob:2,unverifiedSchool:1,eligible:2})
  assert.equal(r.otherSchoolQueries,undefined)
  assert.doesNotMatch(JSON.stringify(r),/Fictional (unknown|past|missing)/)
})

test('suggest a single broader pass only on a completed unrestricted miss',()=>{
  const request={...query,people:[]}
  assert.deepEqual(search(request).otherSchoolQueries,['"Fictional Labs" "Software Engineer" education'])
  for (const flag of ['schoolOnly','incomplete','expanded'])
    assert.equal(search({...request,[flag]:true}).otherSchoolQueries,undefined)
  const other=record('other')
  other.education[0].school='Different University'
  assert.equal(search({...query,people:[other],expanded:true}).group,'other')
  assert.equal(search({...query,people:[other],expanded:true,schoolOnly:true}).group,'none')
  assert.equal(search({...query,people:[other,record('exact')],expanded:true}).group,'school')
})

test('a published profile link is optional and cannot stand in for job or school evidence',()=>{
  const p=record('link')
  p.linkedinUrl='https://ca.linkedin.com/in/example-person/?tracking=skip'
  const find=()=>search({...query,people:[p]})
  assert.equal(find().matches[0].linkedinUrl,undefined)
  p.linkedinSource=team
  const r=search({...query,people:[p,{...p,id:'repeat'}]})
  assert.equal(r.coverage.reviewed,1)
  assert.equal(r.matches[0].linkedinUrl,'https://www.linkedin.com/in/example-person')
  assert.equal(r.matches[0].linkedinSource,team)
  p.education[0].source=p.linkedinUrl
  assert.equal(find().group,'none')
  p.education[0].source=bio
  p.experience[0].source=p.linkedinUrl
  assert.equal(find().group,'none')
  assert.throws(()=>search({...query,people:[p],mode:'weeb'}))
})

test('a partial biography stays out of a school-only shortlist even with a public profile link',()=>{
  const p=record('partial')
  p.experience=[{company:query.companies[0],current:true,endDate:null,source:team}]
  p.linkedinUrl='https://www.linkedin.com/in/example-person/'
  p.linkedinSource=team
  const r=run({...query,schoolOnly:true,people:[p]})
  assert.deepEqual(r.matches,[])
  assert.equal(r.coverage.unverifiedJob,1)
  assert.equal(r.otherSchoolQueries,undefined)
  assert.doesNotMatch(JSON.stringify(r),/example-person/)
})

test('start with one query per distinct employer and defer alias searches',()=>{
  const {discovery,followUp}=plan({...goal,schoolAliases:['ubc','University of British Columbia'],companies:['Anthropic','anthropic','Cedar']})
  assert.deepEqual(discovery,['"Anthropic" "Software Engineer" "UBC"','"Cedar" "Software Engineer" "UBC"'])
  for (const query of followUp.slice(0,2)) assert.match(query, /University of British Columbia.*personal site portfolio/i)
  assert.deepEqual(followUp.slice(2,4),['"Anthropic" "Software Engineer" "University of British Columbia"','"Cedar" "Software Engineer" "University of British Columbia"'])
  assert.equal(new Set([...discovery,...followUp].map(q=>q.toLowerCase())).size,discovery.length+followUp.length)
  assert.equal(followUp.length,6)
})

test('a sourced previous employer can ground a question without inventing a role or step',()=>{
  const p=record('partial')
  p.experience=[{title:goal.target,company:query.companies[0],current:true,endDate:null,source:team}]
  const find=()=>search({...query,people:[p]}).matches[0]
  const before=find()
  p.previousEmployers=[
    {company:'Unverified',source:'javascript:alert(1)'},
    {company:query.companies[0],source:team},
    {company:'Example Studio',source:history}
  ]
  const after=find()
  assert.deepEqual(after.prior,[])
  assert.deepEqual(after.pairs,[])
  assert.equal(after.count,0)
  assert.equal(after.direct,0)
  assert.equal(after.recent,0)
  assert.deepEqual(after.context,{company:'Example Studio',source:history})
  assert.match(after.question,/Example Studio.*Fictional Labs/)
  assert.deepEqual(after.sources,[team,bio,history])
  assert.deepEqual(before.sources,[team,bio])
  assert.doesNotMatch(JSON.stringify(after),/Unverified/)
})

test('a shared role question takes priority over a background employer',()=>{
  const p=record('dated')
  p.previousEmployers=[{company:'Example Studio',source:team}]
  const m=search({...query,people:[p]}).matches[0]
  assert.match(m.question,/QA Engineer.*Backend Engineer/)
  assert.equal(m.context,undefined)
})

test('a teaching connection and an internship cannot qualify as attendance and a full-time job',()=>{
  const lecturer=record('guest')
  lecturer.education[0].attended=false
  const intern=record('intern')
  intern.experience[0].title='Software Engineer Intern'
  const r=run({...query,people:[lecturer,intern],schoolOnly:true})
  assert.deepEqual(r.matches,[])
  assert.equal(r.coverage.unverifiedSchool,1)
  assert.equal(r.coverage.unverifiedJob,1)
})

test('known employer directories replace a broad query without exposing private inputs',()=>{
  const request={...goal,companies:['Cedar','Lake'],directories:{Cedar:'staff.example.org/people'},roles:['Private history']}
  const plan=run(request,'plan')
  assert.deepEqual(plan.discovery,['site:staff.example.org/people "University of British Columbia" "Software Engineer"','"Lake" "Software Engineer" "UBC"'])
  assert.ok(plan.followUp.includes('"Cedar" "Software Engineer" "UBC"'))
  for (const Cedar of ['example.org "x"','https://example.org/?token=x','www.linkedin.com/in/me','example.com/%0a','127.0.0.1']) {
    const ordinary=run({...request,directories:{Cedar}},'plan')
    assert.equal(ordinary.discovery[0],'"Cedar" "Software Engineer" "UBC"')
  }
})

test('an additional search can target missing work history without using the user’s previous jobs',()=>{
  const {followUp}=run({...goal,roles:['Private job']},'plan')
  assert.ok(followUp.some(q=>q.includes('previously') && q.includes('"University of British Columbia"') && q.includes('"Anthropic"')))
  assert.ok(followUp.every(q=>!q.includes('Private job')))
  assert.equal(followUp.length,3)
})
