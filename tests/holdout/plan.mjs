import {readFileSync} from 'node:fs'
import {next} from '../../skills/footsteps/scripts/next.mjs'
const tuples=JSON.parse(readFileSync(new URL('cases.json',import.meta.url),'utf8'))
export const goals=['role','path'].flatMap(intent=>tuples.map(([school,org,target,previous])=>({
  school,companies:[org],intent,roles:[previous],schoolOnly:true,want:1,quick:true,
  ...(intent==='role'?{target}:{publicSteps:[previous],requireDated:true})
})))
export const prompts=goals.map(({school,companies,intent,target,roles:[job]},i)=>
  (i+1)+'. I studied at '+school+' and worked as a '+job+'. Find one alum of that school now at '+companies[0]+
  (intent==='role'?' in the '+target+' job family.':' in any job who previously worked as a '+job+'. Search for that earlier title. Require dated past employment ending before the current role began.')+
  ' Cite primary evidence for attendance, current employer and role, and any required dates. No LinkedIn. Return no match if unsupported.')
export function queries(goal){
  const a=next(goal).query
  const b=next({...goal,tried:[a]}).query
  return [a,b]
}
if(process.argv[2]==='prompts')console.log(prompts.join('\n'))
if(process.argv[2]==='queries')console.log(JSON.stringify(goals.map(queries)))
export function plain({school,companies:[company],intent,target,roles:[job]}){
  const keywords=[school,company,intent==='role'?target:job]
  return ['alumni',intent==='role'?'biography':'previously CV'].map(word=>[...keywords,word].join(' '))
}
if(process.argv[2]==='pairs')console.log(JSON.stringify(goals.map(g=>[plain(g),queries(g)])))
