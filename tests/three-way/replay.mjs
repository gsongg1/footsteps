import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {publicPlan} from '../../skills/footsteps/scripts/sources.mjs'
import {search} from '../../skills/footsteps/scripts/search.mjs'
import {compare} from '../../skills/footsteps/scripts/trial.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
export const cases=read('cases')
export const runs=read('runs')
export const arms=['direct','current','simplified']
const variants={
  Reporter:['General Assignment Reporter'],Researcher:['Principal Researcher','Senior Researcher'],
  'Research Scientist':['Senior Research Scientist'],Partner:['Senior Partner']
}

export function goalFor(id){
  const [school,company,target,past]=cases[(id-1)%cases.length]
  const path=id>cases.length
  return {school,companies:[company],roles:[past],limit:2,schoolOnly:true,asOf:'2026-12',
    ...(path?{intent:'path',publicSteps:[past],requireDated:true}:
      {intent:'role',target,roleFamily:true,targetVariants:variants[target]||[]})}
}

// Recheck eligibility on redacted evidence. URLs here are synthetic, under
// the same exact approved hosts. No page contents or identities are stored.
export function replay(run,arm){
  const goal=goalFor(run.id)
  const {hosts,queries}=publicPlan(goal)
  const {pages,searches}=run[arm]
  if(searches.length!==2 || new Set(searches).size!==2 || pages.length>2 ||
     new Set(pages.map(p=>p.page)).size!==pages.length) throw Error('Budget or duplicate')
  if(arm==='current' && JSON.stringify(queries)!==JSON.stringify(searches))
    throw Error('Published planner changed. Review the recorded plan before replaying.')
  const usable=pages.filter(p=>p.verdict==='pass'||p.verdict==='partial')
  if(arm==='direct')return usable.some(p=>p.verdict==='pass')
  const people=usable.map(({page,host,title,verdict,dates})=>{
    if(!hosts.includes(host)||!title)throw Error('Unscoped evidence')
    const source='https://'+host+'/redacted/'+page
    const role={title,company:goal.companies[0],current:true,endDate:null,source}
    const experience=[role]
    if(goal.intent==='path'){
      if(verdict==='pass' && !dates)throw Error('Dates missing')
      if(dates)role.startDate=dates[2]
      experience.push({title:goal.roles[0],previous:true,startDate:dates?.[0],endDate:dates?.[1],source})
    }
    return {id:'p'+page,name:'Example '+page,experience,education:[{school:goal.school,source}]}
  })
  const result=arm==='current'?search({...goal,people,mode:'web',expanded:true}):compare(goal,people)
  return result.matches.length>0
}

export function summarize(rows){
  if(rows.length!==2*cases.length || rows.some((r,i)=>r.id!==i+1))throw Error('Incomplete trial')
  const scores=arms.map(arm=>{
    const won=rows.filter(row=>replay(row,arm)).map(r=>r.id)
    const pages=rows.map(row=>row[arm].pages)
    return {arm,won,verified:won.length,current:won.filter(i=>i<=cases.length).length,
      dated:won.filter(i=>i>cases.length).length,
      partial:pages.filter((ps,i)=>i>=cases.length&&!won.includes(i+1)&&ps.some(p=>p.verdict==='partial')).length,
      noPages:pages.filter(ps=>!ps.length).length,searches:rows.reduce((s,r)=>s+r[arm].searches.length,0),
      opens:pages.flat().length}
  })
  const [base,,trial]=scores
  const needed=base.verified?Math.ceil(base.verified*6/5):null
  return {scores,needed,met:needed!==null&&trial.verified>=needed,
    lift:base.verified?trial.verified/base.verified-1:null,
    trialOnly:trial.won.filter(i=>!base.won.includes(i)),directOnly:base.won.filter(i=>!trial.won.includes(i)),
    noPagesAnywhere:rows.filter(r=>arms.every(a=>!r[a].pages.length)).map(r=>r.id)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(summarize(runs),null,2))
