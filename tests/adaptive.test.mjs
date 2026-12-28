import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {search} from '../skills/footsteps/scripts/search.mjs'

const goal={sourceHosts:['example.org'],school:'UBC',companies:['Anthropic'],target:'Software Engineer',roles:['Private Role'],schoolOnly:true}
const cli=(input,cmd='next')=>JSON.parse(execFileSync(process.execPath,['skills/footsteps/scripts/run.mjs',cmd],{input:JSON.stringify(input)}))
function exhaust(input) {
  const tried=[],steps=[]
  for (let i=0;i<20;i++) {
    const step=cli({...input,tried})
    if (step.stop) return {steps,stop:step.stop}
    assert.ok(!tried.includes(step.query))
    tried.push(step.query)
    steps.push(step)
  }
  assert.fail('No stopping condition')
}

test('a miss tries different public sources within a fixed budget, covering every employer first',()=>{
  const {steps,stop}=exhaust({...goal,companies:['Anthropic','OpenAI'],limit:7})
  assert.equal(steps.length,7)
  assert.equal(stop,'budget')
  assert.deepEqual(steps.slice(0,2).map(s=>s.query),['"Anthropic" "Software Engineer" "UBC"','"OpenAI" "Software Engineer" "UBC"'])
  assert.ok(steps.some(s=>s.query.includes('site:ubc.ca')))
  assert.ok(steps.some(s=>s.query.includes('site:anthropic.com')))
  assert.ok(steps.some(s=>s.query.includes('University of British Columbia')&&s.strategy==='portfolio'))
  assert.doesNotMatch(JSON.stringify(steps),/Private Role/)
})

const edu={school:'University of British Columbia',source:'https://example.org/alumni'}
const job={title:goal.target,company:'Anthropic',startDate:'2025',endDate:null,source:'https://example.org/team'}
const p={id:'p1',name:'Avery Park',education:[edu],experience:[job]}
const initial='"Anthropic" "Software Engineer" "UBC"'
test('the next step follows the actual evidence gap and stops when the goal is satisfied',()=>{
  const step=(person,extra={})=>cli({...goal,tried:[initial],people:[person],want:1,...extra})
  const school=step({...p,education:[]})
  assert.equal(school.strategy,'education')
  assert.match(school.query,/University of British Columbia.*Anthropic.*education/)
  assert.doesNotMatch(school.query,/Avery Park/)
  assert.equal(step({...p,experience:[]}).strategy,'employment')
  assert.equal(step(p).strategy,'history')
  assert.equal(step(p,{tried:[initial,step(p).query]}).stop,'enough')
  assert.equal(step({...p,experience:[job,{title:'Private Role',startDate:'2019',endDate:'2022',source:job.source}]}).stop,'enough')
  assert.equal(step(p,{incomplete:true}).stop,'interrupted')
  for(const person of [{...p,self:true},{...p,conflict:true},{...p,education:[],experience:[]}]){
    assert.doesNotMatch(JSON.stringify(step(person)),/Avery|Private/)
  }
  assert.equal(step({...p,education:[]},{intent:'path',target:undefined,tried:['"at Anthropic" "UBC"']}).strategy,'education')
})

test('aliases, papers and talks find leads without granting eligibility or exposing a private path',()=>{
  const {steps}=exhaust({...goal,companies:['Google DeepMind'],limit:16})
  assert.ok(steps.some(s=>s.strategy==='alias' && s.query.includes('"DeepMind"')&&s.query.includes('Software Developer')))
  assert.ok(steps.some(s=>s.query.includes('site:arxiv.org')))
  assert.ok(steps.some(s=>s.query.includes('speaker')))
  const otherTitle={...p,experience:[{...job,title:'Software Developer'}]}
  assert.deepEqual(search({...goal,mode:'web',people:[otherTitle]}).matches,[])
  const strict=exhaust({...goal,exactTitle:true,limit:16})
  assert.doesNotMatch(JSON.stringify(strict),/Software Developer/)
  const path=exhaust({...goal,school:'Unknown College',companies:['Unknown Co'],intent:'path',target:undefined,topics:['Private Topic'],limit:16})
  assert.doesNotMatch(JSON.stringify(path),/Private|undefined|Software Engineer|site:ubc/)
  assert.ok(path.steps.some(s=>s.strategy==='community'))
  assert.equal(path.stop,'exhausted')
})

