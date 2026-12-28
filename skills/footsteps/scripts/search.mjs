import {sourceHosts,webRecords} from './sources.mjs'
import {schoolFor} from './catalog.mjs'
import {isPathSearch,otherSchoolQueries} from './discovery.mjs'
import {key,profileUrl,publicSource,uniquePeople} from './identity.mjs'
export {profileUrl} from './identity.mjs'

function compare(a,b) {
  return b.count-a.count || b.direct-a.direct || b.recent-a.recent ||
    Number(!!b.partial)-Number(!!a.partial)
}

// A biography may explicitly name a former job without giving a timeline.
// A handoff in the same month is plausible, but its order is unresolved.
function partialRole(jobs,current,mine,roleKey,concurrent) {
  const cutoff=month(current.startDate)
  for (const e of jobs) {
    if(e===current || e.current===true || e.endDate===null ||
       !mine.some(t=>roleKey(t)===roleKey(e.title))) continue
    const start=month(e.startDate),end=month(e.endDate,true)
    if((e.startDate!=null&&!start)||(e.endDate!=null&&!end)||
       (start&&end&&start>end)||(cutoff&&((start&&start>=cutoff)||(end&&end>cutoff)))) continue
    if(concurrent.has(e))
      return {title:e.title,reason:'concurrent roles',source:e.source}
    const boundary=cutoff && current.startDate.length===7 && e.endDate===cutoff
    if(boundary || (e.previous===true && (!start||!end||!cutoff)))
      return {title:e.title,reason:boundary?'same month':'missing dates',source:e.source}
  }
}

// Five by ten steps keeps exhaustive alignment small, even with repeated roles.
function align(mine, prior, roleKey, uninterrupted) {
  let best
  function visit(i,j,pairs,direct) {
    const score = {count:pairs.length,direct,recent:Number(pairs.at(-1)?.[0]===mine.length-1),pairs}
    if (!best || compare(score,best)<0) best=score
    for (let a=i;a<mine.length;a++) {
      for (let b=j;b<prior.length;b++) {
        if (roleKey(mine[a])!==roleKey(prior[b])) continue
        visit(a+1,b+1,[...pairs,[a,b]],direct+Number(uninterrupted && pairs.length>0 && a===i && b===j))
      }
    }
  }
  visit(0,0,[],0)
  return best
}
function month(date,latest=false) {
  if(typeof date!=='string' || !/^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(date)) return null
  return date.length===4 ? date+(latest?'-12':'-01') : date
}
function previousJobs(jobs,current) {
  const cutoff=month(current.startDate)
  const concurrent=new Set()
  if (!cutoff) return {titles:[],uninterrupted:false,concurrent}
  const dated=jobs.map(e=>({record:e,title:e.title,start:month(e.startDate),end:month(e.endDate,true)}))
    .filter(e=>e.record.current!==true&&key(e.title)&&e.start&&e.end&&e.start<=e.end&&e.end<cutoff)
    .sort((a,b)=>a.start.localeCompare(b.start))
  // A short placement strictly inside an appointment cannot establish a
  // separate step. Keep the enclosing job, but do not assert adjacency.
  const placement=job=>/\b(?:intern|internship|co[- ]?op)\b/i.test(job.title)
  const kept=dated.filter(job=>{
    const overlap=dated.some(other=>{
      if(job===other || other.start>job.end || job.start>other.end) return false
      const contained=job.start<other.start && other.end<job.end
      return !contained || placement(job) || !placement(other)
    })
    if(overlap) concurrent.add(job.record)
    return !overlap
  })
  return {titles:kept.map(e=>e.title),uninterrupted:kept.length===jobs.length-1,concurrent}
}

// The agent checks that each fact supports the user's topic. Keep one source
// per topic so repeated mentions cannot inflate a background comparison.
function connectionsFor(person,topics,web) {
  const facts=new Map()
  for (const entry of person.connections||[]) {
    const topic=key(entry?.topic)
    if (!topics.has(topic) || !key(entry.detail) || facts.has(topic) ||
        (web && !publicSource(entry.source))) continue
    const fact={topic:topics.get(topic),detail:entry.detail}
    if (web) fact.source=entry.source
    facts.set(topic,fact)
  }
  return [...topics.keys()].filter(k=>facts.has(k)).map(k=>facts.get(k))
}

export function search(input) {
  return review(input).result
}

