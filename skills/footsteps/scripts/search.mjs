import {otherSchoolQueries} from './discovery.mjs'

const key = s => typeof s === 'string' ? s.normalize('NFKC').toLowerCase().trim().replace(/[\s.,]+/gu,' ') : ''
function compare(a,b) {
  return b.count-a.count || b.direct-a.direct || b.recent-a.recent
}

// Five by ten steps keeps exhaustive alignment small, even with repeated roles.
function align(mine, prior, roleKey) {
  let best
  function visit(i,j,pairs,direct) {
    const score = {count:pairs.length,direct,recent:Number(pairs.at(-1)?.[0]===mine.length-1),pairs}
    if (!best || compare(score,best)<0) best=score
    for (let a=i;a<mine.length;a++) {
      for (let b=j;b<prior.length;b++) {
        if (roleKey(mine[a])!==roleKey(prior[b])) continue
        visit(a+1,b+1,[...pairs,[a,b]],direct+Number(pairs.length>0 && a===i && b===j))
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
  if (!cutoff) return []
  const dated=jobs.map(e=>({title:e.title,start:month(e.startDate),end:month(e.endDate,true)}))
    .filter(e=>key(e.title)&&e.start&&e.end&&e.start<=e.end&&e.end<cutoff)
    .sort((a,b)=>a.start.localeCompare(b.start))
  return dated.filter(job=>!dated.some(other=>job!==other && other.start<=job.end && job.start<=other.end))
    .map(e=>e.title)
}

export function profileUrl(raw) {
  if (!raw) return null
  try {
    const u = new URL(raw)
    if (u.protocol!=='https:' || u.username || u.password || u.port ||
        !/^(?:(?:www|[a-z]{2})\.)?linkedin\.com$/.test(u.hostname)) return null
    const slug=decodeURIComponent(u.pathname).match(/^\/in\/([\p{L}\p{N}_-]+)\/?$/u)?.[1]
    return slug ? 'https://www.linkedin.com/in/'+encodeURIComponent(slug.toLowerCase()) : null
  } catch {return null}
}

// Syntax and provenance only. The host must open sources and verify their claims.
function publicSource(source) {
  if (typeof source!=='string') return false
  try {
    const u=new URL(source)
    return u.protocol==='https:' && !u.username && !u.password &&
      !/(^|\.)linkedin\.com\.?$/i.test(u.hostname)
  } catch {return false}
}

export function search(input) {
  const {school,schoolAliases=[],roles,target,companies,people,incomplete=false,
    asOf=new Date().toISOString().slice(0,7)}=input
  if (!key(school)||!key(target)||!Array.isArray(companies)||companies.length<1||
    companies.length>3||companies.some(c=>!key(c))||!Array.isArray(roles)||!roles.length||
    roles.some(t=>!key(t))||!Array.isArray(people)||!month(asOf)) throw Error('Check school, roles, target, companies, date and people')
  if (input.mode!==undefined && input.mode!=='web') throw Error('Unknown mode')
  const web=input.mode==='web'
  const coverage={reviewed:0,unverifiedJob:0,unverifiedSchool:0,eligible:0}
  const schools=[school,...schoolAliases].map(key).filter(Boolean)
  const aliases=new Map()
  for(const group of input.equivalents||[]) {
    for(const t of group) {
      if(!key(t)||aliases.has(key(t))) throw Error('Use disjoint, nonempty title groups')
      aliases.set(key(t),key(group[0]))
    }
  }
  const roleKey=t=>aliases.get(key(t))||key(t)
  const destinations=new Set([target,...(input.targetVariants||[])].filter(key).map(roleKey))
  const employers=new Set(companies.map(key))
  const collapse=path=>path.filter((t,i)=>!i||roleKey(t)!==roleKey(path[i-1]))
  const mine=collapse(roles).slice(-5)
  const exact=[],other=[]
  const seenIds=new Set(), seenUrls=new Set(), self=profileUrl(input.selfUrl)
  for(const p of [...people].sort((a,b)=>String(a.id).localeCompare(String(b.id)))) {
    const url=profileUrl(p.linkedinUrl)
    if (!key(p.id)||!key(p.name)||p.self||p.conflict||(p.linkedinUrl&&!url)||
        (url && url===self)||seenIds.has(p.id)||seenUrls.has(url)) continue
    const education=(p.education||[]).filter(e=>key(e?.school) && e.attended!==false && (!web || publicSource(e.source)))
    const jobs=(p.experience||[]).filter(e=>e && (!web || publicSource(e.source)))
    const job=jobs.find(e=>employers.has(key(e.company)) && destinations.has(roleKey(e.title))
      && e.current!==false && e.endDate===null && (e.startDate==null ? web && e.current===true
        : month(e.startDate) && month(e.startDate)<=asOf))
    if (job && p.hit && ['name','company','title'].some(k=>key(p.hit[k])&&key(p.hit[k])!==key(k==='name'?p.name:job[k]))) continue
    coverage.reviewed++
    if (!job) {
      coverage.unverifiedJob++
      continue
    }
    if (!education.length) {
      coverage.unverifiedSchool++
      continue
    }
    seenIds.add(p.id)
    if (url) seenUrls.add(url)
    coverage.eligible++
    const shared=education.find(e=>schools.includes(key(e.school)))
    const schoolRecord=shared||education[0]
    const prior=collapse(previousJobs(jobs,job)).slice(-10)
    const sources=web?[...new Set([job.source,schoolRecord.source,...jobs.filter(e=>prior.includes(e.title)).map(e=>e.source)])]:[]
    const match={url:web?job.source:url,sources,id:p.id,name:p.name,school:schoolRecord.school,title:job.title,company:job.company,
      prior,...align(mine,prior,roleKey)}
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
    if (web && !sharedRoles.length) {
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
  const result={group:exact.length?'school':pool.length?'other':'none',incomplete,
    mine,matches:pool.sort((a,b)=>compare(a,b)||a.id.localeCompare(b.id)).slice(0,3)}
  if (web) {
    result.coverage=coverage
    if (!pool.length && !input.schoolOnly && !incomplete && !input.expanded)
      result.otherSchoolQueries=otherSchoolQueries(input)
  }
  return result
}
