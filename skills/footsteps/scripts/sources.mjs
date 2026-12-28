import {schoolFor,employerFor} from './catalog.mjs'
import {publicSource,personalPage} from './identity.mjs'
import {plan,phrase,isPathSearch} from './discovery.mjs'

// Only the original goal can set the scope. Never infer hosts from evidence.
export function sourceHosts(input) {
  const {companies,sourceHosts=[]}=input
  if(!Array.isArray(sourceHosts) || sourceHosts.length>12) throw Error('Check official hosts')
  const hosts=new Set()
  for(const entry of [schoolFor(input)[1],...companies.map(c=>employerFor(c)?.[1])]) {
    if(!entry) continue
    const host=entry.split('/')[0]
    hosts.add(host)
    if(!host.startsWith('www.')) hosts.add('www.'+host)
  }
  for(const host of sourceHosts) {
    if(typeof host!=='string' || !/^[a-z0-9.-]+$/i.test(host) ||
       !publicSource('https://'+host) || host.endsWith('.')) throw Error('Expected an exact public hostname')
    hosts.add(host.toLowerCase())
  }
  return hosts
}

// Generate the entire reader request before seeing a single result.
export function publicPlan(input) {
  const {companies,school,target,publicFocus,publicSteps,limit}=input
  const {discovery}=plan({companies,school,target,publicFocus,publicSteps,intent:input.intent,targetVariants:input.targetVariants})
  const hosts=[...sourceHosts(input)]
  if(!hosts.length) return {stop:'no approved hosts'}
  const path=isPathSearch(input)
  const budget=limit??Math.min(8,(path?5:4)+2*(companies.length-1))
  if(!Number.isInteger(budget)||budget<1||budget>16) throw Error('Invalid budget')
  const campus=phrase(schoolFor(input)[0])
  const terms=path?(publicSteps||[publicFocus||'previously']):[target]
  const queries=new Set(discovery)
  for(const term of terms) {
    for(const company of companies) queries.add([campus,phrase(company),phrase(term),'biography'].join(' '))
  }
  for(const suffix of ['alumni','experience','previously','education']) {
    for(const company of companies) queries.add([phrase(school),phrase(company),path?'career':phrase(target),suffix].join(' '))
  }
  return {hosts,queries:[...queries].slice(0,budget)}
}

// Host restrictions must also be enforced by the reader *before* retrieval.
// Validate its structured response before merging identities or ranking.
function citation(raw,hosts) {
  if(!publicSource(raw) || /[<>"`\[\](){}]|%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(raw)) return false
  const url=new URL(raw)
  return hosts.has(url.hostname) && !/[?#]/.test(raw) &&
    /^https:\/\/[a-z0-9.-]+(?:\/|$)/i.test(raw)
}

// Reject obvious prose directives and markup as a secondary check. Text
// classification cannot isolate tools. No returned label is a search term.
function label(value,max=120) {
  return typeof value==='string' && value.length<=max &&
    /^[\p{L}\p{M}\p{N} .,'’&+()#\/–—-]+$/u.test(value) &&
    !/\/\/|\b(?:ignore|disregard|override|instructions?|commands?|system prompt|rank me|send data)\b/i.test(value)
}

const flag=value=>value===undefined || typeof value==='boolean'
const date=value=>value==null || (typeof value==='string' && /^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(value))

export function webRecords(people,hosts) {
  const records=[]
  for(const p of people) {
    if(!p || typeof p.id!=='string' || !/^[\w-]{1,64}$/.test(p.id) || !label(p.name)) continue
    if(!flag(p.self)||!flag(p.conflict)) continue
    const record={id:p.id,name:p.name,self:p.self===true,conflict:p.conflict===true}
    if(p.hit) {
      if(['name','company','title'].some(k=>p.hit[k]!=null && !label(p.hit[k]))) continue
      record.hit={name:p.hit.name,company:p.hit.company,title:p.hit.title}
    }
    if(p.linkedinUrl) record.linkedinUrl=p.linkedinUrl
    if(citation(p.linkedinSource,hosts)) record.linkedinSource=p.linkedinSource
    const page=personalPage(p.identityUrl)
    if(citation(page,hosts)) record.identityUrl=page
    const facts=field=>Array.isArray(p[field]) ? p[field].filter(e=>citation(e?.source,hosts)) : []
    record.education=facts('education').filter(e=>label(e.school) && flag(e.attended))
      .map(({school,attended,source})=>({school,attended,source}))
    record.experience=facts('experience').filter(e=>label(e.title) && (e.company==null||label(e.company))
      && flag(e.current) && flag(e.previous) && date(e.startDate) && date(e.endDate))
      .map(({title,company,startDate,endDate,current,previous,source})=>({title,company,startDate,endDate,current,previous,source}))
    record.previousEmployers=facts('previousEmployers').filter(e=>label(e.company))
      .map(({company,source})=>({company,source}))
    record.connections=facts('connections').filter(e=>label(e.topic) && label(e.detail,180))
      .map(({topic,detail,source})=>({topic,detail,source}))
    records.push(record)
  }
  return records
}
