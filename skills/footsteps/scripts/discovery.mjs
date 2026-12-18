// Offline query builder. Only public destination fields go into searches.
function phrase(value) {
  if (typeof value !== 'string') throw Error('Expected text')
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

export function plan({school,schoolAliases=[],target,companies,directories}) {
  if (!Array.isArray(companies) || companies.length<1 || companies.length>3 ||
      !Array.isArray(schoolAliases)) throw Error('Check companies and aliases')
  const schools=distinct([school,...schoolAliases])
  const employers=distinct(companies)
  const role=phrase(target)
  const full=schools.reduce((a,b)=>a.length>=b.length?a:b)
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
