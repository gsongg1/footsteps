import {readFileSync} from 'node:fs'

const sources=JSON.parse(readFileSync(new URL('../data/sources.json',import.meta.url),'utf8'))
export const normalize=value=>value.trim().toLowerCase().replace(/\s+/g,' ')
const lookup=(rows,value)=>rows.find(([name,,...aliases])=>
  [name,...aliases].some(alias=>normalize(alias)===normalize(value)))
export const employerFor=name=>lookup(sources.employers,name)
export function schoolFor({school,schoolAliases=[]}) {
  return lookup(sources.schools,school)||[[school,...schoolAliases].sort((a,b)=>b.length-a.length)[0]]
}

const families=JSON.parse(readFileSync(new URL('../data/roles.json',import.meta.url),'utf8'))
export function relatedTitles(target) {
  const group=families.find(row=>row.some(alias=>normalize(alias)===normalize(target)))||[]
  return group.filter(alias=>normalize(alias)!==normalize(target))
}
