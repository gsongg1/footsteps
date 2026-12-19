import {readFileSync} from 'node:fs'
import {next} from '../../skills/footsteps/scripts/next.mjs'

const rows=JSON.parse(readFileSync(new URL('./cases.json',import.meta.url),'utf8'))
export const cases=rows.flatMap(([school,company,target,roles])=>{
  const goal={school,companies:[company],roles,schoolOnly:true,want:3,preferOverlap:true}
  return [{...goal,intent:'role',target},{...goal,intent:'path'}]
})

export function promptFor({school,companies,roles,intent,target}) {
  const goal=intent==='role'?'in the '+target+' role family':'in any role with at least one documented prior role in common'
  return 'I studied at '+school+'. My jobs in order were '+roles.join(' → ')+'. Find up to three alumni of that school currently at '+companies[0]+' '+goal+'. Prioritize a similar career path. Cite primary public sources for school, current role and any shared work. Mention gaps and suggest one question per person. Use up to eight web searches. No sign-in or paid data.'
}

// Simulate the entire query queue without people, network calls or early exits.
export function exercise(input) {
  const tried=[]
  for(let i=0;i<=8;i++) {
    const step=next({...input,tried})
    if(step.stop) return tried
    tried.push(step.query)
  }
  throw Error('Exceeded query budget')
}

function summarize(rows,arm) {
  let hits=0,people=0,verified=0,overlap=0,incorrect=0
  const times=[]
  for(const row of rows) {
    const r=row[arm]
    const valid=n=>Number.isInteger(n)&&n>=0&&n<=3
    if(!r||![r.returned,r.verified,r.overlap,r.incorrect].every(valid)||
        r.verified+r.incorrect>r.returned || r.overlap>r.verified ||
        (cases[row.id-1].intent==='path'&&r.overlap!==r.verified)) throw Error('Invalid counts for '+arm+' case '+row.id)
    if(r.verified) {
      hits++
      if(r.seconds!=null) {
        if(!Number.isFinite(r.seconds)||r.seconds<=0) throw Error('Invalid first-match time')
        times.push(r.seconds)
      }
    }
    people+=r.returned
    verified+=r.verified
    overlap+=r.overlap
    incorrect+=r.incorrect
  }
  times.sort((a,b)=>a-b)
  const middle=Math.floor(times.length/2)
  const medianSeconds=hits && times.length===hits?
    (times[middle]+times[Math.floor((hits-1)/2)])/2:null
  return {verified,coverage:hits/rows.length,overlap:people?overlap/people:null,
    incorrect:people?incorrect/people:null,medianSeconds}
}

export function score(rows) {
  if(!Array.isArray(rows)||!rows.length||rows.some(r=>!Number.isInteger(r.id)||!cases[r.id-1])||
      new Set(rows.map(r=>r.id)).size!==rows.length) throw Error('Provide unique paired case IDs')
  const footsteps=summarize(rows,'footsteps')
  const chatgpt=summarize(rows,'chatgpt')
  return {pairs:rows.length,complete:rows.length===cases.length,footsteps,chatgpt,
    lift:chatgpt.verified?(footsteps.verified-chatgpt.verified)/chatgpt.verified:null}
}