test('combine evidence only across confirmed personal URLs or IDs, withhold conflicts and keep namesakes separate',()=>{
  const first={...p,identityUrl:'https://example.org/avery/?utm_source=x',experience:[]}
  const second={...p,id:'p2',identityUrl:'https://example.org/avery#bio',education:[]}
  const namesake={...p,id:'p3',identityUrl:'https://example.org/other'}
  const find=people=>search({...goal,mode:'web',people})
  assert.deepEqual(find([second,namesake,first]).matches.map(m=>m.id),['p1','p3'])
  assert.equal(find([first,second]).coverage.reviewed,1)
  assert.equal(find([first,{...second,name:'Other Person'}]).group,'none')
  assert.equal(find([first,{...second,conflict:true}, {...first,experience:[job]}]).group,'none')
  assert.equal(find([{...first,identityUrl:undefined},{...second,identityUrl:undefined}]).group,'none')
  const repeated={...p,experience:[job,{title:'Private Role',startDate:'2019',endDate:'2020',source:job.source}]}
  assert.equal(find([repeated,{...repeated,experience:repeated.experience.map(e=>({...e,source:edu.source}))}]).matches[0].count,1)
  assert.deepEqual(find([first,second]),find([second,first]))
})

test('first-person bios and current-role phrases get a chance before broad mentions',()=>{
  const {steps}=exhaust({...goal,limit:4})
  assert.equal(steps[1].strategy,'portfolio')
  assert.ok(steps.some(s=>s.query.includes('"Software Engineer at Anthropic"')&&s.query.includes('-intern')))
  const strict=search({...goal,exactTitle:true,mode:'web',targetVariants:['Developer'],equivalents:[['Developer','Software Engineer']],
    people:[{...p,experience:[{...job,title:'Developer'}]}]})
  assert.equal(strict.matches.length,0)
})

test('repeated evidence cannot turn a former job, conflicting dates or mismatched preview into a current match',()=>{
  const find=other=>search({...goal,mode:'web',people:[p,other]})
  for(const extra of [{current:false},{endDate:'2026'},{startDate:'2024'},{title:'Director'}]) {
    assert.equal(find({...p,experience:[{...job,...extra}]}).group,'none')
  }
  assert.equal(find({...p,hit:{title:'Director'}}).group,'none')
  const privateLink={...p,linkedinUrl:'https://linkedin.com/in/private-name'}
  const other={...privateLink,id:'p2',education:[]}
  assert.equal(search({...goal,mode:'web',people:[{...privateLink,experience:[]},other]}).group,'none')
})

test('on requests prioritizing similarity, look beyond a school-only hit and prefer specific job phrasing',()=>{
  const input={...goal,people:[p],tried:[initial],want:1,preferOverlap:true}
  const history=cli(input)
  assert.equal(history.strategy,'history')
  const next=cli({...input,tried:[initial,history.query]})
  assert.equal(next.strategy,'portfolio')
  const roles=exhaust({...goal,companies:['Shopify'],school:'U of T',limit:8})
  assert.ok(roles.steps.some(t=>t.query.includes('"developer at Shopify"')&&t.query.includes('University of Toronto')))
  const focus=exhaust({intent:'path',school:'UBC',publicFocus:'test engineering',companies:['Shopify'],roles:goal.roles})
  assert.match(focus.steps[1].query,/test engineering/)
  assert.doesNotMatch(JSON.stringify(focus),/Private Role/)
})

test('stop spending after two dry follow-ups, but cover every employer first',()=>{
  const req={...goal,companies:['Anthropic','OpenAI','DeepMind'],tried:[initial,'"OpenAI" "Software Engineer" "UBC"'],dry:2}
  assert.equal(cli(req).strategy,'initial')
  req.tried.push(cli(req).query)
  assert.equal(cli(req).stop,'stalled')
  assert.equal(cli({...req,dry:0}).strategy,'portfolio')
  const tried=[initial]
  assert.equal(cli({...goal,tried,dry:2,people:[p]}).strategy,'history')
  assert.equal(cli({...goal,tried,dry:2,people:[{...p,education:[]}]}).strategy,'education')
})

test('a directory miss still falls back to the general query and handles title variants from the request',()=>{
  const input={...goal,companies:['Example Co'],directories:{'Example Co':'example.org/team'},
    target:'Audio Engineer',targetVariants:['Studio Engineer'],limit:8}
  const {steps}=exhaust(input)
  assert.equal(steps[0].query,'site:example.org/team "UBC" "Audio Engineer"')
  assert.ok(steps.some(s=>s.query==='"Example Co" "Audio Engineer" "UBC"'))
  assert.ok(steps.some(s=>s.query.includes('"Studio Engineer"')))
  const before=cli({...goal,people:[p],want:1,tried:[initial]})
  const dry=cli({...goal,tried:[initial,before.query],dry:2,people:[p],want:1,preferOverlap:true})
  assert.equal(dry.stop,'stalled')
})

test('an unpublished LinkedIn URL can suppress duplicates but never publish a link or join split evidence',()=>{
  const privateLink={...p,linkedinUrl:'https://linkedin.com/in/private-name'}
  const result=search({...goal,mode:'web',people:[privateLink,{...privateLink,id:'p2'}]})
  assert.equal(result.matches.length,1)
  assert.doesNotMatch(JSON.stringify(result),/private-name/)
})
