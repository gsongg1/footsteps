// Experimental. Generate a public brief before retrieval, then rank offline.
// Only the agent chooses the wording of the two searches.
import {publicPlan} from './sources.mjs'
import {search} from './search.mjs'

export function brief(goal) {
  const {hosts,stop}=publicPlan({...goal,limit:2})
  if(stop) return {stop}
  const {school,companies,target,publicSteps,publicFocus}=goal
  const path=goal.intent==='path'
  return {hosts,school,companies,searches:2,opens:2,
    ...(path?{priorTerms:publicSteps??(publicFocus?[publicFocus]:[])}:{currentTitle:target})}
}

const levels=['Senior','Sr','Sr.','Junior','Jr','Jr.','Principal','Staff','Distinguished','Lead']

// Use a restricted set of seniority variants only for a requested job family.
// Never infer title equivalence for dated history or for an exact request.
export function compare(goal,people) {
  if (!goal || typeof goal!=='object' || 'people' in goal || !Array.isArray(people))
    throw Error('Expected separate goal and evidence')
  const variants=new Set(goal.targetVariants||[])
  if(goal.intent!=='path' && !goal.exactTitle && goal.roleFamily===true) {
    // Derive the variants entirely from the request, before reading profiles.
    if(!levels.some(level=>goal.target.toLowerCase().startsWith(level.toLowerCase()+' '))){
      for(const level of levels) variants.add(level+' '+goal.target)
    }
  }
  const result=search({...goal,targetVariants:[...variants],people,mode:'web',expanded:true})
  for (const m of result.matches) {
    const steps=m.pairs.map(([,j])=>m.prior[j])
    if(steps.length>=2) {
      m.question='When you moved from '+steps[0]+' toward '+steps.at(-1)+', which habit from your earlier work did you have to rethink?'
    } else if(steps.length===1 || m.partial) {
      const prior=steps[0]??m.partial.title
      m.question='Which skill from your '+prior+' work mattered most on a recent project at '+m.company+'?'
    } else if(m.connections?.length) {
      m.question='How do you draw on your experience with '+m.connections[0].topic+' in your work as '+m.title+'?'
    } else if(!m.context) {
      m.question='What do you use in your '+m.title+' role at '+m.company+' that you wish you had practiced at '+m.school+'?'
    }
  }
  return result
}
