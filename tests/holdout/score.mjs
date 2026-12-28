import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export function signals([school,org,target,previous],path,[schoolHost,companyHost],[host,text]){
  const norm = s => ' '+s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '
  const has = s => norm(text).includes(norm(s))
  const official = [schoolHost,companyHost].some(domain=>host===domain || host.endsWith('.'+domain))
  const years = new Set(text.match(/\b(?:19|20)\d{2}\b/g))
  return [official,has(school),has(org),has(path?previous:target),!path || years.size>=2].map(Number).join('')
}

export function tally(rows){
  const found = arm=>arm.flat().includes('11111')
  return [0,1].map(method=>{
    const hits = rows.map(row=>found(row[method]))
    return {
      method:['Plain','Footsteps'][method],
      role:hits.slice(0,25).filter(Boolean).length,
      path:hits.slice(25).filter(Boolean).length,
      total:hits.filter(Boolean).length,
      misses:hits.flatMap((hit,i)=>hit?[]:[i+1])
    }
  })
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(tally(JSON.parse(readFileSync(new URL('signals.json',import.meta.url),'utf8'))))
}
