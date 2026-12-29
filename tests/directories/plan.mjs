import {readFileSync} from 'node:fs'
import {brief} from '../../skills/footsteps/scripts/trial.mjs'
import {publicPlan} from '../../skills/footsteps/scripts/sources.mjs'

export const cases=JSON.parse(readFileSync(new URL('cases.json',import.meta.url)))
export function task(id){
  const [school,company,target,past,alias]=cases[(id-1)%cases.length]
  const path=id>cases.length, term=path?past:target
  const goal={school,companies:[company],roles:[past],schoolOnly:true,asOf:'2026-12',
    ...(path?{intent:'path',publicSteps:[past],requireDated:true}:
      {intent:'role',target,roleFamily:true,targetVariants:target==='Professor'?['Assistant Professor','Associate Professor']:[]})}
  const base=publicPlan(goal).hosts
  const expanded=brief({...goal,includeDirectories:true}).hosts
  const queries=path?
    ['"'+school+'" "'+term+'" '+company+' appointments from to',
     alias+' degree "'+term+'" previously joined '+company+' biography']:
    ['"'+school+'" "'+target+'" '+company+' education',
     alias+' graduate "'+target+'" '+company+' '+(target==='Professor'?'PhD faculty profile':'alumni profile')]
  return {id,school,company,term,intent:goal.intent,goal,base,expanded,queries}
}
export const tasks=Array.from({length:2*cases.length},(_,i)=>task(i+1))

// Separate diagnostic. Aim the two queries at specific catalog hosts.
export function focused(t){
  const hosts=brief({...t.goal,includeDirectories:true}).directoryHosts.slice(0,2)
  const alias=cases[(t.id-1)%cases.length][4]
  return hosts.map((host,i)=>{
    if(!t.expanded.includes(host))throw Error('Unknown directory')
    const topic=i && t.goal.target!=='Professor' && ['Meta','Google'].includes(t.company)?t.company+' alumni':(t.intent==='path'?'appointments previously':'education PhD')
    return {host,q:'site:'+host+' "'+(i?alias:t.school)+'" "'+t.term+'" '+topic}
  })
}
