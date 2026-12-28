export const key = s => typeof s === 'string' ? s.normalize('NFKC').toLowerCase().trim().replace(/[\s.,]+/gu,' ') : ''
export function profileUrl(raw) {
  if (typeof raw!=='string' || raw.length>2048 || /[\s\\\p{Cc}\p{Cf}]/u.test(raw)) return null
  try {
    const u = new URL(raw)
    if (u.protocol!=='https:' || u.username || u.password || u.port ||
        !/^(?:(?:www|[a-z]{2})\.)?linkedin\.com$/.test(u.hostname)) return null
    const slug=decodeURIComponent(u.pathname).match(/^\/in\/([\p{L}\p{N}_-]+)\/?$/u)?.[1]
    return slug ? 'https://www.linkedin.com/in/'+encodeURIComponent(slug.toLowerCase()) : null
  } catch {return null}
}

// Syntax and provenance only. The host must open sources and verify their claims.
export function publicSource(source) {
  if (typeof source!=='string' || source.length>2048 || !/^https:\/\//i.test(source) ||
      /[\s\\\p{Cc}\p{Cf}]/u.test(source)) return false
  try {
    const u=new URL(source)
    // Require a DNS-style name. This does not resolve hosts or check redirects.
    const host=u.hostname.replace(/\.$/,'')
    return u.protocol==='https:' && !u.username && !u.password && !u.port &&
      host.length<=253 && /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/i.test(host) &&
      host.split('.').every(label=>label.length<=63 && !label.startsWith('-') && !label.endsWith('-')) &&
      !/(^|\.)(?:localhost|local|internal|home\.arpa|onion|linkedin\.com)$/i.test(host)
  } catch {return false}
}

export function personalPage(raw) {
  if(!publicSource(raw)) return null
  const url=new URL(raw)
  url.hash=''
  for(const key of [...url.searchParams.keys()]) {
    if(/^utm_|^(fbclid|gclid)$/i.test(key)) url.searchParams.delete(key)
  }
  url.pathname=url.pathname.replace(/\/+$/,'')
  return url.href
}

// Only the agent can decide that a URL identifies one person. Shared team
// pages and other evidence URLs never become identifiers automatically.
export function uniquePeople(people,selfUrl,web) {
  const byToken=new Map()
  const self=profileUrl(selfUrl)
  const ordered=[...people].sort((a,b)=>String(a.id).localeCompare(String(b.id))||
    JSON.stringify(a).localeCompare(JSON.stringify(b)))
  for(const p of ordered) {
    if(!key(p.id)||!key(p.name)) continue
    const linkedin=profileUrl(p.linkedinUrl)
    const page=personalPage(p.identityUrl)
    const tokens=['id:'+p.id]
    if(page) tokens.push('page:'+page)
    if(linkedin && (!web||publicSource(p.linkedinSource))) tokens.push('linkedin:'+linkedin)
    const groups=new Set(tokens.map(t=>byToken.get(t)).filter(Boolean))
    const group=groups.values().next().value||{tokens:new Set(),members:[]}
    for(const other of groups) {
      if(other===group) continue
      group.members.push(...other.members)
      for(const t of other.tokens) group.tokens.add(t)
    }
    group.members.push(p)
    for(const t of tokens) group.tokens.add(t)
    for(const t of group.tokens) byToken.set(t,group)
  }
  const result=[]
  for(const {members} of new Set(byToken.values())) {
    const first=members[0]
    const urls=new Set(members.map(p=>profileUrl(p.linkedinUrl)).filter(Boolean))
    if(urls.size>1||urls.has(self)||members.some(p=>p.self||p.conflict||
        key(p.name)!==key(first.name)||(p.linkedinUrl&&!profileUrl(p.linkedinUrl)))) continue
    if(members.length===1) {result.push(first);continue}
    const merged={...first}
    const previews=members.map(p=>p.hit).filter(Boolean)
    if(previews.length) {
      merged.hit={}
      for(const k of ['name','company','title']) {
        const values=previews.map(hit=>hit[k]).filter(key)
        if(new Set(values.map(key)).size>1) merged.conflict=true
        merged.hit[k]=values[0]
      }
      if(merged.conflict) continue
    }
    const linked=members.find(p=>p.linkedinUrl && publicSource(p.linkedinSource))||members.find(p=>p.linkedinUrl)
    if(linked) {
      merged.linkedinUrl=linked.linkedinUrl
      merged.linkedinSource=linked.linkedinSource
    }
    for(const field of ['education','connections','previousEmployers']) {
      merged[field]=members.flatMap(p=>p[field]||[])
    }
    const jobs=new Map(),ongoing=new Map(),ended=new Set()
    let conflict=false
    for(const p of members) {
      for(const e of p.experience||[]) {
        if(!e || (web&&!publicSource(e.source))) continue
        const org=key(e.company),title=key(e.title)
        const role=JSON.stringify([org,title,e.startDate])
        if(e.current===false || e.endDate) ended.add(role)
        if(e.endDate===null && e.current!==false && org && title) {
          const other=ongoing.get(org)
          if(other && (key(other.title)!==title ||
              (other.startDate && e.startDate && other.startDate!==e.startDate))) conflict=true
          if(!other || e.startDate) ongoing.set(org,e)
          continue
        }
        const token=JSON.stringify([org,title,e.startDate,e.endDate===null?'ongoing':e.endDate,e.current])
        if(!jobs.has(token)) jobs.set(token,e)
      }
    }
    for(const [org,e] of ongoing) {
      if(ended.has(JSON.stringify([org,key(e.title),e.startDate]))) conflict=true
    }
    merged.experience=[...ongoing.values(),...jobs.values()]
    if(!conflict) result.push(merged)
  }
  return result
}