// Gap details stay internal. Ranking output never names rejected leads.
export function review(input) {
  const gaps=[]
  const path=isPathSearch(input)
  const {school,schoolAliases=[],roles=[],target,companies,people,incomplete=false,
    asOf=new Date().toISOString().slice(0,7)}=input
  if (!key(school)||(!path&&!key(target))||!Array.isArray(companies)||companies.length<1||
    companies.length>3||companies.some(c=>!key(c))||!Array.isArray(roles)||(!path&&!roles.length)||
    roles.some(t=>!key(t))||!Array.isArray(people)||!month(asOf)) throw Error('Check school, roles, target, companies, date and people')
  if (input.mode!==undefined && input.mode!=='web') throw Error('Unknown mode')
  const web=input.mode==='web'
  const coverage={reviewed:0,unverifiedJob:0,unverifiedSchool:0,eligible:0}
  const [full,,...aliasesForSchool]=schoolFor(input)
  const schools=[school,...schoolAliases,full,...aliasesForSchool].map(key).filter(Boolean)
  const topics=new Map()
  if (path) {
    if (input.topics!==undefined && !Array.isArray(input.topics)) throw Error('Expected a topic list')
    coverage.noOverlap=0
    coverage.otherSchool=0
    const excluded=new Set([...schools,...companies.map(key)])
    for (const topic of input.topics||[]) {
      if (key(topic) && !excluded.has(key(topic))) topics.set(key(topic),topic.trim())
    }
    if (!roles.length && !topics.size) throw Error('Provide a role or background topic')
  }
  const aliases=new Map()
  for(const group of input.equivalents||[]) {
    for(const t of group) {
      if(!key(t)||aliases.has(key(t))) throw Error('Use disjoint, nonempty title groups')
      aliases.set(key(t),key(group[0]))
    }
  }
  const roleKey=t=>aliases.get(key(t))||key(t)
  const destinations=new Set([target,...(input.targetVariants||[])].filter(key).map(roleKey))
  const acceptsTitle=title=>path||(input.exactTitle?key(title)===key(target):destinations.has(roleKey(title)))
  const employers=new Set(companies.map(key))
  const collapse=path=>path.filter((t,i)=>!i||roleKey(t)!==roleKey(path[i-1]))
  const mine=collapse(roles).slice(-5)
  const exact=[],other=[]
  const seenUrls=new Set()
  const records=web ? webRecords(people,sourceHosts(input)) : people
  for(const p of uniquePeople(records,input.selfUrl,web)) {
    const url=profileUrl(p.linkedinUrl)
    // Private links can suppress repeats but cannot join complementary web evidence.
    if(url && seenUrls.has(url)) continue
    const education=(p.education||[]).filter(e=>key(e?.school) && e.attended!==false && (!web || publicSource(e.source)))
    const jobs=(p.experience||[]).filter(e=>e && (!web || publicSource(e.source)))
    const job=jobs.find(e=>employers.has(key(e.company)) && key(e.title) && acceptsTitle(e.title)
      && e.current!==false && e.endDate===null && (e.startDate==null ? web && e.current===true
        : month(e.startDate) && month(e.startDate)<=asOf))
    if (job && p.hit && ['name','company','title'].some(k=>key(p.hit[k])&&key(p.hit[k])!==key(k==='name'?p.name:job[k]))) continue
    coverage.reviewed++
    const shared=education.find(e=>schools.includes(key(e.school)))
    if (!job) {
      if(shared) gaps.push({strategy:'employment'})
      coverage.unverifiedJob++
      continue
    }
    if (!education.length) {
      gaps.push({strategy:'education'})
      coverage.unverifiedSchool++
      continue
    }
    if (path && !shared) {
      coverage.otherSchool++
      continue
    }
    const schoolRecord=shared||education[0]
    const {titles,uninterrupted,concurrent}=previousJobs(jobs,job)
    const prior=collapse(titles).slice(-10)
    const sources=web?[...new Set([job.source,schoolRecord.source,...jobs.filter(e=>prior.includes(e.title)).map(e=>e.source)])]:[]
    const match={url:web?job.source:url,sources,id:p.id,name:p.name,school:schoolRecord.school,title:job.title,company:job.company,
      prior,...align(mine,prior,roleKey,uninterrupted)}
    if(path && !match.count && !input.requireDated) {
      const partial=partialRole(jobs,job,mine,roleKey,concurrent)
      if(partial) {
        match.partial=partial
        if(web&&!sources.includes(partial.source)) sources.push(partial.source)
      }
    }
    if (path) {
      match.connections=connectionsFor(p,topics,web)
      if (!match.count && (input.requireDated || (!match.partial && !match.connections.length))) {
        gaps.push({strategy:'history',company:job.company})
        coverage.noOverlap++
        continue
      }
      match.basis=match.count>1?'sequence':match.count?'role':match.partial?'partial':'background'
      for (const fact of match.connections) {
        if (web && !sources.includes(fact.source)) sources.push(fact.source)
      }
    }
    if(url) seenUrls.add(url)
    coverage.eligible++
    if (web && url && publicSource(p.linkedinSource)) {
      match.linkedinUrl=url
      match.linkedinSource=p.linkedinSource
    }
    const sharedRoles=match.pairs.map(([,b])=>prior[b])
    match.question=sharedRoles.length>1
      ? "Which part of your "+sharedRoles[0]+" experience helped most when you became "+sharedRoles.at(-1)+"?"
      : sharedRoles.length
        ? "Which skill from your "+sharedRoles[0]+" role has helped most at "+job.company+"?"
        : "What project best prepared you for your "+job.title+" role at "+job.company+"?"
    // Use explicit work history for conversation only. No dates or roles inferred.
    if (match.partial) {
      match.question="Which skills from your "+match.partial.title+" work do you use at "+job.company+"?"
    } else if (path && !sharedRoles.length) {
      match.question="What did you learn from "+match.connections[0].topic+" that you still use at "+job.company+"?"
    } else if (web && !sharedRoles.length) {
      const past=p.previousEmployers?.find(e=>key(e?.company) &&
        key(e.company)!==key(job.company) && publicSource(e.source))
      if (past) {
        match.context={company:past.company,source:past.source}
        if (!sources.includes(past.source)) sources.push(past.source)
        match.question="What is one practice from "+past.company+" that you still use at "+job.company+"?"
      }
    }
    const bucket=shared?exact:other
    bucket.push(match)
  }
  const pool=exact.length||incomplete||input.schoolOnly ? exact : other
  pool.sort((a,b)=>compare(a,b) ||
    (path ? b.connections.length-a.connections.length : 0) || a.id.localeCompare(b.id))
  const result={group:exact.length?'school':pool.length?'other':'none',incomplete,
    mine,matches:pool.slice(0,3)}
  if (web) {
    result.coverage=coverage
    if (!path && !pool.length && !input.schoolOnly && !incomplete && !input.expanded)
      result.otherSchoolQueries=otherSchoolQueries(input)
  }
  return {result,gaps}
}
