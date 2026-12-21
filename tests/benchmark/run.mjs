import {readFileSync} from 'node:fs'
import {cases,exercise,promptFor,score} from './compare.mjs'
import {replay} from './replay.mjs'

const command=process.argv[2]||'offline'
if(command==='pack'||command==='resume') {
  const completed=command==='resume'?completedIds(JSON.parse(readFileSync(0,'utf8'))):new Set()
  const intro=readFileSync(new URL('./upload.md',import.meta.url),'utf8').trim()
  const ids=cases.map((_,i)=>i).sort((i,j)=>i%2-j%2 || i-j)
  if(completed.size===ids.length) {
    console.error('All cases are present. Review claims and sources before scoring.')
  } else {
    console.log(intro.replace('these 50 numbered','these '+(ids.length-completed.size)+' numbered'))
    let batch=0
    for(let i=0;i<ids.length;i+=5) {
      const pending=ids.slice(i,i+5).filter(index=>!completed.has(index+1))
      if(!pending.length) continue
      console.log('\n## Batch '+(++batch))
      for(const index of pending) console.log('\n'+(index+1)+' '+promptFor(cases[index]))
    }
  }
} else if(command==='prompts') {
  cases.forEach((goal,i)=>console.log(i+1,promptFor(goal)))
} else if(command==='score') {
  console.log(JSON.stringify(score(JSON.parse(readFileSync(0,'utf8'))),null,2))
} else if(command==='replay') {
  console.log(JSON.stringify(replay(),null,2))
} else if(command==='offline') {
  const queues=cases.map(exercise)
  const repeated=queues.filter(q=>new Set(q.map(t=>t.toLowerCase())).size<q.length)
  console.log({plans:queues.length,plansWithRepeatedQueries:repeated.length,
    maxQueries:Math.max(...queues.map(q=>q.length)),webSearches:0})
  if(repeated.length) process.exitCode=1
} else throw Error('Choose offline, replay, prompts, pack, resume or score')

// Check export structure only. Citations and eligibility still need review.
function completedIds(rows) {
  if(!Array.isArray(rows)) throw Error('Expected a JSON array of case results')
  const seen=new Set(),done=new Set()
  const text=value=>typeof value==='string' && value.trim().length>0
  const cited=p=>['name','title','employer','school','gap','overlap','question'].every(k=>text(p?.[k])) &&
    Array.isArray(p.evidence)&&p.evidence.length>0&&p.evidence.every(e=>
      text(e?.claim)&&text(e.url)&&URL.canParse(e.url)&&new URL(e.url).protocol==='https:')
  for(const row of rows) {
    if(!Number.isInteger(row?.id)||!cases[row.id-1]||seen.has(row.id)) throw Error('Expected unique case IDs from 1 to '+cases.length)
    seen.add(row.id)
    if(row.status==='complete' && Array.isArray(row.people) && row.people.length<=3 && row.people.every(cited)) done.add(row.id)
  }
  console.error(done.size+' cases structurally complete. '+(cases.length-done.size)+' pending.')
  return done
}
