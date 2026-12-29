import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {tasks,focused} from './plan.mjs'
import {compare} from '../../skills/footsteps/scripts/trial.mjs'

export const results=JSON.parse(readFileSync(new URL('results.json',import.meta.url)))
const arms=['base','expanded','focused']

// Use placeholders for already reviewed evidence. No profiles leave the reader.
function check(t,arm,record){
  const pages=record[arm]
  const hosts=arm==='focused'?focused(t).map(x=>x.host):t[arm]
  assert.ok(pages.length<=2 && pages.length===new Set(pages).size)
  const people=[]
  for(const id of pages){
    const p=results.verdicts[id-1]
    assert.equal(p.page,id)
    assert.ok(hosts.includes(p.host))
    const verdict=p.tasks[t.id]
    assert.ok(verdict)
    if(!['pass','partial'].includes(verdict))continue
    const source='https://'+p.host+'/redacted/'+id
    const experience=[{title:p.title,company:t.company,current:true,endDate:null,source}]
    if(t.intent==='path'){
      if(verdict==='pass')assert.ok(p.dates)
      experience[0].startDate=p.dates?.[2]
      experience.push({title:t.term,previous:true,startDate:p.dates?.[0],endDate:p.dates?.[1],source})
    }
    people.push({id:'p'+id,name:'Example '+id,experience,education:[{school:t.school,source}]})
  }
  const goal={...t.goal,includeDirectories:arm!=='base'}
  const passed=compare(goal,people).matches.length>0
  assert.equal(passed,pages.some(id=>results.verdicts[id-1].tasks[t.id]==='pass'))
  const partial=!passed && t.intent==='path' && compare({...goal,requireDated:false},people).matches.some(m=>m.basis==='partial')
  return {passed,partial}
}

export function summarize(){
  assert.equal(results.records.length,tasks.length)
  return arms.map(arm=>{
    const role=[],path=[],partial=[]
    let coverage=0,slots=0
    for(const [i,r] of results.records.entries()){
      const t=tasks[i]
      assert.equal(t.id,r.id)
      assert.equal(r.hits.length,2)
      assert.equal(r.focusHits.length,2)
      assert.ok(r.hits.every(([n,a,b])=>0<=a&&a<=b&&b<=n&&n<=5))
      assert.ok(r.focusHits.every(([n,a])=>0<=a&&a<=n&&n<=5))
      const count=arm==='focused'?r.focusHits.map(x=>x[1]):r.hits.map(x=>x[arm==='base'?1:2])
      assert.ok(r[arm].length<=count[0]+count[1])
      assert.equal(!!r[arm].length,count.some(Boolean))
      const verdict=check(t,arm,r)
      if(verdict.passed)(t.intent==='path'?path:role).push(t.id)
      if(verdict.partial)partial.push(t.id)
      if(r[arm].length)coverage++
      slots+=r[arm].length
    }
    return {arm,role,path,partial,coverage,slots}
  })
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(summarize(),null,2))
