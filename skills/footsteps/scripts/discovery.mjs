// Offline query builder. Only public destination fields go into searches.
export function phrase(value) {
  if (typeof value !== 'string' || value.length>256 ||
      /[@\\:\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value)) throw Error('Expected a short public term')
  const clean=value.replace(/["“”\s]+/gu,' ').trim()
  if (!clean) throw Error('Expected a search term')
  return '"'+clean+'"'
}

function distinct(values) {
  const terms=new Map()
  for (const value of values) {
    const term=phrase(value)
    const key=term.toLowerCase()
    if (!terms.has(key)) terms.set(key,term)
  }
  return [...terms.values()]
}

// An optional public staff directory can narrow discovery without an extra search.
function directory(value) {
  if (typeof value!=='string' || value.length>180 ||
      !/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[a-z0-9_-]+)*$/i.test(value)) return null
  return /(^|\.)linkedin\.com(\/|$)/i.test(value) ? null : value
}

// Never silently drop a requested title or widen an existing role search.
export function isPathSearch({intent='role',target,targetVariants}) {
  if (intent==='role') return false
  if (intent!=='path' || target!=null || targetVariants?.length)
    throw Error('Choose a role with a target, or a path without a target')
  return true
}

// Never derive public search terms from private roles or topics.
export function timelineQueries(company,school,{publicFocus,publicSteps}) {
  if(publicFocus!=null && (typeof publicFocus!=='string' || publicFocus.length>64 ||
    /[\/→]/u.test(publicFocus))) throw Error('Expected a public field')
  if(publicSteps!==undefined && (!Array.isArray(publicSteps)||!publicSteps.length||
    publicSteps.length>2||publicFocus!=null||publicSteps.some(s=>typeof s!=='string'||
      s.length>64||/[@:/→\n]/.test(s)))) throw Error('Expected one or two public job terms')
  const [first,last=first]=publicSteps?distinct(publicSteps):[publicFocus==null?'previously':phrase(publicFocus)]
  const base=' '+school+' '+company
  return [
    first+base+' (CV OR resume) -site:linkedin.com -jobs',
    last+base+' experience "present" -site:linkedin.com -jobs',
    first+base+' filetype:pdf "present" -sample -template -site:linkedin.com'
  ]
}

function pathPlan(employers,schools,full,input) {
  const {directories,publicFocus}=input
  const field=publicFocus==null?'':' '+phrase(publicFocus)
  const discovery=[],followUp=[]
  for (const company of employers) {
    const name=company.slice(1,-1)
    const site=directory(directories?.[name])
    const broad=phrase('at '+name)+' '+schools[0]
    discovery.push((site ? 'site:'+site+' '+full : broad)+field)
    followUp.push(timelineQueries(company,full,input)[0])
    followUp.push(company+' '+full+field+' previously personal site -jobs -site:linkedin.com')
    if (site || field) followUp.push(broad)
    for (const alias of schools.slice(1)) followUp.push(company+' '+alias+' alumni')
  }
  return {discovery,followUp}
}

export function plan(input) {
  const {school,schoolAliases=[],target,companies,directories}=input
  if (!Array.isArray(companies) || companies.length<1 || companies.length>3 ||
      !Array.isArray(schoolAliases) || schoolAliases.length>12) throw Error('Check companies and aliases')
  const schools=distinct([school,...schoolAliases])
  const employers=distinct(companies)
  const full=schools.reduce((a,b)=>a.length>=b.length?a:b)
  if (isPathSearch(input)) return pathPlan(employers,schools,full,input)
  const role=phrase(target)
  const deferred=[]
  const discovery=employers.map(company=>{
    const general=[company,role,schools[0]].join(' ')
    const site=directory(directories?.[company.slice(1,-1)])
    if (!site) return general
    deferred.push(general)
    return ['site:'+site,full,role].join(' ')
  })
  // A different source type can uncover a first-person bio missed by a name variant.
  const followUp=employers.map(company=>[
    company.toLowerCase(),role.toLowerCase(),full,
    'personal site portfolio -jobs -site:linkedin.com -site:signalhire.com -site:aeroleads.com'
  ].join(' '))
  followUp.push(...deferred)
  for (const alias of schools.slice(1)) {
    for (const company of employers) followUp.push([company,role,alias].join(' '))
  }
  for (const company of employers) {
    followUp.push([company,role.toLowerCase(),full,'previously I work portfolio -site:linkedin.com'].join(' '))
  }
  return {discovery,followUp}
}

export function otherSchoolQueries({companies,target}) {
  return distinct(companies).map(company=>company+' '+phrase(target)+' education')
}
