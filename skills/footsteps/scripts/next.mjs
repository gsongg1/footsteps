import {employerFor,schoolFor,normalize,relatedTitles} from './catalog.mjs'
import {plan,phrase,isPathSearch,timelineQueries} from './discovery.mjs'
import {review} from './search.mjs'

const historyTerm='(CV OR resume OR portfolio) experience'

function followLead(gap,school,companies) {
  const {strategy}=gap
  const company=companies.find(c=>c===gap.company)
  const employer=company?phrase(company):companies.map(phrase).join(' OR ')
  const term=strategy==='education'?employer+' education':
    strategy==='employment'?'('+employer+') current bio':employer+' '+historyTerm
  return {strategy,query:phrase(school)+' '+term+' -site:linkedin.com'}
}

function facultyDirectory(site) {
  return !!site && /\.(?:edu|ac\.uk)$/.test(site)
}

function academicSearch(input,site) {
  return facultyDirectory(site) && /professor|postdoc|research|lecturer/i.test(input.publicSteps?.at(-1)||'')
}

function quickLimit(input) {
  const path=isPathSearch(input)
  const directory=path && input.companies.some(company=>academicSearch(input,employerFor(company)?.[1]))
  const base=path?(directory?6:5):4
  return Math.min(8,base+2*(input.companies.length-1))
}

function routes(input,company,school) {
  const [full,domain]=school
  const [canonical,site,...aliases]=employerFor(company)||[]
  const alternate=[canonical,...aliases].find(name=>name && normalize(name)!==normalize(company))
  const org=phrase(company)
  const path=isPathSearch(input)
  const title=path?'':' '+phrase(input.target)
  const campus=phrase(full)
  const focus=path&&input.publicFocus?' '+phrase(input.publicFocus):''
  const routes=[]
  if(input.directories?.[company]) {
    const [query]=plan({...input,companies:[company],directories:undefined}).discovery
    routes.push({strategy:'general',query})
  }
  const timeline=path?timelineQueries(org,campus,input):[]
  if(path) routes.push({strategy:'timeline',query:timeline[0]})
  if(path && input.publicSteps) {
    if(academicSearch(input,site))
      routes.push({strategy:'employer',query:'site:'+site+' '+campus+' '+phrase(input.publicSteps.at(-1))+' Ph.D. filetype:pdf curriculum vitae'})
    routes.push({strategy:'timeline',query:timeline[2]})
  }
  routes.push({strategy:'portfolio',query:org+title+' '+campus+focus+' personal site portfolio -jobs -site:linkedin.com -site:signalhire.com -site:aeroleads.com'})
  const current=path?'at '+company:input.target+' at '+company
  const skipIntern=/intern|co-op/i.test(input.target||'')?'':' -intern'
  const bio={strategy:'current',query:phrase(current)+' '+campus+' -site:linkedin.com -jobs'+skipIntern}
  if(input.companies.length===1) routes.push(bio)
  const directoryFirst=site && !path && /professor|lecturer|partner|associate|managing director/i.test(input.target)
  if(directoryFirst) {
    const credential=facultyDirectory(site) && /professor|lecturer/i.test(input.target)?' PhD':''
    routes.push({strategy:'employer',query:'site:'+site+' '+campus+title+credential})
  }
  // A generic "experience" query often finds the same CV or a template.
  // Defer it until after first-person bios and portfolios.
  if(path) routes.push({strategy:'timeline',query:timeline[1]})
  if(!path && input.preferOverlap) {
    routes.push({strategy:'timeline',query:phrase(input.target)+' '+campus+' '+org+' experience "present" -site:linkedin.com -jobs'})
  }
  if(domain) routes.push({strategy:'university',query:'site:'+domain+' '+org+' alumni'})
  if(site&&!directoryFirst) routes.push({strategy:'employer',query:'site:'+site+' '+campus+title})
  if(input.companies.length>1) routes.push(bio)
  const other=alternate?phrase(alternate):org
  const titles=path||input.exactTitle?[]:
    [...new Set([...(input.targetVariants||[]),...relatedTitles(input.target)])]
  if(titles.length || alternate) {
    const variants=titles.length?' ('+titles.slice(0,3).map(phrase).join(' OR ')+')':title
    routes.push({strategy:'alias',query:other+variants+' '+campus+' -site:linkedin.com -jobs'})
  }
  if(titles.includes('Software Developer')) {
    routes.push({strategy:'alias',query:phrase('developer at '+company)+' '+campus+' -site:linkedin.com -intern -jobs "I"'})
  }
  const base=org+' '+campus
  const research={strategy:'research',query:'site:arxiv.org '+base}
  const community={strategy:'community',query:base+' (speaker OR podcast OR interview)'}
  if(path||/research|scientist|professor|engineer/i.test(input.target)) routes.push(research)
  routes.push(community)
  routes.push({strategy:'history',query:base+title+' previously bio -site:linkedin.com'})
  if(alternate) routes.push({strategy:'alias',query:other+title+' '+campus})
  for(const alias of input.schoolAliases||[]) {
    routes.push({strategy:'school-alias',query:org+title+' '+phrase(alias)})
  }
  return routes
}

export function next(input) {
  const {tried=[],limit=input.quick?quickLimit(input):8,want=3,dry=0}=input
  if(!Number.isInteger(dry)||dry<0) throw Error('Invalid dry count')
  if(!Number.isInteger(want)||want<1||want>3) throw Error('Invalid goal')
  if(!Array.isArray(tried)||!Number.isInteger(limit)||limit<1||limit>16) throw Error('Invalid budget')
  const used=new Set(tried.map(normalize))
  const {discovery}=plan(input)
  if(input.incomplete) return {stop:'interrupted'}
  if(tried.length>=limit) return {stop:'budget'}
  const pending=discovery.find(q=>!used.has(normalize(q)))
  if(pending) return {strategy:'initial',query:pending}
  const school=schoolFor(input)
  if(input.people?.length) {
    const {result,gaps}=review({...input,mode:'web',schoolOnly:true})
    const top=result.matches.slice(0,want)
    const missing=top.filter(m=>!m.count && (m.partial || !m.connections?.length || (input.preferOverlap && input.roles?.length)))
      .map(m=>({strategy:'history',company:m.company}))
    const enough=top.length>=want && (!(input.preferOverlap || isPathSearch(input)) || !missing.length)
    // Outstanding leads may change between calls. Count attempts from the
    // actual query log, including leads that have since been discarded.
    const historyChecks=tried.filter(q=>q.includes(historyTerm)).length
    for(const gap of enough?missing:[...missing,...gaps]) {
      if(gap.strategy==='history' && historyChecks>=2) continue
      const step=followLead(gap,school[0],input.companies)
      if(!used.has(normalize(step.query))) return step
    }
    if(enough) return {stop:'enough'}
  }
  if(dry>=2) return {stop:'stalled'}
  const queues=input.companies.map(company=>routes(input,company,school))
  // Round-robin by employer so the first company cannot spend the entire budget.
  while(queues.some(q=>q.length)) {
    for(const queue of queues) {
      const step=queue.shift()
      if(step&&!used.has(normalize(step.query))) return step
    }
  }
  return {stop:'exhausted'}
}
