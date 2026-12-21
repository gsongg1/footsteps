// Aggregate review data only. No profiles, bios, or search results.
import {cases,exercise} from './compare.mjs'
import {readFileSync} from 'node:fs'

export function replay(){
  const records=JSON.parse(readFileSync(new URL('./review.json',import.meta.url),'utf8'))
  if(records.length!==cases.length) throw Error('Incomplete review')
  const totals={role:{},path:{}}
  let ceiling=0,slots=0
  for(const [i,c] of cases.entries()){
    const [id,originalChat,originalSkill,chat,skill,shared,used]=records[i]
    if(id!==i+1||![originalChat,originalSkill,chat,skill,shared].every(n=>Number.isInteger(n)&&n>=0&&n<=3)||
        shared>skill||(c.intent==='path'&&shared!==skill)) throw Error('Invalid review row '+id)
    // Only the synthetic prompts have pre-approved public job terms.
    const plan=exercise({...c,quick:true,...(c.intent==='path'?{publicSteps:c.roles,requireDated:true}:{})})
    if(!Number.isInteger(used)||used<1||used>plan.length||new Set(plan).size!==plan.length)
      throw Error('Check query plan for '+id)
    ceiling+=plan.length
    slots+=used
    const t=totals[c.intent]
    for(const [key,n] of Object.entries({originalChat,originalSkill,chat,skill,shared,
      chatCases:Number(chat>0),skillCases:Number(skill>0)})) t[key]=(t[key]||0)+n
  }
  return {cases:records.length,ceiling,slots,webSearches:0,...totals}
}
