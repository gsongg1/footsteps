// Offline query builder. Only public destination fields go into searches.
function phrase(value) {
  if (typeof value !== 'string') throw Error('Expected text')
  const clean=value.replace(/["“”\s]+/gu,' ').trim()
  if (!clean) throw Error('Expected a search term')
  return '"'+clean+'"'
}

export function plan({school,schoolAliases=[],target,companies}) {
  if (!Array.isArray(companies) || companies.length<1 || companies.length>3 ||
      !Array.isArray(schoolAliases)) throw Error('Check companies and aliases')
  const schools=[...new Set([school,...schoolAliases].map(phrase))]
  const employers=[...new Set(companies.map(phrase))]
  const role=phrase(target)
  const discovery=[], followUp=[]
  for (const employer of employers) {
    for (const campus of schools) discovery.push([employer,role,campus].join(' '))
    // Pair a title with its employer to reduce hits for unrelated past jobs.
    followUp.push(phrase(target+' at '+employer.slice(1,-1))+' '+schools.at(-1)+' -jobs')
    // A personal homepage may mention the company but omit the title.
    followUp.push([employer,schools[0],'alumni'].join(' '))
    followUp.push([employer,schools.at(-1),'bio'].join(' '))
  }
  return {discovery, followUp}
}

export function otherSchoolQueries({companies,target}) {
  return [...new Set(companies.map(company=>phrase(company)+' '+phrase(target)+' education'))]
}
